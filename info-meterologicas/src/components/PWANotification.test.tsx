import { act, fireEvent, render, screen } from '@testing-library/react';
import { PWANotification } from './PWANotification';
import { UPDATE_AVAILABLE_EVENT } from '../pwa/registerServiceWorker';

const installEvent = () => {
    const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
        prompt: jest.Mock;
        userChoice: Promise<{ outcome: string }>;
    };
    event.prompt = jest.fn().mockResolvedValue(undefined);
    event.userChoice = Promise.resolve({ outcome: 'accepted' });
    return event;
};

describe('PWANotification', () => {
    it('não renderiza nada sem evento de instalação nem atualização', () => {
        const { container } = render(<PWANotification />);
        expect(container).toBeEmptyDOMElement();
    });

    it('oferece a instalação e dispara o prompt do navegador', async () => {
        render(<PWANotification />);
        const event = installEvent();
        act(() => { window.dispatchEvent(event); });

        expect(event.defaultPrevented).toBe(true);
        await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Instalar' })); });
        expect(event.prompt).toHaveBeenCalled();
        expect(screen.queryByRole('button', { name: 'Instalar' })).not.toBeInTheDocument();
    });

    it('não some sozinho (o aviso antigo desaparecia em 3 s)', () => {
        jest.useFakeTimers();
        render(<PWANotification />);
        act(() => { window.dispatchEvent(installEvent()); });
        act(() => { jest.advanceTimersByTime(60_000); });
        expect(screen.getByRole('button', { name: 'Instalar' })).toBeInTheDocument();
        jest.useRealTimers();
    });

    it('lembra a dispensa por um tempo e não insiste', () => {
        const { unmount } = render(<PWANotification />);
        act(() => { window.dispatchEvent(installEvent()); });
        fireEvent.click(screen.getByRole('button', { name: 'Agora não' }));
        unmount();

        render(<PWANotification />);
        act(() => { window.dispatchEvent(installEvent()); });
        expect(screen.queryByRole('button', { name: 'Instalar' })).not.toBeInTheDocument();
    });

    it('avisa sobre nova versão e ativa a atualização', () => {
        const postMessage = jest.fn();
        const registration = { waiting: { postMessage } } as unknown as ServiceWorkerRegistration;
        Object.defineProperty(navigator, 'serviceWorker', {
            configurable: true,
            value: { addEventListener: jest.fn() },
        });

        render(<PWANotification />);
        act(() => { window.dispatchEvent(new CustomEvent(UPDATE_AVAILABLE_EVENT, { detail: registration })); });

        expect(screen.getByText('Nova versão disponível')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Atualizar' }));
        expect(postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    });
});
