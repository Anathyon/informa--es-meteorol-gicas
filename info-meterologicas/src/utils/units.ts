export type Units = 'metric' | 'imperial';
export const UNIT_SYSTEMS: readonly Units[] = ['metric', 'imperial'];

export const isUnits = (value: unknown): value is Units => value === 'metric' || value === 'imperial';

const celsiusToFahrenheit = (celsius: number): number => (celsius * 9) / 5 + 32;

export interface UnitFormatters {
    units: Units;
    /** "°C" ou "°F". */
    tempUnit: string;
    /** Temperatura (a API sempre entrega °C) na unidade escolhida, arredondada. */
    temp: (celsius: number) => number;
    /** "km/h" ou "mph". */
    speedUnit: string;
    /** Velocidade (a API entrega m/s) na unidade escolhida, arredondada. */
    speed: (metersPerSecond: number) => number;
    /** "12,5 km" / "7.8 mi", conforme a unidade e o locale. */
    distance: (meters: number) => string;
}

export const makeUnitFormatters = (units: Units, locale: string): UnitFormatters => {
    const imperial = units === 'imperial';
    return {
        units,
        tempUnit: imperial ? '°F' : '°C',
        temp: (celsius) => Math.round(imperial ? celsiusToFahrenheit(celsius) : celsius),
        speedUnit: imperial ? 'mph' : 'km/h',
        speed: (ms) => Math.round(imperial ? ms * 2.23694 : ms * 3.6),
        distance: (meters) => {
            const value = imperial ? meters / 1609.344 : meters / 1000;
            return `${value.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${imperial ? 'mi' : 'km'}`;
        },
    };
};
