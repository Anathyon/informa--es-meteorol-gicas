import type { DailyForecastData, WeatherData } from '../types';
import { cityDateKey } from './time';

export interface TemperatureRange {
    min: number;
    max: number;
}

/**
 * Mínima e máxima de hoje.
 *
 * A OpenWeatherMap só informa, no clima atual, a faixa observada naquele instante
 * (quase sempre igual à temperatura). Combinamos com a previsão do restante do dia
 * para obter uma faixa mais fiel, sem nunca deixar a temperatura atual fora dela.
 */
export const getTodayRange = (weather: WeatherData, daily: DailyForecastData[]): TemperatureRange => {
    const todayKey = cityDateKey(weather.dt, weather.timezone);
    const today = daily.find((day) => day.dateKey === todayKey);

    return {
        min: Math.min(weather.main.temp, weather.main.temp_min, today?.minTemp ?? Infinity),
        max: Math.max(weather.main.temp, weather.main.temp_max, today?.maxTemp ?? -Infinity),
    };
};
