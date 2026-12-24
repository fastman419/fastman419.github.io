/* Recordance service worker: works offline, keeps secrets out of the cache, and shows reminder notifications. */
/* The build fills in VERSION (one per release) and PRECACHE (every file of the app), so the whole app, including parts
   not opened yet (passport QR code, PDF statement reader), works offline after the first visit. */
const VERSION = "rc-76620e360d", PRECACHE = ["/assets/Shell-B0KBSnD-.js","/assets/atkinson-hyperlegible-mono-latin-400-normal-CmMGer93.woff2","/assets/atkinson-hyperlegible-mono-latin-500-normal-CfDLaOZW.woff2","/assets/atkinson-hyperlegible-mono-latin-600-normal-BiYyYOKJ.woff2","/assets/atkinson-hyperlegible-next-latin-400-normal-FfmJh7DR.woff2","/assets/atkinson-hyperlegible-next-latin-500-normal-gHP6TDRs.woff2","/assets/atkinson-hyperlegible-next-latin-600-normal-BBuhw47K.woff2","/assets/atkinson-hyperlegible-next-latin-700-normal-Dpiyiu63.woff2","/assets/atkinson-hyperlegible-next-latin-ext-400-normal-BalHKn7d.woff2","/assets/atkinson-hyperlegible-next-latin-ext-500-normal-CUASR3PD.woff2","/assets/atkinson-hyperlegible-next-latin-ext-600-normal-kZZEtAc7.woff2","/assets/atkinson-hyperlegible-next-latin-ext-700-normal-CBw-mJf_.woff2","/assets/charts-D4DSvxxx.js","/assets/doto-latin-900-normal-4WJMlB6x.woff2","/assets/doto-latin-ext-900-normal-7b41OKfP.woff2","/assets/es-C0XlMamR.js","/assets/fr-fqnN59Bc.js","/assets/geist-mono-latin-400-normal-DTRLJnHl.woff2","/assets/geist-mono-latin-500-normal-YINYabwD.woff2","/assets/geist-mono-latin-700-normal-DDxuFlf6.woff2","/assets/geist-mono-latin-ext-400-normal-DI-rJ0UV.woff2","/assets/geist-mono-latin-ext-500-normal-Buglb9-a.woff2","/assets/geist-mono-latin-ext-700-normal-Dk9F-MRR.woff2","/assets/index-1P-PZNy1.js","/assets/index-BdW7gAki.js","/assets/index-C3a9QsDu.js","/assets/index-CEcINbWg.js","/assets/index-CfviTtKE.css","/assets/index-CjJ63xcK.js","/assets/index-Cw7qN08v.js","/assets/index-DoU_O0md.js","/assets/index-s8vpXuFZ.js","/assets/invoicePdf-BuaDT6ha.js","/assets/literata-latin-600-normal-A9sHopYh.woff2","/assets/literata-latin-700-normal-DYBWKELl.woff2","/assets/literata-latin-800-normal-CAgJjmlx.woff2","/assets/literata-latin-ext-600-normal-iLkdh2tW.woff2","/assets/literata-latin-ext-700-normal-Cd5BSFN5.woff2","/assets/literata-latin-ext-800-normal-YXqKKZyQ.woff2","/assets/literata-vietnamese-600-normal-CKzxoyei.woff2","/assets/literata-vietnamese-700-normal-Cmj-gDIS.woff2","/assets/literata-vietnamese-800-normal-qsFxgcG0.woff2","/assets/mono-500-DhSINlEW.ttf","/assets/motion-CsQStJAW.js","/assets/pdf.min-BF10Kdvk.js","/assets/pdf.worker.min-3lfBphgW.js","/assets/pt-lFkY7ja3.js","/assets/qrcode-DrdEENDS.js","/assets/react-DAnFPKhx.js","/assets/supabase-CB7MGzWB.js","/assets/sw-BwmmTrgp.js","/assets/symbols-CiV3LxAt.ttf","/assets/text-400-BNKDrENk.ttf","/assets/text-400-ext-BYQDlPaW.ttf","/assets/text-700-CTRIvEBb.ttf","/assets/text-700-ext-5i5zKwCQ.ttf","/assets/web-BCYWiJX6.js","/assets/web-BVZCetEZ.js","/assets/web-DDeIl5Cy.js","/assets/web-DpIouAwI.js","/assets/web-MFRw8Qkj.js","/assets/web-_K9fdDjg.js","/assets/zu-Cl-PD6EY.js","/icons/apple-touch-icon.png","/icons/favicon-32.png","/icons/icon-512.png","/index.html"];
const SHELL = ["/", "/manifest.webmanifest", "/icons/icon-192.png", "/theme-init.js?v=76620e360d", "/boot.css?v=76620e360d", "/boot.js?v=76620e360d", "/fonts/doto-900.woff2"];
// One missing file must not stop the rest from being stored, so each is added on its own. The big PDF reader goes last,
// so on a weak connection the files every screen needs are stored first.
const BIG = u => /pdf|\.ttf$/i.test(u);   // the PDF reader, the invoice PDF maker and its fonts: stored last
// The page itself is fetched with the release in its address, so the web host's cache cannot hand over last release's page.
const add = (c, u) => u === "/" ? fetch(new Request("/?v=" + VERSION.slice(3), { cache:"reload" })).then(res => { if (!res.ok) throw new Error(); return c.put("/", res); }) : c.add(new Request(u, { cache:"reload" }));
const store = (c, list) => Promise.allSettled(list.map(u => add(c, u)));
self.addEventListener("install", e => e.waitUntil(caches.open(VERSION).then(c => { const all = [...SHELL, ...PRECACHE]; return store(c, all.filter(u => !BIG(u))).then(() => store(c, all.filter(BIG))); }).then(() => self.skipWaiting())));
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
    // Only the app page itself is stored as the offline copy. Other pages (privacy, terms, verify) must never replace it.
    // The network first, so a good connection always gets the newest page; but on a weak connection the stored copy opens
    // after 3 s (6 s for other pages) instead of a blank wait, and the network answer still refreshes the copy for next time.
    const app = u.pathname === "/" || u.pathname === "/index.html";
    const net = () => fetch(r).then(res => { if (app && res.ok && res.type === "basic" && !res.redirected) { const c = res.clone(); caches.open(VERSION).then(x => x.put("/", c)); } return res; });
    const stored = () => (app ? look("/") : look(u.pathname).then(h => h || look("/")));
    e.respondWith(new Promise(done => {
      let over = false; const give = x => { if (!over) { over = true; done(x); } };
      const t = setTimeout(() => stored().then(h => h && give(h)), app ? 3000 : 6000);
      const n = net();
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
