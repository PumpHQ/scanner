/* "Caught today": the list and the numbers come from our own server (/v1/free/caught), where they're counted once a minute.
   Nothing about the visitor is sent or kept. Names of coins come from strangers: everything is written as plain text. */
(function () {
  "use strict";
  var API = "https://scanner.pumphq.workers.dev/v1/free/caught", MINT = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/, FIRST = 20, ENOUGH = 10;
  var $ = function (id) { return document.getElementById(id); }, data = null, order = "new", all = false, asked = 0, busy = false, failed = 0;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function money(v) {
    if (v >= 999500) return "$" + (v / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
    if (v >= 99950) return "$" + Math.round(v / 1e3) + "K";
    return v >= 1000 ? "$" + (v / 1e3).toFixed(1).replace(/\.0$/, "") + "K" : "$" + Math.round(v);
  }
  function time(s) {
    s = Math.max(1, Math.round(s));
    return s < 100 ? s + " s" : s < 5400 ? Math.round(s / 60) + " min" : Math.round(s / 3600) + " h";
  }
  function ago(s) { return s < 5400 ? Math.max(1, Math.round(s / 60)) + " min ago" : Math.round(s / 3600) + " h ago"; }
  function why(x) {
    var L = [];
    if (x.k >= 3) L.push(x.k + " holders dumped a coin together before");
    else if (x.s) L.push(x.s + " of the 20 biggest holders dumped a coin in the same seconds before");
    if (x.r && !L.length) L.push(x.r + " holders let one wallet move their coins");
    if (x.one) L.push((x.dev ? "the dev" : "one wallet") + " bought " + Math.round(x.one) + "% in one go");
    var s = L.join(", and "); return s.charAt(0).toUpperCase() + s.slice(1) + ".";
  }
  function facts(x) {
    return [["Warning at", money(x.mc)], ["Highest", money(x.hi)],
      ["Lost half after", !x.fell ? (x.blind ? "unknown" : "not in 1 h") : x.half == null ? "seconds" : time(x.half)],
      ["Stop loss got", x.stop != null ? "$" + x.stop : x.fell || x.blind ? "unknown" : "not hit"]];
  }
  function card(x, now) {
    var li = el("li"), top = el("div", "t"), name = el("a", null, x.t ? "$" + x.t.replace(/^\$+/, "") : x.m.slice(0, 4) + "…" + x.m.slice(-4)), f = el("dl", "f");
    name.href = "https://dexscreener.com/solana/" + x.m; name.target = "_blank"; name.rel = "noopener nofollow";
    top.appendChild(name); top.appendChild(el("b", x.fell ? "d" : "u", x.fell ? "−" + Math.min(99, Math.round(100 * (1 - x.lo / x.mc))) + "%" : x.blind ? "?" : "didn't crash"));
    li.appendChild(top); li.appendChild(el("p", "m", time(x.age) + " after launch, " + ago(now - x.ts))); li.appendChild(el("p", null, why(x)));
    facts(x).forEach(function (q) { var d = el("div"); d.appendChild(el("dt", null, q[0])); d.appendChild(el("dd", null, q[1])); f.appendChild(d); });
    li.appendChild(f); return li;
  }
  function good(x) { return x && MINT.test(x.m) && x.mc > 0 && x.hi >= 0 && x.lo >= 0; }
  function list(now) {
    var box = $("list"), L = data.list.slice(); box.textContent = "";
    L.sort(order === "high" ? function (a, b) { return b.hi - a.hi; } : function (a, b) { return b.ts - a.ts; });
    L.slice(0, all ? L.length : FIRST).forEach(function (x) { box.appendChild(card(x, now)); });
    $("more").hidden = all || L.length <= FIRST; $("more").textContent = "Show all " + L.length;
    $("tools").hidden = L.length < 2;
    $("high").setAttribute("aria-pressed", order === "high"); $("new").setAttribute("aria-pressed", order === "new");
  }
  function numbers() {
    var w = ["crew", "one"].every(function (g) { return data.day[g].stops >= ENOUGH; }) ? "day" : "week", d = data[w], n = 0;
    ["none", "one", "crew"].forEach(function (g) {
      var x = d[g], e = $("n_" + g), ok = x.stops >= ENOUGH && x.stop != null; n += x.n;
      e.querySelector("b").textContent = ok ? "$" + x.stop : "too few yet"; e.querySelector("i").style.setProperty("--w", (ok ? Math.min(100, x.stop) : 0) + "%");
      e.querySelector("small").textContent = x.n ? x.half60 + " of " + x.n + " lost half within the hour" : "no coin yet";
    });
    $("when").textContent = w === "day" ? "Last 24 hours" : "Last " + data.days + " days";
    $("anyway").hidden = !(d.none.n >= 20 && d.none.half60 > d.none.n / 2);
    return n;
  }
  /* how many of them crashed, and how many didn't: the list alone doesn't say it, whatever comes first in it */
  function sum(L) {
    var f = 0, b = 0; L.forEach(function (x) { if (x.fell) f++; else if (x.blind) b++; });
    return L.length + (L.length === 1 ? " coin" : " coins") + " had a warning: " + f + " lost more than half within the hour, " + (L.length - f - b) + " didn't" + (b ? ", and " + b + " we couldn't follow to the end" : "") + ".";
  }
  function draw() {
    var now = Date.now() / 1000, n = numbers(), left = data.day.left; list(now);
    $("state").textContent = data.list.length ? sum(data.list) : "No coin with a warning in the last 24 hours, as far as we've counted. Look again in an hour.";
    $("state").hidden = false;
    $("fresh").textContent = n + " coins, updated " + ago(now - data.now) + ". " + (data.seen < 24 ? "We only count hours in which we saw nearly every trade: " + data.seen + " of the last 24." + (left ? " " + left + " coins are left out because of that." : "") : "We saw nearly every trade in all of the last 24 hours.");
    document.documentElement.classList.add("live");
  }
  /* Our server doesn't answer: the numbers of a finished count instead of dots (901 coins at $10,000, December 25 to 29, 2026) */
  function spare() {
    [["none", 45], ["one", 16], ["crew", 17]].forEach(function (q) { var e = $("n_" + q[0]); e.querySelector("b").textContent = "$" + q[1]; e.querySelector("i").style.setProperty("--w", q[1] + "%"); });
    $("when").textContent = "Our count of 901 coins, December 25 to 29, 2026";
  }
  function load() {
    if (busy) return; busy = true; asked = Date.now();
    var c = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (c) c.abort(); }, 12000);
    fetch(API, { credentials: "omit", signal: c ? c.signal : undefined }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      if (!d || !d.ok || !Array.isArray(d.list) || !d.day || !d.week) throw 0;
      d.list = d.list.filter(good); data = d; draw();
    }).catch(function () {
      if (data) return;
      spare(); $("state").textContent = "The list isn't loading right now. Please try again in a few minutes. The free check works on its own."; $("state").hidden = false;
      if (++failed < 6) setTimeout(function () { if (!data && !document.hidden) load(); }, 20000);
    }).then(function () { clearTimeout(t); busy = false; });
  }
  $("high").addEventListener("click", function () { order = "high"; if (data) draw(); });
  $("new").addEventListener("click", function () { order = "new"; if (data) draw(); });
  $("more").addEventListener("click", function () { all = true; if (data) draw(); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && (!data || Date.now() - asked > 3e5)) load(); });
  load();
})();
