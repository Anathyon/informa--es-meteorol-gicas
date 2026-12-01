/* Service Worker — Informações Meteorológicas
 *
 * Estratégias:
 *  - Navegação (HTML): rede primeiro, com a última cópia como reserva offline. Assim cada
 *    deploy chega ao usuário na hora (o SW anterior servia o index.html do cache para sempre
 *    e, após um deploy, apontava para arquivos .js que já não existiam).
 *  - /assets/* (nomes com hash, imutáveis): cache primeiro.
 *  - Ícones/manifest do próprio site e imagens de terceiros (fotos, bandeiras): atualiza em
 *    segundo plano, respondendo do cache enquanto isso.
 *  - Chamadas de API e tiles de mapa passam direto: o app guarda o último clima por conta própria.
 *
 * Para publicar uma nova versão do próprio SW, incremente VERSION.
 */
const VERSION = 'v2';
const SHELL_CACHE = `shell-${VERSION}`;
const ASSET_CACHE = `assets-${VERSION}`;
const IMAGE_CACHE = `images-${VERSION}`;
const CURRENT_CACHES = [SHELL_CACHE, ASSET_CACHE, IMAGE_CACHE];

const SHELL_URLS = ['/', '/manifest.json', '/pwa-icon-192.png', '/pwa-icon-512.png', '/icon/icon.png'];
const MAX_IMAGES = 80;
const IMAGE_HOSTS = ['images.unsplash.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com'];

/**
 * Pré-carrega os arquivos do build (com hash no nome) lendo o próprio index.html e, a partir
 * deles, os chunks e fontes referenciados. Sem isso, os arquivos só entrariam no cache em uma
 * SEGUNDA visita, e abrir o app offline logo após a instalação resultaria em tela em branco.
 */
async function precacheBuild() {
  const shell = await caches.open(SHELL_CACHE);
  const assets = await caches.open(ASSET_CACHE);

  const page = await fetch('/', { cache: 'reload' });
  if (!page.ok) return;
  await shell.put('/', page.clone());
  const html = await page.text();

  const queue = Array.from(html.matchAll(/["'(](\/assets\/[^"')\s]+\.(?:js|css))/g), (match) => match[1]);
  const seen = new Set();

  while (queue.length > 0 && seen.size < 40) {
    const url = queue.shift();
    if (seen.has(url)) continue;
    seen.add(url);
    try {
      const response = await fetch(url);
      if (!response.ok) continue;
      await assets.put(url, response.clone());
      if (/\.(?:js|css)$/.test(url)) {
        const text = await response.text();
        // Chunks (import("./X.js"), "assets/X.css") e as fontes latinas referenciadas pelo CSS.
        for (const match of text.matchAll(/(?:assets\/|\.\/)([\w-]+\.(?:js|css)|[\w-]*latin[\w-]*\.woff2)/g)) {
          queue.push(`/assets/${match[1]}`);
        }
      }
    } catch {
      /* um arquivo que falhou não impede os demais */
    }
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      // Cada arquivo é adicionado separadamente: um 404 não pode impedir a instalação inteira
      // (com `cache.addAll`, um único arquivo ausente derrubava o service worker).
      Promise.allSettled([...SHELL_URLS.map((url) => cache.add(url)), precacheBuild()]),
    ),
  );
  // Sem skipWaiting aqui: a nova versão espera o usuário aceitar a atualização.
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => !CURRENT_CACHES.includes(name)).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - maxItems)).map((key) => cache.delete(key)));
}

async function networkFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put('/', response.clone());
    return response;
  } catch {
    return (await cache.match('/')) || Response.error();
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(request, cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const refresh = fetch(request)
    .then((response) => {
      // Respostas "opacas" (status 0) de imagens de outros domínios também podem ser guardadas.
      if (response.ok || response.type === 'opaque') {
        cache.put(request, response.clone()).then(() => maxItems && trimCache(cacheName, maxItems));
      }
      return response;
    })
    .catch(() => undefined);
  return cached || (await refresh) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }

  if (url.origin === self.location.origin) {
    if (url.pathname === '/sw.js') return;
    if (url.pathname.startsWith('/assets/')) {
      event.respondWith(cacheFirst(request, ASSET_CACHE));
    } else if (SHELL_URLS.includes(url.pathname)) {
      event.respondWith(staleWhileRevalidate(request, SHELL_CACHE));
    }
    return;
  }

  if (request.destination === 'image' && IMAGE_HOSTS.includes(url.hostname)) {
    event.respondWith(staleWhileRevalidate(request, IMAGE_CACHE, MAX_IMAGES));
  }
});
