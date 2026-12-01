import type {
    AirQualityData,
    BackgroundImage,
    DailyForecastData,
    HourlyForecastData,
    LocationQuery,
    OfficialAlert,
    WeatherData,
} from '../types';
import type { Language } from '../i18n/translate';
import { ApiError } from './http';
import { fetchAirQuality, fetchAlerts, fetchCurrentWeather, fetchForecastData, fetchPlaceName } from './weatherApi';
import { fetchCityImage } from './imageApi';

export interface WeatherBundle {
    weather: WeatherData;
    hourly: HourlyForecastData[];
    daily: DailyForecastData[];
    airQuality: AirQualityData | null;
    alerts: OfficialAlert[];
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
    { signal, language = 'pt' }: { signal?: AbortSignal; language?: Language } = {},
): Promise<WeatherBundle> {
    const weather = await fetchCurrentWeather(query, { signal, language });
    // Por coordenadas (GPS/IP/mapa) o nome vem da estação mais próxima; troca pelo do município.
    if (!('city' in query)) {
        const municipality = await fetchPlaceName(query.lat, query.lon, { signal });
        if (municipality) weather.name = municipality;
    }
    const { lat, lon } = weather.coord;
    const place: LocationQuery = { lat, lon };

    const [forecast, airQuality, alerts, image] = await Promise.allSettled([
        fetchForecastData(place, { signal, language }),
        fetchAirQuality(lat, lon, { signal }),
        fetchAlerts(lat, lon, { signal, language }),
        fetchCityImage(weather.name, { signal }),
    ]);

    if (signal?.aborted) throw new ApiError('aborted');

    return {
        weather,
        hourly: forecast.status === 'fulfilled' ? forecast.value.hourly : [],
        daily: forecast.status === 'fulfilled' ? forecast.value.daily : [],
        airQuality: airQuality.status === 'fulfilled' ? airQuality.value : null,
        alerts: alerts.status === 'fulfilled' ? alerts.value : [],
        image: image.status === 'fulfilled' ? image.value : null,
        forecastAvailable: forecast.status === 'fulfilled',
    };
}
