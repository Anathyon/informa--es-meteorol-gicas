import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
    AirQualityData,
    BackgroundImage,
    DailyForecastData,
    HistoryEntry,
    HourlyForecastData,
    LocationQuery,
    OfficialAlert,
    WeatherData,
} from '../types';
import { DEFAULT_CITY } from '../constants/cities';
import { DEFAULT_LANGUAGE, isLanguage, translate, type Language } from '../i18n/translate';
import { ApiError, isAbortError } from '../services/http';
import { LocationError } from '../services/geolocation';
import { resolveUserLocation, type WeatherSource } from '../services/locationResolver';
import { fetchWeatherBundle } from '../services/weatherService';
import { noticeForFailure, noticeForSource, type LocationNotice } from '../utils/locationNotice';
import { validateSearchQuery } from '../utils/search';
import { isUnits, type Units } from '../utils/units';

export type ThemeSetting = 'automatico' | 'manha' | 'tarde' | 'noite';
export const THEME_SETTINGS: readonly ThemeSetting[] = ['automatico', 'manha', 'tarde', 'noite'];

export const MAX_HISTORY = 15;
/** Intervalo da atualização automática e idade a partir da qual os dados são considerados velhos. */
export const AUTO_UPDATE_INTERVAL_MS = 15 * 60 * 1000;

interface WeatherState {
    /* Dados */
    weatherData: WeatherData | null;
    hourlyForecast: HourlyForecastData[];
    dailyForecast: DailyForecastData[];
    airQuality: AirQualityData | null;
    /** Alertas oficiais do local (vazio quando não há ou o recurso não está habilitado). */
    alerts: OfficialAlert[];
    backgroundImage: BackgroundImage | null;
    /** Quando os dados foram obtidos (ms desde a época Unix). */
    lastUpdated: number | null;
    /** `false` quando só o clima atual foi obtido e a previsão falhou. */
    forecastAvailable: boolean;
    /** Como o local exibido foi determinado. */
    source: WeatherSource | null;

    /* Estado da interface */
    loading: boolean;
    error: string | null;
    /** Buscando a localização do usuário (aguardando permissão, GPS ou IP). */
    locating: boolean;
    locationNotice: LocationNotice | null;

    /* Preferências e histórico */
    theme: ThemeSetting;
    language: Language;
    units: Units;
    isAutoUpdateEnabled: boolean;
    searchHistory: HistoryEntry[];
    /** Última posição obtida pelo GPS, arredondada (~1 km). Serve de reserva quando o GPS falha. */
    lastLocation: { lat: number; lon: number } | null;

    /* Ações simples */
    setTheme: (theme: ThemeSetting) => void;
    /** Troca o idioma e recarrega o clima (as descrições vêm da API no idioma escolhido). */
    setLanguage: (language: Language) => void;
    setUnits: (units: Units) => void;
    toggleAutoUpdate: (enabled: boolean) => void;
    addToHistory: (entry: HistoryEntry) => void;
    removeFromHistory: (entry: HistoryEntry) => void;
    clearHistory: () => void;
    dismissNotice: () => void;
    dismissError: () => void;

    /* Ações assíncronas */
    /** Busca e aplica o clima de um local. Resolve `true` em caso de sucesso; nunca rejeita. */
    fetchWeatherData: (query: LocationQuery, options?: { source?: WeatherSource }) => Promise<boolean>;
    /** Valida o texto digitado e busca. Devolve a mensagem de validação quando inválido. */
    searchCity: (raw: string) => Promise<{ ok: boolean; message?: string }>;
    openHistoryEntry: (entry: HistoryEntry) => Promise<boolean>;
    /** Descobre a localização do usuário e carrega o clima de lá. */
    locateUser: (options?: { interactive?: boolean }) => Promise<void>;
    /** Atualiza o local atual em segundo plano (mantém os dados visíveis). */
    refresh: () => Promise<void>;
    /** Chamada uma vez ao abrir o app. */
    initialize: () => Promise<void>;
}

/* ------------------------------------------------------------------ */
/* Controle de concorrência                                            */
/* ------------------------------------------------------------------ */

/** Requisição de clima em andamento: uma nova sempre cancela a anterior. */
let activeRequest: AbortController | null = null;
/** Incrementa a cada nova ação do usuário; resultados de buscas de localização antigas são descartados. */
let locateRun = 0;
let locateAbort: AbortController | null = null;

