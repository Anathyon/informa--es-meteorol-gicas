/**
 * @jest-environment node
 */
import { GET } from '../../api/proxy';

const OWM_KEY = 'SEGREDO-OWM-123';
const UNSPLASH_KEY = 'SEGREDO-UNSPLASH-456';

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

const call = (query: string, headers: Record<string, string> = {}) =>
    GET(new Request(`https://app.example.com/api/proxy?${query}`, { headers }));

const upstreamJson = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
    mockFetch.mockReset();
    process.env.OPENWEATHERMAP_API_KEY = OWM_KEY;
    process.env.UNSPLASH_API_KEY = UNSPLASH_KEY;
});

describe('proxy: clima', () => {
    it('chama a OpenWeatherMap com a chave do SERVIDOR e parâmetros fixos', async () => {
        mockFetch.mockResolvedValue(upstreamJson({ name: 'Recife' }));
        const response = await call('service=weather&lat=-8.0476123&lon=-34.877');

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ name: 'Recife' });

        const url = new URL(mockFetch.mock.calls[0][0] as string);
        expect(url.origin + url.pathname).toBe('https://api.openweathermap.org/data/2.5/weather');
        expect(url.searchParams.get('appid')).toBe(OWM_KEY);
        expect(url.searchParams.get('lat')).toBe('-8.048'); // arredondado
        expect(url.searchParams.get('units')).toBe('metric');
    });

    it('a chave NUNCA aparece na resposta (corpo nem cabeçalhos)', async () => {
        mockFetch.mockResolvedValue(upstreamJson({ ok: true }));
        const response = await call('service=forecast&q=Recife');
        const everything = JSON.stringify([...response.headers.entries()]) + (await response.text());
        expect(everything).not.toContain(OWM_KEY);
    });

    it('texto malicioso não consegue injetar parâmetros (inclusive um appid próprio)', async () => {
        mockFetch.mockResolvedValue(upstreamJson({}));
        await call(`service=weather&q=${encodeURIComponent('Recife&appid=roubada&units=imperial')}`);

        const url = new URL(mockFetch.mock.calls[0][0] as string);
        expect(url.searchParams.getAll('appid')).toEqual([OWM_KEY]);
        expect(url.searchParams.get('units')).toBe('metric');
        expect(url.searchParams.get('q')).toBe('Recife&appid=roubada&units=imperial');
    });

    it('geocodificação devolve o município (não bairro/distrito) vindo do Nominatim', async () => {
        mockFetch.mockResolvedValue(
            upstreamJson({ name: 'São Cipriano', address: { suburb: 'São Cipriano', municipality: 'Meruoca', state: 'Ceará' } }),
        );
        const response = await call('service=geocode&lat=-3.5381234&lon=-40.4549');

        const url = new URL(mockFetch.mock.calls[0][0] as string);
        expect(url.hostname).toBe('nominatim.openstreetmap.org');
        expect(url.searchParams.get('zoom')).toBe('10');
        expect(url.searchParams.get('lat')).toBe('-3.538');
        expect(await response.json()).toEqual({ name: 'Meruoca', state: 'Ceará' });
    });

    it('geocodificação: prefere cidade a município e a condado', async () => {
        mockFetch.mockResolvedValue(upstreamJson({ address: { county: 'New York County', city: 'Nova Iorque', state: 'Nova Iorque' } }));
        const response = await call('service=geocode&lat=40.7&lon=-73.9');
        expect(await response.json()).toEqual({ name: 'Nova Iorque', state: 'Nova Iorque' });
    });

    it('geocodificação: se o Nominatim falhar, usa a OpenWeatherMap (chave só no servidor)', async () => {
        mockFetch
            .mockResolvedValueOnce(upstreamJson({}, 503))
            .mockResolvedValueOnce(upstreamJson([{ name: 'Meruoca', state: 'Ceará' }]));
        const response = await call('service=geocode&lat=-3.5&lon=-40.4');

        const url = new URL(mockFetch.mock.calls[1][0] as string);
        expect(url.pathname).toBe('/geo/1.0/reverse');
        expect(url.searchParams.getAll('appid')).toEqual([OWM_KEY]);
        const text = await response.text();
        expect(text).not.toContain(OWM_KEY);
        expect(JSON.parse(text)).toEqual({ name: 'Meruoca', state: 'Ceará' });
    });

    it('geocodificação: 404 quando nenhum serviço sabe o lugar (ex.: oceano)', async () => {
        mockFetch.mockResolvedValue(upstreamJson({ error: 'Unable to geocode' }));
        const response = await call('service=geocode&lat=0&lon=-30');
        expect(response.status).toBe(404);
    });

    it('serve em cache na borda', async () => {
        mockFetch.mockResolvedValue(upstreamJson({}));
        const response = await call('service=air&lat=1&lon=2');
        expect(response.headers.get('cache-control')).toMatch(/s-maxage=900/);
    });
});

