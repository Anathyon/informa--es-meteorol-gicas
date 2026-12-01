import { useEffect, useState } from 'react';

/**
 * Instante atual (ms), atualizado a cada `intervalMs`.
 *
 * Também atualiza assim que a aba volta a ficar visível: navegadores atrasam os timers
 * de abas em segundo plano, o que deixaria relógio e tema defasados por alguns instantes.
 */
export function useNow(intervalMs: number): number {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const tick = () => setNow(Date.now());
        const timer = setInterval(tick, intervalMs);
        const onVisibility = () => {
            if (document.visibilityState === 'visible') tick();
        };
        document.addEventListener('visibilitychange', onVisibility);

        return () => {
            clearInterval(timer);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, [intervalMs]);

    return now;
}
