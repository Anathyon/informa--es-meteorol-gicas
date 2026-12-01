import type {
    AirQualityAPIResponse,
    AirQualityData,
    DailyForecastData,
    ForecastApiResponse,
    ForecastItem,
    ForecastResult,
    HourlyForecastData,
    LocationQuery,
    OfficialAlert,
    WeatherData,
} from '../types';
import { WEATHER_LANG, type Language } from '../i18n/translate';
import { cityDateKey } from '../utils/time';
import { ApiError, fetchJson, type FetchJsonOptions } from './http';

/**
 * As chamadas passam pelo proxy serverless (`api/proxy.ts`), que guarda as chaves no servidor:
 * o navegador nunca vê a chave da OpenWeatherMap.
 */
const PROXY_URL = '/api/proxy';

/** Opções de rede + idioma das descrições do clima. */
export type ApiOptions = FetchJsonOptions & { language?: Language };

/** A API gratuita entrega intervalos de 3 h: 8 itens = próximas 24 horas. */
export const HOURLY_SLOTS = 8;

/** Três casas decimais (~110 m) bastam para o clima e evitam enviar a posição exata do usuário. */
const roundCoordinate = (value: number): number => Math.round(value * 1000) / 1000;

const locationParams = (query: LocationQuery): Record<string, string | number> =>
    'city' in query
        ? { q: query.city }
        : { lat: roundCoordinate(query.lat), lon: roundCoordinate(query.lon) };

/**
 * Monta a URL do proxy com `URLSearchParams`, que codifica corretamente nomes com espaço,
 * acento, `&`, `#` etc. (nunca concatenamos texto do usuário diretamente na URL).
 */
const buildUrl = (service: 'weather' | 'forecast' | 'air' | 'geocode' | 'alerts', params: Record<string, string | number>): string => {
    const search = new URLSearchParams({ service });
    Object.entries(params).forEach(([key, value]) => search.set(key, String(value)));
    return `${PROXY_URL}?${search}`;
};

/** Busca o clima atual por nome de cidade ou coordenadas. */
export const fetchCurrentWeather = async (
    query: LocationQuery,
    options: ApiOptions = {},
): Promise<WeatherData> => {
    const url = buildUrl('weather', { ...locationParams(query), lang: WEATHER_LANG[options.language ?? 'pt'] });
    const data = await fetchJson<WeatherData>(url, options);

    if (!data?.main || !Array.isArray(data.weather) || data.weather.length === 0 || !data.coord) {
        throw new ApiError('bad_response');
    }
    return data;
};

/**
 * Nome do MUNICÍPIO nas coordenadas (via proxy). O `/weather` por coordenadas devolve o nome da
 * estação meteorológica mais próxima (em Meruoca-CE, "São Cipriano", um distrito).
 * Retorna `null` se falhar: quem chama mantém o nome original.
 */
export const fetchPlaceName = async (lat: number, lon: number, options?: FetchJsonOptions): Promise<string | null> => {
    try {
        const data = await fetchJson<{ name?: unknown }>(
            buildUrl('geocode', { lat: roundCoordinate(lat), lon: roundCoordinate(lon) }),
            options,
        );
        return typeof data?.name === 'string' && data.name.trim() ? data.name.trim() : null;
    } catch {
        return null;
    }
};

/** Próximas 24 h em intervalos de 3 h. */
export const buildHourlyForecast = (list: ForecastItem[], limit = HOURLY_SLOTS): HourlyForecastData[] =>
    list
        .filter((item) => item.weather?.[0])
        .slice(0, limit)
        .map((item) => ({
            dt: item.dt,
            temp: item.main.temp,
            feelsLike: item.main.feels_like ?? item.main.temp,
            icon: item.weather[0].icon,
            description: item.weather[0].description,
            pop: Math.round((item.pop ?? 0) * 100),
        }));

interface DayAccumulator {
    dt: number;
    min: number;
    max: number;
    pop: number;
    icons: Map<string, { count: number; description: string }>;
}

