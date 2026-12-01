import type { LocationQuery } from '../types';
import { DEFAULT_CITY, TIMEZONE_CITY_OVERRIDES } from '../constants/cities';
import {
    LocationError,
    getCurrentPosition,
    queryGeolocationPermission,
    type LocationErrorCode,
} from './geolocation';
import { fetchApproximateLocation } from './ipLocation';

/** Como o local exibido foi determinado. `search` = o usuário digitou/escolheu. */
export type LocationSource = 'gps' | 'ip' | 'last' | 'timezone' | 'default';
export type WeatherSource = LocationSource | 'search';

export interface ResolvedLocation {
    query: LocationQuery;
    source: LocationSource;
    /** Por que o GPS não foi usado (quando `source !== 'gps'`). */
    reason?: LocationErrorCode;
}

export interface ResolveOptions {
    /**
     * `true` quando o usuário clicou em "Minha localização". Nesse caso NÃO trocamos de lugar
     * em silêncio: se não der para localizar, a falha é lançada para a interface explicar o motivo.
     * `false` na abertura do app: sempre devolve algum lugar para exibir.
     */
    interactive: boolean;
    /** Última posição obtida com sucesso em outra visita. */
    lastKnown?: { lat: number; lon: number } | null;
    signal?: AbortSignal;
}

const STARTUP_MAX_AGE_MS = 10 * 60_000;
const INTERACTIVE_MAX_AGE_MS = 60_000;

const browserTimeZone = (): string | undefined => {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
        return undefined;
    }
};

/**
 * Cidade de referência do fuso horário do dispositivo ("America/Fortaleza" → "Fortaleza").
 * Não usa rede nem GPS: é uma aproximação gratuita e privada para quando nada mais funciona.
 */
export function cityFromTimeZone(timeZone: string | undefined = browserTimeZone()): string | null {
    if (!timeZone) return null;

    const override = TIMEZONE_CITY_OVERRIDES[timeZone];
    if (override) return override;

    const [area, ...rest] = timeZone.split('/');
    if (rest.length === 0 || ['Etc', 'UTC', 'GMT'].includes(area)) return null;

    // Em "America/Argentina/Buenos_Aires" a cidade é o último segmento.
    return rest[rest.length - 1].replace(/_/g, ' ');
}

/**
 * Descobre onde o usuário está, do mais preciso ao mais genérico:
 *
 * 1. GPS/Wi-Fi do navegador (precisão baixa, aceita posição recente em cache);
 * 2. localização aproximada por IP — apenas se o GPS FALHOU (indisponível/tempo esgotado),
 *    nunca depois de uma negação explícita do usuário;
 * 3. última posição conhecida;
 * 4. cidade de referência do fuso horário do dispositivo;
 * 5. cidade padrão.
 *
 * Em modo interativo, os passos 3–5 não são usados: a falha é lançada (`LocationError`).
 */
export async function resolveUserLocation(options: ResolveOptions): Promise<ResolvedLocation> {
    const { interactive, lastKnown, signal } = options;
    let failure: LocationError;

    const permission = await queryGeolocationPermission();
    if (!interactive && permission === 'denied') {
        // Já sabemos que o navegador vai recusar: evita a tentativa e o erro no console.
        failure = new LocationError('denied');
    } else {
        try {
            const position = await getCurrentPosition({
                maxAgeMs: interactive ? INTERACTIVE_MAX_AGE_MS : STARTUP_MAX_AGE_MS,
                timeoutMs: 10_000,
                signal,
            });
            return { query: { lat: position.lat, lon: position.lon }, source: 'gps' };
        } catch (error) {
            if (!(error instanceof LocationError) || error.code === 'aborted') throw error;
            failure = error;
        }
    }

    if (failure.code !== 'denied') {
        try {
            const approximate = await fetchApproximateLocation(signal);
            return {
                query: { lat: approximate.lat, lon: approximate.lon },
                source: 'ip',
                reason: failure.code,
            };
        } catch (error) {
            if (error instanceof LocationError && error.code === 'aborted') throw error;
            // Segue para os próximos recursos.
        }
    }

    if (interactive) throw failure;

    if (lastKnown) {
        return { query: { lat: lastKnown.lat, lon: lastKnown.lon }, source: 'last', reason: failure.code };
    }

    const timezoneCity = cityFromTimeZone();
    if (timezoneCity) {
        return { query: { city: timezoneCity }, source: 'timezone', reason: failure.code };
    }

    return { query: { city: DEFAULT_CITY }, source: 'default', reason: failure.code };
}
