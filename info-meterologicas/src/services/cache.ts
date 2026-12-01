/**
 * Cache simples em `localStorage` com validade e limite de itens.
 *
 * É "melhor esforço": se o armazenamento estiver cheio, bloqueado (modo privado)
 * ou corrompido, o cache simplesmente não funciona e a aplicação segue normalmente.
 */

interface Entry<T> {
    /** valor */
    v: T;
    /** expira em (ms desde a época Unix) */
    e: number;
}

export interface CacheOptions {
    ttlMs: number;
    maxEntries: number;
}

export interface Cache<T> {
    /** `undefined` = não há item válido; `{ value }` = acerto (o valor pode ser `null`). */
    get(key: string): { value: T } | undefined;
    set(key: string, value: T, ttlMs?: number): void;
    clear(): void;
}

export function createCache<T>(namespace: string, { ttlMs, maxEntries }: CacheOptions): Cache<T> {
    const storageKey = `cache:${namespace}`;

    const read = (): Record<string, Entry<T>> => {
        try {
            const raw = localStorage.getItem(storageKey);
            const parsed: unknown = raw ? JSON.parse(raw) : {};
            return parsed && typeof parsed === 'object' ? (parsed as Record<string, Entry<T>>) : {};
        } catch {
            return {};
        }
    };

    const write = (data: Record<string, Entry<T>>): void => {
        try {
            localStorage.setItem(storageKey, JSON.stringify(data));
        } catch {
            /* sem espaço ou armazenamento indisponível: o cache é opcional */
        }
    };

    return {
        get(key) {
            const entry = read()[key];
            if (!entry || typeof entry.e !== 'number' || entry.e < Date.now()) return undefined;
            return { value: entry.v };
        },

        set(key, value, ttl = ttlMs) {
            const now = Date.now();
            const data = read();
            data[key] = { v: value, e: now + ttl };

            // Remove o que já venceu e, se ainda passar do limite, o que vence primeiro.
            const live = Object.entries(data)
                .filter(([, entry]) => entry && entry.e >= now)
                .sort(([, a], [, b]) => b.e - a.e)
                .slice(0, maxEntries);
            write(Object.fromEntries(live));
        },

        clear() {
            try {
                localStorage.removeItem(storageKey);
            } catch {
                /* ignorado */
            }
        },
    };
}
