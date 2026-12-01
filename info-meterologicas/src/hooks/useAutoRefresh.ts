import { useEffect } from 'react';
import { AUTO_UPDATE_INTERVAL_MS, useWeatherStore } from '../store/weatherStore';

const isVisible = (): boolean => document.visibilityState === 'visible';
const isOnline = (): boolean => navigator.onLine !== false;

/**
 * Mantém os dados atualizados enquanto o app está aberto:
 *
 * - atualiza a cada 15 min (só com a aba visível e com internet);
 * - ao voltar para a aba ou recuperar a conexão, atualiza se os dados já estiverem velhos;
 * - o clima é buscado SEMPRE pelas coordenadas já conhecidas, sem refazer a geolocalização.
 */
export function useAutoRefresh(enabled: boolean, hasData: boolean): void {
    useEffect(() => {
        if (!enabled || !hasData) return;

        const refreshIfStale = () => {
            const { lastUpdated, refresh } = useWeatherStore.getState();
            const age = lastUpdated === null ? Infinity : Date.now() - lastUpdated;
            if (age >= AUTO_UPDATE_INTERVAL_MS && isVisible() && isOnline()) void refresh();
        };

        const timer = setInterval(() => {
            if (isVisible() && isOnline()) void useWeatherStore.getState().refresh();
        }, AUTO_UPDATE_INTERVAL_MS);

        document.addEventListener('visibilitychange', refreshIfStale);
        window.addEventListener('online', refreshIfStale);

        return () => {
            clearInterval(timer);
            document.removeEventListener('visibilitychange', refreshIfStale);
            window.removeEventListener('online', refreshIfStale);
        };
    }, [enabled, hasData]);
}
