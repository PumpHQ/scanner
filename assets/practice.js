/* scanner/practice/: a phone gets the game instead of the extension, and we count how many people open the page and press a button: store0 = this extension, box0 = the Scanner (no cookies, only a number per day) */
(function () {
  var ua = navigator.userAgent, q = new URLSearchParams(location.search).get("r") || "", ref = "p-" + (/^[a-z0-9_-]{1,18}$/.test(q) ? q : "direct"), sent = {};
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua) || navigator.maxTouchPoints > 1 && /Macintosh/.test(ua)) document.documentElement.classList.add("is-phone");
  function hit(e) { if (sent[e]) return; sent[e] = 1; fetch("https://scanner.pumphq.workers.dev/v1/free/hit?e=" + e + "&r=" + ref, { keepalive: true }).catch(function () {}); }
  hit("open"); document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("a"); if (a && /chromewebstore/.test(a.href)) hit(/olaljdjbkmfakgmmfbkncmfeclodajej/.test(a.href) ? "box0" : "store0"); });
})();
