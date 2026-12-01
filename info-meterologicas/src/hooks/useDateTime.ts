import { useNow } from './useNow';

const pad = (value: number): string => String(value).padStart(2, '0');

/**
 * Hora atual atualizada a cada segundo.
 *
 * @param timezoneOffset Deslocamento do fuso do local pesquisado, em segundos em relação
 *   ao UTC (campo `timezone` da OpenWeatherMap). Sem ele, usa o relógio do dispositivo.
 *
 * A hora é lida em UTC a partir de um instante deslocado, o que a torna imune ao
 * horário de verão (ou qualquer ajuste) do fuso do navegador.
 */
export const useDateTime = (timezoneOffset?: number) => {
    const now = useNow(1000);

    const offsetMs =
        timezoneOffset === undefined
            ? -new Date(now).getTimezoneOffset() * 60_000
            : timezoneOffset * 1000;
    const wallClock = new Date(now + offsetMs);

    return {
        hours: pad(wallClock.getUTCHours()),
        minutes: pad(wallClock.getUTCMinutes()),
        seconds: pad(wallClock.getUTCSeconds()),
    };
};
