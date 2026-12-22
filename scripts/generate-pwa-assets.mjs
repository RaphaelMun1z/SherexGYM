import { createHash } from 'node:crypto';
import { cp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const outputDirectory = path.resolve('site');
const indexPath = path.join(outputDirectory, 'index.html');
const baseUrl = (process.env.PWA_BASE_URL ?? 'SherexGYM/site').replace(/^\/+|\/+$/g, '');
const basePath = `/${baseUrl}/`;

let indexHtml = await readFile(indexPath, 'utf8');
indexHtml = indexHtml
  .replaceAll('assets/node_modules/', 'assets/vendor/')
  .replace(/(src|href)="\/(?!\/)/g, `$1="${basePath}`)
  .replace(
    '</head>',
    `<base href="${basePath}"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Sherex GYM"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="manifest" href="${basePath}manifest.webmanifest"><link rel="apple-touch-icon" href="${basePath}icons/apple-touch-icon.png"><script src="${basePath}register-service-worker.js" defer></script></head>`,
  )
  .replace('shrink-to-fit=no', 'shrink-to-fit=no, viewport-fit=cover');
await writeFile(indexPath, indexHtml);
await writeFile(path.join(outputDirectory, '404.html'), indexHtml);
const expoAssetsDirectory = path.join(outputDirectory, 'assets', 'node_modules');
const vendorAssetsDirectory = path.join(outputDirectory, 'assets', 'vendor');
await cp(expoAssetsDirectory, vendorAssetsDirectory, { recursive: true, force: true });
await rm(expoAssetsDirectory, { recursive: true, force: true });

async function listFiles(directory, relativeDirectory = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relativePath = path.join(relativeDirectory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await listFiles(path.join(directory, entry.name), relativePath));
    } else {
      files.push(relativePath);
    }
  }
  return files;
}

const files = (await listFiles(outputDirectory))
  .filter((file) => file !== 'service-worker.js')
  .sort();
for (const file of files.filter((entry) => entry.endsWith('.js') && entry.split(path.sep)[0] === '_expo')) {
  const filePath = path.join(outputDirectory, file);
  const source = await readFile(filePath, 'utf8');
  const rewritten = source
    .replace(/(["'])\/(_expo|assets)\//g, (_match, quote, folder) => `${quote}/${baseUrl}/${folder}/`)
    .replaceAll('assets/node_modules/', 'assets/vendor/');
  if (rewritten !== source) await writeFile(filePath, rewritten);
}
const hash = createHash('sha256');
for (const file of files) {
  hash.update(file);
  hash.update(await readFile(path.join(outputDirectory, file)));
}
const buildVersion = hash.digest('hex').slice(0, 12);
const escapedBasePath = basePath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const bundleUrlPattern = new RegExp(
  `(${escapedBasePath}_expo/static/js/web/[^"'\\s]+\\.js)(?=["'])`,
  'g',
);
for (const file of files.filter((entry) => entry.endsWith('.js') && entry.split(path.sep)[0] === '_expo')) {
  const filePath = path.join(outputDirectory, file);
  const source = await readFile(filePath, 'utf8');
  const cacheBusted = source.replace(bundleUrlPattern, `$1?v=${buildVersion}`);
  if (cacheBusted !== source) await writeFile(filePath, cacheBusted);
}
indexHtml = indexHtml.replace(bundleUrlPattern, `$1?v=${buildVersion}`);
await writeFile(indexPath, indexHtml);
await writeFile(path.join(outputDirectory, '404.html'), indexHtml);

const cacheHash = createHash('sha256');
for (const file of files) {
  cacheHash.update(file);
  cacheHash.update(await readFile(path.join(outputDirectory, file)));
}
const cacheName = `sherex-gym-${cacheHash.digest('hex').slice(0, 12)}`;
const precacheUrls = files.map((file) =>
  file.split(path.sep).map((part) => encodeURIComponent(part)).join('/'),
);

const serviceWorker = `
const CACHE_NAME = ${JSON.stringify(cacheName)};
const PRECACHE_URLS = ${JSON.stringify(precacheUrls)};
const APP_INDEX_URL = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS.map((url) => new URL(url, self.registration.scope).href)))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith('sherex-gym-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => (await caches.match(request)) ?? (await caches.match(APP_INDEX_URL))),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});
`;

await writeFile(path.join(outputDirectory, 'service-worker.js'), serviceWorker.trimStart());
