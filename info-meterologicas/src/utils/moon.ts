/**
 * Cálculo da fase da Lua (aproximação pelo mês sinódico médio).
 *
 * A precisão é de cerca de ±0,5 dia em relação à fase real, mais que suficiente
 * para um indicador "como está a lua hoje". Todo o cálculo é feito em UTC, então o
 * resultado não depende do fuso do navegador.
 */

const MS_PER_DAY = 86_400_000;
const SYNODIC_MONTH_DAYS = 29.530588853;
const SYNODIC_MONTH_MS = SYNODIC_MONTH_DAYS * MS_PER_DAY;
/** Lua nova de 6/jan/2000, 18:14 UTC — referência clássica para a idade da Lua. */
const REFERENCE_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

/** Janela (em fração do ciclo) em que "lua nova", "quartos" e "lua cheia" são anunciados: ±1 dia. */
const EXACT_WINDOW = 1 / SYNODIC_MONTH_DAYS;

export type MoonPhaseId =
    | 'new'
    | 'waxing-crescent'
    | 'first-quarter'
    | 'waxing-gibbous'
    | 'full'
    | 'waning-gibbous'
    | 'last-quarter'
    | 'waning-crescent';

export interface MoonPhaseInfo {
    id: MoonPhaseId;
    name: string;
    /** Posição no ciclo: 0 = lua nova, 0,5 = lua cheia, volta a 0 na próxima lua nova. */
    phase: number;
    /** Fração do disco iluminada, de 0 a 1. */
    illumination: number;
    /** Dias desde a última lua nova. */
    ageDays: number;
    /** Crescente (iluminando mais a cada dia) ou minguante. */
    waxing: boolean;
    nextNewMoonMs: number;
    nextFullMoonMs: number;
}

const PHASE_NAMES: Record<MoonPhaseId, string> = {
    'new': 'Lua nova',
    'waxing-crescent': 'Lua crescente',
    'first-quarter': 'Quarto crescente',
    'waxing-gibbous': 'Crescente gibosa',
    'full': 'Lua cheia',
    'waning-gibbous': 'Minguante gibosa',
    'last-quarter': 'Quarto minguante',
    'waning-crescent': 'Lua minguante',
};

const phaseIdFromCycle = (phase: number): MoonPhaseId => {
    if (phase < EXACT_WINDOW || phase >= 1 - EXACT_WINDOW) return 'new';
    if (Math.abs(phase - 0.25) <= EXACT_WINDOW) return 'first-quarter';
    if (Math.abs(phase - 0.5) <= EXACT_WINDOW) return 'full';
    if (Math.abs(phase - 0.75) <= EXACT_WINDOW) return 'last-quarter';
    if (phase < 0.25) return 'waxing-crescent';
    if (phase < 0.5) return 'waxing-gibbous';
    if (phase < 0.75) return 'waning-gibbous';
    return 'waning-crescent';
};

export function getMoonPhase(date: Date | number = new Date()): MoonPhaseInfo {
    const ms = typeof date === 'number' ? date : date.getTime();
    const lunations = (ms - REFERENCE_NEW_MOON_MS) / SYNODIC_MONTH_MS;
    // `lunations - floor` também funciona para datas anteriores à referência (valores negativos).
    const phase = lunations - Math.floor(lunations);
    const id = phaseIdFromCycle(phase);

    return {
        id,
        name: PHASE_NAMES[id],
        phase,
        // Iluminação real do disco: 0 na lua nova, 1 na cheia.
        illumination: (1 - Math.cos(2 * Math.PI * phase)) / 2,
        ageDays: phase * SYNODIC_MONTH_DAYS,
        waxing: phase < 0.5,
        nextNewMoonMs: REFERENCE_NEW_MOON_MS + (Math.floor(lunations) + 1) * SYNODIC_MONTH_MS,
        nextFullMoonMs: REFERENCE_NEW_MOON_MS + (Math.floor(lunations - 0.5) + 1.5) * SYNODIC_MONTH_MS,
    };
}
