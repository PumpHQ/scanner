/* 2026-12-22: an affiliate's Whop name (?a=name) stays on every link from page to page and on to Whop's checkout, so they get
   paid for the people they sent here. Whop reads ?a= on checkout links too and remembers it. Nothing is stored on this site. */
(function () {
  var m = /[?&]a=([A-Za-z0-9_.-]{2,40})(?:&|$)/.exec(location.search);
  if (!m) return;
  window.PHQ_AFF = m[1];
  function tag() {
    document.querySelectorAll("a[href]").forEach(function (x) {
      var u; try { u = new URL(x.getAttribute("href"), location.href); } catch (e) { return; }
      var shop = u.hostname === "whop.com" && /^\/(checkout\/plan_|t-1fcf\/pump-hq-scanner)/.test(u.pathname);
      var ours = u.origin === location.origin && u.pathname !== location.pathname && !/\.(zip|png|jpg|mp4)$/.test(u.pathname);
      if (!(shop || ours) || u.searchParams.has("a")) return;
      u.searchParams.set("a", window.PHQ_AFF); x.href = u.href;
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tag); else tag();
})();
