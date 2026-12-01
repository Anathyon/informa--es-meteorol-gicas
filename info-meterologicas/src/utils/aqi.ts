import type { PollutantKey } from '../types';

/** Rótulos do índice de qualidade do ar (1–5) da OpenWeatherMap. */
export const AQI_LABELS = ['Boa', 'Razoável', 'Moderada', 'Ruim', 'Muito ruim'] as const;

const AQI_ADVICE = [
    'Ar limpo: ótimo para atividades ao ar livre.',
    'Qualidade aceitável para a maioria das pessoas.',
    'Pessoas sensíveis devem evitar esforço prolongado ao ar livre.',
    'Evite esforço ao ar livre; pessoas sensíveis devem permanecer em locais fechados.',
    'Evite atividades ao ar livre e mantenha janelas fechadas.',
] as const;

/** Escala do verde ao roxo, usada nos indicadores. */
export const AQI_COLORS = ['#35c46a', '#b9d438', '#f4a62a', '#ef5a4d', '#a350d6'] as const;

export interface AqiInfo {
    /** Nível normalizado entre 1 e 5. */
    level: number;
    label: string;
    advice: string;
    color: string;
}

const clampLevel = (value: number): number => Math.min(5, Math.max(1, Math.round(value) || 1));

export const getAqiInfo = (aqi: number): AqiInfo => {
    const level = clampLevel(aqi);
    return {
        level,
        label: AQI_LABELS[level - 1],
        advice: AQI_ADVICE[level - 1],
        color: AQI_COLORS[level - 1],
    };
};

/**
 * Faixas (µg/m³) que separam os níveis 1→2, 2→3, 3→4 e 4→5 de cada poluente,
 * conforme a tabela de índices da OpenWeatherMap.
 */
const POLLUTANT_THRESHOLDS: Record<PollutantKey, [number, number, number, number] | null> = {
    so2: [20, 80, 250, 350],
    no2: [40, 70, 150, 200],
    pm10: [20, 50, 100, 200],
    pm2_5: [10, 25, 50, 75],
    o3: [60, 100, 140, 180],
    co: [4400, 9400, 12400, 15400],
    // A OpenWeatherMap não define faixas para estes dois.
    no: null,
    nh3: null,
};

/** Nível (1–5) de um poluente, ou `null` quando não há faixas de referência. */
export const getPollutantLevel = (key: PollutantKey, value: number): number | null => {
    const thresholds = POLLUTANT_THRESHOLDS[key];
    if (!thresholds || !Number.isFinite(value)) return null;
    const crossed = thresholds.filter((limit) => value >= limit).length;
    return crossed + 1;
};

export const POLLUTANT_LABELS: Partial<Record<PollutantKey, string>> = {
    pm2_5: 'PM2,5',
    pm10: 'PM10',
    o3: 'O₃',
    no2: 'NO₂',
    so2: 'SO₂',
    co: 'CO',
};

/** Ordem em que os poluentes aparecem na interface. */
export const POLLUTANT_ORDER: PollutantKey[] = ['pm2_5', 'pm10', 'o3', 'no2', 'so2', 'co'];
