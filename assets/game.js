/* "Beat the rug", the money part. Every coin is real: c.p = [[seconds since launch, market cap in $, $ that count in the pool], ...], one point per second with trades.
   A purchase or sale is worked out against that pool the way pump.fun does it (constant product), with the fees. No clock and no page in here, so it can be tested on its own. */
(function (root) {
  "use strict";
  var FEE = 0.0225,      // pump.fun takes 1.25%, a terminal like Axiom about 1%, on every purchase and every sale
      WAIT = 3,          // seconds an order needs, the same as in our stop loss count (scanner/stoploss/)
      STAKE = 100, HOUR = 3600;
  function idx(p, t) { var a = 0, b = p.length - 1; if (t < p[0][0]) return 0; while (a < b) { var m = (a + b + 1) >> 1; if (p[m][0] <= t) a = m; else b = m - 1; } return a; }
  function at(p, t) { return p[idx(p, t)]; }
  function buy(usd, x) { var s = usd * (1 - FEE), q = x[2]; return s * q / (q + s) / x[1]; }                       // what you get, as a part of the whole coin: times the market cap = its value
  // Your own $100 were in the pool, too. The others would have sold the same number of coins (first line) or put in the same dollars (second line): the lower result counts.
  // Bought and sold at once costs exactly the two fees, like in a real pool.
  function sell(part, x) {
    var v = part * x[1], q = x[2], a = v / (1 - Math.min(0.5, v / q)), full = q + STAKE * (1 - FEE), k = q * q / x[1], b = full - k / (k / full + part);
    return Math.min(a, b) * (1 - FEE);
  }
  function enter(c) { var t = c.a + WAIT, x = at(c.p, t); return { t: t, mc: x[1], part: buy(STAKE, x) }; }
  function worth(c, e, t) { return sell(e.part, at(c.p, t)); }
  function end(c) { return c.a + HOUR; }
  function stopAt(c, e) {                                                                                         // the second at which a stop loss at half goes off, or null
    for (var i = idx(c.p, e.t) + 1; i < c.p.length && c.p[i][0] <= end(c); i++) if (c.p[i][1] <= e.mc / 2) return c.p[i][0];
    return null;
  }
  function leave(c, e, t) { var f = Math.min(t + WAIT, end(c)); return { t: f, tap: t, got: worth(c, e, f), mc: at(c.p, f)[1], tapped: at(c.p, t)[1] }; }
  function drop(c, h) {                                                                                           // the fall around second h: from the last price before it to the price after it, and in how many seconds
    var p = c.p, i = idx(p, h), j, f = p[i][1], to = p[i][1], fi = i, ti = i, a, b;
    for (j = i - 1; j >= 0; j--) { if (p[j][1] > f) { f = p[j][1]; fi = j; } if (p[j][0] <= h - 12) break; }
    for (j = i; j < p.length && p[j][0] <= h + 4; j++) if (p[j][1] < to) { to = p[j][1]; ti = j; }
    for (a = fi, j = fi; j < ti; j++) if (p[j][1] >= f * 0.85) a = j;
    for (b = ti, j = a + 1; j <= ti; j++) if (p[j][1] <= to * 1.25) { b = j; break; }
    return { from: p[a][1], to: p[b][1], s: Math.max(1, p[b][0] - p[a][0]) };
  }
  function cliff(c, e) {                                                                                          // did it lose half so fast that a stop loss at half got less than $25 of $100? null = no, else the second
    var h = stopAt(c, e), d; if (h === null || at(c.p, h + WAIT)[1] > e.mc / 4) return null; d = drop(c, h); return d.to <= d.from * 0.4 && d.s <= 5 ? h : null;
  }
  function cliffAt(c, t0, t1, under) {                                                                            // the first second in (t0, t1] at which the price is 60% or more under where it was in the 12 seconds before, and 4 seconds later not above "under"; or null
    for (var i = idx(c.p, t0) + 1; i < c.p.length && c.p[i][0] <= t1; i++) for (var j = i - 1, m = 0; j >= 0; j--) { if (c.p[j][1] > m) m = c.p[j][1]; if (c.p[i][1] <= m * 0.4) { if (at(c.p, c.p[i][0] + 4)[1] <= under) return c.p[i][0]; break; } if (c.p[j][0] <= c.p[i][0] - 12) break; }
    return null;
  }
  function later(c, e, t) {                                                                                       // what became of it after second t: the best moment, the crash, the end
    var i = idx(c.p, t), base = c.p[i][1], top = c.p[i], half = null, k;
    for (k = i + 1; k < c.p.length && c.p[k][0] <= end(c); k++) { if (half === null && c.p[k][1] > top[1]) top = c.p[k]; if (half === null && c.p[k][1] <= base / 2) half = c.p[k][0]; }
    return { top: sell(e.part, top), topMc: top[1], topT: top[0], half: half, low: half === null ? null : worth(c, e, half + 4), end: worth(c, e, end(c)) };
  }
  root.PHQ_ENGINE = { FEE: FEE, WAIT: WAIT, STAKE: STAKE, HOUR: HOUR, idx: idx, at: at, buy: buy, sell: sell, enter: enter, worth: worth, end: end, stopAt: stopAt, leave: leave, drop: drop, cliff: cliff, cliffAt: cliffAt, later: later };
  if (typeof module !== "undefined" && module.exports) module.exports = root.PHQ_ENGINE;
})(typeof window !== "undefined" ? window : globalThis);
/* "Can you sell before the rug?", the words after each coin. Only facts from the coin's own trades. No page in here, so it can be tested on its own. */
(function (root) {
  "use strict";
  var E = root.PHQ_ENGINE || require("./engine.js");
  function money(v) { return "$" + String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ","); }
  function cap(v) { var d = v >= 100000 ? 1000 : v >= 10000 ? 100 : 10; return money(Math.round(v / d) * d); }
  function short(v) { return v >= 999500 ? "$" + (v / 1e6).toFixed(v >= 9.95e6 ? 0 : 1) + "M" : v >= 99950 ? "$" + Math.round(v / 1000) + "K" : v >= 1000 ? "$" + (v / 1000).toFixed(1).replace(/\.0$/, "") + "K" : money(v); }
  function dur(s) { s = Math.max(1, Math.round(s)); if (s < 60) return s + (s === 1 ? " second" : " seconds"); s = Math.round(s / 60); return s + (s === 1 ? " minute" : " minutes"); }
  function fall(d) { return "it fell from " + cap(d.from) + " to " + cap(d.to) + (d.s === 1 ? " in one second" : " within " + dur(d.s)); }
  function up(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  /* what came after second t. sold: with "after you sold" */
  function next(c, e, t, got, sold) {
    var w = E.later(c, e, t), out = [], d;
    if (w.top >= Math.max(got * 1.3, got + 25)) out.push(sold ? "It still went up to " + cap(w.topMc) + ". That would've been " + money(w.top) + " for you." : "It went up to " + cap(w.topMc) + ". That would've been " + money(w.top) + " for your $100.");
    if (w.half !== null) {
      d = E.drop(c, w.half);
      out.push(up(dur(w.half - t)) + (sold ? " after you sold, " : " after you skipped it, ") + (d.to <= d.from * 0.45 && d.s <= 15 ? fall(d) + "." : "it was down by half."));
    } else out.push("At the end of the hour it was at " + cap(E.at(c.p, E.end(c))[1]) + ".");
    return out;
  }
  /* how: skip | sold | rug | time.   s: what E.leave() said (null for skip) */
  function tell(c, e, how, s) {
    var o = { head: "", sub: "", lines: [], red: c.g !== "none", check: c.g !== "none" ? c.w : "It had neither of our two worst signs." }, d, best = 0, i, w, was = 0, wasT = 0;
    if (how === "skip") { o.head = "You kept your $100"; o.lines = next(c, e, e.t, 100, false); return o; }
    var gain = Math.round(s.got) - 100, dead = s.got < 25;
    if (how === "rug") {
      d = E.drop(c, s.rug); o.head = "Rugged"; o.sub = money(s.got) + " of your $100 is left.";
      w = E.cliff(c, e); o.lines.push(up(fall(d)) + "." + (w !== null && Math.abs(w - s.rug) <= 12 ? " A stop loss at half would have sold after the fall, too." : ""));
      for (i = E.idx(c.p, e.t); i < c.p.length && c.p[i][0] < s.rug - 1; i++) { w = E.sell(e.part, c.p[i]); if (w > best) best = w; }
      if (best >= 130) o.lines.push("At the top you'd have got " + money(best) + ".");
      return o;
    }
    o.head = how === "time" ? "Time's up" : dead ? "Too late" : gain > 0 ? "You made " + money(gain) : gain < 0 ? "You lost " + money(-gain) : "You broke even";
    o.sub = how === "time" ? "15 real minutes are over. You sold for " + money(s.got) + "." : "You sold for " + money(s.got) + ".";
    for (i = E.idx(c.p, Math.max(e.t, s.tap - 20)); i <= E.idx(c.p, s.tap); i++) { w = E.sell(e.part, c.p[i]); if (w > was) { was = w; wasT = Math.max(e.t, s.tap - 20, c.p[i][0]); } }
    if (how === "sold" && s.got < was * 0.55) {
      if (s.tapped > s.mc * 1.8) o.lines.push("You tapped at " + cap(s.tapped) + " and sold at " + cap(s.mc) + ". An order takes about 3 seconds.");
      else o.lines.push("Only " + dur(s.t - wasT) + " before, you'd have got " + money(was) + ".");
    }
    o.lines = o.lines.concat(dead && E.later(c, e, s.t).half === null && E.later(c, e, s.t).top < s.got * 1.3 ? ["It never came back within the hour."] : next(c, e, s.t, s.got, true));
    return o;
  }
  function cliff(c) { return E.cliff(c, E.enter(c)) !== null; }
  /* after five coins. L = [{c, how, got}] */
  function sum(L) {
    var total = 0, red = 0, cl = 0, both = 0, bought = 0, out = [];
    L.forEach(function (x) { var k = cliff(x.c), r = x.c.g !== "none"; total += Math.round(x.got); if (r) red++; if (k) cl++; if (k && r) both++; if (x.how !== "skip") bought++; });
    out.push(cl === 0 ? "None of these " + L.length + " coins fell off a cliff within the hour." : (cl === L.length ? "All " + cl : cl + " of these " + L.length) + " coins fell off a cliff: more than half gone within seconds. That's too fast for a stop loss.");
    if (cl) out.push(both === cl ? (cl === 1 ? "It was RED before you could buy it." : cl === 2 ? "Both were RED before you could buy them." : "All " + cl + " were RED before you could buy them.") : both ? both + " of those " + cl + " " + (both === 1 ? "was" : "were") + " RED before you could buy." : (cl === 1 ? "It had" : "They had") + " neither of our two worst signs.");
    if (red > both) out.push((red - both) + (both ? " more" : "") + (red - both === 1 ? " was" : " were") + " RED and didn't fall like that.");
    var full = 100 * L.length;
    return { total: total, full: full, bought: bought, cliffs: cl, red: red, lines: out,
      name: !bought ? "Not a single trade" : total <= full * 0.2 ? "Exit liquidity" : total <= full * 0.5 ? "Rugged" : total <= full * 0.85 ? "Down bad" : total < full * 0.97 ? "Down a little" : total <= full * 1.03 ? "Broke even" : total < full * 1.3 ? "In profit" : total < full * 2 ? "Rug dodger" : "Trench legend",
      marks: L.map(function (x) { return x.how === "skip" ? "⬜" : x.got >= 100 ? "🟩" : x.got >= 50 ? "🟨" : "🟥"; }).join("") };
  }
  root.PHQ_STORY = { money: money, cap: cap, short: short, dur: dur, tell: tell, sum: sum, cliff: cliff };
  if (typeof module !== "undefined" && module.exports) module.exports = root.PHQ_STORY;
})(typeof window !== "undefined" ? window : globalThis);
/* The game itself. Nothing is stored but which coins you've seen and your best result, in this browser. The server gets a count of opens, finished games and taps on a button, nothing else. */
(function () {
  "use strict";
  var E = window.PHQ_ENGINE, S = window.PHQ_STORY, D = document, SET = "1", N = +"100", ROUNDS = 5, SPEED = 20, LIMIT = 900, CHECKS = 2, HERE = "https://pumphq.github.io/scanner/game/";
  function $(id) { return D.getElementById(id); }
  if (/iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent)) D.documentElement.classList.add("is-phone");
  if (!$("game") || !window.fetch || !$("chart").getContext) return;
  var q = new URLSearchParams(location.search), ref = "g-" + (/^[a-z0-9_-]{1,18}$/.test(q.get("r") || "") ? q.get("r") : "direct"), calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, sent = {};
  function hit(e) { if (sent[e]) return; sent[e] = 1; fetch("https://scanner.pumphq.workers.dev/v1/free/hit?e=" + e + "&r=" + ref, { keepalive: true }).catch(function () {}); }
  var keep = { s: SET, seen: [], best: null };
  try { var o = JSON.parse(localStorage.getItem("phq_game") || "null"); if (o && o.s === SET && Array.isArray(o.seen)) keep = o; else if (o && typeof o.best === "number") keep.best = o.best; } catch (e) { /* a browser that keeps nothing: then coins can come twice */ }
  function save() { try { localStorage.setItem("phq_game", JSON.stringify(keep)); } catch (e) { /* fine without */ } }

  // ---------- which coins ----------
  var duel = null, m = /^(\w{1,3})\.(\d{10})\.(\d{1,5})$/.exec(q.get("d") || "");
  if (m && m[1] === SET) { var u = m[2].match(/\d\d/g).map(Number); if (u.every(function (x, i) { return x < N && u.indexOf(x) === i; })) duel = { list: u, score: +m[3] }; }
  // Today's five are the same for everybody, a new five every day (UTC). After N / 5 days they start again: by then there should be a new SET.
  var DAY1 = Date.UTC(2026, 11, 30) / 864e5, TODAY = Math.floor(Date.now() / 864e5);
  function five(day) { var k = (((day - DAY1) % (N / ROUNDS)) + N / ROUNDS) % (N / ROUNDS), l = []; for (var i = 0; i < ROUNDS; i++) l.push(k * ROUNDS + i); return l; }
  var played = keep.day && keep.day.d === TODAY ? keep.day : null, mode = duel ? "duel" : played ? "free" : "day";
  function draw5() {
    var soon = five(TODAY).concat(five(TODAY + 1), five(TODAY + 2)), free = [], i, j, x; for (i = 0; i < N; i++) if (keep.seen.indexOf(i) < 0 && soon.indexOf(i) < 0) free.push(i);
    if (free.length < ROUNDS) { free = []; for (i = 0; i < N; i++) if (keep.seen.indexOf(i) < 0) free.push(i); }
    if (free.length < ROUNDS) { keep.seen = []; free = []; for (i = 0; i < N; i++) free.push(i); }
    for (i = free.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); x = free[i]; free[i] = free[j]; free[j] = x; }
    return free.slice(0, ROUNDS);
  }
  var got = {};
  function coin(k) { var n = (k < 10 ? "0" : "") + k; return got[k] = got[k] || fetch(SET + "/" + n + ".json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function (e) { delete got[k]; throw e; }); }

  // ---------- state ----------
  var list = duel ? duel.list : mode === "day" ? five(TODAY) : draw5(), round = 0, L = [], checks = CHECKS, C = null, B = null, phase = "start", T = 0, sale = null, rugT = null, X = null, last = 0, raf = 0, bank = 0, hover = null, since = 0, from = 0, upTo = 0, reveal = null, hi = 0;
  function show(id) { ["look", "hold", "after", "load"].forEach(function (x) { $(x).hidden = x !== id; }); }
  function text(id, t) { var n = $(id); if (n.textContent !== t) n.textContent = t; }
  function show2(id) { show(id); since = performance.now(); }                                                            // the next button often stands where the finger just was: a double tap mustn't press it
  function early(ms) { return performance.now() - since < ms; }
  function focus(id) { try { $(id).focus({ preventScroll: true }); } catch (e) { /* no matter */ } }
  function pips() { for (var i = 0; i < ROUNDS; i++) { var p = $("pips").children[i], x = L[i]; p.className = x ? (x.how === "skip" ? "k" : x.got >= 100 ? "w" : "l") : i === round && phase !== "end" ? "now" : ""; } }
  function money() { text("bank", S.money(bank)); }

  function begin() {
    if (phase === "start") hit("open"); D.documentElement.classList.add("playing"); D.documentElement.classList.remove("over"); round = 0; L = []; checks = CHECKS; bank = 100 * ROUNDS; money(); window.scrollTo(0, 0); deal();
  }
  function deal() {
    phase = "load"; show("load"); $("again").hidden = true; text("wait", "Loading the coin…"); pips(); text("round", "Coin " + (round + 1) + " of " + ROUNDS); hover = null; paint(0);
    var my = round; coin(list[round]).then(function (c) { if (phase !== "load" || my !== round) return; C = c; look(); if (round + 1 < ROUNDS) coin(list[round + 1]).catch(function () {}); }, function () { text("wait", "The coin didn't load. Is your internet on?"); $("again").hidden = false; focus("again"); });
  }
  function look() {
    phase = "look"; T = C.a; B = E.enter(C); sale = null; reveal = null; X = null; from = Math.max(0, C.a - 240); upTo = 0; hi = 0; rugT = E.cliffAt(C, B.t, B.t + LIMIT, B.mc * 0.4);
    text("f_age", S.dur(C.a)); text("f_mc", S.short(E.at(C.p, C.a)[1])); text("f_h", String(C.h)); text("f_t", C.t + "%"); $("told").hidden = true; $("check").hidden = false; $("check").disabled = !checks; text("check", checks ? "Check it first (" + checks + " left)" : "No checks left");
    show2("look"); say("Coin " + (round + 1) + ". " + S.dur(C.a) + " old, market cap " + S.short(E.at(C.p, C.a)[1]) + ", " + C.h + " holders, the top 10 hold " + C.t + "%."); focus("buy"); run();
  }
  function check() {
    if (phase !== "look" || !checks || !$("told").hidden) return; checks--; var red = C.g !== "none"; $("told").className = "told " + (red ? "red" : "ok");
    text("told_h", red ? "RED" : "No warning from our two worst signs"); text("told_t", red ? C.w + " A stop loss at half usually got less than $10 of $100 back on coins like this." : "That doesn't make it safe."); $("told").hidden = false; $("check").hidden = true; focus("buy"); say($("told").textContent);
  }
  function buy() { if (phase !== "look" || early(350)) return; phase = "hold"; text("val", "$100"); text("pct", "buying"); $("val").className = ""; text("clock", "Your order is on its way"); $("sell").disabled = false; text("sell", "SELL"); show("hold"); focus("sell"); last = 0; run(); }
  function sell() { if (phase !== "hold" || T < B.t) return; phase = "selling"; sale = E.leave(C, B, T); sale.how = "sold"; $("sell").disabled = true; text("sell", "Selling…"); }
  function skip() { if (phase !== "look" || early(350)) return; sale = null; done("skip", null); }
  function done(how, s) {
    var o = S.tell(C, B, how, s), g = s ? s.got : 100, w; bank += Math.round(g) - 100; L.push({ c: C, how: how, got: g, n: list[round] }); X = s && how !== "rug" ? { t: s.t, mc: s.mc, s: how === "time" ? "time's up" : "sold" } : null;
    if (keep.seen.indexOf(list[round]) < 0) keep.seen.push(list[round]); save(); phase = "after"; money(); pips();
    text("head", o.head); $("head").className = how === "skip" ? "" : g >= 100 ? "win" : "lose"; text("sub", o.sub); $("sub").hidden = !o.sub; var ul = $("lines"); ul.textContent = ""; o.lines.forEach(function (x) { var li = D.createElement("li"); li.textContent = x; ul.appendChild(li); });
    text("who", "$" + C.y); $("who").href = "https://dexscreener.com/solana/" + C.m; text("day", ", " + C.d); $("ver").className = "ver " + (o.red ? "red" : "ok"); text("ver_h", o.red ? "RED before you could buy" : "Our check"); text("ver_t", o.check);
    text("next", round + 1 < ROUNDS ? "Next coin" : "See your result"); show2("after"); say(o.head + ". " + o.sub + " " + o.lines.join(" ")); focus("next"); if (how === "rug" && navigator.vibrate) try { navigator.vibrate(90); } catch (e) { /* no matter */ }
    w = E.later(C, B, s ? s.t : B.t); var stop = w.half !== null ? Math.min(E.end(C), w.half + Math.max(40, (w.half - from) * 0.06)) : s && s.got < 25 ? s.t + 40 : E.end(C); if (how === "rug") stop = s.t + 30;
    reveal = { a: T, b: Math.max(T, stop), s: calm ? 0 : Math.min(1.8, 0.4 + (stop - T) / 900) }; last = 0; run();
  }
  function next() { if (phase !== "after" || early(500)) return; round++; if (round < ROUNDS) deal(); else end(); }
  function end() {
    var s = S.sum(L), better = keep.best === null || s.total > keep.best, ol = $("list"); phase = "end"; if (raf) { cancelAnimationFrame(raf); raf = 0; } hit("box0"); if (s.bought && better) keep.best = s.total; if (mode === "day") played = keep.day = { d: TODAY, t: s.total }; save();
    D.documentElement.classList.remove("playing"); D.documentElement.classList.add("over"); text("e_total", S.money(s.total)); text("e_name", s.name); $("e_total").className = "total" + (!s.bought ? "" : s.total >= s.full ? " win" : " lose");
    ol.textContent = ""; L.forEach(function (x) { var li = D.createElement("li"), a = D.createElement("a"), t = D.createElement("i"), b = D.createElement("b"); a.textContent = "$" + x.c.y; a.href = "https://dexscreener.com/solana/" + x.c.m; a.target = "_blank"; a.rel = "noopener nofollow"; t.textContent = x.c.g === "none" ? "no warning" : "RED"; t.className = x.c.g === "none" ? "" : "r"; b.textContent = x.how === "skip" ? "skipped" : S.money(x.got); b.className = x.how === "skip" ? "k" : x.got >= 100 ? "w" : "l"; li.appendChild(a); li.appendChild(t); li.appendChild(b); ol.appendChild(li); });
    var ul = $("e_lines"); ul.textContent = ""; s.lines.forEach(function (x) { var li = D.createElement("li"); li.textContent = x; ul.appendChild(li); });
    text("e_duel", duel ? (s.total > duel.score ? "Your friend got " + S.money(duel.score) + ". You win." : s.total < duel.score ? "Your friend got " + S.money(duel.score) + ". They win." : "Your friend got exactly the same.") : mode === "day" ? "Today's five are the same for everybody. How far does your friend get?" : !better && keep.best !== null ? "Your best so far: " + S.money(keep.best) : ""); $("e_duel").hidden = !$("e_duel").textContent; text("shared", "");
    share.t = (mode === "day" ? "Today's 5 memecoins: $" + s.full + " became " + S.money(s.total) + " " : "I turned $" + s.full + " into " + S.money(s.total) + " on 5 real memecoins ") + s.marks + "\nSame 5 coins: can you sell before the rug?"; share.u = HERE + "?d=" + SET + "." + L.map(function (x) { return (x.n < 10 ? "0" : "") + x.n; }).join("") + "." + Math.min(99999, s.total) + "&r=share";
    window.scrollTo(0, 0); say("Your result: " + S.money(s.total) + " of " + S.money(s.full) + ". " + s.lines.join(" ")); focus("share");
  }
  function share() {
    hit("cta"); function copy() { var t = share.t + "\n" + share.u; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { text("shared", "Copied. Paste it to a friend."); }, function () { var a = D.createElement("textarea"); a.value = t; D.body.appendChild(a); a.select(); var k = false; try { k = D.execCommand("copy"); } catch (e) { /* no matter */ } a.remove(); text("shared", k ? "Copied. Paste it to a friend." : share.u); }); }
    if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) navigator.share({ text: share.t, url: share.u }).catch(function (e) { if (e && e.name !== "AbortError") copy(); }); else copy();
  }
  function again() { duel = null; mode = "free"; $("friend").hidden = true; list = draw5(); begin(); }
  function say(t) { text("say", t); }

  // ---------- the clock ----------
  function run() { if (!raf) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0; var dt = last ? Math.min(0.1, (now - last) / 1000) : 0, more = true; last = now;                      // a page in the background stands still: its next step is never longer than 0.1 s
    if (phase === "hold" || phase === "selling") {
      T += dt * SPEED; var stop = B.t + LIMIT;
      if (phase === "selling" && T >= sale.t) { T = sale.t; done("sold", sale); }
      else if (phase === "hold" && rugT !== null && T >= rugT + 24) { sale = E.leave(C, B, T - E.WAIT); sale.rug = rugT; done("rug", sale); }
      else if (phase === "hold" && T >= stop) { T = stop; sale = E.leave(C, B, stop - E.WAIT); done("time", sale); }
      else if (T >= B.t) { var w = E.worth(C, B, T), g = Math.round(w) - 100; text("val", S.money(w)); $("val").className = g >= 0 ? "win" : "lose"; text("pct", (g >= 0 ? "+" : "−") + Math.abs(g) + "%"); text("clock", S.dur(T - B.t) + " in real life"); }
    } else if (phase === "after" && reveal) { if (reveal.s <= 0 || (T = Math.min(reveal.b, T + dt * (reveal.b - reveal.a) / reveal.s)) >= reveal.b) { T = reveal.b; reveal = null; } }
    else more = false;
    more = paint(dt) || (more && phase !== "after") || !!reveal; if (more) run(); else last = 0;
  }

  // ---------- the chart ----------
  var cv = $("chart"), cx = cv.getContext("2d"), W = 0, H = 0, NOTE = "700 12px Inter, system-ui, sans-serif";
  function size() { var r = cv.getBoundingClientRect(), d = Math.min(2.5, window.devicePixelRatio || 1); if (r.width < 2) return; W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); cx.setTransform(d, 0, 0, d, 0, 0); }
  function step(v) { var p = Math.pow(10, Math.floor(Math.log(v) / Math.LN10)), k = v / p; return (k > 5 ? 10 : k > 2 ? 5 : k > 1 ? 2 : 1) * p; }
  /* Draws the coin up to second T. Returns true while the scale is still moving. */
  function paint(dt) {
    if (!W) size(); if (!W) return false; cx.clearRect(0, 0, W, H); if (!C || phase === "load") return false;
    var p = C.p, i0 = E.idx(p, from), i1 = E.idx(p, T), i, top = 0, R = 58, wantTo = Math.max(from + 60, T), k = dt ? 1 - Math.exp(-dt * 9) : 1; for (i = i0; i <= i1; i++) if (p[i][1] > top) top = p[i][1]; top *= 1.16;
    upTo = !upTo || !dt ? wantTo : wantTo > upTo ? wantTo : upTo; hi = !hi ? top : hi + (top - hi) * k; if (Math.abs(top - hi) < top * 0.002) hi = top;
    var y0 = H - 20, xs = (W - R) / (upTo - from), ys = (y0 - 8) / hi, x = function (t) { return (t - from) * xs; }, y = function (v) { return y0 - v * ys; }, base = phase === "look" ? null : B.mc, g = step(hi / 4), v, t;
    cx.font = "600 11px Inter, system-ui, sans-serif"; cx.textBaseline = "middle"; cx.lineWidth = 1; cx.textAlign = "right";
    for (v = g; v < hi * 0.985; v += g) { cx.strokeStyle = "rgba(255,255,255,.07)"; cx.beginPath(); cx.moveTo(0, Math.round(y(v)) + 0.5); cx.lineTo(W, Math.round(y(v)) + 0.5); cx.stroke(); cx.fillStyle = "rgba(179,171,203,.75)"; cx.fillText(S.short(v), W - 4, y(v) - 7); }
    cx.strokeStyle = "rgba(255,255,255,.2)"; cx.beginPath(); cx.moveTo(0, y0 + 0.5); cx.lineTo(W, y0 + 0.5); cx.stroke(); cx.fillStyle = "rgba(179,171,203,.75)";
    var ts = step((upTo - from) / 60 / 3), ms; if (upTo - from < 200) ts = 0.5; for (ms = Math.ceil(from / 60 / ts) * ts; ms * 60 < upTo; ms += ts) { t = x(ms * 60); if (t < 14 || t > W - R - 6) continue; cx.textAlign = "center"; cx.fillText(ts < 1 ? Math.floor(ms) + (ms % 1 ? ":30" : ":00") : ms + "m", t, y0 + 11); }
    var path = new Path2D(), px = x(Math.max(from, p[i0][0])), py = y(p[i0][1]); path.moveTo(px, py); for (i = i0 + 1; i <= i1; i++) { var nx = x(p[i][0]); path.lineTo(nx, py); py = y(p[i][1]); path.lineTo(nx, py); } var ex = x(Math.min(T, upTo)); path.lineTo(ex, py);
    function area(b) { var a = new Path2D(path); a.lineTo(ex, b); a.lineTo(px, b); a.closePath(); return a; }
    cx.lineJoin = "round"; cx.lineWidth = 2;
    if (base === null) { var gr = cx.createLinearGradient(0, 0, 0, y0); gr.addColorStop(0, "rgba(160,120,255,.34)"); gr.addColorStop(1, "rgba(160,120,255,.03)"); cx.fillStyle = gr; cx.fill(area(y0)); cx.strokeStyle = "#b79bff"; cx.stroke(path); }
    else {
      var yb = y(base), bx = Math.max(0, x(B.t)); cx.save(); cx.beginPath(); cx.rect(0, 0, bx, H); cx.clip(); cx.strokeStyle = "rgba(183,155,255,.75)"; cx.stroke(path); cx.restore();
      [[0, yb, "rgba(47,209,139,.26)", "#2fd18b"], [yb, y0 - yb + 2, "rgba(255,93,108,.26)", "#ff5d6c"]].forEach(function (z) { cx.save(); cx.beginPath(); cx.rect(bx, z[0], W, z[1]); cx.clip(); cx.fillStyle = z[2]; cx.fill(area(yb)); cx.strokeStyle = z[3]; cx.stroke(path); cx.restore(); });
      cx.setLineDash([4, 4]); cx.lineWidth = 1; cx.strokeStyle = "rgba(241,238,251,.55)"; cx.beginPath(); cx.moveTo(0, Math.round(yb) + 0.5); cx.lineTo(W - R, Math.round(yb) + 0.5); cx.stroke(); cx.setLineDash([]);
      dot(bx, yb, "#f1eefb"); if (X) dot(x(X.t), y(X.mc), X.mc >= base ? "#2fd18b" : "#ff5d6c");
      var bt = (L[round] && L[round].how === "skip" ? "you skipped at " : "you bought at ") + S.short(base), by = yb < 26 ? yb + 13 : yb - 12; tag(bt, 6, by);
      if (X && phase === "after") {                    // "sold" goes above its dot, below it, or beside the other label: wherever it covers nothing
        cx.font = NOTE; var bw = cx.measureText(bt).width, sw = cx.measureText(X.s).width, sy = y(X.mc), sl = Math.max(6, Math.min(W - R - sw, x(X.t) - sw / 2)), near = sl < 6 + bw + 12;
        var ok = [sy - 17, sy + 17].filter(function (v) { return v > 10 && v < y0 - 10 && !(near && Math.abs(v - by) < 20); }); tag(X.s, ok.length ? sl : 6 + bw + 16, ok.length ? ok[0] : by);
      }
    }
    var now = p[i1][1], c = base === null ? "#b79bff" : now >= base ? "#2fd18b" : "#ff5d6c"; dot(ex, py, c); if (phase !== "after" || !reveal) { cx.font = "800 13px Inter, system-ui, sans-serif"; var lb = S.short(now), lw = cx.measureText(lb).width + 12, lx = Math.min(W - lw - 1, ex + 9), ly = Math.min(y0 - 11, Math.max(11, py)); cx.fillStyle = c; round4(lx, ly - 11, lw, 22, 6); cx.fillStyle = "#12091f"; cx.textAlign = "left"; cx.fillText(lb, lx + 6, ly + 0.5); }
    if (hover !== null && phase === "after" && !reveal) { t = Math.max(from, Math.min(T, from + hover / xs)); var hv = E.at(p, t)[1], hx = x(t), tx = S.short(hv) + " at " + Math.floor(t / 60) + ":" + ("0" + Math.floor(t % 60)).slice(-2); cx.strokeStyle = "rgba(255,255,255,.4)"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(hx, 0); cx.lineTo(hx, y0); cx.stroke(); dot(hx, y(hv), "#fff"); cx.font = "700 12px Inter, system-ui, sans-serif"; lw = cx.measureText(tx).width + 12; lx = Math.max(0, Math.min(W - lw, hx - lw / 2)); cx.fillStyle = "#f1eefb"; round4(lx, 0, lw, 21, 6); cx.fillStyle = "#12091f"; cx.textAlign = "left"; cx.fillText(tx, lx + 6, 11); }
    return hi !== top;
  }
  function dot(a, b, c) { cx.fillStyle = "#12091f"; cx.beginPath(); cx.arc(a, b, 6, 0, 7); cx.fill(); cx.fillStyle = c; cx.beginPath(); cx.arc(a, b, 4, 0, 7); cx.fill(); }
  function round4(a, b, w, h, r) { cx.beginPath(); cx.moveTo(a + r, b); cx.arcTo(a + w, b, a + w, b + h, r); cx.arcTo(a + w, b + h, a, b + h, r); cx.arcTo(a, b + h, a, b, r); cx.arcTo(a, b, a + w, b, r); cx.fill(); }
  function tag(s, l, t) { cx.font = NOTE; cx.fillStyle = "rgba(18,9,31,.78)"; round4(l - 4, t - 9, cx.measureText(s).width + 8, 18, 5); cx.fillStyle = "#f1eefb"; cx.textAlign = "left"; cx.fillText(s, l, t + 0.5); }

  // ---------- buttons ----------
  [["play", begin], ["check", check], ["buy", buy], ["skip", skip], ["next", next], ["replay", again], ["share", share], ["again", deal]].forEach(function (x) { $(x[0]).addEventListener("click", x[1]); });
  $("sell").addEventListener("pointerdown", function (e) { if (e.button) return; sell(); }); $("sell").addEventListener("click", sell);                                                                                  // the finger down counts, not the finger up: every tenth of a second is two real ones
  D.addEventListener("keydown", function (e) { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target && /^(INPUT|TEXTAREA|A)$/.test(e.target.tagName))) return; if (phase === "hold" && (e.key === " " || e.key === "s" || e.key === "S" || e.key === "Enter")) { e.preventDefault(); sell(); } else if (phase === "look" && (e.key === "b" || e.key === "B")) buy(); else if (phase === "look" && (e.key === "x" || e.key === "X")) skip(); else if (phase === "look" && (e.key === "c" || e.key === "C")) check(); });
  cv.addEventListener("pointermove", function (e) { if (phase !== "after" || reveal) return; hover = e.clientX - cv.getBoundingClientRect().left; paint(0); }); cv.addEventListener("pointerleave", function () { hover = null; if (phase === "after" && !reveal) paint(0); });
  D.addEventListener("visibilitychange", function () { last = 0; });
  if (window.ResizeObserver) new ResizeObserver(function () { size(); paint(0); }).observe(cv); else window.addEventListener("resize", function () { size(); paint(0); });
  ["store", "tocheck"].forEach(function (x) { $(x).addEventListener("click", function () { hit("store0"); }); });
  if (duel) { text("friend", "A friend turned $500 into " + S.money(duel.score) + " with five coins. You get the same five."); $("friend").hidden = false; }
  else if (played) { var left = Math.max(1, Math.ceil(((TODAY + 1) * 864e5 - Date.now()) / 36e5)); text("friend", "Today you turned $500 into " + S.money(played.t) + ". The next five for everybody come in " + left + (left === 1 ? " hour." : " hours.")); $("friend").hidden = false; }
  $("play").disabled = false; text("play", duel ? "Play the same 5 coins" : mode === "day" ? "Play today's 5 coins" : "Play 5 random coins"); coin(list[0]).catch(function () {});
})();
