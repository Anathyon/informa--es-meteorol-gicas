/**
 * Camada fina e tipada sobre a Geolocation API e a Permissions API do navegador.
 *
 * O clima só precisa da posição no nível da cidade, então pedimos precisão baixa
 * (rápida, economiza bateria e quase nunca expira) e aceitamos uma posição recente
 * em cache do navegador. Isso substitui o antigo `enableHighAccuracy + timeout 5 s +
 * maximumAge 0`, que no desktop costumava falhar e acabava mostrando uma capital aleatória.
 */

export type LocationErrorCode =
    | 'unsupported'
    | 'insecure'
    | 'denied'
    | 'unavailable'
    | 'timeout'
    | 'aborted';

export const LOCATION_ERROR_MESSAGES: Record<LocationErrorCode, string> = {
    unsupported: 'Este navegador não oferece geolocalização.',
    insecure: 'A localização só funciona em conexões seguras (HTTPS).',
    denied: 'A permissão de localização foi negada.',
    unavailable: 'Não foi possível determinar sua posição agora.',
    timeout: 'Demorou demais para obter sua posição.',
    aborted: 'Busca de localização cancelada.',
};

export class LocationError extends Error {
    readonly code: LocationErrorCode;

    constructor(code: LocationErrorCode, message?: string) {
        super(message ?? LOCATION_ERROR_MESSAGES[code]);
        this.name = 'LocationError';
        this.code = code;
    }
}

export interface Coordinates {
    lat: number;
    lon: number;
    /** Precisão estimada em metros, quando o navegador informa. */
    accuracy?: number;
}

export interface PositionRequest {
    /** Aceita uma posição em cache com até esta idade. Padrão: 0 (sempre uma leitura nova). */
    maxAgeMs?: number;
    /** Padrão: 10 s (o relógio só começa depois que o usuário concede a permissão). */
    timeoutMs?: number;
    /** Padrão: `false`. Para clima, precisão de cidade é suficiente. */
    highAccuracy?: boolean;
    signal?: AbortSignal;
}

export const isGeolocationSupported = (): boolean =>
    typeof navigator !== 'undefined' && 'geolocation' in navigator && !!navigator.geolocation;

const fromPositionError = (error: GeolocationPositionError): LocationError => {
    // 1 = PERMISSION_DENIED, 2 = POSITION_UNAVAILABLE, 3 = TIMEOUT
    if (error.code === 1) return new LocationError('denied');
    if (error.code === 3) return new LocationError('timeout');
    return new LocationError('unavailable');
};

/** Lê a posição atual. Rejeita sempre com um `LocationError`. */
export function getCurrentPosition(request: PositionRequest = {}): Promise<Coordinates> {
    const { maxAgeMs = 0, timeoutMs = 10_000, highAccuracy = false, signal } = request;

    return new Promise<Coordinates>((resolve, reject) => {
        if (!isGeolocationSupported()) {
            reject(new LocationError('unsupported'));
            return;
        }
        if (typeof window !== 'undefined' && window.isSecureContext === false) {
            reject(new LocationError('insecure'));
            return;
        }
        if (signal?.aborted) {
            reject(new LocationError('aborted'));
            return;
        }

        let settled = false;
        const settle = (finish: () => void) => {
            if (settled) return;
            settled = true;
            signal?.removeEventListener('abort', onAbort);
            finish();
        };
        const onAbort = () => settle(() => reject(new LocationError('aborted')));
        signal?.addEventListener('abort', onAbort, { once: true });

        navigator.geolocation.getCurrentPosition(
            (position) =>
                settle(() =>
                    resolve({
                        lat: position.coords.latitude,
                        lon: position.coords.longitude,
                        accuracy: position.coords.accuracy,
                    }),
                ),
            (error) => settle(() => reject(fromPositionError(error))),
            { enableHighAccuracy: highAccuracy, timeout: timeoutMs, maximumAge: maxAgeMs },
        );
    });
}

/** `unknown` = o navegador não expõe a Permissions API para geolocalização (ex.: Safari antigo). */
export type GeolocationPermission = 'granted' | 'prompt' | 'denied' | 'unknown';

export async function queryGeolocationPermission(): Promise<GeolocationPermission> {
    try {
        if (typeof navigator === 'undefined' || !navigator.permissions?.query) return 'unknown';
        const status = await navigator.permissions.query({ name: 'geolocation' });
        return status.state;
    } catch {
        return 'unknown';
    }
}

/**
 * Acompanha mudanças da permissão (por exemplo, o usuário libera a localização
 * nas configurações do site com a página aberta). Também informa o estado inicial.
 * Retorna a função que cancela a assinatura.
 */
export function watchGeolocationPermission(onChange: (state: GeolocationPermission) => void): () => void {
    let disposed = false;
    let status: PermissionStatus | null = null;
    const handleChange = () => {
        if (status && !disposed) onChange(status.state);
    };

    if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
        queueMicrotask(() => {
            if (!disposed) onChange('unknown');
        });
        return () => {
            disposed = true;
        };
    }

    navigator.permissions
        .query({ name: 'geolocation' })
        .then((result) => {
            if (disposed) return;
            status = result;
            result.addEventListener('change', handleChange);
            onChange(result.state);
        })
        .catch(() => {
            if (!disposed) onChange('unknown');
        });

    return () => {
        disposed = true;
        status?.removeEventListener('change', handleChange);
    };
}
