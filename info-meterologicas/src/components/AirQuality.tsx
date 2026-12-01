import React from 'react';
import { useI18n } from '../i18n/useI18n';
import type { MessageKey } from '../i18n/translate';
import type { AirQualityData } from '../types';
import { AQI_COLORS, POLLUTANT_LABELS, POLLUTANT_ORDER, getAqiInfo, getPollutantLevel } from '../utils/aqi';

interface AirQualityProps {
    data: AirQualityData | null;
}

const AirQuality: React.FC<AirQualityProps> = ({ data }) => {
    const { t, locale } = useI18n();
    const formatValue = (value: number): string =>
        value.toLocaleString(locale, { maximumFractionDigits: value >= 100 ? 0 : 1 });

    if (!data) {
        return (
            <section className="panel air" aria-labelledby="air-title">
                <h2 id="air-title" className="panel__title">{t('air.title')}</h2>
                <p className="panel__empty">{t('air.unavailable')}</p>
            </section>
        );
    }

    const info = getAqiInfo(data.aqi);
    const label = t(`air.label.${info.level}` as MessageKey);
    const pollutants = POLLUTANT_ORDER.filter((key) => typeof data.components[key] === 'number');

    return (
        <section className="panel air" aria-labelledby="air-title">
            <h2 id="air-title" className="panel__title">{t('air.title')}</h2>

            <div className="air__summary">
                <div
                    className="air__badge"
                    style={{ '--aqi-color': info.color } as React.CSSProperties}
                    aria-label={t('air.indexAria', { level: info.level })}
                >
                    <span className="air__level">{info.level}</span>
                </div>
                <div>
                    <p className="air__label">{label}</p>
                    <p className="air__advice">{t(`air.advice.${info.level}` as MessageKey)}</p>
                </div>
            </div>

            <div className="aqi-scale" role="img" aria-label={t('air.scaleAria', { level: info.level, label })}>
                {AQI_COLORS.map((color, index) => (
                    <span
                        key={color}
                        className={`aqi-scale__step${index + 1 === info.level ? ' is-active' : ''}`}
                        style={{ background: color }}
                    />
                ))}
            </div>

            {pollutants.length > 0 && (
                <dl className="air__pollutants">
                    {pollutants.map((key) => {
                        const value = data.components[key] as number;
                        const level = getPollutantLevel(key, value);
                        return (
                            <div key={key} className="pollutant">
                                <dt className="pollutant__name">
                                    {level && (
                                        <span
                                            className="pollutant__dot"
                                            style={{ background: AQI_COLORS[level - 1] }}
                                            aria-hidden="true"
                                        />
                                    )}
                                    {POLLUTANT_LABELS[key]}
                                </dt>
                                <dd className="pollutant__value">
                                    {formatValue(value)} <small>µg/m³</small>
                                </dd>
                            </div>
                        );
                    })}
                </dl>
            )}
        </section>
    );
};

export default AirQuality;
