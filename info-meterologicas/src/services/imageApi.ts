import type { BackgroundImage } from '../types';
import { createCache } from './cache';
import { fetchJson, isAbortError, type FetchJsonOptions } from './http';

/** Proxy serverless: a chave do Unsplash fica no servidor. */
const PROXY_URL = '/api/proxy';

/** Parâmetros de atribuição exigidos pelas diretrizes da API do Unsplash. */
const UTM = 'utm_source=informacoes_meteorologicas&utm_medium=referral';

const DAY_MS = 24 * 60 * 60 * 1000;
const FAILURE_TTL_MS = 10 * 60 * 1000;

/**
 * O plano gratuito do Unsplash tem poucas requisições por hora. Guardamos o resultado
 * por cidade (inclusive "nenhuma foto") para não repetir a busca a cada atualização.
 */
const imageCache = createCache<BackgroundImage | null>('city-image', { ttlMs: 7 * DAY_MS, maxEntries: 40 });

interface UnsplashSearchResponse {
    results?: Array<{
        urls: { regular: string };
        links: { html: string };
        user: { name: string; links: { html: string } };
    }>;
}

/**
 * Foto de fundo da cidade. É decorativa: qualquer falha (sem chave, sem rede, limite
 * de requisições) devolve `null` e nunca impede a exibição do clima. Só o cancelamento
 * explícito é propagado.
 */
export const fetchCityImage = async (
    city: string,
    options?: FetchJsonOptions,
): Promise<BackgroundImage | null> => {
    const key = city.trim().toLowerCase();
    if (!key) return null;

    const cached = imageCache.get(key);
    if (cached) return cached.value;

    try {
        const search = new URLSearchParams({ service: 'image', query: city.trim() });

        const data = await fetchJson<UnsplashSearchResponse>(`${PROXY_URL}?${search}`, {
            ...options,
            retries: 0,
            timeoutMs: 6_000,
        });

        const photo = data?.results?.[0];
        const image: BackgroundImage | null = photo
            ? {
                  url: photo.urls.regular,
                  author: photo.user.name,
                  authorUrl: `${photo.user.links.html}?${UTM}`,
                  link: `${photo.links.html}?${UTM}`,
              }
            : null;

        // "Sem foto" também é guardado, mas por menos tempo.
        imageCache.set(key, image, image ? undefined : DAY_MS);
        return image;
    } catch (error) {
        if (isAbortError(error)) throw error;
        // Falha (proxy sem chave, limite de uso, sem rede): evita insistir a cada busca por um tempo.
        imageCache.set(key, null, FAILURE_TTL_MS);
        return null;
    }
};