/** Mensagem de erro no idioma atual (erros HTTP inesperados mantêm o texto com o código). */
const errorMessage = (error: unknown, language: Language): string => {
    if (!(error instanceof ApiError)) return translate(language, 'error.unexpected');
    if (error.kind === 'bad_response' && error.status !== undefined) return error.message;
    return translate(language, `error.${error.kind}`);
};

/* ------------------------------------------------------------------ */
/* Histórico                                                           */
/* ------------------------------------------------------------------ */

const sameEntry = (a: HistoryEntry, b: HistoryEntry): boolean =>
    a.name.toLocaleLowerCase('pt-BR') === b.name.toLocaleLowerCase('pt-BR') &&
    (!a.country || !b.country || a.country === b.country);

/** Mais recente primeiro, sem duplicatas e com limite de itens. */
const pushHistory = (list: HistoryEntry[], entry: HistoryEntry): HistoryEntry[] =>
    [entry, ...list.filter((item) => !sameEntry(item, entry))].slice(0, MAX_HISTORY);

/** ~1 km de precisão: suficiente como reserva e menos sensível que a posição exata. */
const roundForStorage = (value: number): number => Math.round(value * 100) / 100;

/* ------------------------------------------------------------------ */
/* Persistência (com validação: o localStorage pode ter lixo)          */
/* ------------------------------------------------------------------ */

type PersistedState = Pick<
    WeatherState,
    | 'theme'
    | 'language'
    | 'units'
    | 'isAutoUpdateEnabled'
    | 'searchHistory'
    | 'lastLocation'
    | 'weatherData'
    | 'hourlyForecast'
    | 'dailyForecast'
    | 'airQuality'
    | 'backgroundImage'
    | 'lastUpdated'
    | 'forecastAvailable'
    | 'source'
>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
    !!value && typeof value === 'object' && !Array.isArray(value);
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const isThemeSetting = (value: unknown): value is ThemeSetting =>
    typeof value === 'string' && (THEME_SETTINGS as readonly string[]).includes(value);

const SOURCES: readonly string[] = ['search', 'gps', 'ip', 'last', 'timezone', 'default'];

const isWeatherData = (value: unknown): value is WeatherData =>
    isRecord(value) &&
    typeof value.name === 'string' &&
    isRecord(value.main) &&
    isNumber(value.main.temp) &&
    Array.isArray(value.weather) &&
    isRecord(value.weather[0]) &&
    isRecord(value.coord) &&
    isNumber(value.coord.lat) &&
    isNumber(value.coord.lon) &&
    isNumber(value.timezone);

const sanitizeHistory = (value: unknown): HistoryEntry[] => {
    if (!Array.isArray(value)) return [];
    const entries: HistoryEntry[] = [];
    for (const item of value) {
        if (typeof item === 'string' && item.trim()) {
            entries.push({ name: item.trim() });
        } else if (isRecord(item) && typeof item.name === 'string' && item.name.trim()) {
            entries.push({
                name: item.name.trim(),
                country: typeof item.country === 'string' ? item.country : undefined,
                lat: isNumber(item.lat) ? item.lat : undefined,
                lon: isNumber(item.lon) ? item.lon : undefined,
            });
        }
    }
    return entries.slice(0, MAX_HISTORY);
};

const sanitizePersisted = (raw: unknown): Partial<PersistedState> => {
    if (!isRecord(raw)) return {};
    const result: Partial<PersistedState> = {};

    if (isThemeSetting(raw.theme)) result.theme = raw.theme;
    if (isLanguage(raw.language)) result.language = raw.language;
    if (isUnits(raw.units)) result.units = raw.units;
    if (typeof raw.isAutoUpdateEnabled === 'boolean') result.isAutoUpdateEnabled = raw.isAutoUpdateEnabled;
    if ('searchHistory' in raw) result.searchHistory = sanitizeHistory(raw.searchHistory);
    if (isRecord(raw.lastLocation) && isNumber(raw.lastLocation.lat) && isNumber(raw.lastLocation.lon)) {
        result.lastLocation = { lat: raw.lastLocation.lat, lon: raw.lastLocation.lon };
    }

    if (isWeatherData(raw.weatherData)) {
        result.weatherData = raw.weatherData;
        result.hourlyForecast = Array.isArray(raw.hourlyForecast) ? (raw.hourlyForecast as HourlyForecastData[]) : [];
        result.dailyForecast = Array.isArray(raw.dailyForecast) ? (raw.dailyForecast as DailyForecastData[]) : [];
        result.airQuality = isRecord(raw.airQuality) ? (raw.airQuality as unknown as AirQualityData) : null;
        result.backgroundImage =
            isRecord(raw.backgroundImage) && typeof raw.backgroundImage.url === 'string'
                ? (raw.backgroundImage as unknown as BackgroundImage)
                : null;
        result.lastUpdated = isNumber(raw.lastUpdated) ? raw.lastUpdated : null;
        result.forecastAvailable = raw.forecastAvailable !== false;
        result.source = typeof raw.source === 'string' && SOURCES.includes(raw.source) ? (raw.source as WeatherSource) : null;
    }
    return result;
};

