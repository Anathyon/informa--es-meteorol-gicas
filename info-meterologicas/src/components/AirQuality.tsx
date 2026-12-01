import React from 'react';
import type { AirQualityData } from '../types';
import { AQI_COLORS, POLLUTANT_LABELS, POLLUTANT_ORDER, getAqiInfo, getPollutantLevel } from '../utils/aqi';

interface AirQualityProps {
    data: AirQualityData | null;
}

const formatValue = (value: number): string =>
    value.toLocaleString('pt-BR', { maximumFractionDigits: value >= 100 ? 0 : 1 });

const AirQuality: React.FC<AirQualityProps> = ({ data }) => {
    if (!data) {
        return (
            <section className="panel air" aria-labelledby="air-title">
                <h2 id="air-title" className="panel__title">Qualidade do ar</h2>
                <p className="panel__empty">Dados de qualidade do ar indisponíveis para este local.</p>
            </section>
        );
    }

    const info = getAqiInfo(data.aqi);
    const pollutants = POLLUTANT_ORDER.filter((key) => typeof data.components[key] === 'number');

    return (
        <section className="panel air" aria-labelledby="air-title">
            <h2 id="air-title" className="panel__title">Qualidade do ar</h2>

            <div className="air__summary">
                <div
                    className="air__badge"
                    style={{ '--aqi-color': info.color } as React.CSSProperties}
                    aria-label={`Índice ${info.level} de 5`}
                >
                    <span className="air__level">{info.level}</span>
                </div>
                <div>
                    <p className="air__label">{info.label}</p>
                    <p className="air__advice">{info.advice}</p>
                </div>
            </div>

            <div className="aqi-scale" role="img" aria-label={`Escala de qualidade do ar: nível ${info.level} de 5 (${info.label})`}>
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
