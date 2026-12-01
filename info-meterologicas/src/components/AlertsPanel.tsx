import React, { useState } from 'react';
import { BsExclamationOctagonFill, BsExclamationTriangleFill, BsXLg } from 'react-icons/bs';
import { useI18n } from '../i18n/useI18n';
import type { AirQualityData, HourlyForecastData, OfficialAlert, WeatherData } from '../types';
import { deriveAlerts } from '../utils/alerts';
import { formatCityTime } from '../utils/time';

interface AlertsPanelProps {
    weather: WeatherData;
    hourly: HourlyForecastData[];
    air: AirQualityData | null;
    official: OfficialAlert[];
}

/** Alertas oficiais (quando habilitados) e avisos práticos calculados a partir da previsão. */
const AlertsPanel: React.FC<AlertsPanelProps> = ({ weather, hourly, air, official }) => {
    const { t, locale, speed, speedUnit, temp } = useI18n();
    // Dispensar vale só para o conjunto de alertas atual (um novo local reabre o painel).
    const [dismissedFor, setDismissedFor] = useState<string | null>(null);

    const derived = deriveAlerts(weather, hourly, air);
    const signature = `${weather.coord.lat},${weather.coord.lon}|${derived.map((a) => a.id).join()}|${official.map((a) => a.event).join()}`;
    if ((derived.length === 0 && official.length === 0) || dismissedFor === signature) return null;

    const valueFor = (id: string, value?: number): number | undefined => {
        if (value === undefined) return undefined;
        if (id === 'wind') return speed(value);
        if (id === 'heat' || id === 'cold') return temp(value);
        return Math.round(value);
    };

    return (
        <section className="alerts" aria-labelledby="alerts-title">
            <h2 id="alerts-title" className="visually-hidden">{t('alerts.title')}</h2>
            <ul className="alerts__list">
                {official.map((alert) => (
                    <li key={`${alert.event}-${alert.start}`} className="alerts__item alerts__item--danger" role="alert">
                        <BsExclamationOctagonFill aria-hidden="true" />
                        <div>
                            <strong>{alert.event}</strong>
                            <span className="alerts__meta">
                                {' '}· {alert.sender ? `${alert.sender} · ` : ''}
                                {t('alerts.until', { time: formatCityTime(alert.end, weather.timezone, locale) })}
                            </span>
                            {alert.description && <p>{alert.description.slice(0, 280)}</p>}
                        </div>
                    </li>
                ))}
                {derived.map((alert) => (
                    <li key={alert.id} className={`alerts__item alerts__item--${alert.severity}`}>
                        {alert.severity === 'danger' ? (
                            <BsExclamationOctagonFill aria-hidden="true" />
                        ) : (
                            <BsExclamationTriangleFill aria-hidden="true" />
                        )}
                        <p>
                            {t(alert.messageKey, { value: valueFor(alert.id, alert.values.value) ?? '', unit: speedUnit })}
                        </p>
                    </li>
                ))}
            </ul>
            <button type="button" className="icon-btn alerts__close" onClick={() => setDismissedFor(signature)} aria-label={t('alerts.dismiss')}>
                <BsXLg aria-hidden="true" />
            </button>
        </section>
    );
};

export default AlertsPanel;
