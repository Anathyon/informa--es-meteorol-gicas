import React from 'react';
import ReactCountryFlag from 'react-country-flag';
import type { IconType } from 'react-icons';
import { BsClockHistory, BsGeoAlt, BsGeoAltFill, BsGlobe2 } from 'react-icons/bs';
import type { WeatherData } from '../types';
import type { WeatherSource } from '../services/locationResolver';
import type { TemperatureRange } from '../utils/weather';
import { useI18n } from '../i18n/useI18n';
import type { MessageKey } from '../i18n/translate';
import { capitalize } from '../utils/text';
import { formatCityLongDate } from '../utils/time';
import Clock from './Clock';
import WeatherIcon from './WeatherIcon';

interface CurrentWeatherProps {
    data: WeatherData;
    source: WeatherSource | null;
    range: TemperatureRange;
}

const SOURCE_CHIPS: Partial<Record<WeatherSource, { icon: IconType; label: MessageKey }>> = {
    gps: { icon: BsGeoAltFill, label: 'hero.source.gps' },
    ip: { icon: BsGeoAlt, label: 'hero.source.ip' },
    last: { icon: BsClockHistory, label: 'hero.source.last' },
    timezone: { icon: BsGlobe2, label: 'hero.source.reference' },
    default: { icon: BsGlobe2, label: 'hero.source.reference' },
};

const CurrentWeather: React.FC<CurrentWeatherProps> = ({ data, source, range }) => {
    const { t, locale, temp, tempUnit, units } = useI18n();
    const condition = data.weather[0];
    const chip = source ? SOURCE_CHIPS[source] : undefined;
    const place = data.name || t('hero.noName');

    return (
        <section className="panel hero" aria-labelledby="hero-title">
            <div className="hero__place">
                {chip && (
                    <span className="chip">
                        <chip.icon aria-hidden="true" /> {t(chip.label)}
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
                            aria-label={t('hero.flag', { country: data.sys.country })}
                        />
                    )}
                </h1>

                <p className="hero__date">{formatCityLongDate(data.dt, data.timezone, locale)}</p>
                <Clock timezone={data.timezone} />
            </div>

            <div className="hero__now">
                <WeatherIcon code={condition.icon} label={condition.description} className="hero__icon" size="clamp(5rem, 14vw, 7.5rem)" />
                <div className="hero__temp" aria-label={t(units === 'metric' ? 'hero.tempAria.metric' : 'hero.tempAria.imperial', { value: temp(data.main.temp) })}>
                    <span>{temp(data.main.temp)}</span>
                    <span className="hero__unit" aria-hidden="true">{tempUnit}</span>
                </div>
                <p className="hero__description">{capitalize(condition.description)}</p>
                <p className="hero__range">
                    {t('hero.summary', { feels: temp(data.main.feels_like), max: temp(range.max), min: temp(range.min) })}
                </p>
            </div>
        </section>
    );
};

export default CurrentWeather;
