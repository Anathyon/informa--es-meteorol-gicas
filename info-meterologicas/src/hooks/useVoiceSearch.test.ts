import { act, renderHook } from '@testing-library/react';
import useVoiceSearch from './useVoiceSearch';

interface FakeRecognition {
    start: jest.Mock;
    stop: jest.Mock;
    abort: jest.Mock;
    onstart: (() => void) | null;
    onresult: ((event: unknown) => void) | null;
    onerror: ((event: { error: string }) => void) | null;
    onend: (() => void) | null;
    lang: string;
    continuous: boolean;
    interimResults: boolean;
}

let instance: FakeRecognition;

class MockSpeechRecognition implements FakeRecognition {
    start = jest.fn();
    stop = jest.fn();
    abort = jest.fn();
    onstart = null;
    onresult = null;
    onerror = null;
    onend = null;
    lang = '';
    continuous = true;
    interimResults = false;
    constructor() {
        // eslint-disable-next-line @typescript-eslint/no-this-alias
        instance = this;
    }
}

const speech = (text: string, isFinal: boolean) => ({
    resultIndex: 0,
    results: { length: 1, 0: { isFinal, length: 1, 0: { transcript: text } } },
});

describe('useVoiceSearch', () => {
    beforeEach(() => {
        (window as unknown as { webkitSpeechRecognition: unknown }).webkitSpeechRecognition = MockSpeechRecognition;
    });
    afterEach(() => {
        delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
    });

    it('inicia sem escutar e sem erro', () => {
        const { result } = renderHook(() => useVoiceSearch({ onResult: jest.fn() }));
        expect(result.current).toMatchObject({ isSupported: true, isListening: false, transcript: '', error: null });
    });

    it('start/stop/cancel chamam a API do navegador', () => {
        const { result } = renderHook(() => useVoiceSearch({ onResult: jest.fn() }));
        act(() => result.current.startListening());
        act(() => result.current.stopListening());
        act(() => result.current.cancelListening());
        expect(instance.start).toHaveBeenCalled();
        expect(instance.stop).toHaveBeenCalled();
        expect(instance.abort).toHaveBeenCalled();
    });

    it('entrega só o resultado final e mostra o parcial enquanto fala', () => {
        const onResult = jest.fn();
        const { result } = renderHook(() => useVoiceSearch({ onResult }));

        act(() => instance.onresult?.(speech('Reci', false)));
        expect(result.current.transcript).toBe('Reci');
        expect(onResult).not.toHaveBeenCalled();

        act(() => instance.onresult?.(speech('Recife', true)));
        expect(onResult).toHaveBeenCalledWith('Recife');
    });

    it('traduz erros do reconhecimento e ignora "aborted" (cancelamento do usuário)', () => {
        const onError = jest.fn();
        const { result } = renderHook(() => useVoiceSearch({ onResult: jest.fn(), onError }));

        act(() => instance.onerror?.({ error: 'aborted' }));
        expect(result.current.error).toBeNull();

        act(() => instance.onerror?.({ error: 'not-allowed' }));
        expect(result.current.error).toMatch(/Permissão de microfone negada/);
        expect(onError).toHaveBeenCalledTimes(1);
    });

    it('descarta a captação ao desmontar, sem disparar resultados depois', () => {
        const onResult = jest.fn();
        const { unmount } = renderHook(() => useVoiceSearch({ onResult }));
        unmount();
        expect(instance.abort).toHaveBeenCalled();
        expect(instance.onresult).toBeNull();
    });

    it('sem suporte, explica o motivo em vez de falhar', () => {
        delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
        const { result } = renderHook(() => useVoiceSearch({ onResult: jest.fn() }));
        expect(result.current.isSupported).toBe(false);
        expect(result.current.error).toMatch(/não suporta/);
        expect(() => act(() => result.current.startListening())).not.toThrow();
    });
});
