/* Runs first, before the page is drawn.
   1. Frame guard: GitHub Pages cannot send X-Frame-Options or CSP frame-ancestors, so another site could load the
      app inside an invisible frame and trick a farmer into tapping buttons (clickjacking). If the app is inside a
      frame, it shows nothing and tries to open itself as the whole page instead.
   2. Sets the chosen light or dark look, so there is no white flash. */
(function () {
  var framed; try { framed = window.top !== window.self; } catch (e) { framed = true; }
  if (framed) {
    document.documentElement.style.display = "none";
    try { window.top.location = window.self.location.href; } catch (e) {}
    throw new Error("framed");
  }
})();
try { var t = localStorage.getItem("rc_theme"); if (t === "dark" || t === "light") document.documentElement.setAttribute("data-theme", t); } catch (e) {}
/* 3. Glass bars on phones (not tablets, computers or phones with 2 GB of memory or less): same rule and numbers as src/lib/glass.js. */
try {
  if (/iPhone|iPod|Android.+Mobile/.test(navigator.userAgent) && !(navigator.deviceMemory && navigator.deviceMemory <= 2)) {
    var gv = localStorage.getItem("rc_glass"), g = gv === null ? 50 : Math.round(Number(gv));
    g = isFinite(g) ? Math.min(100, Math.max(0, g)) : 50;
    var gp = 40 + Math.round(g * 0.55), gr = document.documentElement;
    gr.classList.add("glass"); gr.style.setProperty("--glass-p", gp + "%"); gr.style.setProperty("--glass-pe", Math.min(97, gp + 25) + "%");
  }
} catch (e) {}
/* 4. A weak or slow line and no copy of the app on this phone yet: the phone's own fonts, so no letters have to travel (class "lite",
   end of styles.js). Once the app is stored, its own fonts are used: they cost nothing then. */
try { var nc = navigator.connection; if (nc && (nc.saveData || /2g|3g/.test(nc.effectiveType || "")) && !(navigator.serviceWorker && navigator.serviceWorker.controller)) document.documentElement.classList.add("lite"); } catch (e) {}
/* A part of the app that does not arrive (the line dropped for a moment) is noted here, before anything can fail; boot.js
   then fetches it again by itself. */
if (typeof window !== "undefined" && window.addEventListener) { window.__lost = [];
window.addEventListener("error", function (e) { var t = e.target; if (t && t !== window && (t.tagName === "SCRIPT" || t.tagName === "LINK")) { window.__lost.push(String(t.src || t.href || "").split("/").pop().slice(0, 40)); if (window.__lostNow) window.__lostNow(); } }, true); }
