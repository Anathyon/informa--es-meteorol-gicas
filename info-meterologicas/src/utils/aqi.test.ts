import { getAqiInfo, getPollutantLevel } from './aqi';
import { metersPerSecondToKmh, windDirection } from './wind';

describe('getAqiInfo', () => {
    it('mapeia o índice para rótulo e cor', () => {
        expect(getAqiInfo(1)).toMatchObject({ level: 1, label: 'Boa' });
        expect(getAqiInfo(4).label).toBe('Ruim');
        expect(getAqiInfo(5).label).toBe('Muito ruim');
    });

    it('limita valores fora da faixa em vez de quebrar', () => {
        expect(getAqiInfo(0).level).toBe(1);
        expect(getAqiInfo(9).level).toBe(5);
        expect(getAqiInfo(NaN).level).toBe(1);
    });
});

describe('getPollutantLevel', () => {
    it('usa as faixas da OpenWeatherMap', () => {
        expect(getPollutantLevel('pm2_5', 5)).toBe(1);
        expect(getPollutantLevel('pm2_5', 10)).toBe(2);
        expect(getPollutantLevel('pm2_5', 80)).toBe(5);
        expect(getPollutantLevel('o3', 150)).toBe(4);
    });

    it('retorna null quando não há faixas de referência', () => {
        expect(getPollutantLevel('nh3', 10)).toBeNull();
    });
});

describe('vento', () => {
    it('converte m/s em km/h', () => {
        expect(metersPerSecondToKmh(10)).toBe(36);
    });

    it('converte graus em pontos cardeais (L/O em português)', () => {
        expect(windDirection(0)).toBe('N');
        expect(windDirection(90)).toBe('L');
        expect(windDirection(270)).toBe('O');
        expect(windDirection(359)).toBe('N');
        expect(windDirection(-90)).toBe('O');
        expect(windDirection(undefined)).toBeNull();
    });
});
