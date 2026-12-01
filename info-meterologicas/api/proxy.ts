/**
 * Proxy serverless (Vercel Function) para as APIs externas.
 *
 * Por que existe: variáveis `VITE_*` são copiadas para o JavaScript do navegador, então qualquer
 * pessoa conseguiria ler as chaves. Aqui as chaves ficam em variáveis de ambiente SEM o prefixo
 * `VITE_` (`OPENWEATHERMAP_API_KEY`, `UNSPLASH_API_KEY`), visíveis só para o servidor.
 *
 * Princípios:
 *  - allowlist: só os serviços, camadas e parâmetros abaixo existem; nada é repassado "como veio";
 *  - toda entrada é validada (tipo, faixa, tamanho) antes de chamar o serviço externo;
 *  - a chave nunca aparece em respostas, erros ou logs;
 *  - só aceita chamadas do próprio site;
 *  - respostas ficam em cache na borda (`s-maxage`), reduzindo muito o consumo da cota das APIs.
 *
 * Este arquivo é autocontido (sem imports relativos) de propósito: em projetos ESM a Vercel exige
 * extensões nos imports locais, e assim não há o que dê errado no deploy.
 */

const OPENWEATHER_URL = 'https://api.openweathermap.org/data/2.5';
const OPENWEATHER_ONECALL_URL = 'https://api.openweathermap.org/data/3.0/onecall';
const OPENWEATHER_GEO_URL = 'https://api.openweathermap.org/geo/1.0';
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/reverse';
const OPENWEATHER_TILES_URL = 'https://tile.openweathermap.org/map';
const UNSPLASH_SEARCH_URL = 'https://api.unsplash.com/search/photos';

/** Idiomas aceitos para as descrições do clima (allowlist: nada vindo do cliente é repassado cru). */
const WEATHER_LANGS: ReadonlySet<string> = new Set(['pt_br', 'en', 'es']);
const weatherLang = (searchParams: URLSearchParams): string => {
    const lang = searchParams.get('lang') ?? 'pt_br';
    return WEATHER_LANGS.has(lang) ? lang : 'pt_br';
};

const TILE_LAYERS: ReadonlySet<string> = new Set(['temp_new', 'precipitation_new', 'pressure_new', 'wind_new']);
const UPSTREAM_TIMEOUT_MS = 8_000;

/** Parâmetro ausente, fora da faixa ou fora da allowlist. */
class BadRequestError extends Error {}
/** A chave do serviço não está configurada no servidor. */
class MissingKeyError extends Error {}

const json = (body: unknown, status: number): Response =>
    new Response(JSON.stringify(body), {
        status,
        headers: {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
            'x-content-type-options': 'nosniff',
        },
    });

/* ------------------------------ validação ------------------------------ */

const toNumber = (value: string | null, min: number, max: number): number => {
    if (value === null || value.trim() === '') throw new BadRequestError();
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < min || parsed > max) throw new BadRequestError();
    return parsed;
};

const toInteger = (value: string | null, min: number, max: number): number => {
    const parsed = toNumber(value, min, max);
    if (!Number.isInteger(parsed)) throw new BadRequestError();
    return parsed;
};

