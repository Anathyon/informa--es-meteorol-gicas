import React from 'react';
import { BsDroplet } from 'react-icons/bs';
import type { DailyForecastData } from '../types';
import { useI18n } from '../i18n/useI18n';
import { cityDateKey, formatCityWeekday } from '../utils/time';
import WeatherIcon from './WeatherIcon';

interface DailyForecastProps {
    data: DailyForecastData[];
    timezone: number;
    /** Instante atual do local (Unix, segundos), para identificar o dia de hoje. */
    now: number;
}

const DailyForecast: React.FC<DailyForecastProps> = ({ data, timezone, now }) => {
    const { t, locale, temp } = useI18n();
    const todayKey = cityDateKey(now, timezone);
    const lowest = Math.min(...data.map((day) => day.minTemp));
    const highest = Math.max(...data.map((day) => day.maxTemp));
    const span = Math.max(highest - lowest, 1);

    return (
        <section className="panel daily" aria-labelledby="daily-title">
            <h2 id="daily-title" className="panel__title">
                {data.length > 0 ? t('daily.title', { n: data.length }) : t('daily.titleEmpty')}
            </h2>

            {data.length === 0 ? (
                <p className="panel__empty">{t('forecast.unavailable')}</p>
            ) : (
                <ul className="daily__list">
                    {data.map((day) => {
                        const start = ((day.minTemp - lowest) / span) * 100;
                        const width = Math.max(((day.maxTemp - day.minTemp) / span) * 100, 8);
                        const label = day.dateKey === todayKey ? t('daily.today') : formatCityWeekday(day.dt, timezone, 'short', locale);

                        return (
                            <li key={day.dateKey} className="daily__row">
                                <span className="daily__day">{label}</span>
                                <WeatherIcon code={day.icon} label={day.description} size="2rem" />
                                <span className={`daily__pop${day.pop >= 20 ? ' is-likely' : ''}`}>
                                    {day.pop > 0 && (
                                        <>
                                            <BsDroplet aria-hidden="true" /> {day.pop}%
                                            <span className="visually-hidden">{t('forecast.rainChance')}</span>
                                        </>
                                    )}
                                </span>
                                <span className="daily__min" aria-label={t('daily.minAria', { value: temp(day.minTemp) })}>
                                    {temp(day.minTemp)}°
                                </span>
                                <span className="range" aria-hidden="true">
                                    <span
                                        className="range__fill"
                                        style={{ left: `${start}%`, width: `${Math.min(width, 100 - start)}%` }}
                                    />
                                </span>
                                <span className="daily__max" aria-label={t('daily.maxAria', { value: temp(day.maxTemp) })}>
                                    {temp(day.maxTemp)}°
                                </span>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
};

export default DailyForecast;
