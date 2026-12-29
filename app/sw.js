// Guarda o app no telemóvel para abrir sem internet. Só toca em ficheiros do próprio app:
// os pedidos à base privada nunca passam por aqui nem ficam em cache.
const CACHE = "projeto-x-v1";

self.addEventListener("install", (e) => {
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const resp = await fetch("./", { cache: "no-store" });
      const html = await resp.clone().text();
      await cache.put("./", resp);
      const ficheiros = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((m) => m[1]);
      await cache.addAll([...new Set([...ficheiros, "./icone-192.png"])]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      for (const n of await caches.keys()) if (n.startsWith("projeto-x-") && n !== CACHE) await caches.delete(n);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request)
        .then(async (r) => {
          if (r.ok) await (await caches.open(CACHE)).put("./", r.clone());
          return r;
        })
        .catch(() => caches.match("./", { ignoreVary: true })),
    );
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreVary: true }).then(
      (guardado) =>
        guardado ||
        fetch(e.request).then(async (r) => {
          if (r.ok) await (await caches.open(CACHE)).put(e.request, r.clone());
          return r;
        }),
    ),
  );
});