/** v1 guardava só `searchHistory: string[]` (mais antigo primeiro). */
const migratePersisted = (persisted: unknown, version: number): PersistedState => {
    if (isRecord(persisted) && version < 2 && Array.isArray(persisted.searchHistory)) {
        return { ...persisted, searchHistory: [...persisted.searchHistory].reverse() } as unknown as PersistedState;
    }
    return persisted as PersistedState;
};

/* ------------------------------------------------------------------ */
/* Store                                                               */
/* ------------------------------------------------------------------ */

export const useWeatherStore = create<WeatherState>()(
    persist(
        (set, get) => ({
            weatherData: null,
            hourlyForecast: [],
            dailyForecast: [],
            airQuality: null,
            alerts: [],
            backgroundImage: null,
            lastUpdated: null,
            forecastAvailable: true,
            source: null,

            loading: false,
            error: null,
            locating: false,
            locationNotice: null,

            theme: 'automatico',
            language: DEFAULT_LANGUAGE,
            units: 'metric',
            isAutoUpdateEnabled: true,
            searchHistory: [],
            lastLocation: null,

            setTheme: (theme) => set({ theme }),
            setLanguage: (language) => {
                if (language === get().language) return;
                set({ language });
                // Descrições do clima (nublado, chuva…) vêm da API: busca de novo no novo idioma.
                void get().refresh();
            },
            setUnits: (units) => set({ units }),
            toggleAutoUpdate: (enabled) => set({ isAutoUpdateEnabled: enabled }),
            addToHistory: (entry) => set((state) => ({ searchHistory: pushHistory(state.searchHistory, entry) })),
            removeFromHistory: (entry) =>
                set((state) => ({ searchHistory: state.searchHistory.filter((item) => !sameEntry(item, entry)) })),
            clearHistory: () => set({ searchHistory: [] }),
            dismissNotice: () => set({ locationNotice: null }),
            dismissError: () => set({ error: null }),

            fetchWeatherData: async (query, { source = 'search' } = {}) => {
                activeRequest?.abort();
                const controller = new AbortController();
                activeRequest = controller;
                set({ loading: true, error: null });

                try {
                    const bundle = await fetchWeatherBundle(query, { signal: controller.signal, language: get().language });
                    // Defesa extra: uma resposta de requisição já cancelada nunca pode sobrescrever a mais nova.
                    if (controller.signal.aborted) return false;
                    const previous = get();
                    const { weather } = bundle;

                    set({
                        weatherData: weather,
                        hourlyForecast: bundle.hourly,
                        dailyForecast: bundle.daily,
                        airQuality: bundle.airQuality,
                        alerts: bundle.alerts,
                        // Mantém a foto anterior se a busca da nova falhou e a cidade é a mesma.
                        backgroundImage:
                            bundle.image ?? (previous.weatherData?.name === weather.name ? previous.backgroundImage : null),
                        forecastAvailable: bundle.forecastAvailable,
                        lastUpdated: Date.now(),
                        source,
                        loading: false,
                        error: null,
                        // Uma busca manual encerra o aviso sobre a localização automática.
                        locationNotice: source === 'search' ? null : previous.locationNotice,
                        lastLocation:
                            source === 'gps'
                                ? { lat: roundForStorage(weather.coord.lat), lon: roundForStorage(weather.coord.lon) }
                                : previous.lastLocation,
                    });

                    // Locais escolhidos pelo usuário (ou onde ele está) entram no histórico;
                    // cidades de reserva (fuso/padrão) não.
                    if (weather.name && (source === 'search' || source === 'gps' || source === 'ip')) {
                        get().addToHistory({
                            name: weather.name,
                            country: weather.sys.country,
                            lat: weather.coord.lat,
                            lon: weather.coord.lon,
                        });
                    }
                    return true;
                } catch (error) {
                    // Cancelada por uma busca mais nova: ela cuida do estado.
                    if (isAbortError(error)) return false;
                    set({ loading: false, error: errorMessage(error, get().language) });
                    return false;
                } finally {
                    if (activeRequest === controller) activeRequest = null;
                }
            },

            searchCity: async (raw) => {
                const validation = validateSearchQuery(raw, get().language);
                if (!validation.ok) return { ok: false, message: validation.message };

                // Uma escolha do usuário vale mais que qualquer localização automática pendente.
                locateRun += 1;
                locateAbort?.abort();
                set({ locating: false });

                // Falhas de rede/API aparecem no aviso da página (`error`); `message` é só validação.
                const ok = await get().fetchWeatherData({ city: validation.value }, { source: 'search' });
                return { ok };
            },

            openHistoryEntry: async (entry) => {
                locateRun += 1;
                locateAbort?.abort();
                set({ locating: false });

                const query: LocationQuery =
                    isNumber(entry.lat) && isNumber(entry.lon)
                        ? { lat: entry.lat, lon: entry.lon }
                        : { city: entry.name };
                return get().fetchWeatherData(query, { source: 'search' });
            },

            locateUser: async ({ interactive = false } = {}) => {
                locateAbort?.abort();
                const controller = new AbortController();
                locateAbort = controller;
                const run = (locateRun += 1);
                const isCurrent = () => run === locateRun;

                set({ locating: true, locationNotice: null });
                try {
                    const resolved = await resolveUserLocation({
                        interactive,
                        lastKnown: get().lastLocation,
                        signal: controller.signal,
                    });
                    if (!isCurrent()) return;

                    const { reason } = resolved;
                    let { source } = resolved;
                    let ok = await get().fetchWeatherData(resolved.query, { source });
                    if (!isCurrent()) return;

                    // A cidade deduzida do fuso pode não existir na API: cai para a cidade padrão.
                    if (!ok && source === 'timezone') {
                        source = 'default';
                        ok = await get().fetchWeatherData({ city: DEFAULT_CITY }, { source });
                        if (!isCurrent()) return;
                    }

                    if (ok) {
                        set({ locationNotice: noticeForSource(source, reason, get().weatherData?.name ?? DEFAULT_CITY, get().language) });
                    }
                } catch (error) {
                    if (!isCurrent()) return;
                    if (error instanceof LocationError) {
                        if (error.code !== 'aborted') set({ locationNotice: noticeForFailure(error.code, get().language) });
                    } else {
                        set({ error: errorMessage(error, get().language) });
                    }
                } finally {
                    if (isCurrent()) {
                        set({ locating: false });
                        if (locateAbort === controller) locateAbort = null;
                    }
                }
            },

            refresh: async () => {
                const { weatherData, source, loading } = get();
                if (!weatherData || loading) return;
                await get().fetchWeatherData(
                    { lat: weatherData.coord.lat, lon: weatherData.coord.lon },
                    { source: source ?? 'search' },
                );
            },

            initialize: async () => {
                const offline = typeof navigator !== 'undefined' && navigator.onLine === false;

                // Uma busca manual da sessão anterior não é restaurada: o app abre onde o usuário está.
                if (get().source === 'search' && !offline) {
                    set({
                        weatherData: null,
                        hourlyForecast: [],
                        dailyForecast: [],
                        airQuality: null,
                        alerts: [],
                        backgroundImage: null,
                        source: null,
                    });
                }

                // Sem internet, mostra os últimos dados salvos em vez de tentar localizar.
                if (offline) return;
                await get().locateUser({ interactive: false });
            },
        }),
        {
            name: 'weather-app-storage',
            version: 2,
            storage: createJSONStorage(() => localStorage),
            partialize: (state): PersistedState => ({
                theme: state.theme,
                language: state.language,
                units: state.units,
                isAutoUpdateEnabled: state.isAutoUpdateEnabled,
                searchHistory: state.searchHistory,
                lastLocation: state.lastLocation,
                weatherData: state.weatherData,
                hourlyForecast: state.hourlyForecast,
                dailyForecast: state.dailyForecast,
                airQuality: state.airQuality,
                backgroundImage: state.backgroundImage,
                lastUpdated: state.lastUpdated,
                forecastAvailable: state.forecastAvailable,
                source: state.source,
            }),
            migrate: migratePersisted,
            merge: (persisted, current) => ({ ...current, ...sanitizePersisted(persisted) }),
        },
    ),
);
