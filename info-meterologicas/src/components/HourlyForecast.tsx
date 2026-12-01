import React from 'react';
import { BsDroplet } from 'react-icons/bs';
import type { HourlyForecastData } from '../types';
import { formatCityTime } from '../utils/time';
import WeatherIcon from './WeatherIcon';

interface HourlyForecastProps {
    data: HourlyForecastData[];
    /** Fuso da cidade (segundos em relação ao UTC): os horários exibidos são os dela. */
    timezone: number;
}

const HourlyForecast: React.FC<HourlyForecastProps> = ({ data, timezone }) => (
    <section className="panel hourly" aria-labelledby="hourly-title">
        <h2 id="hourly-title" className="panel__title">Próximas horas</h2>

        {data.length === 0 ? (
            <p className="panel__empty">Previsão indisponível no momento.</p>
        ) : (
            <ol className="hourly__list">
                {data.map((item) => (
                    <li key={item.dt} className="hourly__item">
                        <time className="hourly__time" dateTime={new Date(item.dt * 1000).toISOString()}>
                            {formatCityTime(item.dt, timezone)}
                        </time>
                        <WeatherIcon code={item.icon} label={item.description} size="2.25rem" />
                        <span className="hourly__temp">{Math.round(item.temp)}°</span>
                        <span className={`hourly__pop${item.pop >= 20 ? ' is-likely' : ''}`}>
                            {item.pop > 0 ? (
                                <>
                                    <BsDroplet aria-hidden="true" /> {item.pop}%
                                </>
                            ) : (
                                <span aria-hidden="true">&nbsp;</span>
                            )}
                            {item.pop > 0 && <span className="visually-hidden"> de chance de chuva</span>}
                        </span>
                    </li>
                ))}
            </ol>
        )}
    </section>
);

export default HourlyForecast;
