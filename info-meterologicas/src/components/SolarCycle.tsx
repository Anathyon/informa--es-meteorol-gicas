import React, { useId } from 'react';
import { BsSunriseFill, BsSunsetFill } from 'react-icons/bs';
import { useNow } from '../hooks/useNow';
import { useI18n } from '../i18n/useI18n';
import { formatCityTime, formatDuration } from '../utils/time';

interface SolarCycleProps {
    /** Nascer e pôr do sol (Unix, segundos). */
    sunrise?: number;
    sunset?: number;
    /** Fuso do local, em segundos em relação ao UTC. */
    timezone: number;
}

/* Geometria do arco (viewBox 240 × 130): semicírculo de raio 100 centrado em (120, 115). */
const CENTER_X = 120;
const HORIZON_Y = 115;
const RADIUS = 100;
const ARC_PATH = `M ${CENTER_X - RADIUS} ${HORIZON_Y} A ${RADIUS} ${RADIUS} 0 0 1 ${CENTER_X + RADIUS} ${HORIZON_Y}`;

const SECONDS_PER_DAY = 86_400;

/** Arco do caminho do Sol no dia, com a posição atual e o tempo restante de luz. */
const SolarCycle: React.FC<SolarCycleProps> = ({ sunrise, sunset, timezone }) => {
    const { t, locale } = useI18n();
    const gradientId = useId();
    const nowSeconds = Math.floor(useNow(30_000) / 1000);

    if (!sunrise || !sunset || sunset <= sunrise) {
        return (
            <section className="panel solar" aria-labelledby="solar-title">
                <h2 id="solar-title" className="panel__title">{t('solar.title')}</h2>
                <p className="panel__empty">{t('solar.unavailable')}</p>
            </section>
        );
    }

    const isDay = nowSeconds >= sunrise && nowSeconds <= sunset;
    const progress = nowSeconds < sunrise ? 0 : nowSeconds > sunset ? 1 : (nowSeconds - sunrise) / (sunset - sunrise);

    // 0 → nascente (esquerda), 1 → poente (direita).
    const angle = Math.PI * (1 - progress);
    const sunX = CENTER_X + RADIUS * Math.cos(angle);
    const sunY = HORIZON_Y - RADIUS * Math.sin(angle);

    let status: string;
    if (isDay) status = t('solar.untilSunset', { duration: formatDuration(sunset - nowSeconds) });
    else if (nowSeconds < sunrise) status = t('solar.sunriseIn', { duration: formatDuration(sunrise - nowSeconds) });
    else status = t('solar.sunriseAbout', { duration: formatDuration(sunrise + SECONDS_PER_DAY - nowSeconds) });

    return (
        <section className="panel solar" aria-labelledby="solar-title">
            <h2 id="solar-title" className="panel__title">{t('solar.title')}</h2>

            <svg
                className="solar__arc"
                viewBox="0 0 240 130"
                role="img"
                aria-label={t('solar.arcAria', { phase: t(isDay ? 'solar.day' : 'solar.night'), status })}
            >
                <defs>
                    <radialGradient id={gradientId}>
                        <stop offset="0%" stopColor="#fff3b0" />
                        <stop offset="60%" stopColor="#ffc933" />
                        <stop offset="100%" stopColor="#ff9f1c" />
                    </radialGradient>
                </defs>

                <line className="solar__horizon" x1="0" y1={HORIZON_Y} x2="240" y2={HORIZON_Y} />
                <path className="solar__track" d={ARC_PATH} pathLength={1} />
                <path className="solar__travelled" d={ARC_PATH} pathLength={1} strokeDasharray={`${progress} 1`} />

                <g className={`solar__sun${isDay ? '' : ' is-night'}`}>
                    <circle cx={sunX} cy={sunY} r="17" fill="#ffc933" opacity="0.28" />
                    <circle cx={sunX} cy={sunY} r="9" fill={`url(#${gradientId})`} />
                </g>
            </svg>

            <p className="solar__status">{status}</p>

            <div className="solar__times">
                <div>
                    <BsSunriseFill aria-hidden="true" className="solar__icon solar__icon--rise" />
                    <span className="solar__caption">{t('solar.sunrise')}</span>
                    <strong>{formatCityTime(sunrise, timezone, locale)}</strong>
                </div>
                <div>
                    <span className="solar__caption">{t('solar.dayLength')}</span>
                    <strong>{formatDuration(sunset - sunrise)}</strong>
                </div>
                <div>
                    <BsSunsetFill aria-hidden="true" className="solar__icon solar__icon--set" />
                    <span className="solar__caption">{t('solar.sunset')}</span>
                    <strong>{formatCityTime(sunset, timezone, locale)}</strong>
                </div>
            </div>
        </section>
    );
};

export default SolarCycle;
