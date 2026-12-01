import { useWeatherStore } from './weatherStore';
import { ApiError } from '../services/http';
import { LocationError } from '../services/geolocation';
import * as weatherService from '../services/weatherService';
import * as resolver from '../services/locationResolver';
import type { WeatherData } from '../types';
import type { WeatherBundle } from '../services/weatherService';

jest.mock('../services/weatherService', () => ({ fetchWeatherBundle: jest.fn() }));
jest.mock('../services/locationResolver', () => ({ resolveUserLocation: jest.fn() }));

const fetchBundle = weatherService.fetchWeatherBundle as jest.Mock;
const resolveLocation = resolver.resolveUserLocation as jest.Mock;

const weather = (name: string, lat = -8.05, lon = -34.9): WeatherData => ({
    name,
    sys: { country: 'BR', sunrise: 1, sunset: 2 },
    main: { temp: 28, feels_like: 30, temp_min: 26, temp_max: 29, pressure: 1010, humidity: 70 },
    weather: [{ id: 800, main: 'Clear', description: 'céu limpo', icon: '01d' }],
    wind: { speed: 4 },
    dt: 1700000000,
    coord: { lat, lon },
    timezone: -10800,
});

const bundle = (name: string, lat?: number, lon?: number): WeatherBundle => ({
    weather: weather(name, lat, lon),
    hourly: [],
    daily: [],
    airQuality: null,
    image: null,
    alerts: [],
    forecastAvailable: true,
});

const initialState = useWeatherStore.getState();

beforeEach(() => {
    jest.resetAllMocks();
    localStorage.clear();
    useWeatherStore.setState(initialState, true);
});

describe('fetchWeatherData', () => {
    it('grava os dados, marca a origem e adiciona ao histórico com coordenadas', async () => {
        fetchBundle.mockResolvedValue(bundle('Recife'));
        const ok = await useWeatherStore.getState().fetchWeatherData({ city: 'Recife' });

        const state = useWeatherStore.getState();
        expect(ok).toBe(true);
        expect(state.weatherData?.name).toBe('Recife');
        expect(state.source).toBe('search');
        expect(state.loading).toBe(false);
        expect(state.searchHistory[0]).toEqual({ name: 'Recife', country: 'BR', lat: -8.05, lon: -34.9 });
    });

    it('em caso de erro guarda a mensagem e NÃO rejeita (antes gerava rejeição não tratada)', async () => {
        fetchBundle.mockRejectedValue(new ApiError('not_found'));
        await expect(useWeatherStore.getState().fetchWeatherData({ city: 'Xyz' })).resolves.toBe(false);
        expect(useWeatherStore.getState().error).toMatch(/Local não encontrado/);
        expect(useWeatherStore.getState().loading).toBe(false);
    });

    it('mensagens internas nunca vazam para a interface', async () => {
        fetchBundle.mockRejectedValue(new Error('TypeError em /src/secreto.ts'));
        await useWeatherStore.getState().fetchWeatherData({ city: 'X' });
        expect(useWeatherStore.getState().error).not.toMatch(/secreto/);
    });

    it('a busca mais nova vence, mesmo que a antiga responda por último', async () => {
        let resolveSlow: (value: WeatherBundle) => void = () => undefined;
        const signals: AbortSignal[] = [];
        fetchBundle.mockImplementationOnce((_q: unknown, { signal }: { signal: AbortSignal }) => {
            signals.push(signal);
            return new Promise<WeatherBundle>((resolve) => { resolveSlow = resolve; });
        });
        fetchBundle.mockResolvedValueOnce(bundle('Natal'));

        const slow = useWeatherStore.getState().fetchWeatherData({ city: 'Recife' });
        const fast = useWeatherStore.getState().fetchWeatherData({ city: 'Natal' });
        await fast;
        resolveSlow(bundle('Recife'));
        await slow;

        expect(signals[0].aborted).toBe(true);
        expect(useWeatherStore.getState().weatherData?.name).toBe('Natal');
    });

    it('cidades de reserva (fuso/padrão) não entram no histórico', async () => {
        fetchBundle.mockResolvedValue(bundle('São Paulo'));
        await useWeatherStore.getState().fetchWeatherData({ city: 'São Paulo' }, { source: 'default' });
        expect(useWeatherStore.getState().searchHistory).toEqual([]);
    });

    it('guarda a última posição (arredondada) só quando veio do GPS', async () => {
        fetchBundle.mockResolvedValue(bundle('Fortaleza', -3.7319, -38.5267));
        await useWeatherStore.getState().fetchWeatherData({ lat: -3.7319, lon: -38.5267 }, { source: 'gps' });
        expect(useWeatherStore.getState().lastLocation).toEqual({ lat: -3.73, lon: -38.53 });
    });
});

