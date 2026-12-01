const COMPASS_POINTS = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'] as const;

/** m/s → km/h, arredondado. */
export const metersPerSecondToKmh = (speed: number): number => Math.round(speed * 3.6);

/** Direção cardeal em português (L = leste, O = oeste) a partir de graus. */
export const windDirection = (degrees: number | undefined): string | null => {
    if (degrees === undefined || !Number.isFinite(degrees)) return null;
    const normalized = ((degrees % 360) + 360) % 360;
    return COMPASS_POINTS[Math.round(normalized / 45) % 8];
};
