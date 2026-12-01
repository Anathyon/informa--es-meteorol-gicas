import '@testing-library/jest-dom';

// Os testes do proxy (api/) rodam em ambiente Node, sem `window`.
if (typeof window !== 'undefined') {
    // O jsdom não implementa matchMedia; vários componentes consultam preferências do sistema.
    if (!window.matchMedia) {
        Object.defineProperty(window, 'matchMedia', {
            writable: true,
            value: (query: string) => ({
                matches: false,
                media: query,
                onchange: null,
                addEventListener: () => undefined,
                removeEventListener: () => undefined,
                addListener: () => undefined,
                removeListener: () => undefined,
                dispatchEvent: () => false,
            }),
        });
    }

    beforeEach(() => {
        localStorage.clear();
    });
}
