import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LOCALES, translate, type MessageKey } from '../i18n/translate';
import { useWeatherStore } from '../store/weatherStore';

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

const unsupportedKey = (): MessageKey =>
    navigator.userAgent.toLowerCase().includes('firefox') ? 'voice.error.firefox' : 'voice.error.unsupported';

/** Erro do reconhecimento de voz → chave de texto traduzível. */
const ERROR_KEYS: Record<string, MessageKey> = {
    'no-speech': 'voice.error.noSpeech',
    'not-allowed': 'voice.error.denied',
    'service-not-allowed': 'voice.error.denied',
    'audio-capture': 'voice.error.noMic',
    'network': 'voice.error.network',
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
    const language = useWeatherStore((state) => state.language);
    const languageRef = useRef(language);
    useEffect(() => {
        languageRef.current = language;
    }, [language]);
    const [runtimeErrorKey, setRuntimeErrorKey] = useState<MessageKey | null>(null);
    const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

    // Os callbacks ficam em refs para o reconhecimento não ser recriado quando eles mudam.
    const onResultRef = useRef(onResult);
    const onErrorRef = useRef(onError);
    useEffect(() => {
        onResultRef.current = onResult;
        onErrorRef.current = onError;
    }, [onResult, onError]);

    const isSupported = useMemo(() => getRecognitionConstructor() !== null, []);
    const errorKey = runtimeErrorKey ?? (isSupported ? null : unsupportedKey());
    const error = errorKey ? translate(language, errorKey) : null;

    useEffect(() => {
        const Recognition = getRecognitionConstructor();
        if (!Recognition) return;

        const recognition = new Recognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = LOCALES[languageRef.current];

        recognition.onstart = () => {
            setIsListening(true);
            setRuntimeErrorKey(null);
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

            const key = ERROR_KEYS[event.error] ?? 'voice.error.generic';
            setRuntimeErrorKey(key);
            setIsListening(false);
            onErrorRef.current?.(translate(languageRef.current, key));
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
        setRuntimeErrorKey(null);
        setTranscript('');
        try {
            if (recognitionRef.current) recognitionRef.current.lang = LOCALES[languageRef.current];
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
