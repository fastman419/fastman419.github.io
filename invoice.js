// The buyer's check page for an invoice: invoice.html?t=<token>. Plain words, never server text; no cookies, no tracking.
const $ = id => document.getElementById(id), cfg = window.RC_VERIFY || {};
// Hidden letters that turn text round or cannot be seen are taken out: they could make a false name look like something else.
const esc = s => String(s ?? "").replace(/[\u0000-\u0008\u00ad\u200b\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, "").replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));
const money = (n, cur) => { const v = Number(n) || 0, f = Math.round(v * 100) % 100 ? 2 : 0; try { return new Intl.NumberFormat("en", { style:"currency", currency:cur || "NGN", currencyDisplay:"narrowSymbol", minimumFractionDigits:f, maximumFractionDigits:f }).format(v); } catch { return (cur || "") + " " + v.toFixed(f); } };
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const day = v => { const x = String(v || "").slice(0, 10), t = Date.parse(x + "T00:00:00Z"); return esc(/^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(t) ? new Intl.DateTimeFormat("en-GB", { day:"numeric", month:"short", year:"numeric", timeZone:"UTC" }).format(t) : x); };
// What this check proves and what it does not: the farm's account sent this copy; the farm's name and payment details
// are written by the farm. A Farm ID comes from the server's own register, so it is the one thing to compare.
const caution = (r, owing) => '<p class="note">' + (r.farmId ? "Check that the Farm ID above is the same as the one printed on your copy. "
  : "This farm has no Farm ID yet, so Recordance has not checked who runs it. ") + (owing ? "Pay only to bank details you have confirmed with the farm yourself. " : "")
  + "Recordance shows what the farm recorded; it does not prove the sale took place.</p>";
const say = (cls, t) => { $("out").innerHTML = '<div class="verdict ' + cls + '" role="alert">' + esc(t) + "</div>"; };

