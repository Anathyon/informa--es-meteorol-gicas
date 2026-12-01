import { fetchJson, isAbortError } from './http';
import { LocationError } from './geolocation';

/**
 * Localização APROXIMADA por endereço IP (precisão de cidade, às vezes de região).
 *
 * É usada apenas quando o GPS/Wi-Fi do aparelho não responde (posição indisponível,
 * tempo esgotado ou sem suporte) — comum em desktops. Nunca é usada depois que o usuário
 * NEGA a permissão de localização: respeitamos a escolha dele.
 *
 * Os provedores abaixo são gratuitos, sem chave e com CORS liberado. A requisição não
 * envia dados nossos: o provedor só enxerga o IP, como em qualquer outra chamada de rede.
 * Defina `ENABLE_IP_FALLBACK = false` para desativar este recurso.
 */
export const ENABLE_IP_FALLBACK = true;

export interface ApproximatePosition {
    lat: number;
    lon: number;
    city?: string;
    countryCode?: string;
}

interface Provider {
    url: string;
    parse: (data: unknown) => ApproximatePosition | null;
}

const isValidCoordinate = (lat: number, lon: number): boolean =>
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180 &&
    // (0, 0) é o valor "vazio" típico de provedores sem dados.
    !(lat === 0 && lon === 0);

const toPosition = (
    lat: unknown,
    lon: unknown,
    city: unknown,
    countryCode: unknown,
): ApproximatePosition | null => {
    const latitude = Number(lat);
    const longitude = Number(lon);
    if (!isValidCoordinate(latitude, longitude)) return null;
    return {
        lat: latitude,
        lon: longitude,
        city: typeof city === 'string' && city ? city : undefined,
        countryCode: typeof countryCode === 'string' && countryCode ? countryCode : undefined,
    };
};

const asRecord = (data: unknown): Record<string, unknown> =>
    data && typeof data === 'object' ? (data as Record<string, unknown>) : {};

export const IP_PROVIDERS: Provider[] = [
    {
        // `fields` evita receber o IP e dados desnecessários.
        url: 'https://ipwho.is/?fields=success,latitude,longitude,city,country_code',
        parse: (data) => {
            const body = asRecord(data);
            if (body.success === false) return null;
            return toPosition(body.latitude, body.longitude, body.city, body.country_code);
        },
    },
    {
        url: 'https://get.geojs.io/v1/ip/geo.json',
        parse: (data) => {
            const body = asRecord(data);
            return toPosition(body.latitude, body.longitude, body.city, body.country_code);
        },
    },
];

/** Tenta cada provedor em ordem; rejeita com `LocationError('unavailable')` se nenhum responder. */
export async function fetchApproximateLocation(signal?: AbortSignal): Promise<ApproximatePosition> {
    if (!ENABLE_IP_FALLBACK) throw new LocationError('unavailable');

    for (const provider of IP_PROVIDERS) {
        try {
            const data = await fetchJson<unknown>(provider.url, { signal, timeoutMs: 4_000, retries: 0 });
            const position = provider.parse(data);
            if (position) return position;
        } catch (error) {
            if (isAbortError(error)) throw new LocationError('aborted');
            // Tenta o próximo provedor.
        }
    }
    throw new LocationError('unavailable');
}
