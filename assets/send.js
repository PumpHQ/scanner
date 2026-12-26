/* "Send it to my computer" (every button with data-send): the phone's own share sheet (messages, mail, notes); where there isn't one, the link is copied.
   It's the one link they need on the computer: the Chrome store. Whoever an affiliate sent gets our start page with the name on it instead, because the
   store can't carry the name (assets/aff.js, loaded before this). Nothing is sent to us. */
(function () {
  var url = window.PHQ_AFF ? "https://pumphq.github.io/scanner/start/?a=" + window.PHQ_AFF : "https://chromewebstore.google.com/detail/olaljdjbkmfakgmmfbkncmfeclodajej";
  document.querySelectorAll("[data-send]").forEach(function (b) {
    var text = b.textContent;
    function said(t) { b.textContent = t; setTimeout(function () { b.textContent = text; }, 5000); }
    function copy() {
      var no = function () { said("On your computer: pumphq.github.io/scanner/start"); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { said("Link copied. Paste it to yourself."); }, no); else no();
    }
    b.addEventListener("click", function () {
      if (!navigator.share) { copy(); return; }
      navigator.share({ title: "Pump HQ Scanner", text: "Open this on my computer:", url: url }).catch(function (e) { if (!e || e.name !== "AbortError") copy(); });
    });
  });
})();
