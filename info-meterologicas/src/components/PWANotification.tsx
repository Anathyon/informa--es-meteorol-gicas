import { useEffect, useState } from 'react';
import { BsArrowRepeat, BsDownload, BsXLg } from 'react-icons/bs';
import { useI18n } from '../i18n/useI18n';
import { UPDATE_AVAILABLE_EVENT, applyServiceWorkerUpdate } from '../pwa/registerServiceWorker';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISSED_KEY = 'pwa-install-dismissed-at';
/** Depois de dispensado, o convite de instalação só volta após este tempo. */
const DISMISS_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

const wasRecentlyDismissed = (): boolean => {
    try {
        const stored = Number(localStorage.getItem(DISMISSED_KEY));
        return Number.isFinite(stored) && stored > 0 && Date.now() - stored < DISMISS_DURATION_MS;
    } catch {
        return false;
    }
};

const rememberDismissal = (): void => {
    try {
        localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    } catch {
        /* armazenamento indisponível: o convite pode reaparecer, sem prejuízo */
    }
};

/**
 * Avisos do PWA: convite para instalar o app e aviso de nova versão disponível.
 * O aviso de atualização tem prioridade e nenhum dos dois some sozinho.
 */
export const PWANotification = () => {
    const { t } = useI18n();
    const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
    const [update, setUpdate] = useState<ServiceWorkerRegistration | null>(null);

    useEffect(() => {
        const onBeforeInstall = (event: Event) => {
            event.preventDefault();
            if (!wasRecentlyDismissed()) setInstallPrompt(event as BeforeInstallPromptEvent);
        };
        const onInstalled = () => setInstallPrompt(null);
        const onUpdate = (event: Event) => setUpdate((event as CustomEvent<ServiceWorkerRegistration>).detail);

        window.addEventListener('beforeinstallprompt', onBeforeInstall);
        window.addEventListener('appinstalled', onInstalled);
        window.addEventListener(UPDATE_AVAILABLE_EVENT, onUpdate);
        return () => {
            window.removeEventListener('beforeinstallprompt', onBeforeInstall);
            window.removeEventListener('appinstalled', onInstalled);
            window.removeEventListener(UPDATE_AVAILABLE_EVENT, onUpdate);
        };
    }, []);

    const handleInstall = async () => {
        if (!installPrompt) return;
        await installPrompt.prompt();
        await installPrompt.userChoice;
        // O navegador só permite usar o evento uma vez.
        setInstallPrompt(null);
    };

    const handleDismissInstall = () => {
        rememberDismissal();
        setInstallPrompt(null);
    };

    if (update) {
        return (
            <div className="toast-card" role="status">
                <span className="toast-card__icon"><BsArrowRepeat size={22} aria-hidden="true" /></span>
                <div className="toast-card__content">
                    <h2>{t('pwa.updateTitle')}</h2>
                    <p>{t('pwa.updateBody')}</p>
                </div>
                <button type="button" className="toast-card__btn" onClick={() => applyServiceWorkerUpdate(update)}>
                    {t('pwa.updateButton')}
                </button>
                <button type="button" className="icon-btn" onClick={() => setUpdate(null)} aria-label={t('pwa.updateDismiss')}>
                    <BsXLg aria-hidden="true" />
                </button>
            </div>
        );
    }

    if (!installPrompt) return null;

    return (
        <div className="toast-card" role="dialog" aria-label={t('pwa.installLabel')}>
            <span className="toast-card__icon"><BsDownload size={22} aria-hidden="true" /></span>
            <div className="toast-card__content">
                <h2>{t('pwa.installTitle')}</h2>
                <p>{t('pwa.installBody')}</p>
            </div>
            <button type="button" className="toast-card__btn" onClick={() => void handleInstall()}>
                {t('pwa.installButton')}
            </button>
            <button type="button" className="icon-btn" onClick={handleDismissInstall} aria-label={t('pwa.installDismiss')}>
                <BsXLg aria-hidden="true" />
            </button>
        </div>
    );
};
