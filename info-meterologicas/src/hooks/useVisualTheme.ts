import type { ThemeSetting } from '../store/weatherStore';
import { getCityHour, getPartOfDay, type PartOfDay } from '../utils/time';
import { useNow } from './useNow';

/**
 * Tema visual efetivo (manhã, tarde ou noite).
 *
 * No modo automático segue o horário do LOCAL pesquisado (e não o do navegador) e
 * é reavaliado a cada minuto, então o visual muda sozinho quando o período do dia vira.
 */
export function useVisualTheme(theme: ThemeSetting, timezoneOffset?: number): PartOfDay {
    const now = useNow(60_000);

    if (theme !== 'automatico') return theme;

    const hour = timezoneOffset === undefined ? new Date(now).getHours() : getCityHour(now, timezoneOffset);
    return getPartOfDay(hour);
}
