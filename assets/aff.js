/* 2026-12-22: an affiliate's Whop name (?a=name) stays on every link from page to page and on to Whop's checkout, so they get
   paid for the people they sent here. Whop reads ?a= on checkout links too and remembers it.
   2026-12-23, for Scanner 2.3.0: most people now start in the Scanner and not on Whop, and a name can't travel through the Chrome
   store. So this browser remembers it for 60 days (like Whop does; the newest click counts), and for these visitors the pages
   keep Whop's buttons in front: <html> gets the class "sent". That's why this file is loaded in the page's head: nothing jumps.
   Nothing else is stored on this site, and the name goes nowhere but onto the links to Whop. */
(function () {
  var KEY = "phq_aff", KEEP = 60 * 864e5, NAME = /^[A-Za-z0-9_.-]{2,40}$/;
  var m = /[?&]a=([A-Za-z0-9_.-]{2,40})(?:&|$)/.exec(location.search), now = Date.now(), r = m ? { a: m[1], t: now } : null;
  try {
    if (r) localStorage.setItem(KEY, JSON.stringify(r));
    else r = JSON.parse(localStorage.getItem(KEY) || "null");
    if (r && !(NAME.test(r.a) && now - r.t < KEEP)) { localStorage.removeItem(KEY); r = null; }
  } catch (e) { /* this browser doesn't keep anything for us: then the name only counts on this visit */ }
  if (!r) return;
  window.PHQ_AFF = r.a;
  document.documentElement.classList.add("sent");
  function tag() {
    document.querySelectorAll("a[href]").forEach(function (x) {
      var u; try { u = new URL(x.getAttribute("href"), location.href); } catch (e) { return; }
      var shop = u.hostname === "whop.com" && /^\/(checkout\/plan_|t-1fcf\/pump-hq-scanner)/.test(u.pathname);
      var ours = m && u.origin === location.origin && u.pathname !== location.pathname && !/\.(zip|png|jpg|mp4)$/.test(u.pathname);
      if (!(shop || ours) || u.searchParams.has("a")) return;
      u.searchParams.set("a", r.a); x.href = u.href;
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tag); else tag();
})();
