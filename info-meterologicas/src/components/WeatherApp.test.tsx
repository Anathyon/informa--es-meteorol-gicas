import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import WeatherApp from './WeatherApp';
import { useWeatherStore } from '../store/weatherStore';
import * as weatherService from '../services/weatherService';
import * as resolver from '../services/locationResolver';
import { ApiError } from '../services/http';
import type { WeatherBundle } from '../services/weatherService';

// Gráfico e mapa dependem de canvas/Leaflet, que o jsdom não suporta.
jest.mock('./TemperatureChart', () => ({ __esModule: true, default: () => <div data-testid="chart" /> }));
jest.mock('./InteractiveMap', () => ({ __esModule: true, default: () => <div data-testid="map" /> }));
jest.mock('../services/weatherService', () => ({ fetchWeatherBundle: jest.fn() }));
jest.mock('../services/locationResolver', () => ({ resolveUserLocation: jest.fn() }));

const fetchBundle = weatherService.fetchWeatherBundle as jest.Mock;
const resolveLocation = resolver.resolveUserLocation as jest.Mock;

const bundle = (name: string): WeatherBundle => ({
    weather: {
        name,
        sys: { country: 'BR', sunrise: 1700000000, sunset: 1700043200 },
        main: { temp: 28.4, feels_like: 31, temp_min: 26, temp_max: 30, pressure: 1011, humidity: 64 },
        weather: [{ id: 800, main: 'Clear', description: 'céu limpo', icon: '01d' }],
        wind: { speed: 5, deg: 90 },
        visibility: 10000,
        dt: 1700020000,
        coord: { lat: -8.05, lon: -34.9 },
        timezone: -10800,
    },
    hourly: [{ dt: 1700023600, temp: 27, feelsLike: 29, icon: '01d', description: 'céu limpo', pop: 30 }],
    daily: [{ dt: 1700023600, dateKey: '2023-11-15', minTemp: 24, maxTemp: 31, icon: '01d', description: 'céu limpo', pop: 30 }],
    airQuality: { aqi: 1, components: { pm2_5: 10, pm10: 20, o3: 30, co: 400 } },
    image: null,
    alerts: [],
    forecastAvailable: true,
});

const initialState = useWeatherStore.getState();

beforeEach(() => {
    jest.resetAllMocks();
    localStorage.clear();
    useWeatherStore.setState(initialState, true);
    resolveLocation.mockResolvedValue({ query: { lat: -8.05, lon: -34.9 }, source: 'gps' });
});

describe('WeatherApp', () => {
    it('localiza o usuário ao abrir e mostra o clima do local', async () => {
        fetchBundle.mockResolvedValue(bundle('Recife'));
        render(<WeatherApp />);

        expect(await screen.findByRole('heading', { level: 1, name: /Recife, BR/ })).toBeInTheDocument();
        expect(screen.getByText('Sua localização')).toBeInTheDocument();
        expect(screen.getByText('Céu limpo')).toBeInTheDocument();
        expect(screen.getByText('Boa')).toBeInTheDocument(); // qualidade do ar nível 1
        expect(resolveLocation).toHaveBeenCalledWith(expect.objectContaining({ interactive: false }));
    });

    it('pesquisa uma cidade digitada', async () => {
        fetchBundle.mockResolvedValueOnce(bundle('Recife')).mockResolvedValueOnce(bundle('Natal'));
        render(<WeatherApp />);
        await screen.findByRole('heading', { level: 1, name: /Recife/ });

        fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Natal' } });
        fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));

        expect(await screen.findByRole('heading', { level: 1, name: /Natal/ })).toBeInTheDocument();
        expect(fetchBundle).toHaveBeenLastCalledWith({ city: 'Natal' }, expect.anything());
    });

    it('valida a busca vazia sem chamar a API', async () => {
        fetchBundle.mockResolvedValue(bundle('Recife'));
        render(<WeatherApp />);
        await screen.findByRole('heading', { level: 1 });
        fetchBundle.mockClear();

        fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
        expect(await screen.findByRole('alert')).toHaveTextContent(/Digite o nome/);
        expect(fetchBundle).not.toHaveBeenCalled();
    });

    it('mostra a tela de erro com opção de tentar de novo quando não há dados', async () => {
        fetchBundle.mockRejectedValue(new ApiError('network'));
        render(<WeatherApp />);

        expect(await screen.findByText('Não foi possível carregar o clima')).toBeInTheDocument();
        expect(screen.getByText(/Sem conexão/)).toBeInTheDocument();

        fetchBundle.mockResolvedValue(bundle('Recife'));
        fireEvent.click(screen.getByRole('button', { name: /Tentar novamente/ }));
        expect(await screen.findByRole('heading', { level: 1, name: /Recife/ })).toBeInTheDocument();
    });

    it('avisa e oferece nova tentativa quando só há uma localização de referência', async () => {
        resolveLocation.mockResolvedValue({ query: { city: 'São Paulo' }, source: 'default', reason: 'denied' });
        fetchBundle.mockResolvedValue(bundle('São Paulo'));
        render(<WeatherApp />);

        const notice = await screen.findByText(/Mostrando São Paulo/);
        expect(notice).toBeInTheDocument();
        expect(screen.getByText('Local de referência')).toBeInTheDocument();

        resolveLocation.mockResolvedValue({ query: { lat: 1, lon: 2 }, source: 'gps' });
        fetchBundle.mockResolvedValue(bundle('Recife'));
        await act(async () => { fireEvent.click(screen.getAllByRole('button', { name: 'Usar minha localização' })[0]); });

        await waitFor(() => expect(screen.queryByText(/Mostrando São Paulo/)).not.toBeInTheDocument());
        expect(await screen.findByRole('heading', { level: 1, name: /Recife/ })).toBeInTheDocument();
    });

    it('mostra aviso (e mantém os dados) quando está offline', async () => {
        fetchBundle.mockResolvedValue(bundle('Recife'));
        render(<WeatherApp />);
        await screen.findByRole('heading', { level: 1 });

        Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
        act(() => { window.dispatchEvent(new Event('offline')); });
        expect(await screen.findByText(/sem internet/)).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 1, name: /Recife/ })).toBeInTheDocument();
        Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    });
});
