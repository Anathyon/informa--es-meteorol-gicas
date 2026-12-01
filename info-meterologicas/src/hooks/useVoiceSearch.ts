import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/* A Web Speech API ainda não faz parte das definições de tipos do TypeScript (lib.dom).
   Declaramos só o que usamos, em vez de recorrer a `any`. */
interface SpeechRecognitionAlternativeLike {
    readonly transcript: string;
}

interface SpeechRecognitionResultLike {
    readonly isFinal: boolean;
    readonly length: number;
    readonly [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
    readonly resultIndex: number;
    readonly results: {
        readonly length: number;
        readonly [index: number]: SpeechRecognitionResultLike;
    };
}

interface SpeechRecognitionErrorEventLike {
    readonly error: string;
}

interface SpeechRecognitionLike {
    lang: string;
    continuous: boolean;
    interimResults: boolean;
    onstart: (() => void) | null;
    onresult: ((event: SpeechRecognitionEventLike) => void) | null;
    onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
    onend: (() => void) | null;
    start(): void;
    stop(): void;
    abort(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const getRecognitionConstructor = (): SpeechRecognitionConstructor | null => {
    if (typeof window === 'undefined') return null;
    const scope = window as unknown as {
        SpeechRecognition?: SpeechRecognitionConstructor;
        webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
};

const unsupportedMessage = (): string =>
    navigator.userAgent.toLowerCase().includes('firefox')
        ? 'O Firefox não suporta Pesquisa por Voz nativamente. Tente usar Chrome ou Edge.'
        : 'Seu navegador não suporta reconhecimento de voz.';

const ERROR_MESSAGES: Record<string, string> = {
    'no-speech': 'Nenhuma fala detectada. Tente novamente.',
    'not-allowed': 'Permissão de microfone negada. Libere o microfone nas configurações do navegador.',
    'service-not-allowed': 'Permissão de microfone negada. Libere o microfone nas configurações do navegador.',
    'audio-capture': 'Nenhum microfone foi encontrado.',
    'network': 'Sem conexão com o serviço de reconhecimento de voz.',
};

interface UseVoiceSearchProps {
    onResult: (transcript: string) => void;
    onError?: (error: string) => void;
}

interface UseVoiceSearchReturn {
    isSupported: boolean;
    isListening: boolean;
    transcript: string;
    /** Encerra a captação e ENTREGA o que foi ouvido até agora. */
    stopListening: () => void;
    /** Encerra a captação e DESCARTA o que foi ouvido (botão "Cancelar"). */
    cancelListening: () => void;
    startListening: () => void;
    error: string | null;
}

const useVoiceSearch = ({ onResult, onError }: UseVoiceSearchProps): UseVoiceSearchReturn => {
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [runtimeError, setRuntimeError] = useState<string | null>(null);
    const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

    // Os callbacks ficam em refs para o reconhecimento não ser recriado quando eles mudam.
    const onResultRef = useRef(onResult);
    const onErrorRef = useRef(onError);
    useEffect(() => {
        onResultRef.current = onResult;
        onErrorRef.current = onError;
    }, [onResult, onError]);

    const isSupported = useMemo(() => getRecognitionConstructor() !== null, []);
    const error = runtimeError ?? (isSupported ? null : unsupportedMessage());

    useEffect(() => {
        const Recognition = getRecognitionConstructor();
        if (!Recognition) return;

        const recognition = new Recognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = navigator.language || 'pt-BR';

        recognition.onstart = () => {
            setIsListening(true);
            setRuntimeError(null);
            setTranscript('');
        };

        recognition.onresult = (event) => {
            let interim = '';
            let final = '';
            for (let index = event.resultIndex; index < event.results.length; index += 1) {
                const result = event.results[index];
                const text = result[0]?.transcript ?? '';
                if (result.isFinal) final += text;
                else interim += text;
            }

            setTranscript(final || interim);
            if (final.trim()) onResultRef.current(final.trim());
        };

        recognition.onerror = (event) => {
            // "aborted" é o cancelamento feito pelo próprio usuário: não é um erro.
            if (event.error === 'aborted') return;

            const message = ERROR_MESSAGES[event.error] ?? 'Erro ao reconhecer áudio.';
            setRuntimeError(message);
            setIsListening(false);
            onErrorRef.current?.(message);
        };

        recognition.onend = () => setIsListening(false);

        recognitionRef.current = recognition;

        return () => {
            recognition.onstart = null;
            recognition.onresult = null;
            recognition.onerror = null;
            recognition.onend = null;
            recognition.abort();
            recognitionRef.current = null;
        };
    }, []);

    const startListening = useCallback(() => {
        setRuntimeError(null);
        setTranscript('');
        try {
            recognitionRef.current?.start();
        } catch {
            // `start()` lança se o reconhecimento já estiver em andamento: pode ser ignorado.
        }
    }, []);

    const stopListening = useCallback(() => {
        recognitionRef.current?.stop();
    }, []);

    const cancelListening = useCallback(() => {
        recognitionRef.current?.abort();
        setIsListening(false);
    }, []);

    return { isSupported, isListening, transcript, startListening, stopListening, cancelListening, error };
};

export default useVoiceSearch;