async function check(t) {
  if (!/^[A-Za-z0-9_-]{20,44}$/.test(t || "")) return say("bad", "This link is not complete. Ask the farm to send it again, or scan the code on the invoice.");
  if (navigator.onLine === false) return say("bad", "No internet. Connect to the internet to check this invoice.");
  let r; const ctl = typeof AbortController === "function" ? new AbortController() : null, tm = setTimeout(() => ctl && ctl.abort(), 20000);
  try {
    const res = await fetch(cfg.functionsUrl + "/verify-invoice?t=" + encodeURIComponent(t), ctl ? { signal:ctl.signal } : {});
    if (res.status === 404) return say("warn", "This invoice has not reached Recordance yet. An invoice made with no internet arrives once the farmer's phone is back online. If it still does not appear, ask the farm.");
    if (res.status === 429) return say("bad", "Too many checks. Please wait a minute and try again.");
    if (!res.ok) return say("bad", "This invoice could not be checked right now. Please try again in a moment.");
    r = await res.json();
  } catch (e) { return say("bad", e && e.name === "AbortError" ? "The internet is too slow right now. Please try again in a moment." : "This invoice could not be checked right now. Please try again in a moment."); }
  finally { clearTimeout(tm); }
  const i = r && r.invoice; if (!i) return say("bad", "This invoice could not be checked right now. Please try again in a moment.");
  if (i.kind === "receipt") return showReceipt(i, r);
  const cur = i.cur, late = i.status !== "Paid" && i.status !== "Cancelled" && i.balance > 0 && i.due && i.due < today();
  const v = i.status === "Cancelled" ? ["bad", "This invoice was cancelled by the farm. Do not pay it."]
    : i.status === "Paid" || i.balance <= 0 ? ["ok", "This invoice is in the farm's Recordance book. Fully paid."]
    : late ? ["warn", "This invoice is in the farm's Recordance book. " + money(i.balance, cur) + " was due on " + day(i.due) + "."]
    : ["ok", "This invoice is in the farm's Recordance book. " + money(i.balance, cur) + " to pay by " + day(i.due) + "."];
  const lines = (i.lines || []).map(l => "<tr><td>" + esc(l.d) + "</td><td>" + esc(l.q) + " " + esc(l.u) + "</td><td>" + esc(money(l.p, cur)) + "</td><td>" + esc(money(Math.round(l.q * l.p * 100) / 100, cur)) + "</td></tr>").join("");
  const tot = (k, x, b) => "<tr><td colspan=3>" + (b ? "<b>" + esc(k) + "</b>" : esc(k)) + "</td><td>" + (b ? "<b>" + esc(x) + "</b>" : esc(x)) + "</td></tr>";
  $("out").innerHTML = '<div class="verdict ' + v[0] + '">' + esc(v[1]) + "</div>" +
    '<div class="card paper"><h2 style="margin-top:0">' + esc(i.farm || "Farm") + '</h2><div class="kv">' +
    "<span>Farm ID</span><span class=\"mono\">" + (r.farmId ? esc(r.farmId) : "This farm has no Farm ID yet") + "</span>" +
    "<span>Invoice</span><span class=\"mono\">" + esc(i.no || "—") + "</span><span>Buyer</span><span>" + esc(i.buyer) + "</span>" +
    "<span>Date</span><span>" + day(i.date) + "</span><span>Pay by</span><span>" + day(i.due) + "</span>" +
    "<span>Status</span><span><span class=\"pill " + (v[0] === "ok" ? "p-ok" : v[0] === "warn" ? "p-soon" : "p-bad") + "\">" + esc(late ? "Overdue" : i.status) + "</span></span></div></div>" +
    '<div class="card paper"><table><tr><th>What</th><th>Quantity</th><th>Price</th><th>Amount</th></tr>' + lines +
    tot("Subtotal", money(i.sub, cur)) + (i.disc ? tot("Discount", "−" + money(i.disc, cur)) : "") + (i.tax ? tot("Tax (" + i.taxPct + "%)", money(i.tax, cur)) : "") +
    tot("Total", money(i.total, cur), true) + tot("Paid", money(i.paid, cur)) + tot("Still to pay", money(Math.max(0, i.balance), cur), true) + "</table>" +
    (i.notes ? '<p class="note" style="margin-top:12px;white-space:pre-wrap">' + esc(i.notes) + "</p>" : "") + "</div>" +
    caution(r, i.status !== "Paid" && i.status !== "Cancelled" && i.balance > 0) + '<p class="note">Recordance first received this invoice on ' + day(r.firstSeen) + " and last updated it on " + day(r.updated) + '. <button class="g noprint" id="printbtn">Print</button></p>';
  const pb = $("printbtn"); if (pb) pb.onclick = () => print();
}
// A receipt: the money received, who paid and what for (receipt.html?t=…, the same check as an invoice).
function showReceipt(i, r) {
  const cur = i.cur, rev = i.status === "Reversed";
  const v = rev ? ["bad", "This receipt was reversed by the farm. The payment was undone."] : ["ok", "This receipt is in the farm's Recordance book. " + money(i.amount, cur) + " received on " + day(i.date) + "."];
  const kv = (k, x) => x ? "<span>" + esc(k) + "</span><span>" + esc(x) + "</span>" : "";
  $("out").innerHTML = '<div class="verdict ' + v[0] + '">' + esc(v[1]) + "</div>" +
    '<div class="card paper"><h2 style="margin-top:0">' + esc(i.farm || "Farm") + '</h2><div class="kv">' +
    "<span>Farm ID</span><span class=\"mono\">" + (r.farmId ? esc(r.farmId) : "This farm has no Farm ID yet") + "</span>" +
    "<span>Receipt</span><span class=\"mono\">" + esc(i.no || "—") + "</span>" + kv("Received from", i.buyer) +
    kv("Amount", money(i.amount, cur)) + (i.date ? "<span>Date</span><span>" + day(i.date) + "</span>" : "") + kv("Paid by", [i.method, i.ref].filter(Boolean).join(", ")) + kv("For", i.forText) +
    (i.invNo ? kv("Invoice", i.invNo) + kv("Invoice total", money(i.invTotal, cur)) + kv("Still to pay on the invoice", money(i.balance, cur)) : "") +
    "<span>Status</span><span><span class=\"pill " + (rev ? "p-bad" : "p-ok") + "\">" + esc(i.status) + "</span></span></div></div>" +
    caution(r, false) + '<p class="note">Recordance first received this receipt on ' + day(r.firstSeen) + " and last updated it on " + day(r.updated) + '. <button class="g noprint" id="printbtn">Print</button></p>';
  const pb = $("printbtn"); if (pb) pb.onclick = () => print();
}
check(new URLSearchParams(location.search).get("t"));
