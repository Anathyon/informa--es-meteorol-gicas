import React from 'react';
import ReactCountryFlag from 'react-country-flag';
import type { IconType } from 'react-icons';
import { BsClockHistory, BsGeoAlt, BsGeoAltFill, BsGlobe2 } from 'react-icons/bs';
import type { WeatherData } from '../types';
import type { WeatherSource } from '../services/locationResolver';
import type { TemperatureRange } from '../utils/weather';
import { capitalize } from '../utils/text';
import { formatCityLongDate } from '../utils/time';
import Clock from './Clock';
import WeatherIcon from './WeatherIcon';

interface CurrentWeatherProps {
    data: WeatherData;
    source: WeatherSource | null;
    range: TemperatureRange;
}

const SOURCE_CHIPS: Partial<Record<WeatherSource, { icon: IconType; label: string }>> = {
    gps: { icon: BsGeoAltFill, label: 'Sua localização' },
    ip: { icon: BsGeoAlt, label: 'Localização aproximada' },
    last: { icon: BsClockHistory, label: 'Última localização conhecida' },
    timezone: { icon: BsGlobe2, label: 'Local de referência' },
    default: { icon: BsGlobe2, label: 'Local de referência' },
};

const CurrentWeather: React.FC<CurrentWeatherProps> = ({ data, source, range }) => {
    const condition = data.weather[0];
    const chip = source ? SOURCE_CHIPS[source] : undefined;
    const place = data.name || 'Local sem nome';

    return (
        <section className="panel hero" aria-labelledby="hero-title">
            <div className="hero__place">
                {chip && (
                    <span className="chip">
                        <chip.icon aria-hidden="true" /> {chip.label}
                    </span>
                )}

                <h1 id="hero-title" className="hero__title">
                    <span>{place}{data.sys.country ? `, ${data.sys.country}` : ''}</span>
                    {data.sys.country && (
                        <ReactCountryFlag
                            countryCode={data.sys.country}
                            svg
                            className="hero__flag"
                            title={data.sys.country}
                            aria-label={`Bandeira (${data.sys.country})`}
                        />
                    )}
                </h1>

                <p className="hero__date">{formatCityLongDate(data.dt, data.timezone)}</p>
                <Clock timezone={data.timezone} />
            </div>

            <div className="hero__now">
                <WeatherIcon code={condition.icon} label={condition.description} className="hero__icon" size="clamp(5rem, 14vw, 7.5rem)" />
                <div className="hero__temp" aria-label={`${Math.round(data.main.temp)} graus Celsius`}>
                    <span>{Math.round(data.main.temp)}</span>
                    <span className="hero__unit" aria-hidden="true">°C</span>
                </div>
                <p className="hero__description">{capitalize(condition.description)}</p>
                <p className="hero__range">
                    Sensação {Math.round(data.main.feels_like)}° · Máx {Math.round(range.max)}° · Mín {Math.round(range.min)}°
                </p>
            </div>
        </section>
    );
};

export default CurrentWeather;
