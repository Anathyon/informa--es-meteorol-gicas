import { makeUnitFormatters } from './units';

describe('unidades', () => {
    const metric = makeUnitFormatters('metric', 'pt-BR');
    const imperial = makeUnitFormatters('imperial', 'en-US');

    it('temperatura: °C direto e conversão para °F', () => {
        expect(metric.temp(21.6)).toBe(22);
        expect(metric.tempUnit).toBe('°C');
        expect(imperial.temp(0)).toBe(32);
        expect(imperial.temp(100)).toBe(212);
        expect(imperial.temp(-40)).toBe(-40);
        expect(imperial.tempUnit).toBe('°F');
    });

    it('vento: m/s para km/h ou mph', () => {
        expect(metric.speed(10)).toBe(36);
        expect(imperial.speed(10)).toBe(22);
        expect(metric.speedUnit).toBe('km/h');
        expect(imperial.speedUnit).toBe('mph');
    });

    it('distância usa o separador decimal do locale', () => {
        expect(metric.distance(10_000)).toBe('10,0 km');
        expect(imperial.distance(10_000)).toBe('6.2 mi');
    });
});