describe('searchCity', () => {
    it('valida antes de buscar e devolve a mensagem', async () => {
        const result = await useWeatherStore.getState().searchCity('   ');
        expect(result.ok).toBe(false);
        expect(result.message).toMatch(/Digite/);
        expect(fetchBundle).not.toHaveBeenCalled();
    });

    it('envia o texto já normalizado', async () => {
        fetchBundle.mockResolvedValue(bundle('São Paulo'));
        await useWeatherStore.getState().searchCity('  São   Paulo ');
        expect(fetchBundle.mock.calls[0][0]).toEqual({ city: 'São Paulo' });
    });
});

describe('histórico', () => {
    it('mais recente primeiro, sem duplicatas e limitado', () => {
        const { addToHistory } = useWeatherStore.getState();
        for (let i = 0; i < 20; i += 1) addToHistory({ name: `Cidade ${i}` });
        addToHistory({ name: 'cidade 19' });

        const history = useWeatherStore.getState().searchHistory;
        expect(history).toHaveLength(15);
        expect(history[0].name).toBe('cidade 19');
        expect(history.filter((e) => e.name.toLowerCase() === 'cidade 19')).toHaveLength(1);
    });

    it('reabrir uma entrada com coordenadas busca pelas coordenadas (evita cidades homônimas)', async () => {
        fetchBundle.mockResolvedValue(bundle('Valença'));
        await useWeatherStore.getState().openHistoryEntry({ name: 'Valença', lat: -13.37, lon: -39.07 });
        expect(fetchBundle.mock.calls[0][0]).toEqual({ lat: -13.37, lon: -39.07 });
    });
});

describe('locateUser', () => {
    it('carrega o clima do local resolvido e limpa o aviso quando veio do GPS', async () => {
        resolveLocation.mockResolvedValue({ query: { lat: 1, lon: 2 }, source: 'gps' });
        fetchBundle.mockResolvedValue(bundle('Fortaleza'));
        await useWeatherStore.getState().locateUser();

        const state = useWeatherStore.getState();
        expect(state.source).toBe('gps');
        expect(state.locationNotice).toBeNull();
        expect(state.locating).toBe(false);
    });

    it('mostra aviso com ação quando o local é só uma referência (permissão negada)', async () => {
        resolveLocation.mockResolvedValue({ query: { city: 'São Paulo' }, source: 'default', reason: 'denied' });
        fetchBundle.mockResolvedValue(bundle('São Paulo'));
        await useWeatherStore.getState().locateUser();

        const notice = useWeatherStore.getState().locationNotice;
        expect(notice?.tone).toBe('warning');
        expect(notice?.message).toMatch(/São Paulo/);
        expect(notice?.action?.type).toBe('retry-location');
    });

    it('se a cidade deduzida do fuso não existir na API, cai para a cidade padrão', async () => {
        resolveLocation.mockResolvedValue({ query: { city: 'Lugarnenhum' }, source: 'timezone', reason: 'unavailable' });
        fetchBundle.mockRejectedValueOnce(new ApiError('not_found')).mockResolvedValueOnce(bundle('São Paulo'));
        await useWeatherStore.getState().locateUser();

        expect(useWeatherStore.getState().source).toBe('default');
        expect(useWeatherStore.getState().error).toBeNull();
    });

    it('no clique manual, falha de localização vira aviso e mantém o que estava na tela', async () => {
        fetchBundle.mockResolvedValue(bundle('Recife'));
        await useWeatherStore.getState().searchCity('Recife');

        resolveLocation.mockRejectedValue(new LocationError('denied'));
        await useWeatherStore.getState().locateUser({ interactive: true });

        const state = useWeatherStore.getState();
        expect(state.weatherData?.name).toBe('Recife');
        expect(state.locationNotice?.message).toMatch(/bloqueada/);
        expect(state.error).toBeNull();
    });

    it('uma busca do usuário descarta a localização automática que ainda estava pendente', async () => {
        let finishLocation: (value: unknown) => void = () => undefined;
        resolveLocation.mockImplementation(() => new Promise((resolve) => { finishLocation = resolve; }));
        fetchBundle.mockResolvedValue(bundle('Natal'));

        const locating = useWeatherStore.getState().locateUser();
        await useWeatherStore.getState().searchCity('Natal');
        finishLocation({ query: { lat: 1, lon: 2 }, source: 'gps' });
        await locating;

        expect(useWeatherStore.getState().weatherData?.name).toBe('Natal');
        expect(useWeatherStore.getState().source).toBe('search');
        expect(fetchBundle).toHaveBeenCalledTimes(1);
    });
});

