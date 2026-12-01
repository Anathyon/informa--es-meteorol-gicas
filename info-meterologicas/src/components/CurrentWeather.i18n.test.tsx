import { render, screen } from '@testing-library/react';
import CurrentWeather from './CurrentWeather';
import { useWeatherStore } from '../store/weatherStore';
import type { WeatherData } from '../types';

const data = {
    name: 'Austin',
    sys: { country: 'US' },
    main: { temp: 20, feels_like: 18, temp_min: 15, temp_max: 25, pressure: 1010, humidity: 50 },
    weather: [{ id: 800, main: 'Clear', description: 'clear sky', icon: '01d' }],
    wind: { speed: 3 },
    dt: 1700000000,
    coord: { lat: 30, lon: -97 },
    timezone: -21600,
} as WeatherData;

const initialState = useWeatherStore.getState();
afterEach(() => useWeatherStore.setState(initialState, true));

describe('CurrentWeather: idioma e unidades', () => {
    it('em português e °C (padrão)', () => {
        render(<CurrentWeather data={data} source="gps" range={{ min: 15, max: 25 }} />);
        expect(screen.getByText('Sua localização')).toBeInTheDocument();
        expect(screen.getByText('°C')).toBeInTheDocument();
        expect(screen.getByText('Sensação 18° · Máx 25° · Mín 15°')).toBeInTheDocument();
    });

    it('em inglês e °F: converte as temperaturas e traduz os textos', () => {
        useWeatherStore.setState({ language: 'en', units: 'imperial' });
        render(<CurrentWeather data={data} source="gps" range={{ min: 15, max: 25 }} />);

        expect(screen.getByText('Your location')).toBeInTheDocument();
        expect(screen.getByText('68')).toBeInTheDocument(); // 20 °C
        expect(screen.getByText('°F')).toBeInTheDocument();
        expect(screen.getByText('Feels like 64° · High 77° · Low 59°')).toBeInTheDocument();
        expect(screen.getByLabelText('68 degrees Fahrenheit')).toBeInTheDocument();
    });
});
