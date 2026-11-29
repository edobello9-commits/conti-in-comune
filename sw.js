// Service worker: l'app si apre anche senza rete.
// Pagina: prima la rete, poi la copia salvata. Librerie, font e icone: copia salvata, aggiornata in background.
// Le chiamate al database non passano da qui: le modifiche offline le gestisce l'app.
const C = "conti-v2";
const SHELL = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon.svg"];
const LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c => c.addAll(SHELL).then(() => c.add(new Request(LIB, {mode: "cors"}))).catch(() => {})));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const cacheable = u => u.origin === self.location.origin || u.hostname === "cdn.jsdelivr.net" || u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com";
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(C).then(c => c.put("./", copy)); } return r; })
      .catch(() => caches.match("./")));
    return;
  }
  const u = new URL(req.url);
  if (!cacheable(u)) return;
  e.respondWith(caches.open(C).then(c => c.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  })));
});
