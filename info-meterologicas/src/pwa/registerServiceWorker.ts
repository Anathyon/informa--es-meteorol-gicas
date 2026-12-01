/** Evento disparado na janela quando há uma nova versão do app pronta para ser ativada. */
export const UPDATE_AVAILABLE_EVENT = 'pwa:update-available';

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Registra o service worker e avisa a interface quando uma nova versão for instalada.
 * Só deve ser habilitado em produção: em desenvolvimento o cache atrapalha o HMR do Vite.
 */
export function registerServiceWorker({ enabled }: { enabled: boolean }): void {
    if (!enabled || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    window.addEventListener('load', () => {
        navigator.serviceWorker
            .register('/sw.js')
            .then((registration) => {
                const announce = () =>
                    window.dispatchEvent(new CustomEvent<ServiceWorkerRegistration>(UPDATE_AVAILABLE_EVENT, { detail: registration }));

                // Já havia uma versão nova esperando de uma visita anterior.
                if (registration.waiting && navigator.serviceWorker.controller) announce();

                registration.addEventListener('updatefound', () => {
                    const worker = registration.installing;
                    worker?.addEventListener('statechange', () => {
                        // "installed" com um controlador ativo = é uma atualização (não a 1ª instalação).
                        if (worker.state === 'installed' && navigator.serviceWorker.controller) announce();
                    });
                });

                setInterval(() => {
                    registration.update().catch(() => undefined);
                }, UPDATE_CHECK_INTERVAL_MS);
            })
            .catch((error: unknown) => console.warn('Não foi possível registrar o service worker:', error));
    });
}

/** Ativa a versão em espera e recarrega a página assim que ela assumir o controle. */
export function applyServiceWorkerUpdate(registration: ServiceWorkerRegistration): void {
    const waiting = registration.waiting;
    if (!waiting) {
        window.location.reload();
        return;
    }
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
    waiting.postMessage({ type: 'SKIP_WAITING' });
}
