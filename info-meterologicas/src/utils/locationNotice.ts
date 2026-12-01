import type { LocationErrorCode } from '../services/geolocation';
import type { WeatherSource } from '../services/locationResolver';

export interface LocationNotice {
    tone: 'info' | 'warning';
    message: string;
    /** Botão oferecido junto da mensagem. */
    action?: { type: 'retry-location'; label: string };
}

const RETRY = { type: 'retry-location', label: 'Usar minha localização' } as const;

const LOCATION_FALLBACK_MESSAGE = 'Não foi possível obter sua localização.';

/** Como resolver cada problema, em linguagem simples. */
const HOW_TO_FIX: Record<LocationErrorCode, string> = {
    denied:
        'A localização está bloqueada para este site. Libere-a no ícone ao lado do endereço do navegador e tente de novo.',
    unavailable: 'Não foi possível determinar sua posição agora.',
    timeout: 'Demorou demais para obter sua posição.',
    unsupported: 'Este navegador não oferece geolocalização.',
    insecure: 'A localização só funciona em conexões seguras (HTTPS).',
    aborted: '',
};

/** Aviso exibido quando a localização do usuário NÃO veio do GPS (ou `null` se está tudo certo). */
export function noticeForSource(
    source: WeatherSource | null,
    reason: LocationErrorCode | undefined,
    placeName: string,
): LocationNotice | null {
    switch (source) {
        case 'ip':
            return {
                tone: 'info',
                message: 'Mostrando uma localização aproximada, baseada na sua conexão de internet.',
                action: { type: 'retry-location', label: 'Usar localização precisa' },
            };
        case 'last':
            return {
                tone: 'info',
                message: `${reason ? HOW_TO_FIX[reason] : 'Não foi possível obter sua posição.'} Mostrando sua última localização conhecida.`,
                action: RETRY,
            };
        case 'timezone':
        case 'default':
            return {
                tone: 'warning',
                message: `Mostrando ${placeName}. ${reason ? HOW_TO_FIX[reason] : ''}`.trim(),
                action: RETRY,
            };
        default:
            return null;
    }
}

/** Aviso exibido quando o usuário pediu a localização e não foi possível obtê-la. */
export function noticeForFailure(code: LocationErrorCode): LocationNotice {
    return {
        tone: 'warning',
        message: HOW_TO_FIX[code] || LOCATION_FALLBACK_MESSAGE,
        action: code === 'unsupported' || code === 'insecure' ? undefined : { type: 'retry-location', label: 'Tentar novamente' },
    };
}
