import { getMoonPhase } from './moon';

describe('getMoonPhase', () => {
    // Fases reais de 2025 (UTC): lua cheia em 14/03 06:55; lua nova em 29/03 10:58;
    // quarto crescente em 6/03 16:32.
    it('lua nova tem iluminação próxima de 0 (o código antigo mostrava ~100%)', () => {
        const moon = getMoonPhase(Date.UTC(2025, 2, 29, 10, 58));
        expect(moon.id).toBe('new');
        expect(moon.illumination).toBeLessThan(0.02);
    });

    it('lua cheia tem iluminação próxima de 100%', () => {
        const moon = getMoonPhase(Date.UTC(2025, 2, 14, 6, 55));
        expect(moon.id).toBe('full');
        expect(moon.illumination).toBeGreaterThan(0.98);
    });

    it('quarto crescente tem cerca de 50% e está crescendo', () => {
        const moon = getMoonPhase(Date.UTC(2025, 2, 6, 16, 32));
        expect(moon.id).toBe('first-quarter');
        expect(moon.illumination).toBeGreaterThan(0.45);
        expect(moon.illumination).toBeLessThan(0.55);
        expect(moon.waxing).toBe(true);
    });

    it('classifica crescente/minguante pelo lado do ciclo', () => {
        expect(getMoonPhase(Date.UTC(2025, 2, 9)).waxing).toBe(true);
        expect(getMoonPhase(Date.UTC(2025, 2, 20)).waxing).toBe(false);
    });

    it('funciona para datas anteriores à referência (fase sempre entre 0 e 1)', () => {
        const moon = getMoonPhase(Date.UTC(1969, 6, 20));
        expect(moon.phase).toBeGreaterThanOrEqual(0);
        expect(moon.phase).toBeLessThan(1);
    });

    it('informa as próximas luas nova e cheia no futuro', () => {
        const now = Date.UTC(2025, 2, 20);
        const moon = getMoonPhase(now);
        expect(moon.nextNewMoonMs).toBeGreaterThan(now);
        expect(moon.nextFullMoonMs).toBeGreaterThan(now);
        // A próxima nova (29/03) vem antes da próxima cheia (13/04).
        expect(moon.nextNewMoonMs).toBeLessThan(moon.nextFullMoonMs);
    });
});
