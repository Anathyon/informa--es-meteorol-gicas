/**
 * Utilitários de data/hora no fuso da CIDADE pesquisada.
 *
 * A OpenWeatherMap entrega o fuso como um deslocamento em segundos em relação ao
 * UTC (`timezone`). Para exibir o horário da cidade (e não o do navegador), deslocamos
 * o instante por esse valor e então lemos/formatamos o resultado SEMPRE em UTC.
 * Isso também evita qualquer interferência do horário de verão da máquina do usuário.
 */

import { translate, type Language } from '../i18n/translate';
import { capitalize } from './text';

const MS_PER_SECOND = 1000;

/** Desloca um instante Unix (segundos) pelo fuso da cidade. Leia o resultado apenas com getters UTC. */
export const toCityDate = (unixSeconds: number, tzOffsetSeconds = 0): Date =>
    new Date((unixSeconds + tzOffsetSeconds) * MS_PER_SECOND);

/** "14:30" no fuso da cidade. */
export const formatCityTime = (unixSeconds: number, tzOffsetSeconds = 0, locale = 'pt-BR'): string =>
    toCityDate(unixSeconds, tzOffsetSeconds).toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
        timeZone: 'UTC',
    });

/** "Segunda-feira, 30 de novembro de 2026" no fuso da cidade. */
export const formatCityLongDate = (unixSeconds: number, tzOffsetSeconds = 0, locale = 'pt-BR'): string =>
    capitalize(
        toCityDate(unixSeconds, tzOffsetSeconds).toLocaleDateString(locale, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
        }),
    );

/** "Seg", "Ter"… (ou "Segunda-feira" com `style = 'long'`) no fuso da cidade. */
export const formatCityWeekday = (
    unixSeconds: number,
    tzOffsetSeconds = 0,
    style: 'short' | 'long' = 'short',
    locale = 'pt-BR',
): string =>
    capitalize(
        toCityDate(unixSeconds, tzOffsetSeconds)
            .toLocaleDateString(locale, { weekday: style, timeZone: 'UTC' })
            .replace('.', ''),
    );

/** Dia no fuso da cidade, no formato AAAA-MM-DD. Usado para agrupar a previsão por dia. */
export const cityDateKey = (unixSeconds: number, tzOffsetSeconds = 0): string =>
    toCityDate(unixSeconds, tzOffsetSeconds).toISOString().slice(0, 10);

/** Hora (0–23) na cidade para um instante em milissegundos. */
export const getCityHour = (nowMs: number, tzOffsetSeconds = 0): number =>
    new Date(nowMs + tzOffsetSeconds * MS_PER_SECOND).getUTCHours();

export type PartOfDay = 'manha' | 'tarde' | 'noite';

/** Período do dia usado pelo tema automático. */
export const getPartOfDay = (hour: number): PartOfDay => {
    if (hour >= 6 && hour < 12) return 'manha';
    if (hour >= 12 && hour < 18) return 'tarde';
    return 'noite';
};

/** "3h 05min" ou "42min". */
export const formatDuration = (totalSeconds: number): string => {
    const totalMinutes = Math.max(0, Math.round(totalSeconds / 60));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return hours > 0 ? `${hours}h ${String(minutes).padStart(2, '0')}min` : `${minutes}min`;
};

/** "agora mesmo", "há 5 min", "há 2 h", "há 3 dias" (no idioma escolhido). */
export const formatAge = (elapsedMs: number, language: Language = 'pt'): string => {
    const minutes = Math.floor(Math.max(0, elapsedMs) / 60_000);
    if (minutes < 1) return translate(language, 'age.now');
    if (minutes < 60) return translate(language, 'age.minutes', { n: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return translate(language, 'age.hours', { n: hours });
    const days = Math.floor(hours / 24);
    return translate(language, days === 1 ? 'age.day' : 'age.days', { n: days });
};
