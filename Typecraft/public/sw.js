const name = "typecraft-v1";
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const c = await caches.open(name);
      const r = await fetch("/", { cache: "reload" });
      const html = await r.clone().text();
      if (!r.ok || !html.includes("/assets/")) return;
      await c.addAll(
        [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(
          (m) => m[1],
        ),
      );
      await c.put("/", r);
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (
    e.request.method !== "GET" ||
    u.origin !== location.origin ||
    !(u.pathname === "/" || u.pathname.startsWith("/assets/"))
  )
    return;
  e.respondWith(
    (async () => {
      const c = await caches.open(name);
      try {
        const r = await fetch(e.request);
        if (r.ok && !r.redirected) await c.put(e.request, r.clone());
        return r;
      } catch {
        return (await c.match(e.request)) || Response.error();
      }
    })(),
  );
});
