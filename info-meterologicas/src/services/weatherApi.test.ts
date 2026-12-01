import {
    buildDailyForecast,
    buildHourlyForecast,
    fetchAlerts,
    fetchCurrentWeather,
    fetchForecastData,
    fetchPlaceName,
} from './weatherApi';
import type { ForecastItem } from '../types';

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

const slot = (dt: number, temp: number, min: number, max: number, icon: string, pop = 0): ForecastItem => ({
    dt,
    main: { temp, temp_min: min, temp_max: max },
    weather: [{ id: 800, main: 'x', description: `desc ${icon}`, icon }],
    pop,
});

// 2023-10-10 12:00Z, 15:00Z e 2023-10-11 12:00Z
const LIST: ForecastItem[] = [
    slot(1696939200, 20, 18, 22, '01d', 0.1),
    slot(1696950000, 25, 24, 26, '01d', 0.4),
    slot(1697025600, 22, 20, 23, '02d'),
];

beforeEach(() => mockFetch.mockReset());

describe('buildDailyForecast', () => {
    it('agrega mínima e máxima por dia', () => {
        const days = buildDailyForecast(LIST, 0);
        expect(days).toHaveLength(2);
        expect(days[0]).toMatchObject({ dateKey: '2023-10-10', minTemp: 18, maxTemp: 26, pop: 40 });
        expect(days[1]).toMatchObject({ dateKey: '2023-10-11', minTemp: 20, maxTemp: 23, pop: 0 });
    });

    it('separa os dias pelo fuso da CIDADE, não pelo do navegador', () => {
        // 22:00Z e 23:00Z de 10/10: em Tóquio (+9h) já é 11/10; em UTC ainda é 10/10.
        const late = [slot(1696975200, 20, 19, 21, '01n'), slot(1696978800, 19, 18, 20, '01n')];
        expect(buildDailyForecast(late, 0).map((d) => d.dateKey)).toEqual(['2023-10-10']);
        expect(buildDailyForecast(late, 9 * 3600).map((d) => d.dateKey)).toEqual(['2023-10-11']);
    });

    it('escolhe o ícone mais frequente, sempre na variante diurna', () => {
        const list = [slot(1696939200, 20, 20, 20, '10n'), slot(1696942800, 20, 20, 20, '10n'), slot(1696946400, 20, 20, 20, '01d')];
        expect(buildDailyForecast(list, 0)[0].icon).toBe('10d');
    });

    it('ignora itens sem condição climática', () => {
        const broken = { ...LIST[0], weather: [] } as ForecastItem;
        expect(buildDailyForecast([broken], 0)).toEqual([]);
    });
});

describe('buildHourlyForecast', () => {
    it('limita a 8 itens (24 h) e converte a chance de chuva em porcentagem', () => {
        const many = Array.from({ length: 12 }, (_, i) => slot(1696939200 + i * 10800, 20, 20, 20, '01d', 0.35));
        const hourly = buildHourlyForecast(many);
        expect(hourly).toHaveLength(8);
        expect(hourly[0]).toMatchObject({ pop: 35, temp: 20, description: 'desc 01d' });
    });
});

