import { translate, type Language, type MessageKey } from '../i18n/translate';
import type { LocationErrorCode } from '../services/geolocation';
import type { WeatherSource } from '../services/locationResolver';

export interface LocationNotice {
    tone: 'info' | 'warning';
    message: string;
    /** Botão oferecido junto da mensagem. */
    action?: { type: 'retry-location'; label: string };
}

/** Como resolver cada problema, em linguagem simples. */
const HOW_TO_FIX: Record<LocationErrorCode, MessageKey | null> = {
    denied: 'location.denied',
    unavailable: 'location.unavailable',
    timeout: 'location.timeout',
    unsupported: 'location.unsupported',
    insecure: 'location.insecure',
    aborted: null,
};

const howToFix = (language: Language, code: LocationErrorCode | undefined): string => {
    const key = code ? HOW_TO_FIX[code] : null;
    return key ? translate(language, key) : '';
};

/** Aviso exibido quando a localização do usuário NÃO veio do GPS (ou `null` se está tudo certo). */
export function noticeForSource(
    source: WeatherSource | null,
    reason: LocationErrorCode | undefined,
    placeName: string,
    language: Language = 'pt',
): LocationNotice | null {
    const retry = { type: 'retry-location', label: translate(language, 'notice.useLocation') } as const;

    switch (source) {
        case 'ip':
            return {
                tone: 'info',
                message: translate(language, 'notice.ip'),
                action: { type: 'retry-location', label: translate(language, 'notice.ipAction') },
            };
        case 'last':
            return {
                tone: 'info',
                message: translate(language, 'notice.last', {
                    reason: howToFix(language, reason) || translate(language, 'notice.lastNoReason'),
                }),
                action: retry,
            };
        case 'timezone':
        case 'default':
            return {
                tone: 'warning',
                message: translate(language, 'notice.showing', { place: placeName, reason: howToFix(language, reason) }).trim(),
                action: retry,
            };
        default:
            return null;
    }
}

/** Aviso exibido quando o usuário pediu a localização e não foi possível obtê-la. */
export function noticeForFailure(code: LocationErrorCode, language: Language = 'pt'): LocationNotice {
    return {
        tone: 'warning',
        message: howToFix(language, code) || translate(language, 'notice.locationFailed'),
        action:
            code === 'unsupported' || code === 'insecure'
                ? undefined
                : { type: 'retry-location', label: translate(language, 'common.retry') },
    };
}
