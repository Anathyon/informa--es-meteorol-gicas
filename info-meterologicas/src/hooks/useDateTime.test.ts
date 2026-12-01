import { act, renderHook } from '@testing-library/react';
import { useDateTime } from './useDateTime';

describe('useDateTime', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        jest.setSystemTime(Date.UTC(2023, 9, 10, 12, 30, 45));
    });
    afterEach(() => jest.useRealTimers());

    it('mostra a hora do fuso informado (Tóquio, +9h) e não a do navegador', () => {
        const { result } = renderHook(() => useDateTime(9 * 3600));
        expect(result.current).toEqual({ hours: '21', minutes: '30', seconds: '45' });
    });

    it('funciona com fuso negativo e com fração de hora (Índia, +5:30)', () => {
        expect(renderHook(() => useDateTime(-4 * 3600)).result.current.hours).toBe('08');
        const india = renderHook(() => useDateTime(5.5 * 3600)).result.current;
        expect(india).toMatchObject({ hours: '18', minutes: '00' });
    });

    it('já nasce com a hora correta (sem piscar 00:00:00) e avança a cada segundo', () => {
        const { result } = renderHook(() => useDateTime(0));
        expect(result.current.seconds).toBe('45');
        act(() => { jest.advanceTimersByTime(2000); });
        expect(result.current.seconds).toBe('47');
    });
});