describe('chamadas à API', () => {
    it('chama o proxy (e não a OpenWeatherMap): nenhuma chave trafega pelo navegador', async () => {
        mockFetch.mockResolvedValue({ ok: true, status: 200, json: async () => ({ main: {}, weather: [{}], coord: { lat: 0, lon: 0 } }) });
        await fetchCurrentWeather({ city: 'Recife' });

        const raw = mockFetch.mock.calls[0][0] as string;
        const url = new URL(raw, 'http://localhost');
        expect(url.pathname).toBe('/api/proxy');
        expect(url.searchParams.get('service')).toBe('weather');
        expect(raw).not.toMatch(/appid|api\.openweathermap/i);
    });

    it('codifica o nome da cidade na URL (nada de concatenar texto do usuário)', async () => {
        mockFetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({ main: {}, weather: [{}], coord: { lat: 0, lon: 0 } }),
        });
        await fetchCurrentWeather({ city: 'São Paulo&service=image#x' });

        const url = new URL(mockFetch.mock.calls[0][0] as string, 'http://localhost');
        expect(url.searchParams.get('q')).toBe('São Paulo&service=image#x');
        // O texto digitado não consegue trocar o serviço chamado.
        expect(url.searchParams.getAll('service')).toEqual(['weather']);
    });

    it('arredonda as coordenadas enviadas (não manda a posição exata do usuário)', async () => {
        mockFetch.mockResolvedValue({ ok: true, status: 200, json: async () => ({ list: [] }) });
        await fetchForecastData({ lat: -3.7319123456, lon: -38.5267123456 });

        const url = new URL(mockFetch.mock.calls[0][0] as string, 'http://localhost');
        expect(url.searchParams.get('service')).toBe('forecast');
        expect(url.searchParams.get('lat')).toBe('-3.732');
        expect(url.searchParams.get('lon')).toBe('-38.527');
    });

    it('rejeita respostas fora do formato esperado', async () => {
        mockFetch.mockResolvedValue({ ok: true, status: 200, json: async () => ({ cod: 200 }) });
        await expect(fetchCurrentWeather({ city: 'X' })).rejects.toMatchObject({ kind: 'bad_response' });
    });

    it('usa o fuso da cidade informado pela previsão ao agrupar os dias', async () => {
        mockFetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({ list: [slot(1696975200, 20, 19, 21, '01n')], city: { timezone: 9 * 3600 } }),
        });
        const { daily, hourly } = await fetchForecastData({ city: 'Tokyo' });
        expect(daily[0].dateKey).toBe('2023-10-11');
        expect(hourly).toHaveLength(1);
    });
});

describe('fetchPlaceName', () => {
    it('devolve o município (e não a estação mais próxima)', async () => {
        mockFetch.mockResolvedValue({ ok: true, status: 200, json: async () => ({ name: 'Meruoca', state: 'Ceará' }) });
        await expect(fetchPlaceName(-3.5386, -40.4547)).resolves.toBe('Meruoca');

        const url = new URL(mockFetch.mock.calls[0][0] as string, 'http://localhost');
        expect(url.searchParams.get('service')).toBe('geocode');
    });

    it('retorna null se a chamada falhar ou vier vazia', async () => {
        mockFetch.mockRejectedValueOnce(new Error('rede'));
        await expect(fetchPlaceName(1, 2)).resolves.toBeNull();
        mockFetch.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({}) });
        await expect(fetchPlaceName(1, 2)).resolves.toBeNull();
    });
});

describe('idioma e alertas', () => {
    it('envia o idioma das descrições ao proxy (padrão: português)', async () => {
        mockFetch.mockResolvedValue({ ok: true, status: 200, json: async () => ({ main: {}, weather: [{}], coord: { lat: 0, lon: 0 } }) });
        await fetchCurrentWeather({ city: 'Recife' });
        await fetchCurrentWeather({ city: 'Recife' }, { language: 'en' });
        await fetchCurrentWeather({ city: 'Recife' }, { language: 'es' });

        const langs = mockFetch.mock.calls.map((call) => new URL(call[0] as string, 'http://localhost').searchParams.get('lang'));
        expect(langs).toEqual(['pt_br', 'en', 'es']);
    });

    it('fetchAlerts: valida o formato e limita a 5', async () => {
        const alerts = Array.from({ length: 8 }, (_, i) => ({ event: `E${i}`, start: 1, end: 2, sender: 'INMET', description: 'd' }));
        mockFetch.mockResolvedValue({ ok: true, status: 200, json: async () => ({ alerts: [{ lixo: true }, ...alerts] }) });
        const result = await fetchAlerts(-3.5, -40.4);
        expect(result).toHaveLength(5);
        expect(result[0]).toEqual({ sender: 'INMET', event: 'E0', start: 1, end: 2, description: 'd' });
    });

    it('fetchAlerts: qualquer falha vira lista vazia (alertas são complementares)', async () => {
        mockFetch.mockRejectedValue(new Error('rede'));
        await expect(fetchAlerts(1, 2)).resolves.toEqual([]);
        mockFetch.mockResolvedValue({ ok: true, status: 200, json: async () => ({}) });
        await expect(fetchAlerts(1, 2)).resolves.toEqual([]);
    });
});
