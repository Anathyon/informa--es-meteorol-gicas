import type { AirQualityData, HourlyForecastData, WeatherData } from '../types';
import type { MessageKey } from '../i18n/translate';

export type AlertSeverity = 'warning' | 'danger';

export interface DerivedAlert {
    id: 'rain' | 'storm' | 'wind' | 'heat' | 'cold' | 'air';
    severity: AlertSeverity;
    messageKey: MessageKey;
    /** Valores interpolados na mensagem (já em unidades da API: °C e m/s). */
    values: { value?: number };
}

/** Limiares (da OpenWeatherMap em °C, m/s e %). */
const RAIN_POP = 70;
const WIND_MS = 13.9; // ~50 km/h
const HEAT_FEELS = 38;
const COLD_FEELS = 0;
const POOR_AIR = 4;

/**
 * Avisos práticos calculados a partir do que já temos (próximas 24 h, vento atual e ar).
 * Não substituem os alertas oficiais: são sugestões de bom senso, sem chamada extra à API.
 */
export function deriveAlerts(
    weather: WeatherData,
    hourly: HourlyForecastData[],
    air: AirQualityData | null,
): DerivedAlert[] {
    const alerts: DerivedAlert[] = [];

    if (hourly.some((slot) => slot.icon.startsWith('11'))) {
        alerts.push({ id: 'storm', severity: 'danger', messageKey: 'alerts.storm', values: {} });
    }

    const rainiest = Math.max(0, ...hourly.map((slot) => slot.pop));
    if (rainiest >= RAIN_POP) {
        alerts.push({ id: 'rain', severity: 'warning', messageKey: 'alerts.rain', values: { value: rainiest } });
    }

    const wind = Math.max(weather.wind.speed, weather.wind.gust ?? 0);
    if (wind >= WIND_MS) {
        alerts.push({ id: 'wind', severity: 'warning', messageKey: 'alerts.wind', values: { value: wind } });
    }

    const feels = [weather.main.feels_like, ...hourly.map((slot) => slot.feelsLike)];
    const hottest = Math.max(...feels);
    const coldest = Math.min(...feels);
    if (hottest >= HEAT_FEELS) {
        alerts.push({ id: 'heat', severity: 'danger', messageKey: 'alerts.heat', values: { value: hottest } });
    } else if (coldest <= COLD_FEELS) {
        alerts.push({ id: 'cold', severity: 'warning', messageKey: 'alerts.cold', values: { value: coldest } });
    }

    if (air && air.aqi >= POOR_AIR) {
        alerts.push({ id: 'air', severity: air.aqi >= 5 ? 'danger' : 'warning', messageKey: 'alerts.air', values: {} });
    }

    return alerts;
}