describe('persistência', () => {
    it('migra o histórico antigo (lista de textos, mais antigo primeiro)', async () => {
        localStorage.setItem(
            'weather-app-storage',
            JSON.stringify({ state: { theme: 'noite', searchHistory: ['Antiga', 'Recente'], isAutoUpdateEnabled: false }, version: 1 }),
        );
        await useWeatherStore.persist.rehydrate();

        const state = useWeatherStore.getState();
        expect(state.theme).toBe('noite');
        expect(state.isAutoUpdateEnabled).toBe(false);
        expect(state.searchHistory.map((e) => e.name)).toEqual(['Recente', 'Antiga']);
    });

    it('ignora dados corrompidos em vez de quebrar a aplicação', async () => {
        localStorage.setItem(
            'weather-app-storage',
            JSON.stringify({ state: { theme: 'xyz', searchHistory: 42, weatherData: { name: 1 }, lastLocation: 'x' }, version: 2 }),
        );
        await useWeatherStore.persist.rehydrate();

        const state = useWeatherStore.getState();
        expect(state.theme).toBe('automatico');
        expect(state.searchHistory).toEqual([]);
        expect(state.weatherData).toBeNull();
        expect(state.lastLocation).toBeNull();
    });
});

describe('idioma e unidades', () => {
    it('trocar o idioma busca o clima de novo no idioma escolhido', async () => {
        fetchBundle.mockResolvedValue(bundle('Recife'));
        await useWeatherStore.getState().fetchWeatherData({ city: 'Recife' });
        fetchBundle.mockClear();

        useWeatherStore.getState().setLanguage('en');
        await Promise.resolve();

        expect(useWeatherStore.getState().language).toBe('en');
        expect(fetchBundle).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ language: 'en' }));
    });

    it('as mensagens de erro e de validação seguem o idioma', async () => {
        useWeatherStore.getState().setLanguage('en');
        expect((await useWeatherStore.getState().searchCity('')).message).toBe('Type the name of a city or place.');

        fetchBundle.mockRejectedValue(new ApiError('not_found'));
        await useWeatherStore.getState().fetchWeatherData({ city: 'Xyz' });
        expect(useWeatherStore.getState().error).toBe('Place not found. Check the name and try again.');
    });

    it('unidades e idioma são salvos, e valores inválidos do localStorage são ignorados', () => {
        useWeatherStore.getState().setUnits('imperial');
        expect(JSON.parse(localStorage.getItem('weather-app-storage') as string).state).toMatchObject({ units: 'imperial', language: 'pt' });

        const merge = useWeatherStore.persist.getOptions().merge as (p: unknown, c: unknown) => { language: string; units: string };
        const result = merge({ language: 'klingon', units: 'furlongs' }, { language: 'pt', units: 'metric' });
        expect(result).toMatchObject({ language: 'pt', units: 'metric' });
    });
});
