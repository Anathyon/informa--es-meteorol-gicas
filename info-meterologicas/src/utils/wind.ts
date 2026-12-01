import type { Language } from '../i18n/translate';

const COMPASS_POINTS: Record<Language, readonly string[]> = {
    pt: ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'],
    en: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
    es: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'],
};

/** m/s → km/h, arredondado. */
export const metersPerSecondToKmh = (speed: number): number => Math.round(speed * 3.6);

/** Direção cardeal a partir de graus (em português, L = leste e O = oeste). */
export const windDirection = (degrees: number | undefined, language: Language = 'pt'): string | null => {
    if (degrees === undefined || !Number.isFinite(degrees)) return null;
    const normalized = ((degrees % 360) + 360) % 360;
    return COMPASS_POINTS[language][Math.round(normalized / 45) % 8];
};