const toText = (value: string | null): string => {
    // eslint-disable-next-line no-control-regex
    const text = (value ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
    if (text.length < 1 || text.length > 100) throw new BadRequestError();
    return text;
};

/** Três casas decimais (~110 m): suficiente para o clima e não repassa a posição exata. */
const roundCoordinate = (value: number): string => (Math.round(value * 1000) / 1000).toString();

const requireKey = (name: 'OPENWEATHERMAP_API_KEY' | 'UNSPLASH_API_KEY'): string => {
    const key = process.env[name];
    if (!key) throw new MissingKeyError();
    return key;
};

/**
 * Aceita apenas chamadas feitas pelo próprio site (mesma origem). Não substitui um limite de
 * requisições, mas impede o uso trivial do proxy por páginas de terceiros.
 */
const isSameSite = (request: Request): boolean => {
    const site = request.headers.get('sec-fetch-site');
    if (site && site !== 'same-origin' && site !== 'none') return false;

    const origin = request.headers.get('origin');
    if (origin) {
        try {
            return new URL(origin).host === new URL(request.url).host;
        } catch {
            return false;
        }
    }
    return true;
};

/* ------------------------------ chamadas ------------------------------- */

interface UpstreamOptions {
    kind: 'json' | 'image';
    /** Validade na borda (CDN), em segundos. */
    cacheSeconds: number;
    headers?: Record<string, string>;
}

async function callUpstream(url: string, { kind, cacheSeconds, headers }: UpstreamOptions): Promise<Response> {
    let upstream: Response;
    try {
        upstream = await fetch(url, { headers, signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
    } catch {
        return json({ error: 'upstream_timeout' }, 504);
    }

    if (upstream.ok) {
        return new Response(await upstream.arrayBuffer(), {
            status: 200,
            headers: {
                'content-type': kind === 'image' ? 'image/png' : 'application/json; charset=utf-8',
                'cache-control': `public, max-age=60, s-maxage=${cacheSeconds}, stale-while-revalidate=${Math.floor(cacheSeconds / 2)}`,
                'x-content-type-options': 'nosniff',
            },
        });
    }

    // Erros "do usuário" seguem para o cliente; qualquer outro (inclusive chave recusada) vira 502,
    // sem expor detalhes do serviço externo.
    if (upstream.status === 400 || upstream.status === 404 || upstream.status === 429) {
        return json({ error: 'upstream_rejected' }, upstream.status);
    }
    return json({ error: 'upstream_error' }, 502);
}

const locationParams = (searchParams: URLSearchParams): URLSearchParams => {
    const params = new URLSearchParams();
    if (searchParams.has('q')) {
        params.set('q', toText(searchParams.get('q')));
    } else {
        params.set('lat', roundCoordinate(toNumber(searchParams.get('lat'), -90, 90)));
        params.set('lon', roundCoordinate(toNumber(searchParams.get('lon'), -180, 180)));
    }
    return params;
};

function openWeather(service: 'weather' | 'forecast', searchParams: URLSearchParams): Promise<Response> {
    const params = locationParams(searchParams);
    params.set('units', 'metric');
    params.set('lang', weatherLang(searchParams));
    params.set('appid', requireKey('OPENWEATHERMAP_API_KEY'));
    return callUpstream(`${OPENWEATHER_URL}/${service}?${params}`, { kind: 'json', cacheSeconds: 600 });
}

/**
 * Geocodificação reversa: devolve o MUNICÍPIO das coordenadas, no formato `{ name, state }`.
 *
 * O `/weather` por coordenadas devolve o nome da estação meteorológica mais próxima (em Meruoca-CE,
 * "São Cipriano", um distrito). Por isso o nome vem do OpenStreetMap (Nominatim, nível de município:
 * zoom=10), cujo endereço é hierárquico e traz cidade/município de forma consistente no mundo todo.
 * Se o Nominatim falhar, a geocodificação reversa da OpenWeatherMap serve de reserva.
 */
const CACHE_GEOCODE_SECONDS = 86_400;

const cleanName = (value: unknown): string | null =>
    typeof value === 'string' && value.trim() && value.length <= 100 ? value.trim() : null;

/** Do mais específico que ainda é uma cidade ao mais amplo; bairros e distritos ficam de fora. */
const MUNICIPALITY_FIELDS = ['city', 'town', 'municipality', 'village', 'county'] as const;

async function nominatimPlace(lat: string, lon: string): Promise<{ name: string; state: string | null } | null> {
    const params = new URLSearchParams({
        format: 'jsonv2',
        zoom: '10',
        addressdetails: '1',
        'accept-language': 'pt-BR',
        lat,
        lon,
    });
    try {
        const response = await fetch(`${NOMINATIM_URL}?${params}`, {
            // A política do Nominatim exige identificar a aplicação.
            headers: { 'User-Agent': 'info-meteorologicas/1.0 (projeto de estudo)' },
            signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
        });
        if (!response.ok) return null;
        const address = ((await response.json()) as { address?: Record<string, unknown> }).address ?? {};
        for (const field of MUNICIPALITY_FIELDS) {
            const name = cleanName(address[field]);
            if (name) return { name, state: cleanName(address.state) };
        }
    } catch {
        /* cai para a reserva */
    }
    return null;
}

async function openWeatherPlace(lat: string, lon: string): Promise<{ name: string; state: string | null } | null> {
    const params = new URLSearchParams({ lat, lon, limit: '1', appid: requireKey('OPENWEATHERMAP_API_KEY') });
    try {
        const response = await fetch(`${OPENWEATHER_GEO_URL}/reverse?${params}`, { signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
        if (!response.ok) return null;
        const [place] = (await response.json()) as Array<{ name?: unknown; state?: unknown; local_names?: { pt?: unknown } }>;
        const name = cleanName(place?.local_names?.pt) ?? cleanName(place?.name);
        return name ? { name, state: cleanName(place?.state) } : null;
    } catch {
        return null;
    }
}

async function reverseGeocode(searchParams: URLSearchParams): Promise<Response> {
    const lat = roundCoordinate(toNumber(searchParams.get('lat'), -90, 90));
    const lon = roundCoordinate(toNumber(searchParams.get('lon'), -180, 180));

    const place = (await nominatimPlace(lat, lon)) ?? (await openWeatherPlace(lat, lon));
    if (!place) return json({ error: 'not_found' }, 404);

    return new Response(JSON.stringify(place), {
        status: 200,
        headers: {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': `public, max-age=3600, s-maxage=${CACHE_GEOCODE_SECONDS}, stale-while-revalidate=${CACHE_GEOCODE_SECONDS / 2}`,
            'x-content-type-options': 'nosniff',
        },
    });
}

/**
 * Alertas oficiais (One Call 3.0). Esse plano da OpenWeatherMap exige assinatura própria
 * ("One Call by Call", com cota gratuita e cartão cadastrado), então é opt-in:
 * defina OPENWEATHERMAP_ONECALL=true. Sem isso, responde "sem alertas", sem chamar ninguém.
 */
async function officialAlerts(searchParams: URLSearchParams): Promise<Response> {
    const lat = roundCoordinate(toNumber(searchParams.get('lat'), -90, 90));
    const lon = roundCoordinate(toNumber(searchParams.get('lon'), -180, 180));

    const empty = () =>
        new Response(JSON.stringify({ alerts: [] }), {
            status: 200,
            headers: {
                'content-type': 'application/json; charset=utf-8',
                'cache-control': 'public, max-age=300, s-maxage=900',
                'x-content-type-options': 'nosniff',
            },
        });
    if (process.env.OPENWEATHERMAP_ONECALL !== 'true') return empty();

    const params = new URLSearchParams({
        lat,
        lon,
        exclude: 'current,minutely,hourly,daily',
        lang: weatherLang(searchParams),
        appid: requireKey('OPENWEATHERMAP_API_KEY'),
    });
    const upstream = await callUpstream(`${OPENWEATHER_ONECALL_URL}?${params}`, { kind: 'json', cacheSeconds: 900 });
    // Plano não assinado, cota esgotada etc.: alertas são complementares, então não viram erro.
    return upstream.ok ? upstream : empty();
}

function airPollution(searchParams: URLSearchParams): Promise<Response> {
    const params = new URLSearchParams({
        lat: roundCoordinate(toNumber(searchParams.get('lat'), -90, 90)),
        lon: roundCoordinate(toNumber(searchParams.get('lon'), -180, 180)),
        appid: requireKey('OPENWEATHERMAP_API_KEY'),
    });
    return callUpstream(`${OPENWEATHER_URL}/air_pollution?${params}`, { kind: 'json', cacheSeconds: 900 });
}

function cityPhoto(searchParams: URLSearchParams): Promise<Response> {
    const params = new URLSearchParams({
        query: toText(searchParams.get('query')),
        orientation: 'landscape',
        content_filter: 'high',
        per_page: '1',
    });
    // A chave do Unsplash vai em cabeçalho, não na URL.
    return callUpstream(`${UNSPLASH_SEARCH_URL}?${params}`, {
        kind: 'json',
        cacheSeconds: 86_400,
        headers: { Authorization: `Client-ID ${requireKey('UNSPLASH_API_KEY')}`, 'Accept-Version': 'v1' },
    });
}

function mapTile(searchParams: URLSearchParams): Promise<Response> {
    const layer = searchParams.get('layer') ?? '';
    if (!TILE_LAYERS.has(layer)) throw new BadRequestError();

    const z = toInteger(searchParams.get('z'), 0, 18);
    const limit = 2 ** z - 1;
    const x = toInteger(searchParams.get('x'), 0, limit);
    const y = toInteger(searchParams.get('y'), 0, limit);

    const key = requireKey('OPENWEATHERMAP_API_KEY');
    return callUpstream(`${OPENWEATHER_TILES_URL}/${layer}/${z}/${x}/${y}.png?appid=${encodeURIComponent(key)}`, {
        kind: 'image',
        cacheSeconds: 3_600,
    });
}

/* ----------------------------- limite de uso ---------------------------- */

/**
 * Limite de requisições por IP (janela fixa de 1 minuto).
 *
 * Fica na memória da instância: na Vercel cada instância tem o seu contador, então é uma proteção
 * "de melhor esforço" contra abuso simples (laços, scripts). Para um limite global e rigoroso,
 * combine com uma regra de Rate Limiting no Vercel Firewall (veja o README).
 * Tiles de mapa têm um teto maior, porque uma única tela pede dezenas por vez.
 */
const WINDOW_MS = 60_000;
const MAX_TRACKED_CLIENTS = 5_000;
const hits = new Map<string, { count: number; resetAt: number }>();

const limitFor = (service: string | null): number => {
    const configured = Number(process.env.RATE_LIMIT_PER_MINUTE);
    const base = Number.isInteger(configured) && configured > 0 ? configured : 60;
    return service === 'tile' ? base * 10 : base;
};

/** Segundos até liberar, ou `0` se a requisição pode seguir. */
function rateLimitedFor(request: Request, service: string | null): number {
    // A Vercel coloca o IP real do cliente no primeiro item de x-forwarded-for.
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const key = `${ip}|${service === 'tile' ? 'tile' : 'api'}`;
    const now = Date.now();

    if (hits.size > MAX_TRACKED_CLIENTS) {
        for (const [id, entry] of hits) if (entry.resetAt <= now) hits.delete(id);
        if (hits.size > MAX_TRACKED_CLIENTS) hits.clear();
    }

    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
        hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
        return 0;
    }
    entry.count += 1;
    return entry.count > limitFor(service) ? Math.ceil((entry.resetAt - now) / 1000) : 0;
}

/* ------------------------------- handler ------------------------------- */

export async function GET(request: Request): Promise<Response> {
    if (!isSameSite(request)) return json({ error: 'forbidden' }, 403);

    const { searchParams } = new URL(request.url);
    const retryAfter = rateLimitedFor(request, searchParams.get('service'));
    if (retryAfter > 0) {
        const response = json({ error: 'rate_limited' }, 429);
        response.headers.set('retry-after', String(retryAfter));
        return response;
    }

    try {
        switch (searchParams.get('service')) {
            case 'weather':
                return await openWeather('weather', searchParams);
            case 'forecast':
                return await openWeather('forecast', searchParams);
            case 'air':
                return await airPollution(searchParams);
            case 'alerts':
                return await officialAlerts(searchParams);
            case 'geocode':
                return await reverseGeocode(searchParams);
            case 'image':
                return await cityPhoto(searchParams);
            case 'tile':
                return await mapTile(searchParams);
            default:
                throw new BadRequestError();
        }
    } catch (error) {
        if (error instanceof BadRequestError) return json({ error: 'invalid_params' }, 400);
        if (error instanceof MissingKeyError) return json({ error: 'not_configured' }, 500);
        return json({ error: 'internal_error' }, 500);
    }
}
