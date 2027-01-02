/* Recordance service worker: works offline, keeps secrets out of the cache, and shows reminder notifications. */
/* The build fills in VERSION (one per release) and three lists (vite.config.js):
   PRECACHE  what every screen needs: a new release takes over as soon as these have arrived, so an update is small (26 Dec 2026:
             everything together was 2.2 MB, and an app closed after a few seconds never got there);
   LANGS     the languages, one file each: the farmer's own one counts as needed, the others come later;
   LATER     fonts, the QR code, the PDF reader and maker: fetched quietly while the app is open, so all of it works offline too. */
const VERSION = "rc-9d54aab326", PRECACHE = ["/assets/Calculators-BOWw0un5.js","/assets/Compliance-BzHECp7R.js","/assets/Dashboard-D4eWFdUO.js","/assets/Farm-C5-3zwZx.js","/assets/ImportBox-CUTp8KL8.js","/assets/Invoices-DoOnvgMQ.js","/assets/Lots-CxZlL_nL.js","/assets/Monitor-CbCm278H.js","/assets/MyProfile-B8TYhxPD.js","/assets/Payroll-CQrxmlvu.js","/assets/PlotFiles-CcdiuwSN.js","/assets/PlotMap-D9HxReO7.js","/assets/PlotSky-C5eVLE0v.js","/assets/QuestPanel-BJv-YKeV.js","/assets/QuickAdd-xpWj0Om2.js","/assets/Reports-CEdwjn0d.js","/assets/Review-BfF3iI-C.js","/assets/Shell-K7pl3PyZ.js","/assets/Statements-DoiYA2LZ.js","/assets/Tax-Cdth4mli.js","/assets/Transactions-B9MD0dnt.js","/assets/Wazobia-B9E2CO1U.js","/assets/blocks-CZwJi2U1.js","/assets/browser-BBPDa4ZO.js","/assets/calcs-7_FS1rJc.js","/assets/csv-CYXar_CD.js","/assets/draft-Bapb9ybd.js","/assets/geo-CVinl3ee.js","/assets/index-CEcINbWg.js","/assets/index-CfviTtKE.css","/assets/index-CzfJDUle.js","/assets/index-DEfOhGGu.js","/assets/index-DmXmwtq7.js","/assets/index-ZkNJwzYp.js","/assets/index-fM7D3LWM.js","/assets/index-kToFscai.js","/assets/index-raapZH11.js","/assets/licTypes-MLFrgGUf.js","/assets/lotChoices-Cnn0pTqy.js","/assets/motion-Tex1AGAJ.js","/assets/react-B8TO8PI-.js","/assets/short-C0NMEiXo.js","/assets/supabase-C-dGZKwg.js","/assets/when-CjeiQG9x.js","/index.html"], LATER = ["/assets/atkinson-hyperlegible-mono-latin-400-normal-CmMGer93.woff2","/assets/atkinson-hyperlegible-mono-latin-500-normal-CfDLaOZW.woff2","/assets/atkinson-hyperlegible-mono-latin-600-normal-BiYyYOKJ.woff2","/assets/atkinson-hyperlegible-next-latin-400-normal-FfmJh7DR.woff2","/assets/atkinson-hyperlegible-next-latin-500-normal-gHP6TDRs.woff2","/assets/atkinson-hyperlegible-next-latin-600-normal-BBuhw47K.woff2","/assets/atkinson-hyperlegible-next-latin-700-normal-Dpiyiu63.woff2","/assets/atkinson-hyperlegible-next-latin-ext-400-normal-BalHKn7d.woff2","/assets/atkinson-hyperlegible-next-latin-ext-500-normal-CUASR3PD.woff2","/assets/atkinson-hyperlegible-next-latin-ext-600-normal-kZZEtAc7.woff2","/assets/atkinson-hyperlegible-next-latin-ext-700-normal-CBw-mJf_.woff2","/assets/doto-latin-900-normal-4WJMlB6x.woff2","/assets/doto-latin-ext-900-normal-7b41OKfP.woff2","/assets/geist-mono-latin-400-normal-DTRLJnHl.woff2","/assets/geist-mono-latin-500-normal-YINYabwD.woff2","/assets/geist-mono-latin-700-normal-DDxuFlf6.woff2","/assets/geist-mono-latin-ext-400-normal-DI-rJ0UV.woff2","/assets/geist-mono-latin-ext-500-normal-Buglb9-a.woff2","/assets/geist-mono-latin-ext-700-normal-Dk9F-MRR.woff2","/assets/invoicePdf-BjE1-chq.js","/assets/literata-latin-600-normal-A9sHopYh.woff2","/assets/literata-latin-700-normal-DYBWKELl.woff2","/assets/literata-latin-800-normal-CAgJjmlx.woff2","/assets/literata-latin-ext-600-normal-iLkdh2tW.woff2","/assets/literata-latin-ext-700-normal-Cd5BSFN5.woff2","/assets/literata-latin-ext-800-normal-YXqKKZyQ.woff2","/assets/literata-vietnamese-600-normal-CKzxoyei.woff2","/assets/literata-vietnamese-700-normal-Cmj-gDIS.woff2","/assets/literata-vietnamese-800-normal-qsFxgcG0.woff2","/assets/mono-500-DhSINlEW.ttf","/assets/pdf.min-BF10Kdvk.js","/assets/pdf.worker.min-B4AWP3mK.js","/assets/qrcode-B_eXjzpw.js","/assets/symbols-CiV3LxAt.ttf","/assets/text-400-BNKDrENk.ttf","/assets/text-400-ext-BYQDlPaW.ttf","/assets/text-700-CTRIvEBb.ttf","/assets/text-700-ext-5i5zKwCQ.ttf","/assets/web-BCYWiJX6.js","/assets/web-BVZCetEZ.js","/assets/web-CKX--lJW.js","/assets/web-D4ltxDtR.js","/assets/web-MFRw8Qkj.js","/icons/apple-touch-icon.png","/icons/favicon-32.png","/icons/icon-512.png"], LANGS = {"sw":"/assets/sw-DSJcjWFO.js","zu":"/assets/zu-CIUas9sf.js","fr":"/assets/fr-CS8o-0I4.js","pt":"/assets/pt-BNeWfEIx.js","es":"/assets/es-z62NdHsm.js"};
const SHELL = ["/", "/manifest.webmanifest", "/icons/icon-192.png", "/theme-init.js?v=9d54aab326", "/boot.css?v=9d54aab326", "/boot.js?v=9d54aab326", "/fonts/doto-900.woff2"];
// The page itself is fetched with the release in its address, so the web host's cache cannot hand over last release's page.
// A file with the same release name that the phone already has (from last release, or from a download that was cut off) is
// copied, not paid for again.
// A download that stops arriving is given up after STALL ms without a single byte and asked for again (3 tries): a line that dies
// halfway otherwise leaves the phone waiting for a file that never comes, and the update stuck (26 Dec 2026). A slow line is fine.
const STALL = 20000;
const whole = async (req, tries = 3) => {
  for (let n = 1; ; n++) {
    const stop = new AbortController(); let t; const alive = () => { clearTimeout(t); t = setTimeout(() => stop.abort(), STALL); };
    try {
      alive(); const res = await fetch(req.clone(), { signal:stop.signal }); if (!res.ok || !res.body) return res;
      const parts = [], r = res.body.getReader(); for (;;) { const { done, value } = await r.read(); if (done) break; alive(); parts.push(value); }
      const type = res.headers.get("Content-Type"); return new Response(new Blob(parts), { status:200, headers:type ? { "Content-Type":type } : {} });
    } catch (e) { if (n >= tries) throw e; } finally { clearTimeout(t); }
  }
};
const add = async (c, u) => {
  if (u.startsWith("/assets/")) { if (await c.match(u)) return; const had = await caches.match(u, { ignoreVary:true }); if (had) return c.put(u, had); }
  const res = await whole(new Request(u === "/" ? "/?v=" + VERSION.slice(3) : u, { cache:u.startsWith("/assets/") ? "default" : "reload" }));   // an app file has its release in its name: the copy the page just fetched is good
  if (res.ok) return c.put(u, res);
};
const KEEP = "rc-keep", MINE = /^rc-[0-9a-f]{6,}$/;   // KEEP: the farmer's language, written by the page (src/lib/update.js), so a new release brings it along
const lang = () => caches.open(KEEP).then(c => c.match("/__lang")).then(r => r ? r.text() : "").catch(() => "");
// What the phone already has from the last release costs nothing: it is copied first, whatever list it is on.
const copy = async (c, u) => { if (await c.match(u)) return true; const had = u.startsWith("/assets/") && await caches.match(u, { ignoreVary:true }); if (had) await c.put(u, had); return !!had; };
// Two files at a time, in this order, so the download never crowds out the page being opened.
const fetchAll = (c, list) => { const line = [...list], work = async () => { for (let u; (u = line.shift());) await add(c, u); }; return Promise.all([work(), work()]); };
// A release takes over only when every file its screens need has arrived. If the connection drops, the old release stays in
// charge and the phone carries on from there next time. The page goes in last.
self.addEventListener("install", e => e.waitUntil(caches.open(VERSION).then(async c => {
  for (const u of [...LATER, ...Object.values(LANGS)]) await copy(c, u);
  const own = await lang(), before = (await caches.keys()).some(k => MINE.test(k) && k !== VERSION);
  // The language is not known yet (the last release did not write it down): all of them, so no farmer loses his after an update.
  const words = LANGS[own] ? [LANGS[own]] : own === "en" || !before ? [] : Object.values(LANGS);
  const first = u => (/\/assets\/(index|react|supabase|motion|Shell)/.test(u) ? 0 : 1), all = [...SHELL, ...PRECACHE].filter(u => u !== "/" && u !== "/index.html").sort((a, b) => first(a) - first(b));
  await fetchAll(c, [...new Set([...all, ...words])]);
  await add(c, "/"); const page = await c.match("/"); if (!page) throw new Error("no page"); await c.put("/index.html", page);
  await self.skipWaiting();
})));
// The rest, asked for by the app once it stands and the line is free. On a weak or costly line only what is likely needed soon.
let filling = null;
const fill = weak => filling ||= caches.open(VERSION).then(async c => {
  const own = LANGS[await lang()], fonts = LATER.filter(u => /\.woff2$/.test(u)), qr = LATER.filter(u => /qrcode/.test(u)), rest = LATER.filter(u => !fonts.includes(u) && !qr.includes(u));
  for (const u of [...(own ? [own] : []), ...qr, ...(weak ? [] : [...fonts, ...rest, ...Object.values(LANGS)])]) await add(c, u).catch(() => {});
}).finally(() => { filling = null; });
// The release before this one is kept too: a page opened from the old copy can still fetch its own screens after the
// new release takes over. Older ones are deleted.
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => { const old = ks.filter(k => MINE.test(k) && k !== VERSION); return Promise.all(old.slice(0, -1).map(k => caches.delete(k))); }).then(() => self.clients.claim())));
// Look in this release's store first, then in the one kept from the release before. (caches.match on its own searches the
// oldest store first, which could hand back last release's icon or page under the same name.)
const look = (req) => caches.open(VERSION).then(c => c.match(req, { ignoreVary:true })).then(h => h || caches.match(req, { ignoreVary:true }));
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  // Only our own files are ever cached. Sign-in, database and function calls always go straight to the network.
  if (r.method !== "GET" || u.origin !== self.location.origin || u.pathname.startsWith("/functions") || u.pathname.startsWith("/auth") || u.pathname.startsWith("/rest")) return;
  if (r.mode === "navigate") {
    // The app page: this release's stored copy, at once. A newer release downloads in the background (the browser checks for
    // one at every open) and shows the next time the app is opened, so an update never makes a farmer wait (24 Dec 2026: on a
    // weak line the newest page won, and the phone then had to fetch a whole release before anything showed). A page is never
    // written into another release's store. Other pages: the network first, the stored copy after 6 s.
    const app = u.pathname === "/" || u.pathname === "/index.html";
    if (app) { e.respondWith(caches.open(VERSION).then(c => c.match("/", { ignoreVary:true })).then(h => h || fetch(r).catch(() => look("/").then(x => x || Response.error())))); return; }
    const stored = () => look(u.pathname).then(h => h || look("/"));
    e.respondWith(new Promise(done => {
      let over = false; const give = x => { if (!over) { over = true; done(x); } };
      const t = setTimeout(() => stored().then(h => h && give(h)), 6000), n = fetch(r);
      e.waitUntil(n.catch(() => {}));
      n.then(res => { clearTimeout(t); give(res); }, () => { clearTimeout(t); give(stored().then(h => h || Response.error())); });
    })); return;
  }
  // App files have a new name every release, so matching on the address alone is safe ("ignoreVary": a server that
  // varies by Origin would otherwise make the stored copy look different from the page's own request).
  e.respondWith(look(r).then(hit => hit || fetch(r).then(res => { if (res.ok && (u.pathname.startsWith("/assets/") || u.pathname.startsWith("/icons/"))) { const c = res.clone(); caches.open(VERSION).then(x => x.put(r, c)); } return res; })).catch(() => Response.error()));
});
// The page asks which release is in charge (src/lib/update.js), to say when a newer one is ready.
self.addEventListener("message", e => { if (e.data === "release") e.ports[0]?.postMessage(VERSION); else if (e.data?.fill) e.waitUntil(fill(!!e.data.weak)); });

self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(String(d.title || "Recordance").slice(0, 80), { body: String(d.body || "").slice(0, 500), icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", tag: "recordance-reminder", renotify: true, data: { url: "/" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => { const c = cs.find(x => x.url.startsWith(self.location.origin)); return c ? c.focus() : self.clients.openWindow("/"); }));
});
