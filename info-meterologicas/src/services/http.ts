/**
 * Cliente HTTP mínimo usado por todos os serviços externos.
 *
 * - timeout por requisição;
 * - cancelamento via `AbortSignal` (a interface cancela buscas antigas ao iniciar uma nova);
 * - uma nova tentativa com espera crescente para falhas transitórias (rede, timeout, 5xx);
 * - erros tipados (`ApiError`) com mensagens em português prontas para a interface.
 */

export type ApiErrorKind =
    | 'config'
    | 'network'
    | 'timeout'
    | 'auth'
    | 'not_found'
    | 'rate_limit'
    | 'server'
    | 'bad_response'
    | 'aborted';

const DEFAULT_MESSAGES: Record<ApiErrorKind, string> = {
    config: 'O serviço não está configurado corretamente.',
    network: 'Sem conexão com a internet. Verifique sua rede e tente novamente.',
    timeout: 'O serviço demorou demais para responder. Tente novamente.',
    auth: 'Chave de API inválida ou ainda não ativada.',
    not_found: 'Local não encontrado. Confira o nome e tente novamente.',
    rate_limit: 'Muitas requisições em pouco tempo. Aguarde um instante e tente novamente.',
    server: 'O serviço de clima está indisponível no momento. Tente novamente em instantes.',
    bad_response: 'Recebemos uma resposta inesperada do serviço de clima.',
    aborted: 'Requisição cancelada.',
};

export class ApiError extends Error {
    readonly kind: ApiErrorKind;
    readonly status?: number;

    constructor(kind: ApiErrorKind, message?: string, status?: number) {
        super(message ?? DEFAULT_MESSAGES[kind]);
        this.name = 'ApiError';
        this.kind = kind;
        this.status = status;
    }
}

/** `true` quando a requisição foi cancelada de propósito (não é uma falha a exibir). */
export const isAbortError = (error: unknown): boolean =>
    (error instanceof ApiError && error.kind === 'aborted') ||
    (error instanceof DOMException && error.name === 'AbortError');

export interface FetchJsonOptions {
    signal?: AbortSignal;
    /** Padrão: 10 s. */
    timeoutMs?: number;
    /** Tentativas extras para falhas transitórias. Padrão: 1. */
    retries?: number;
    /** Espera inicial entre tentativas (dobra a cada nova tentativa). Padrão: 400 ms. */
    retryDelayMs?: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;
const RETRYABLE: ReadonlySet<ApiErrorKind> = new Set(['network', 'timeout', 'server']);

const errorFromStatus = (status: number): ApiError => {
    if (status === 401 || status === 403) return new ApiError('auth', undefined, status);
    // A OpenWeatherMap responde 400 para consultas vazias ou impossíveis de geocodificar.
    if (status === 400 || status === 404) return new ApiError('not_found', undefined, status);
    if (status === 429) return new ApiError('rate_limit', undefined, status);
    if (status >= 500) return new ApiError('server', undefined, status);
    return new ApiError('bad_response', `Erro inesperado do serviço (HTTP ${status}).`, status);
};

async function requestOnce<T>(url: string, signal: AbortSignal | undefined, timeoutMs: number): Promise<T> {
    if (signal?.aborted) throw new ApiError('aborted');

    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
    }, timeoutMs);
    const forwardAbort = () => controller.abort();
    signal?.addEventListener('abort', forwardAbort, { once: true });

    try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw errorFromStatus(response.status);

        try {
            return (await response.json()) as T;
        } catch (parseError) {
            // Se o corpo foi interrompido por timeout/cancelamento, a classificação abaixo cuida disso.
            if (controller.signal.aborted) throw parseError;
            throw new ApiError('bad_response');
        }
    } catch (error) {
        if (error instanceof ApiError) throw error;
        if (timedOut) throw new ApiError('timeout');
        if (signal?.aborted) throw new ApiError('aborted');
        throw new ApiError('network');
    } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', forwardAbort);
    }
}

const sleep = (ms: number, signal?: AbortSignal): Promise<void> =>
    new Promise((resolve, reject) => {
        if (signal?.aborted) {
            reject(new ApiError('aborted'));
            return;
        }
        const onAbort = () => {
            clearTimeout(timer);
            reject(new ApiError('aborted'));
        };
        const timer = setTimeout(() => {
            signal?.removeEventListener('abort', onAbort);
            resolve();
        }, ms);
        signal?.addEventListener('abort', onAbort, { once: true });
    });

export async function fetchJson<T>(url: string, options: FetchJsonOptions = {}): Promise<T> {
    const { signal, timeoutMs = DEFAULT_TIMEOUT_MS, retries = 1, retryDelayMs = 400 } = options;

    for (let attempt = 0; ; attempt += 1) {
        try {
            return await requestOnce<T>(url, signal, timeoutMs);
        } catch (error) {
            const apiError = error instanceof ApiError ? error : new ApiError('network');
            const canRetry = attempt < retries && RETRYABLE.has(apiError.kind);
            if (!canRetry) throw apiError;
            await sleep(retryDelayMs * 2 ** attempt, signal);
        }
    }
}
