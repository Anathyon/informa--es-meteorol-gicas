import type { HourlyForecastData, WeatherData } from '../types';
import { deriveAlerts } from './alerts';

const weather = (overrides: Partial<WeatherData['wind']> = {}, feels = 25): WeatherData =>
    ({
        name: 'X',
        sys: {},
        main: { temp: 25, feels_like: feels, temp_min: 20, temp_max: 30, pressure: 1010, humidity: 50 },
        weather: [{ id: 800, main: 'Clear', description: 'céu limpo', icon: '01d' }],
        wind: { speed: 3, ...overrides },
        dt: 0,
        coord: { lat: 0, lon: 0 },
        timezone: 0,
    }) as WeatherData;

const slot = (over: Partial<HourlyForecastData> = {}): HourlyForecastData => ({
    dt: 0, temp: 25, feelsLike: 25, icon: '01d', description: '', pop: 0, ...over,
});

const ids = (list: ReturnType<typeof deriveAlerts>) => list.map((alert) => alert.id);

describe('deriveAlerts', () => {
    it('sem nada fora do comum, não há avisos', () => {
        expect(deriveAlerts(weather(), [slot(), slot()], { aqi: 2, components: {} })).toEqual([]);
    });

    it('chuva forte provável e tempestade', () => {
        const result = deriveAlerts(weather(), [slot({ pop: 85 }), slot({ icon: '11d' })], null);
        expect(ids(result)).toEqual(['storm', 'rain']);
        expect(result.find((a) => a.id === 'rain')?.values.value).toBe(85);
    });

    it('vento forte considera as rajadas (50 km/h ≈ 13,9 m/s)', () => {
        expect(ids(deriveAlerts(weather({ speed: 5, gust: 15 }), [], null))).toEqual(['wind']);
        expect(ids(deriveAlerts(weather({ speed: 5, gust: 12 }), [], null))).toEqual([]);
    });

    it('calor e frio intensos usam a sensação térmica, inclusive da previsão', () => {
        expect(ids(deriveAlerts(weather({}, 39), [], null))).toEqual(['heat']);
        expect(ids(deriveAlerts(weather(), [slot({ feelsLike: 40 })], null))).toEqual(['heat']);
        expect(ids(deriveAlerts(weather({}, -3), [], null))).toEqual(['cold']);
    });

    it('ar ruim (nível 4) é aviso; muito ruim (5) é perigo', () => {
        expect(deriveAlerts(weather(), [], { aqi: 4, components: {} })[0]).toMatchObject({ id: 'air', severity: 'warning' });
        expect(deriveAlerts(weather(), [], { aqi: 5, components: {} })[0]).toMatchObject({ id: 'air', severity: 'danger' });
    });
});
