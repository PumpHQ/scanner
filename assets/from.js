/* Somebody came through one of our own links (…/scanner/?r=former, for example from a message): we count the link's name and whether the store button was used.
   Nothing about the visitor is sent or kept, and without ?r= nothing happens at all. */
(function () {
  "use strict";
  var from = /[?&]r=([a-z0-9_-]{1,18})(?:&|$)/.exec(location.search), sent = {};
  if (!from || !window.fetch) return;
  function hit(e) {
    if (sent[e]) return; sent[e] = 1;
    fetch("https://scanner.pumphq.workers.dev/v1/free/hit?e=" + e + "&r=m-" + from[1], { keepalive: true }).catch(function () {});
  }
  hit("open");
  addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a[href*='chromewebstore.google.com']")) hit("store"); }, true);
})();
