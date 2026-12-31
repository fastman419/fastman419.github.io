/* Recordance for partners: the page a bank, lender or farm organisation signs in to. Plain script, no parts from elsewhere except
   Google's own sign-in button, which is fetched only when someone presses "sign in" or "apply".
   - What a partner may see is decided on the server at every request (functions/partners). This page only shows the answer.
   - Everything from the server is put on the page as text, never as HTML: a farm's name cannot run anything here.
   - The sign-in is kept for this tab only and is gone when it is closed. */
(function () {
  "use strict";
  var C = window.RC_PARTNERS, KEY = "rc_partner", root = document.getElementById("app"), ses = null, who = null, run = 0, filt = {};
  function el(t, p) {
    var e = document.createElement(t), a = Array.prototype.slice.call(arguments, 2), k;
    for (k in p || {}) { var v = p[k]; if (v == null || v === false) continue; if (k === "on") for (var ev in v) e.addEventListener(ev, v[ev]); else if (k === "w") e.style.width = v; else if (k === "hg") e.style.height = v; else if (k === "cls") e.className = v; else if (v === true) e.setAttribute(k, ""); else e.setAttribute(k, v); }
    a.forEach(function add(x) { if (x == null || x === false) return; if (Array.isArray(x)) return x.forEach(add); e.appendChild(typeof x === "object" ? x : document.createTextNode(String(x))); });
    return e;
  }
  var day = function (s) { var d = new Date(s); return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day:"numeric", month:"long", year:"numeric" }); };
  var num = function (n) { return Number(n || 0).toLocaleString("en-GB"); };
  var cash = function (n, cur) { n = Number(n) || 0; try { return n.toLocaleString("en-GB", { style:"currency", currency:cur || "NGN", currencyDisplay:"narrowSymbol", maximumFractionDigits:0 }); } catch (e) { return (cur || "") + " " + num(Math.round(n)); } };
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  /* ---------- sign-in ---------- */
  function keep(s) { ses = s; try { s ? sessionStorage.setItem(KEY, JSON.stringify(s)) : sessionStorage.removeItem(KEY); } catch (e) { /* private window: signed in until the page is left */ } }
  function auth(grant, body) {
    return fetch(C.url + "/auth/v1/token?grant_type=" + grant, { method:"POST", headers:{ apikey:C.key, "Content-Type":"application/json" }, body:JSON.stringify(body) }).then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.access_token) { var e = new Error("auth"); e.gone = r.status >= 400 && r.status < 500; throw e; } keep({ a:j.access_token, r:j.refresh_token, until:Date.now() + (j.expires_in || 3600) * 1000 }); }); });
  }
  var renewing = null;
  function fresh() { if (!ses) return Promise.reject(Object.assign(new Error("out"), { out:true })); if (ses.until - Date.now() > 60000) return Promise.resolve(); return renewing = renewing || auth("refresh_token", { refresh_token:ses.r }).catch(function (e) { if (e.gone) { keep(null); e.out = true; } throw e; }).finally(function () { renewing = null; }); }
  function ask(body) {
    return fresh().then(function () { return fetch(C.url + "/functions/v1/partners", { method:"POST", headers:{ apikey:C.key, Authorization:"Bearer " + ses.a, "Content-Type":"application/json" }, body:JSON.stringify(body) }); })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (r.ok) return j; if (r.status === 401) keep(null); throw Object.assign(new Error("no"), { say:j.error || "Something went wrong. Please try again.", out:r.status === 401, code:r.status }); }); });
  }
  var words = function (e) { return e && e.say || (navigator.onLine === false ? "You are offline. Check the internet and try again." : "It did not load. Check the internet and try again."); };
  function b64u(b) { return btoa(String.fromCharCode.apply(null, b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function gis() { return new Promise(function (ok, no) { if (window.google && google.accounts) return ok(google.accounts.id); var s = document.createElement("script"), t = setTimeout(no, 12000); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = function () { clearTimeout(t); window.google && google.accounts ? ok(google.accounts.id) : no(); }; s.onerror = function () { clearTimeout(t); no(); }; document.head.appendChild(s); }); }
  function gate(title) {
    var g = document.getElementById("gate"), box = el("div", { cls:"gb" }), msg = el("p", { cls:"mu", role:"status" }, "Loading Google sign-in…"); if (!g) return;
    g.replaceChildren(el("section", { cls:"card", id:"signin", tabindex:"-1", "aria-label":title }, el("h3", {}, title), el("p", {}, "Use your work Google account. We see your name and email address, nothing else."), box, msg)); document.getElementById("signin").focus();
    var raw = b64u(crypto.getRandomValues(new Uint8Array(32)));
    Promise.all([gis(), crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw))]).then(function (x) {
      var id = x[0], hash = Array.prototype.map.call(new Uint8Array(x[1]), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      id.initialize({ client_id:C.google, nonce:hash, context:"signin", ux_mode:"popup", itp_support:true, use_fedcm_for_button:true, callback:function (r) {
        if (!r || !r.credential) { msg.textContent = "Google did not finish the sign-in. Please try again."; return; }
        msg.textContent = "Signing you in…"; auth("id_token", { provider:"google", id_token:r.credential, nonce:raw }).then(start).catch(function () { gate(title); document.querySelector("#signin .mu").textContent = "The sign-in did not work. Please try again."; }); } });
      msg.textContent = ""; id.renderButton(box, { type:"standard", theme:"outline", size:"large", text:"continue_with", shape:"pill", width:Math.max(200, Math.min(360, g.clientWidth - 40)), locale:"en" });
    }).catch(function () { msg.textContent = "Google sign-in could not load here. Check the internet, or open this page in Chrome, Edge or Safari."; });
  }
  function leave(to) { var s = ses; keep(null); who = null; if (s) fetch(C.url + "/auth/v1/logout?scope=local", { method:"POST", keepalive:true, headers:{ apikey:C.key, Authorization:"Bearer " + s.a } }).catch(function () {}); location.href = to; }
  function out() { leave("/partners/"); }
  /* A farmer who came here by mistake is shown the way to the farm book, before and after signing in (30 Dec 2026: one stopped at the application). */
  function farmBook(label, quiet) { return el("a", { cls:quiet ? "b ghost" : "b", href:"/", "data-who":"farmer", on:{ click:function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); leave("/"); } } }, label); }
  function choose(title) {
    var g = document.getElementById("gate"); if (!g) return;
    g.replaceChildren(el("section", { cls:"card", id:"signin", tabindex:"-1", "aria-labelledby":"whoq" }, el("h3", { id:"whoq" }, "Are you a farmer or an organisation?"), el("p", {}, "This page is for organisations. Farmers keep their records in the farm book."),
      el("div", { cls:"who2" }, farmBook("I'm a farmer"), el("button", { type:"button", cls:"b ghost", "data-who":"org", on:{ click:function () { gate(title); } } }, "I'm from an organisation"))));
    var c = document.getElementById("signin"); c.focus({ preventScroll:true }); c.scrollIntoView({ block:"nearest" });
  }

  /* ---------- the application ---------- */
  function shell(node) { root.replaceChildren(el("header", { cls:"pt" }, el("a", { cls:"pn", href:"/", "aria-label":"Recordance home" }, "RECORDANCE"), el("button", { type:"button", cls:"b ghost", on:{ click:out } }, "Sign out")), el("main", { cls:"front", id:"front" }, node)); scrollTo(0, 0); }
  function form(p) {
    var box = {}, err = el("p", { cls:"er", role:"alert" }), send = el("button", { type:"submit", cls:"b" }, "Send application"), f = function (k, l, o) { return el("label", {}, l, box[k] = el(o && o.long ? "textarea" : "input", { name:k, maxlength:o && o.max || 120, required:true, autocomplete:o && o.ac || "off" })); };
    shell(el("form", { cls:"form", novalidate:true, on:{ submit:function (e) {
      e.preventDefault(); err.textContent = ""; for (var k in box) if (k !== "agree" && box[k].value.trim().length < 2) { err.textContent = "Please fill in every box."; box[k].focus(); return; } if (!box.agree.checked) { err.textContent = "Please agree to the rules for partners."; box.agree.focus(); return; }
      send.disabled = true; ask({ op:"apply", org:box.org.value, person:box.person.value, role:box.role.value, reg:box.reg.value, why:box.why.value, agree:true }).then(function (r) { who.partner = r.partner; waiting(); }).catch(function (x) { send.disabled = false; if (x.out) return front(); err.textContent = words(x); });
    } } }, el("h1", {}, "Apply for access"), p && p.status === "rejected" && el("section", { cls:"card", role:"status" }, el("b", {}, "Your last application was not approved."), el("p", {}, p.note)), el("p", { cls:"mu" }, "Signed in as " + who.email),
      el("section", { cls:"card", id:"notfarmer" }, el("b", {}, "Are you a farmer?"), el("p", {}, "This form is for banks, lenders and other organisations. Your sales, costs and GPS plots go in the farm book."), farmBook("Open my farm book", true)),
      f("org", "Organisation", { ac:"organization" }), f("reg", "Licence or registration number", { max:80 }), f("person", "Your full name", { ac:"name" }), f("role", "Your job there", { ac:"organization-title" }), f("why", "What do you need the records for?", { long:true, max:600 }),
      el("label", { cls:"check" }, box.agree = el("input", { type:"checkbox", name:"agree" }), el("span", {}, "We will use what we see only for this purpose, will not sell it or pass it on, will keep it safe, and will delete it when we no longer need it or our access ends. We agree to the ", el("a", { href:"/terms.html", target:"_blank", rel:"noreferrer" }, "Terms"), " and the ", el("a", { href:"/privacy.html#support", target:"_blank", rel:"noreferrer" }, "Privacy Policy"), ".")), err, send));
  }
  function waiting() {
    var p = who.partner, t = p.status === "pending" ? ["We have your application", "We check every organisation ourselves. Come back to this page and sign in to see the answer."] : p.status === "ended" ? ["Your access has ended", "Write to us if you need it again."] : ["Your access was stopped", "Write to us if you think this is a mistake."];
    shell(el("section", { cls:"card", role:"status" }, el("h1", {}, t[0]), el("p", {}, el("b", {}, p.org)), el("p", {}, t[1]), el("p", {}, el("a", { href:"https://wa.me/2349134851960", target:"_blank", rel:"noreferrer" }, "Write to us on WhatsApp"))));
  }

  /* ---------- the desk ---------- */
  function frame(on) {
    var p = who.partner, items = [["totals", "Totals"]].concat(p.clear > 1 ? [["farmers", "Farmers"], ["opened", "Farms I opened"]] : [], [["org", "My organisation"]]), main = el("main", { cls:"main", tabindex:"-1" }, el("p", { cls:"mu", role:"status" }, "Loading…"));
    root.replaceChildren(el("div", { cls:"desk" }, el("nav", { cls:"side", "aria-label":"Partner menu" }, el("a", { cls:"pn", href:"#totals" }, "RECORDANCE"), el("div", { cls:"mu" }, "For partners"), items.map(function (i) { return el("button", { type:"button", "aria-current":i[0] === on ? "page" : null, on:{ click:function () { location.hash === "#" + i[0] ? route() : location.hash = i[0]; } } }, i[1]); }),
      el("div", { cls:"who" }, el("b", {}, p.org), el("div", { cls:"mu" }, "Cleared for level " + p.clear), el("button", { type:"button", on:{ click:out } }, "Sign out"))), main)); scrollTo(0, 0); return main;
  }
  function show(on, load, draw) {
    var me = ++run, main = frame(on);
    load.then(function (r) { if (me === run) { main.replaceChildren.apply(main, [].concat(draw(r)).filter(Boolean)); main.focus({ preventScroll:true }); } }).catch(function (e) { if (me !== run) return; if (e.out) return front("Please sign in again."); main.replaceChildren(el("section", { cls:"card", role:"alert" }, el("b", {}, words(e)), el("div", {}, el("button", { type:"button", cls:"b", on:{ click:function () { e.code === 403 ? start() : route(); } } }, "Try again")))); });
  }
  var LV = { 1:"Level 1: totals", 2:"Level 2: farmer profiles", 3:"Level 3: profiles and money reports" };
  var bars = function (list) { var top = Math.max.apply(null, list.map(function (x) { return x.n; })); return list.map(function (x) { return el("div", { cls:"hb" }, el("span", {}, x.name), el("span", { cls:"t" }, el("i", { w:Math.round(x.n / top * 100) + "%" })), el("span", { cls:"n" }, num(x.n))); }); };
  var big = function (l, v) { return el("section", { cls:"card big" }, el("div", { cls:"mu" }, l), el("b", {}, v)); };
  var face = function (p, l) { var ini = String(p.name || "?").replace(/^(Mr|Mrs|Miss|Ms|Dr|Chief|Alhaji|Alhaja|Prince|Princess|Engr|Prof)\.?\s+/i, "").split(/\s+/).slice(0, 2).map(function (x) { return x.charAt(0); }).join("").toUpperCase(); return el("span", { cls:"face" + (l ? " l" : "") }, typeof p.pic === "string" && p.pic.indexOf("data:image/jpeg;base64,") === 0 ? el("img", { src:p.pic, alt:"" }) : el("span", { "aria-hidden":"true" }, ini)); };
  var place = function (p) { return [p.region, p.country].filter(Boolean).join(", ") || "Not given"; };

  function totals() { show("totals", ask({ op:"totals" }), function (r) { var t = r.totals || {}, wait = who.partner.level > 1 && who.partner.clear < 2 && who.partner.from; return [el("div", {}, el("h1", {}, "Totals"), el("p", { cls:"mu" }, "No names here. A group of fewer than 10 farms is hidden.")),
    wait && el("section", { cls:"card", role:"status" }, el("b", {}, "Farmer profiles open on " + day(wait) + "."), el("p", { cls:"mu" }, "We tell farmers about a new partner three days before.")),
    t.farms == null ? el("section", { cls:"card" }, el("b", {}, "There are not enough farms to show totals yet."), el("p", { cls:"mu" }, "Totals appear once at least 10 farms share their records.")) : [el("div", { cls:"grid" }, big("Farms sharing", num(t.farms)), t.area != null && big("Hectares recorded", num(t.area)), t.active != null && big("Recorded this month", num(t.active)), (t.profit || []).map(function (p) { return big("Middle yearly profit", cash(p.mid, p.cur)); })),
      el("div", { cls:"two" }, t.regions.length && el("section", { cls:"card" }, el("h2", {}, "Farms by state or region"), bars(t.regions)), t.kinds.length && el("section", { cls:"card" }, el("h2", {}, "Farms by crop or animal"), bars(t.kinds)))]].reduce(function (a, x) { return a.concat(x); }, []); }); }

  function farmers() {
    var page = filt.page || 0;
    show("farmers", ask({ op:"farmers", page:page, region:filt.region || "", kind:filt.kind || "", size:filt.size || "", months:filt.months || 0 }), function (r) {
      var v = {}, go = function (e) { if (e) e.preventDefault(); filt = { region:v.region.value.trim(), kind:v.kind.value.trim(), size:v.size.value, months:+v.months.value, page:0 }; farmers(); }, sel = function (k, o) { v[k] = el("select", { name:k }, o.map(function (x) { return el("option", { value:x[0], selected:String(filt[k] || "") === String(x[0]) || null }, x[1]); })); return v[k]; }, turn = function (n) { filt.page = n; farmers(); }, last = Math.max(0, Math.ceil(r.total / 20) - 1), money = who.partner.clear > 2;
      return [el("div", {}, el("h1", {}, "Farmers"), el("p", { cls:"mu" }, num(r.total) + (r.total === 1 ? " farm" : " farms"))),
        el("form", { on:{ submit:go } }, el("div", { cls:"grid" }, el("label", {}, "State or region", v.region = el("input", { name:"region", maxlength:60, value:filt.region || "", placeholder:"Any" })), el("label", {}, "Crop or animal", v.kind = el("input", { name:"kind", maxlength:40, value:filt.kind || "", placeholder:"Any" })), el("label", {}, "Farm size", sel("size", [["", "Any size"], ["small", "Under 2 hectares"], ["middle", "2 to 10 hectares"], ["large", "10 hectares or more"]])), el("label", {}, "Months recorded", sel("months", [["", "Any"], [3, "3 or more"], [6, "6 or more"], [9, "9 or more"], [12, "All 12"]]))), el("p", {}, el("button", { type:"submit", cls:"b" }, "Show"))),
        !r.farmers.length ? el("section", { cls:"card" }, el("b", {}, "No farm matches."), el("p", { cls:"mu" }, "Try fewer choices.")) : el("div", { cls:"tw" }, el("table", {}, el("thead", {}, el("tr", {}, ["Farmer", "Location", "Crop or livestock"].map(function (x) { return el("th", { scope:"col" }, x); }), money && el("th", { scope:"col", cls:"r" }, "Profit, 12 months"), el("th", { scope:"col", cls:"r" }, "Months recorded"), el("th", { scope:"col" }, el("span", { cls:"sr" }, "Open")))), el("tbody", {}, r.farmers.map(function (p) {
          return el("tr", {}, el("td", { cls:"pers-c" }, el("div", { cls:"pers" }, face(p), el("div", {}, el("b", {}, p.name), el("div", { cls:"mu" }, p.farm)))), el("td", { "data-l":"Location" }, place(p)), el("td", { "data-l":"Crop or livestock" }, (p.kinds || []).join(", ")), money && el("td", { cls:"r", "data-l":"Profit, 12 months" }, el("span", { cls:"n" }, cash(p.profit, p.cur))), el("td", { cls:"r", "data-l":"Months recorded" }, el("span", { cls:"n" }, p.months + " of 12")), el("td", { cls:"r" }, el("button", { type:"button", cls:"b ghost open", "aria-label":"Open " + p.name, on:{ click:function () { location.hash = "farm=" + p.ref; } } }, "Open"))); })))),
        last > 0 && el("div", { cls:"page" }, el("button", { type:"button", cls:"b ghost", disabled:page < 1, on:{ click:function () { turn(page - 1); } } }, "Back"), el("span", {}, "Page " + (page + 1) + " of " + (last + 1)), el("button", { type:"button", cls:"b ghost", disabled:page >= last, on:{ click:function () { turn(page + 1); } } }, "Next"))];
    });
  }

  function farm(ref) {
    show("farmers", ask({ op:"farmer", ref:ref }), function (p) {
      var fact = function (l, v, mono) { return el("div", {}, el("dt", {}, l), el("dd", mono && v ? { cls:"n" } : {}, v || "Not given")); }, m = p.money, row = function (l, v, s) { return el("div", { cls:"row" + (s ? " s" : "") }, el("span", {}, l), el("span", { cls:"n" }, v)); }, size = [p.area ? num(p.area) + " hectares on the map" : "", p.size].filter(Boolean).join(", ");
      var top = m && Math.max.apply(null, m.flow.map(function (x) { return Math.max(x.in, x.out, 1); })), hg = function (n) { return Math.max(0, Math.round(n / top * 150)) + "px"; }, mon = function (k) { return MON[+k.slice(5) - 1]; };
      return [el("div", { cls:"noprint" }, el("button", { type:"button", cls:"b ghost", on:{ click:function () { location.hash = "farmers"; } } }, "Back to farmers")),
        el("section", { cls:"card" }, el("div", { cls:"head" }, face(p, true), el("div", {}, el("h1", {}, p.name), el("div", {}, p.farm), el("div", { cls:"tags" }, (p.kinds || []).map(function (k) { return el("span", { cls:"tag" }, k); }))), el("button", { type:"button", cls:"b ghost noprint", on:{ click:function () { print(); } } }, "Print report")),
          el("dl", { cls:"facts" }, fact("Phone number", p.phone, true), fact("Email", p.email), fact("Location", place(p)), fact("Farm size", size), fact("Farm ID", p.farmId, true))),
        m && el("div", { cls:"two" }, el("section", { cls:"card" }, el("h2", {}, "Income and costs by month"), el("div", { cls:"key" }, el("span", {}, el("i", { cls:"in" }), "Income"), el("span", {}, el("i", { cls:"out" }), "Costs")), el("div", { cls:"chart", role:"img", "aria-label":m.flow.map(function (x) { return mon(x.m) + ": income " + cash(x.in, m.cur) + ", costs " + cash(x.out, m.cur); }).join(". ") }, m.flow.map(function (x) { return el("div", { title:mon(x.m) + " " + x.m.slice(0, 4) + ": income " + cash(x.in, m.cur) + ", costs " + cash(x.out, m.cur) }, el("div", { cls:"p" }, el("i", { cls:"in", hg:hg(x.in) }), el("i", { cls:"out", hg:hg(x.out) })), el("small", {}, mon(x.m).charAt(0))); }))),
          el("section", { cls:"card" }, el("h2", {}, "Money report, 12 months"), el("p", { cls:"mu" }, day(m.from) + " to " + day(m.to)), row("Income", cash(m.in, m.cur)), row("Costs", cash(m.out, m.cur)), row(m.net < 0 ? "Loss" : "Profit", cash(m.net, m.cur), true), row("Buyers still owe", cash(m.owedToThem, m.cur)), row("Bills not paid", cash(m.theyOwe, m.cur)), row("Loans recorded", cash(m.loans, m.cur)))),
        el("div", { cls:"two" }, m && el("section", { cls:"card" }, el("h2", {}, "Profit by crop or animal"), m.ents.length ? m.ents.map(function (e) { return row(e.name === "General" ? "Whole farm" : e.name, cash(e.net, m.cur)); }) : el("p", { cls:"mu" }, "Nothing recorded in these months.")),
          el("section", { cls:"card" }, el("h2", {}, "How well it is recorded"), row("Months with records", p.habit.months + " of 12"), row("Entries in all", num(p.habit.entries)), p.habit.stamped != null && row("Time-stamps from our server", num(p.habit.stamped)), row("Entries with a photo", num(p.habit.photos)), row("Plots", num(p.plots))),
          el("section", { cls:"card" }, el("h2", {}, "Read this first"), el("p", { cls:"mu" }, "The farmer wrote these records. A time-stamp shows that an entry existed on a day, not that it is true. Buyers and workers are not named. The farmer can see that you opened this page.")))];
    });
  }
  function opened() { show("opened", ask({ op:"opened" }), function (r) { var K = { profile:"Profile", money:"Money report" }; return [el("div", {}, el("h1", {}, "Farms I opened"), el("p", { cls:"mu" }, "The farmer sees the same list for their own farm.")), !r.opened.length ? el("section", { cls:"card" }, el("p", {}, "You have not opened a farm yet.")) : el("section", { cls:"card" }, r.opened.map(function (o) { return el("div", { cls:"row" }, el("span", {}, el("b", {}, o.name || "No longer shares records"), el("div", { cls:"mu" }, [o.farm, K[o.kind]].filter(Boolean).join(", "))), el("span", {}, day(o.at))); }))]; }); }
  function org() { ++run; var p = who.partner, main = frame("org"), row = function (l, v) { return el("div", { cls:"row" }, el("span", {}, l), el("b", {}, v)); }; main.replaceChildren(el("h1", {}, "My organisation"), el("section", { cls:"card" }, row("Organisation", p.org), row("Name", p.person), row("Signed in as", who.email || ""), row("Clearance", LV[p.level]), p.level > 1 && p.clear < 2 && row("Profiles open on", day(p.from)), row("Access ends", day(p.ends)))); }

  function route() {
    if (!ses || !who || !who.partner || !who.partner.clear) return; var h = location.hash.slice(1), m = /^farm=([0-9a-f-]{36})$/.exec(h), c = who.partner.clear;
    if (m && c > 1) farm(m[1]); else if (h === "farmers" && c > 1) farmers(); else if (h === "opened" && c > 1) opened(); else if (h === "org") org(); else totals();
  }
  var FRONT = Array.prototype.slice.call(root.childNodes);
  function front(msg) { ++run; root.replaceChildren.apply(root, FRONT); document.getElementById("in").hidden = document.getElementById("apply").hidden = false; document.getElementById("gate").replaceChildren(); if (msg) { gate("Partner sign in"); document.querySelector("#signin h3").textContent = msg; } }
  function start() {
    return ask({ op:"me" }).then(function (r) { who = r; var p = r.partner; if (!p || p.status === "rejected") return form(p); if (!p.clear) return waiting(); route(); })
      .catch(function (e) { if (e.out) return front(); shell(el("section", { cls:"card", role:"alert" }, el("b", {}, words(e)), el("div", {}, el("button", { type:"button", cls:"b", on:{ click:start } }, "Try again")))); });
  }
  document.getElementById("in").addEventListener("click", function () { choose("Partner sign in"); }); document.getElementById("apply").addEventListener("click", function () { choose("Sign in to apply"); });
  addEventListener("hashchange", route);
  /* Back after leaving: a browser may show the page as it was, form and email included, though the sign-in is over. */
  addEventListener("pageshow", function (e) { if (e.persisted && !ses) front(); });
  try { ses = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) { ses = null; }
  if (ses && ses.a && ses.r) start(); else { ses = null; front(); }
})();
