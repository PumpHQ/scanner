/* The idea box on this site (ideas/ and bye/, 2026-12-25). When somebody presses Send, their text goes to the Pump HQ server, and nothing about them goes along.
   On bye/ one tap on "What was missing?" is sent too, and only counted there. Nothing is stored in this browser. */
(function () {
  "use strict";
  var API = "https://scanner.pumphq.workers.dev/v1/unlock/idea", MOST = 600, MAIL = "pumphqsupport@gmail.com";
  var $ = function (id) { return document.getElementById(id); };
  var q = new URLSearchParams(location.search), four = $("four"), text = $("text"), send = $("send"), msg = $("msg"), count = $("count");
  var where = four ? "bye" : q.get("from") === "check" ? "freecheck" : "site";
  var version = /^\d{1,3}(\.\d{1,4}){1,3}$/.test(q.get("v") || "") ? q.get("v") : "";       // bye/ only knows which version was removed
  var answer = "", failed = 0, last = { text: "", id: "" };

  function post(b) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 20000);
    // text/plain: the browser then doesn't have to ask first whether it may. keepalive: a tap still counts when they leave right away
    return fetch(API, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(b), signal: c.signal, keepalive: true, credentials: "omit", referrerPolicy: "no-referrer" })
      .then(function (r) { return r.json(); }).finally(function () { clearTimeout(t); });
  }
  function random() { return Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
  function say(t) { msg.textContent = t; msg.hidden = !t; }

  function counted() {
    var left = MOST - text.value.length;
    count.textContent = left < 100 ? left + (left === 1 ? " letter left" : " letters left") : "";
  }
  text.addEventListener("input", function () { counted(); if (failed === 0) say(""); });
  text.addEventListener("paste", function (e) {                                                // the browser cuts what doesn't fit, so say it
    var t = (e.clipboardData && e.clipboardData.getData("text")) || "", room = MOST - text.value.length + (text.selectionEnd - text.selectionStart);
    if (t.replace(/\r\n/g, "\n").length > room) setTimeout(function () { say("Only " + MOST + " letters fit. The rest was cut off."); }, 0);
  });

  function go() {
    var t = text.value;
    if (!t.trim()) { say("Write something first."); text.focus(); return; }
    if (last.text !== t) last = { text: t, id: random() };                                      // the same text again keeps its number: it can't be stored twice
    var b = { where: where, text: t, id: last.id };
    if (answer) b.answer = answer;
    if (version) b.version = version;
    send.disabled = true; send.textContent = "Sending"; say("");
    post(b).catch(function () { return {}; }).then(function (d) {
      send.disabled = false; send.textContent = "Send";
      if (d && d.state === "sent") { $("form").hidden = true; $("ok").hidden = false; $("ok").focus(); return; }
      var why = d && d.why;
      failed++;
      if (why === "empty") say("Write something first.");
      else if (why === "limit") say("That was 5 messages today, more don't fit. Your text is still here: try again tomorrow, or write to " + MAIL + ".");
      else if (why === "full") say("Too many messages today. Your text is still here: try again tomorrow, or write to " + MAIL + ".");
      else say("Couldn't send it. Your text is still here, try again." + (failed > 1 ? " Or write to " + MAIL + "." : ""));
    });
  }
  send.addEventListener("click", go);

  if (four) four.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-a]");
    if (!b || answer) return;
    answer = b.dataset.a;
    post({ where: "bye", answer: answer }).catch(function () {});                               // counting it is all, so nobody waits for that
    $("ask").hidden = true;
    $("next-" + answer).hidden = false;
    if (answer === "price") return;                                                             // the way to the plans, and the box stays as it is
    text.setAttribute("aria-label", $("next-" + answer).textContent);                           // the question over the box takes the label's place
    text.placeholder = ""; $("label").hidden = true; $("form").classList.add("asked");
    if (!matchMedia("(hover: none)").matches) text.focus();               // on a phone the keyboard would cover half the page
  });
})();
