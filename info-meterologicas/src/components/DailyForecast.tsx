import React from 'react';
import { BsDroplet } from 'react-icons/bs';
import type { DailyForecastData } from '../types';
import { cityDateKey, formatCityWeekday } from '../utils/time';
import WeatherIcon from './WeatherIcon';

interface DailyForecastProps {
    data: DailyForecastData[];
    timezone: number;
    /** Instante atual do local (Unix, segundos), para identificar o dia de hoje. */
    now: number;
}

const DailyForecast: React.FC<DailyForecastProps> = ({ data, timezone, now }) => {
    const todayKey = cityDateKey(now, timezone);
    const lowest = Math.min(...data.map((day) => day.minTemp));
    const highest = Math.max(...data.map((day) => day.maxTemp));
    const span = Math.max(highest - lowest, 1);

    return (
        <section className="panel daily" aria-labelledby="daily-title">
            <h2 id="daily-title" className="panel__title">
                {data.length > 0 ? `Previsão para ${data.length} dias` : 'Previsão por dia'}
            </h2>

            {data.length === 0 ? (
                <p className="panel__empty">Previsão indisponível no momento.</p>
            ) : (
                <ul className="daily__list">
                    {data.map((day) => {
                        const start = ((day.minTemp - lowest) / span) * 100;
                        const width = Math.max(((day.maxTemp - day.minTemp) / span) * 100, 8);
                        const label = day.dateKey === todayKey ? 'Hoje' : formatCityWeekday(day.dt, timezone);

                        return (
                            <li key={day.dateKey} className="daily__row">
                                <span className="daily__day">{label}</span>
                                <WeatherIcon code={day.icon} label={day.description} size="2rem" />
                                <span className={`daily__pop${day.pop >= 20 ? ' is-likely' : ''}`}>
                                    {day.pop > 0 && (
                                        <>
                                            <BsDroplet aria-hidden="true" /> {day.pop}%
                                            <span className="visually-hidden"> de chance de chuva</span>
                                        </>
                                    )}
                                </span>
                                <span className="daily__min" aria-label={`Mínima de ${Math.round(day.minTemp)} graus`}>
                                    {Math.round(day.minTemp)}°
                                </span>
                                <span className="range" aria-hidden="true">
                                    <span
                                        className="range__fill"
                                        style={{ left: `${start}%`, width: `${Math.min(width, 100 - start)}%` }}
                                    />
                                </span>
                                <span className="daily__max" aria-label={`Máxima de ${Math.round(day.maxTemp)} graus`}>
                                    {Math.round(day.maxTemp)}°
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
