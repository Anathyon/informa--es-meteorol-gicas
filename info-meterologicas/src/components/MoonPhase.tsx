import React, { useId } from 'react';
import { useNow } from '../hooks/useNow';
import { useI18n } from '../i18n/useI18n';
import type { MessageKey } from '../i18n/translate';
import { getMoonPhase } from '../utils/moon';

interface MoonPhaseProps {
    /** Latitude do local: no hemisfério sul a Lua é vista "de cabeça para baixo". */
    latitude?: number;
}

const CENTER = 50;
const RADIUS = 44;

/**
 * Desenha a parte iluminada da Lua: meia circunferência do lado iluminado mais a elipse do
 * terminador (linha entre luz e sombra), cuja largura é |cos(2π·fase)| × raio.
 */
const litPath = (phase: number): string => {
    const cosine = Math.cos(2 * Math.PI * phase);
    const terminatorRadius = RADIUS * Math.abs(cosine);
    // Crescente (cos > 0): o terminador curva para o lado iluminado. Gibosa (cos < 0): para o lado escuro.
    const sweep = cosine > 0 ? 0 : 1;
    const top = CENTER - RADIUS;
    const bottom = CENTER + RADIUS;
    return `M ${CENTER} ${top} A ${RADIUS} ${RADIUS} 0 0 1 ${CENTER} ${bottom} A ${terminatorRadius} ${RADIUS} 0 0 ${sweep} ${CENTER} ${top} Z`;
};

/** Fase atual da Lua, com iluminação, idade e datas das próximas luas nova e cheia. */
const MoonPhase: React.FC<MoonPhaseProps> = ({ latitude = 0 }) => {
    const { t, locale } = useI18n();
    const formatShortDate = (ms: number): string =>
        new Date(ms).toLocaleDateString(locale, { day: '2-digit', month: '2-digit' });
    const gradientId = useId();
    const moon = getMoonPhase(useNow(60 * 60_000));

    // Crescente no hemisfério norte ilumina a direita; no sul, a esquerda (e vice-versa na minguante).
    const southern = latitude < 0;
    const litOnRight = moon.waxing !== southern;
    const illumination = Math.round(moon.illumination * 100);
    const days = Math.floor(moon.ageDays);
    const phaseName = t(`moon.${moon.id}` as MessageKey);

    return (
        <section className="panel moon" aria-labelledby="moon-title">
            <h2 id="moon-title" className="panel__title">{t('moon.title')}</h2>

            <svg className="moon__disc" viewBox="0 0 100 100" role="img" aria-label={t('moon.discAria', { name: phaseName, percent: illumination })}>
                <defs>
                    <radialGradient id={gradientId} cx="40%" cy="38%" r="75%">
                        <stop offset="0%" stopColor="#fffdf2" />
                        <stop offset="100%" stopColor="#d9d4bd" />
                    </radialGradient>
                </defs>
                <circle cx={CENTER} cy={CENTER} r={RADIUS} className="moon__dark" />
                <path
                    d={litPath(moon.phase)}
                    fill={`url(#${gradientId})`}
                    transform={litOnRight ? undefined : `translate(${CENTER * 2} 0) scale(-1 1)`}
                />
                <circle cx={CENTER} cy={CENTER} r={RADIUS} className="moon__rim" />
            </svg>

            <p className="moon__name">{phaseName}</p>
            <p className="moon__meta">{t(days === 1 ? 'moon.age.one' : 'moon.age.other', { percent: illumination, days })}</p>

            <dl className="moon__next">
                <div>
                    <dt>{t('moon.nextFull')}</dt>
                    <dd>{formatShortDate(moon.nextFullMoonMs)}</dd>
                </div>
                <div>
                    <dt>{t('moon.nextNew')}</dt>
                    <dd>{formatShortDate(moon.nextNewMoonMs)}</dd>
                </div>
            </dl>
        </section>
    );
};

export default MoonPhase;
