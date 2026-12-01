import type {
    AirQualityData,
    BackgroundImage,
    DailyForecastData,
    HourlyForecastData,
    LocationQuery,
    WeatherData,
} from '../types';
import { ApiError } from './http';
import { fetchAirQuality, fetchCurrentWeather, fetchForecastData, fetchPlaceName } from './weatherApi';
import { fetchCityImage } from './imageApi';

export interface WeatherBundle {
    weather: WeatherData;
    hourly: HourlyForecastData[];
    daily: DailyForecastData[];
    airQuality: AirQualityData | null;
    image: BackgroundImage | null;
    /** `false` quando a previsão falhou, mas o clima atual foi obtido. */
    forecastAvailable: boolean;
}

/**
 * Reúne tudo o que a tela principal precisa.
 *
 * O clima atual é obrigatório: se falhar, a busca inteira falha com o erro específico
 * (cidade não encontrada, chave inválida, sem rede…). Previsão, qualidade do ar e foto
 * são complementares e buscadas em paralelo — se alguma falhar, o restante continua válido.
 */
export async function fetchWeatherBundle(
    query: LocationQuery,
    { signal }: { signal?: AbortSignal } = {},
): Promise<WeatherBundle> {
    const weather = await fetchCurrentWeather(query, { signal });
    // Por coordenadas (GPS/IP/mapa) o nome vem da estação mais próxima; troca pelo do município.
    if (!('city' in query)) {
        const municipality = await fetchPlaceName(query.lat, query.lon, { signal });
        if (municipality) weather.name = municipality;
    }
    const { lat, lon } = weather.coord;
    const place: LocationQuery = { lat, lon };

    const [forecast, airQuality, image] = await Promise.allSettled([
        fetchForecastData(place, { signal }),
        fetchAirQuality(lat, lon, { signal }),
        fetchCityImage(weather.name, { signal }),
    ]);

    if (signal?.aborted) throw new ApiError('aborted');

    return {
        weather,
        hourly: forecast.status === 'fulfilled' ? forecast.value.hourly : [],
        daily: forecast.status === 'fulfilled' ? forecast.value.daily : [],
        airQuality: airQuality.status === 'fulfilled' ? airQuality.value : null,
        image: image.status === 'fulfilled' ? image.value : null,
        forecastAvailable: forecast.status === 'fulfilled',
    };
}
