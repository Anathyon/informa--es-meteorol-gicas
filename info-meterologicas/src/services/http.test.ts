import { ApiError, fetchJson, isAbortError } from './http';

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
const failure = (status: number) => ({ ok: false, status, json: async () => ({}) });

beforeEach(() => mockFetch.mockReset());

describe('fetchJson', () => {
    it('devolve o JSON da resposta', async () => {
        mockFetch.mockResolvedValue(ok({ a: 1 }));
        await expect(fetchJson('https://x.test')).resolves.toEqual({ a: 1 });
    });

    it.each([
        [401, 'auth'],
        [404, 'not_found'],
        [400, 'not_found'],
        [429, 'rate_limit'],
        [500, 'server'],
    ])('HTTP %i vira ApiError "%s"', async (status, kind) => {
        mockFetch.mockResolvedValue(failure(status));
        await expect(fetchJson('https://x.test', { retries: 0 })).rejects.toMatchObject({ kind, status });
    });

    it('falha de rede vira ApiError "network" (antes era "Localização não encontrada")', async () => {
        mockFetch.mockRejectedValue(new TypeError('Failed to fetch'));
        await expect(fetchJson('https://x.test', { retries: 0 })).rejects.toMatchObject({ kind: 'network' });
    });

    it('JSON inválido vira "bad_response"', async () => {
        mockFetch.mockResolvedValue({ ok: true, status: 200, json: async () => { throw new SyntaxError('x'); } });
        await expect(fetchJson('https://x.test', { retries: 0 })).rejects.toMatchObject({ kind: 'bad_response' });
    });

    it('tenta de novo em falhas transitórias', async () => {
        mockFetch.mockResolvedValueOnce(failure(503)).mockResolvedValueOnce(ok({ done: true }));
        await expect(fetchJson('https://x.test', { retryDelayMs: 1 })).resolves.toEqual({ done: true });
        expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('não tenta de novo em erros definitivos (ex.: cidade inexistente)', async () => {
        mockFetch.mockResolvedValue(failure(404));
        await expect(fetchJson('https://x.test', { retryDelayMs: 1 })).rejects.toBeInstanceOf(ApiError);
        expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('respeita o cancelamento e sinaliza como aborto', async () => {
        const controller = new AbortController();
        mockFetch.mockImplementation((_url: string, init: RequestInit) =>
            new Promise((_resolve, reject) => {
                init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
            }),
        );
        const pending = fetchJson('https://x.test', { signal: controller.signal });
        controller.abort();
        const error = await pending.catch((e: unknown) => e);
        expect(isAbortError(error)).toBe(true);
    });

    it('estoura o tempo limite com ApiError "timeout"', async () => {
        mockFetch.mockImplementation((_url: string, init: RequestInit) =>
            new Promise((_resolve, reject) => {
                init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
            }),
        );
        await expect(fetchJson('https://x.test', { timeoutMs: 20, retries: 0 })).rejects.toMatchObject({ kind: 'timeout' });
    });
});
