import {
    cityDateKey,
    formatAge,
    formatCityLongDate,
    formatCityTime,
    formatCityWeekday,
    formatDuration,
    getCityHour,
    getPartOfDay,
} from './time';

// 2023-10-10T12:00:00Z
const NOON_UTC = 1696939200;
const TOKYO = 9 * 3600;
const NEW_YORK_DST = -4 * 3600;

describe('horário no fuso da cidade', () => {
    it('formata a hora no fuso do local, independentemente do fuso do navegador', () => {
        expect(formatCityTime(NOON_UTC, 0)).toBe('12:00');
        expect(formatCityTime(NOON_UTC, TOKYO)).toBe('21:00');
        expect(formatCityTime(NOON_UTC, NEW_YORK_DST)).toBe('08:00');
    });

    it('usa 00:xx (e não 24:xx) à meia-noite', () => {
        expect(formatCityTime(NOON_UTC + 12 * 3600, 0)).toBe('00:00');
    });

    it('troca o dia quando o fuso cruza a meia-noite', () => {
        // 22:00 UTC em Tóquio já é o dia seguinte.
        const lateUtc = NOON_UTC + 10 * 3600;
        expect(cityDateKey(lateUtc, 0)).toBe('2023-10-10');
        expect(cityDateKey(lateUtc, TOKYO)).toBe('2023-10-11');
    });

    it('formata data longa e dia da semana em português', () => {
        expect(formatCityLongDate(NOON_UTC, 0)).toBe('Terça-feira, 10 de outubro de 2023');
        expect(formatCityWeekday(NOON_UTC, 0)).toBe('Ter');
        expect(formatCityWeekday(NOON_UTC, 0, 'long')).toBe('Terça-feira');
    });

    it('calcula a hora da cidade a partir de um instante', () => {
        expect(getCityHour(NOON_UTC * 1000, TOKYO)).toBe(21);
        expect(getCityHour(NOON_UTC * 1000, NEW_YORK_DST)).toBe(8);
    });
});

describe('período do dia', () => {
    it.each([
        [5, 'noite'],
        [6, 'manha'],
        [11, 'manha'],
        [12, 'tarde'],
        [17, 'tarde'],
        [18, 'noite'],
        [0, 'noite'],
    ])('hora %i → %s', (hour, expected) => {
        expect(getPartOfDay(hour)).toBe(expected);
    });
});

describe('formatação de durações', () => {
    it('formata durações', () => {
        expect(formatDuration(42 * 60)).toBe('42min');
        expect(formatDuration(3 * 3600 + 5 * 60)).toBe('3h 05min');
        expect(formatDuration(-10)).toBe('0min');
    });

    it('formata a idade dos dados', () => {
        expect(formatAge(20_000)).toBe('agora mesmo');
        expect(formatAge(5 * 60_000)).toBe('há 5 min');
        expect(formatAge(2 * 3_600_000)).toBe('há 2 h');
        expect(formatAge(24 * 3_600_000)).toBe('há 1 dia');
        expect(formatAge(72 * 3_600_000)).toBe('há 3 dias');
    });
});
