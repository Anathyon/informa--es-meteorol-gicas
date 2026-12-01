import React from 'react';
import { BsDroplet } from 'react-icons/bs';
import type { HourlyForecastData } from '../types';
import { useI18n } from '../i18n/useI18n';
import { formatCityTime } from '../utils/time';
import WeatherIcon from './WeatherIcon';

interface HourlyForecastProps {
    data: HourlyForecastData[];
    /** Fuso da cidade (segundos em relação ao UTC): os horários exibidos são os dela. */
    timezone: number;
}

const HourlyForecast: React.FC<HourlyForecastProps> = ({ data, timezone }) => {
    const { t, locale, temp } = useI18n();

    return (
    <section className="panel hourly" aria-labelledby="hourly-title">
        <h2 id="hourly-title" className="panel__title">{t('hourly.title')}</h2>

        {data.length === 0 ? (
            <p className="panel__empty">{t('forecast.unavailable')}</p>
        ) : (
            <ol className="hourly__list">
                {data.map((item) => (
                    <li key={item.dt} className="hourly__item">
                        <time className="hourly__time" dateTime={new Date(item.dt * 1000).toISOString()}>
                            {formatCityTime(item.dt, timezone, locale)}
                        </time>
                        <WeatherIcon code={item.icon} label={item.description} size="2.25rem" />
                        <span className="hourly__temp">{temp(item.temp)}°</span>
                        <span className={`hourly__pop${item.pop >= 20 ? ' is-likely' : ''}`}>
                            {item.pop > 0 ? (
                                <>
                                    <BsDroplet aria-hidden="true" /> {item.pop}%
                                </>
                            ) : (
                                <span aria-hidden="true">&nbsp;</span>
                            )}
                            {item.pop > 0 && <span className="visually-hidden">{t('forecast.rainChance')}</span>}
                        </span>
                    </li>
                ))}
            </ol>
        )}
    </section>
    );
};

export default HourlyForecast;
