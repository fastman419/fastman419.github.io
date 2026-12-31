/* While the app's code is still arriving: after a few seconds, say why in plain words instead of leaving a blank wait.
   The app replaces all of this once it starts. */
(function () {
  var note = document.getElementById("sk-note"); if (!note) return;
  var t = note.querySelector("b"), p = note.querySelector("span"), btn = note.querySelector("button");
  // The app's words have not arrived yet, so the few of this page are here. Portuguese when it was chosen, or is the phone's language.
  var l = ""; try { l = localStorage.getItem("rc_lang") || ""; } catch (e) {} var pt = (l || navigator.language || "").slice(0, 2).toLowerCase() === "pt";
  function say(en, po) { return pt ? po : en; }
  if (pt) { document.documentElement.lang = "pt"; if (btn) btn.textContent = "Tentar de novo"; var op = document.querySelector(".sk-sr"); if (op) op.textContent = "A abrir o Recordance…"; }
  function show() {
    if (!document.getElementById("sk-note")) return;   // the app has started
    if (navigator.onLine === false) { t.textContent = say("No internet right now", "Sem internet agora"); p.textContent = say("Recordance opens without internet once it has been opened online one time. Connect to finish opening it, and it will work offline after that.", "O Recordance abre sem internet depois de ter sido aberto online uma vez. Ligue-se para acabar de o abrir e depois funciona sem internet."); }
    else { t.textContent = say("Slow internet", "Internet lenta"); p.textContent = say("Recordance is still loading. Your records are safe on this phone. This can take a little longer on a weak connection.", "O Recordance ainda está a carregar. Os seus registos estão seguros neste celular. Com uma ligação fraca, pode demorar um pouco mais."); }
    note.hidden = false;
  }
  var small = document.createElement("small"); small.style.cssText = "display:block;margin-top:8px;opacity:.8"; note.appendChild(small);
  var mine = document.currentScript && document.currentScript.src.split("v=")[1] || "";
  // How many of the parts have arrived, so a farmer can see that it moves (and a picture of this screen says where it stopped).
  var parts = [].slice.call(document.querySelectorAll('script[type=module][src],link[rel=modulepreload],link[rel=stylesheet]')).map(function (x) { return x.src || x.href; });
  function count() {
    if (!document.getElementById("sk-note")) return clearInterval(tick);
    var got = {}; try { performance.getEntriesByType("resource").forEach(function (r) { if (r.responseEnd > 0) got[r.name] = 1; }); } catch (e) {}
    var n = parts.filter(function (u) { return got[u]; }).length; small.textContent = n + say(" of ", " de ") + parts.length + say(" parts are here.", " partes já chegaram.") + (mine ? " (" + mine.slice(0, 6) + (window.__lost && window.__lost.length ? ", " + window.__lost[0] : "") + ")" : "");
  }
  var tick = setInterval(count, 1000);
  // A part was lost on the way: open again by itself, a little later each time, at most 5 times in ten minutes. Parts that did
  // arrive are kept by the browser and are not paid for twice.
  function lost() {
    if (!document.getElementById("sk-note") || navigator.onLine === false || lost.on) return;
    var k = "rc_lost", a = []; try { a = JSON.parse(sessionStorage.getItem(k) || "[]").filter(function (t) { return Date.now() - t < 600000; }); } catch (e) {}
    if (a.length >= 5) return show();
    lost.on = true; setTimeout(function () { if (!document.getElementById("sk-note")) return; a.push(Date.now()); try { sessionStorage.setItem(k, JSON.stringify(a)); } catch (e) { return; } location.reload(); }, 800 + a.length * 2000);
  }
  window.__lostNow = lost; if (window.__lost && window.__lost.length) lost();
  window.addEventListener("online", function () { if (window.__lost && window.__lost.length) lost(); });
  setTimeout(show, 6000);
  window.addEventListener("offline", function () { setTimeout(show, 1500); });
  // "Try again" just opens again: throwing away the stored copy would mean downloading everything on a weak line. Only when that
  // did not help (a second tap within ten minutes, with internet) is the stored copy forgotten and fetched fresh, so a copy
  // that does not start can never trap the phone here. The records on the phone are never touched.
  var again = false; try { again = Date.now() - Number(sessionStorage.getItem("rc_again") || 0) < 600000; } catch (e) {}
  if (btn) btn.addEventListener("click", function () {
    if (again && navigator.onLine !== false && window.caches) { caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }).catch(function () {}).then(function () { location.replace("/?fresh=" + Date.now()); }); }
    else { try { sessionStorage.setItem("rc_again", String(Date.now())); } catch (e) {} location.reload(); }
  });
})();
