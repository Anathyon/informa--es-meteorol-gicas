import { useSyncExternalStore } from 'react';

const subscribe = (onChange: () => void): (() => void) => {
    window.addEventListener('online', onChange);
    window.addEventListener('offline', onChange);
    return () => {
        window.removeEventListener('online', onChange);
        window.removeEventListener('offline', onChange);
    };
};

/** `false` quando o navegador informa que está sem conexão. */
export const useOnlineStatus = (): boolean =>
    useSyncExternalStore(
        subscribe,
        () => navigator.onLine,
        () => true,
    );