describe('proxy: validação', () => {
    it.each([
        ['serviço desconhecido', 'service=admin'],
        ['sem serviço', ''],
        ['latitude fora da faixa', 'service=weather&lat=95&lon=0'],
        ['coordenada não numérica', 'service=weather&lat=abc&lon=0'],
        ['sem localização', 'service=weather'],
        ['nome vazio', 'service=weather&q=%20%20'],
        ['nome longo demais', `service=weather&q=${'x'.repeat(101)}`],
        ['camada fora da allowlist', 'service=tile&layer=../../etc&z=1&x=0&y=0'],
        ['tile fora do mapa', 'service=tile&layer=temp_new&z=2&x=9&y=0'],
        ['zoom decimal', 'service=tile&layer=temp_new&z=1.5&x=0&y=0'],
        ['foto sem termo', 'service=image'],
    ])('rejeita com 400: %s', async (_name, query) => {
        const response = await call(query);
        expect(response.status).toBe(400);
        expect(mockFetch).not.toHaveBeenCalled();
    });
});

describe('proxy: origem', () => {
    it('bloqueia chamadas feitas por outros sites', async () => {
        const response = await call('service=weather&q=Recife', { origin: 'https://site-malicioso.com' });
        expect(response.status).toBe(403);
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it('bloqueia "Sec-Fetch-Site: cross-site"', async () => {
        const response = await call('service=weather&q=Recife', { 'sec-fetch-site': 'cross-site' });
        expect(response.status).toBe(403);
    });

    it('aceita o próprio site', async () => {
        mockFetch.mockResolvedValue(upstreamJson({}));
        const response = await call('service=weather&q=Recife', {
            origin: 'https://app.example.com',
            'sec-fetch-site': 'same-origin',
        });
        expect(response.status).toBe(200);
    });
});

describe('proxy: erros do serviço externo', () => {
    it('repassa "não encontrado" e limite de uso', async () => {
        mockFetch.mockResolvedValueOnce(upstreamJson({ cod: '404' }, 404));
        expect((await call('service=weather&q=Xyz')).status).toBe(404);
        mockFetch.mockResolvedValueOnce(upstreamJson({}, 429));
        expect((await call('service=weather&q=Xyz')).status).toBe(429);
    });

    it('chave recusada vira 502 genérico, sem vazar detalhes', async () => {
        mockFetch.mockResolvedValue(upstreamJson({ message: `Invalid API key ${OWM_KEY}` }, 401));
        const response = await call('service=weather&q=Recife');
        expect(response.status).toBe(502);
        expect(await response.text()).not.toContain(OWM_KEY);
    });

    it('falha de rede/timeout vira 504', async () => {
        mockFetch.mockRejectedValue(new Error('timeout'));
        expect((await call('service=weather&q=Recife')).status).toBe(504);
    });

    it('sem chave configurada responde "not_configured" (sem chamar ninguém)', async () => {
        delete process.env.OPENWEATHERMAP_API_KEY;
        const response = await call('service=weather&q=Recife');
        expect(response.status).toBe(500);
        expect(await response.json()).toEqual({ error: 'not_configured' });
        expect(mockFetch).not.toHaveBeenCalled();
    });
});

describe('proxy: imagens e tiles', () => {
    it('envia a chave do Unsplash em cabeçalho, não na URL', async () => {
        mockFetch.mockResolvedValue(upstreamJson({ results: [] }));
        await call('service=image&query=Recife');

        const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
        expect(url).not.toContain(UNSPLASH_KEY);
        expect((init.headers as Record<string, string>).Authorization).toBe(`Client-ID ${UNSPLASH_KEY}`);
    });

    it('devolve o tile como imagem, com cache', async () => {
        mockFetch.mockResolvedValue(new Response(new Uint8Array([137, 80, 78, 71]), { status: 200 }));
        const response = await call('service=tile&layer=temp_new&z=3&x=2&y=4');

        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toBe('image/png');
        expect(response.headers.get('cache-control')).toMatch(/s-maxage=3600/);
        expect(String(mockFetch.mock.calls[0][0])).toContain('/temp_new/3/2/4.png');
    });
});