/**
 * Agrega os intervalos de 3 h em previsão diária.
 *
 * - Os dias são separados pelo fuso da CIDADE (e não pelo do navegador).
 * - O ícone do dia é o mais frequente, sempre na variante diurna.
 */
export const buildDailyForecast = (list: ForecastItem[], tzOffsetSeconds = 0): DailyForecastData[] => {
    const days = new Map<string, DayAccumulator>();

    for (const item of list) {
        const condition = item.weather?.[0];
        if (!condition) continue;

        const key = cityDateKey(item.dt, tzOffsetSeconds);
        let day = days.get(key);
        if (!day) {
            day = { dt: item.dt, min: item.main.temp_min, max: item.main.temp_max, pop: 0, icons: new Map() };
            days.set(key, day);
        }

        day.min = Math.min(day.min, item.main.temp_min);
        day.max = Math.max(day.max, item.main.temp_max);
        day.pop = Math.max(day.pop, item.pop ?? 0);

        const icon = condition.icon.replace('n', 'd');
        const seen = day.icons.get(icon);
        day.icons.set(icon, {
            count: (seen?.count ?? 0) + 1,
            description: seen?.description ?? condition.description,
        });
    }

    return Array.from(days.entries()).map(([dateKey, day]) => {
        let icon = '01d';
        let description = '';
        let best = 0;
        day.icons.forEach((info, code) => {
            if (info.count > best) {
                best = info.count;
                icon = code;
                description = info.description;
            }
        });

        return {
            dt: day.dt,
            dateKey,
            minTemp: day.min,
            maxTemp: day.max,
            icon,
            description,
            pop: Math.round(day.pop * 100),
        };
    });
};

/** Previsão por hora (24 h) e por dia, já no formato usado pela interface. */
export const fetchForecastData = async (
    query: LocationQuery,
    options: ApiOptions = {},
): Promise<ForecastResult> => {
    const url = buildUrl('forecast', { ...locationParams(query), lang: WEATHER_LANG[options.language ?? 'pt'] });
    const data = await fetchJson<ForecastApiResponse>(url, options);

    if (!Array.isArray(data?.list)) throw new ApiError('bad_response');

    return {
        hourly: buildHourlyForecast(data.list),
        daily: buildDailyForecast(data.list, data.city?.timezone ?? 0),
    };
};

/** Qualidade do ar; `null` quando a API não tem medição para o local. */
export const fetchAirQuality = async (
    lat: number,
    lon: number,
    options?: FetchJsonOptions,
): Promise<AirQualityData | null> => {
    const url = buildUrl('air', { lat: roundCoordinate(lat), lon: roundCoordinate(lon) });
    const data = await fetchJson<AirQualityAPIResponse>(url, options);

    const first = data?.list?.[0];
    if (!first) return null;
    return { aqi: first.main.aqi, components: first.components };
};

/**
 * Alertas oficiais do local (One Call 3.0). O proxy só consulta o serviço quando o recurso está
 * habilitado no servidor; sem ele (ou se falhar), devolve lista vazia — alertas são complementares.
 */
export const fetchAlerts = async (lat: number, lon: number, options: ApiOptions = {}): Promise<OfficialAlert[]> => {
    try {
        const data = await fetchJson<{ alerts?: unknown }>(
            buildUrl('alerts', {
                lat: roundCoordinate(lat),
                lon: roundCoordinate(lon),
                lang: WEATHER_LANG[options.language ?? 'pt'],
            }),
            options,
        );
        if (!Array.isArray(data?.alerts)) return [];
        return data.alerts
            .filter(
                (item): item is OfficialAlert =>
                    !!item &&
                    typeof item === 'object' &&
                    typeof (item as OfficialAlert).event === 'string' &&
                    typeof (item as OfficialAlert).start === 'number' &&
                    typeof (item as OfficialAlert).end === 'number',
            )
            .map((item) => ({
                sender: typeof item.sender === 'string' ? item.sender : '',
                event: item.event,
                start: item.start,
                end: item.end,
                description: typeof item.description === 'string' ? item.description : '',
            }))
            .slice(0, 5);
    } catch {
        return [];
    }
};
