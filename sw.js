/* Recordance service worker: works offline, keeps secrets out of the cache, and shows reminder notifications. */
/* The build fills in VERSION (one per release) and PRECACHE (every file of the app), so the whole app, including parts
   not opened yet (passport QR code, PDF statement reader), works offline after the first visit. */
const VERSION = "rc-3c5d0bc193", PRECACHE = ["/assets/PlotFiles-FtQCclLQ.js","/assets/PlotMap-PNoId4Si.js","/assets/Shell-Bm60iJaN.js","/assets/atkinson-hyperlegible-mono-latin-400-normal-CmMGer93.woff2","/assets/atkinson-hyperlegible-mono-latin-500-normal-CfDLaOZW.woff2","/assets/atkinson-hyperlegible-mono-latin-600-normal-BiYyYOKJ.woff2","/assets/atkinson-hyperlegible-next-latin-400-normal-FfmJh7DR.woff2","/assets/atkinson-hyperlegible-next-latin-500-normal-gHP6TDRs.woff2","/assets/atkinson-hyperlegible-next-latin-600-normal-BBuhw47K.woff2","/assets/atkinson-hyperlegible-next-latin-700-normal-Dpiyiu63.woff2","/assets/atkinson-hyperlegible-next-latin-ext-400-normal-BalHKn7d.woff2","/assets/atkinson-hyperlegible-next-latin-ext-500-normal-CUASR3PD.woff2","/assets/atkinson-hyperlegible-next-latin-ext-600-normal-kZZEtAc7.woff2","/assets/atkinson-hyperlegible-next-latin-ext-700-normal-CBw-mJf_.woff2","/assets/charts-D4DSvxxx.js","/assets/doto-latin-900-normal-4WJMlB6x.woff2","/assets/doto-latin-ext-900-normal-7b41OKfP.woff2","/assets/es-X-vAFD82.js","/assets/fr-C1DK-PTL.js","/assets/geist-mono-latin-400-normal-DTRLJnHl.woff2","/assets/geist-mono-latin-500-normal-YINYabwD.woff2","/assets/geist-mono-latin-700-normal-DDxuFlf6.woff2","/assets/geist-mono-latin-ext-400-normal-DI-rJ0UV.woff2","/assets/geist-mono-latin-ext-500-normal-Buglb9-a.woff2","/assets/geist-mono-latin-ext-700-normal-Dk9F-MRR.woff2","/assets/index-9d14e-mI.js","/assets/index-9t2_79Xu.js","/assets/index-BUoM2JZ4.js","/assets/index-BqO1MY0A.js","/assets/index-CEcINbWg.js","/assets/index-CfviTtKE.css","/assets/index-DC5cKtRQ.js","/assets/index-KPNxTZQI.js","/assets/index-VlE3XZqB.js","/assets/invoicePdf-B1BFfEpH.js","/assets/literata-latin-600-normal-A9sHopYh.woff2","/assets/literata-latin-700-normal-DYBWKELl.woff2","/assets/literata-latin-800-normal-CAgJjmlx.woff2","/assets/literata-latin-ext-600-normal-iLkdh2tW.woff2","/assets/literata-latin-ext-700-normal-Cd5BSFN5.woff2","/assets/literata-latin-ext-800-normal-YXqKKZyQ.woff2","/assets/literata-vietnamese-600-normal-CKzxoyei.woff2","/assets/literata-vietnamese-700-normal-Cmj-gDIS.woff2","/assets/literata-vietnamese-800-normal-qsFxgcG0.woff2","/assets/mono-500-DhSINlEW.ttf","/assets/motion-CsQStJAW.js","/assets/pdf.min-BF10Kdvk.js","/assets/pdf.worker.min-DuKM9RFv.js","/assets/pt-CTuUX-_r.js","/assets/qrcode-DrdEENDS.js","/assets/react-DAnFPKhx.js","/assets/supabase-CB7MGzWB.js","/assets/sw-IQ13RJRB.js","/assets/symbols-CiV3LxAt.ttf","/assets/text-400-BNKDrENk.ttf","/assets/text-400-ext-BYQDlPaW.ttf","/assets/text-700-CTRIvEBb.ttf","/assets/text-700-ext-5i5zKwCQ.ttf","/assets/web-BCYWiJX6.js","/assets/web-BVZCetEZ.js","/assets/web-C5cyAzMe.js","/assets/web-CQi59hBh.js","/assets/web-DpIouAwI.js","/assets/web-MFRw8Qkj.js","/assets/zu-BGb4K9Ue.js","/icons/apple-touch-icon.png","/icons/favicon-32.png","/icons/icon-512.png","/index.html"];
const SHELL = ["/", "/manifest.webmanifest", "/icons/icon-192.png", "/theme-init.js?v=3c5d0bc193", "/boot.css?v=3c5d0bc193", "/boot.js?v=3c5d0bc193", "/fonts/doto-900.woff2"];
const BIG = u => /pdf|\.ttf$/i.test(u);   // the PDF reader, the invoice PDF maker and its fonts: stored last
// The page itself is fetched with the release in its address, so the web host's cache cannot hand over last release's page.
// A file with the same release name that the phone already has (from last release, or from a download that was cut off) is
// copied, not paid for again.
const add = async (c, u) => {
  if (u.startsWith("/assets/")) { if (await c.match(u)) return; const had = await caches.match(u, { ignoreVary:true }); if (had) return c.put(u, had); }
  const res = await fetch(new Request(u === "/" ? "/?v=" + VERSION.slice(3) : u, { cache:u.startsWith("/assets/") ? "default" : "reload" }));   // an app file has its release in its name: the copy the page just fetched is good
  if (res.ok) return c.put(u, res);
};
// A release takes over only when every file its screens need has arrived. If the connection drops, the old release stays in
// charge and the phone carries on from there next time. The big PDF files may follow later. The page goes in last.
self.addEventListener("install", e => e.waitUntil(caches.open(VERSION).then(async c => {
  const all = [...new Set([...SHELL, ...PRECACHE])].filter(u => u !== "/" && u !== "/index.html");
  // What the first screen needs comes first, and only two at a time, so the download never crowds out the page being opened.
  const need = u => (/\/assets\/(index|react|supabase|motion|Shell)/.test(u) ? 0 : u.startsWith("/assets/") && !u.endsWith(".js") ? 2 : 1);
  const line = all.filter(u => !BIG(u)).sort((a, b) => need(a) - need(b)), work = async () => { for (let u; (u = line.shift());) await add(c, u); };
  await Promise.all([work(), work()]);
  await add(c, "/"); const page = await c.match("/"); if (!page) throw new Error("no page"); await c.put("/index.html", page);
  for (const u of all.filter(BIG)) await add(c, u).catch(() => {});
  await self.skipWaiting();
})));
// The release before this one is kept too: a page opened from the old copy can still fetch its own screens after the
// new release takes over. Older ones are deleted.
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => { const old = ks.filter(k => k !== VERSION); return Promise.all(old.slice(0, -1).map(k => caches.delete(k))); }).then(() => self.clients.claim())));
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
  e.respondWith(look(r).then(hit => hit || fetch(r).then(res => { if (res.ok && (u.pathname.startsWith("/assets/") || u.pathname.startsWith("/icons/"))) { const c = res.clone(); caches.open(VERSION).then(x => x.put(r, c)); } return res; })));
});
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(String(d.title || "Recordance").slice(0, 80), { body: String(d.body || "").slice(0, 200), icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", tag: "recordance-reminder", renotify: true, data: { url: "/" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => { const c = cs.find(x => x.url.startsWith(self.location.origin)); return c ? c.focus() : self.clients.openWindow("/"); }));
});
