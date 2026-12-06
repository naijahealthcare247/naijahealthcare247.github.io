(function () {
  "use strict";
  var C = window.TONIA_CONFIG, E = ToniaEngine.create(C), S = ToniaStore;
  var KEY = "tonia.chat.v1", RKEY = "tonia.receipt.v1";
  var $ = function (s) { return document.querySelector(s); };
  var chat = $("#chat"), chips = $("#chips"), input = $("#input"), fileEl = $("#file");
  var data = S.get(KEY);
  if (!data || !data.state || !Array.isArray(data.messages)) data = { v: 1, messages: [], state: E.newState(), prefs: {} };
  // drop the old product card from chats saved by earlier versions
  data.messages = data.messages.filter(function (m) { return !(m.card && m.card.type === "product"); });
  var receipt = S.get(RKEY); // {dataUrl, ts}
  var chain = Promise.resolve();
  var money = function (v) { return C.product.currency + Number(v).toLocaleString("en-US"); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var rich = function (s) { return esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>"); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  // Facebook / campaign source (stored locally only)
  var q = new URLSearchParams(location.search), src = q.get("source") || q.get("utm_source");
  if (src) data.state.source = String(src).slice(0, 40);

  function save() {
    if (data.messages.length > 200) data.messages = data.messages.slice(-200);
    if (!S.set(KEY, data)) { data.messages = data.messages.slice(-60); S.set(KEY, data); }
    status();
  }
  function status() {
    var el = $("#status"), st = data.state;
    if (st.stage === "none") { el.hidden = true; return; }
    el.hidden = false; el.textContent = "Order status: " + E.label(st);
    el.className = st.stage === "awaiting_confirmation" ? "wait" : "";
  }
  function toast(t) { var el = $("#toast"); el.textContent = t; el.className = "show"; setTimeout(function () { el.className = ""; }, 3200); }
  function scroll() {
    var l = chat.lastElementChild; if (!l) return;
    // tall cards (summary / payment): show from their top so nothing is hidden
    chat.scrollTop = l.offsetHeight > chat.clientHeight - 40 ? l.offsetTop - chat.offsetTop - 8 : chat.scrollHeight;
  }

  function cardHtml(c) {
    var st = data.state, P = C.product, pay = C.payment;
    if (c.type === "product") {
      var img = P.image ? '<img src="' + esc(P.image) + '" alt="' + esc(P.name) + '">' : '<svg viewBox="0 0 100 100" width="84" height="84"><rect x="14" y="38" width="72" height="24" rx="12" transform="rotate(-35 50 50)" fill="#fff"/><path d="M50 30 70 50" stroke="#14896f" stroke-width="4" opacity=".4"/></svg>';
      return '<div class="pimg">' + img + '</div><div class="pbody"><h3>' + esc(P.name) + '</h3><div class="price">' + money(P.price) + '</div><span class="pill ' + (P.available ? "" : "off") + '">' + (P.available ? "Available" : "Currently unavailable") + "</span></div>";
    }
    if (c.type === "summary") {
      var d = c.data, r = function (a, b) { return '<div class="row"><span>' + a + "</span><span>" + esc(b) + "</span></div>"; };
      return '<div class="sum"><h3>Order summary</h3>' + r("Product", d.product) + r("Quantity", d.qty) + r("Price each", money(d.unit)) + r("Name", d.name) + r("Phone", d.phone) + r("Delivery", d.address + ", " + d.city + ", " + d.state) +
        '<div class="row total"><span>Total</span><span>' + money(d.total) + '</span></div><div class="note">Any delivery charge will be confirmed by our team.</div></div>';
    }
    var open = st.stage === "awaiting_payment", f = function (l, v) { return '<div class="field"><label>' + l + "</label><b>" + esc(v) + "</b></div>"; };
    return '<div class="pay"><h3>Payment details</h3><div class="amt"><span>Amount to pay</span><strong>' + money(c.amount) + "</strong></div>" +
      f("Bank", pay.bank) + f("Account name", pay.accountName) +
      '<div class="field"><label>Account number</label><div class="acct" data-copy="' + esc(pay.accountNumber) + '">' + esc(pay.accountNumber) + "</div></div>" +
      '<button class="btn primary" data-copy="' + esc(pay.accountNumber) + '">Copy account number</button>' +
      '<div class="scam"><strong>⚠️ Important:</strong> Pay only to the account above. If anyone gives you a different account outside this chat, it may be a scam. Do not pay it.</div>' +
      (open ? '<button class="btn" data-receipt="1">I\'ve made payment</button>' : '<div class="note"><strong>Receipt submitted. Awaiting Payment Confirmation.</strong></div>') +
      '<div class="note">Our team confirms payments manually. Please do not pay twice.</div></div>';
  }
  function node(m) {
    var el = document.createElement("div");
    var prev = chat.lastElementChild;
    el.className = "msg " + m.role + (m.card ? " card" : "") + (m.role === "bot" && !(prev && prev.classList.contains("bot")) ? " first" : "");
    if (m.card) el.innerHTML = cardHtml(m.card);
    else if (m.receipt) el.innerHTML = (receipt ? '<img alt="Payment receipt" src="' + receipt.dataUrl + '">' : "") + "<small>Payment receipt" + (receipt ? "" : " (preview not saved on this device)") + "</small>";
    else el.innerHTML = rich(m.text);
    return el;
  }
  function show(m) {
    if (m.text && m.card && m.card.type !== "payment") chat.appendChild(node({ role: m.role, text: m.text }));
    chat.appendChild(node(m)); scroll();
  }
  function renderChips() {
    chips.innerHTML = "";
    var last = data.messages[data.messages.length - 1];
    if (!last || last.role !== "bot" || !last.replies) return;
    last.replies.forEach(function (r) {
      var b = document.createElement("button"); b.type = "button";
      b.className = "chip" + (r === "@receipt" ? " receipt" : "");
      b.textContent = r === "@receipt" ? "📎 Upload payment receipt" : r;
      b.onclick = function () { if (r === "@receipt") fileEl.click(); else send(r); };
      chips.appendChild(b);
    });
  }
  function renderAll() { chat.innerHTML = ""; data.messages.forEach(show); renderChips(); scroll(); status(); }

  function push(m) { m.ts = Date.now(); data.messages.push(m); show(m); save(); }
  // Human-like pacing: a short "reading" pause, then typing time based on message length.
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  function setPresence(t) { $("#presenceTxt").textContent = t; }
  async function botSay(list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i], len = (m.text || "").length;
      chips.innerHTML = "";
      await wait(i === 0 ? rnd(700, 1300) : rnd(450, 800));            // reading / thinking
      var prev = chat.lastElementChild, t = document.createElement("div");
      t.className = "typing" + (prev && prev.classList.contains("bot") ? "" : " first");
      t.innerHTML = "<i></i><i></i><i></i>"; chat.appendChild(t); scroll(); setPresence("typing…");
      await wait(m.card && !len ? rnd(900, 1300) : Math.min(4200, Math.max(1100, len * rnd(24, 34))));
      t.remove(); setPresence("Customer support, online now"); push(m);
    }
    renderChips(); scroll();
  }
  function send(text) {
    text = String(text || "").trim(); if (!text) return;
    chips.innerHTML = ""; push({ role: "user", text: text });
    chain = chain.then(function () { var out = E.respond(data.state, text); save(); return botSay(out); });
  }

  // receipt upload
  function compress(file, max, qlt) {
    return new Promise(function (res, rej) {
      var r = new FileReader(); r.onerror = rej;
      r.onload = function () { var i = new Image(); i.onerror = rej; i.onload = function () {
        var s = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement("canvas");
        c.width = Math.round(i.width * s); c.height = Math.round(i.height * s);
        c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", qlt)); }; i.src = r.result; };
      r.readAsDataURL(file);
    });
  }
  fileEl.onchange = async function (e) {
    var f = e.target.files[0]; e.target.value = ""; if (!f) return;
    var st = data.state;
    if (st.stage !== "awaiting_payment" && st.stage !== "awaiting_confirmation") { toast("Please complete your order first, then upload your receipt."); return; }
    if (!/^image\//.test(f.type)) { toast("Please choose a photo or screenshot of your receipt."); return; }
    var url, stored = false;
    try { url = await compress(f, 1100, 0.65); } catch (err) { toast("Sorry, I couldn't read that image. Please try another."); return; }
    receipt = { dataUrl: url, ts: Date.now() }; stored = S.set(RKEY, receipt);
    if (!stored) { try { receipt = { dataUrl: await compress(f, 640, 0.5), ts: Date.now() }; stored = S.set(RKEY, receipt); } catch (x) {} }
    if (!stored) toast("Your phone has no space to keep a copy of the receipt, but your notification was recorded.");
    chips.innerHTML = ""; push({ role: "user", receipt: true });
    chain = chain.then(function () { var out = E.receipt(data.state); save(); renderAll(); return botSay(out); });
  };

  // events
  $("#form").onsubmit = function (e) { e.preventDefault(); var v = input.value; input.value = ""; input.style.height = "auto"; send(v); input.focus(); };
  input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && window.innerWidth > 700) { e.preventDefault(); $("#form").requestSubmit(); } });
  input.addEventListener("input", function () { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 130) + "px"; });
  chat.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.receipt) fileEl.click();
    if (b.dataset.copy) { var v = b.dataset.copy; (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () { toast("Account number copied"); }, function () { toast("Press and hold the number to copy it"); }); }
  });
  $("#menuBtn").onclick = function (e) { e.stopPropagation(); var m = $("#menu"); m.hidden = !m.hidden; };
  document.addEventListener("click", function () { $("#menu").hidden = true; });
  $("#aboutBtn").onclick = function () { $("#modal").hidden = false; };
  $("#closeModal").onclick = function () { $("#modal").hidden = true; };
  $("#clearBtn").onclick = function () {
    if (!confirm("Clear this chat from this device? Your order details and receipt will be erased.")) return;
    S.del(KEY); S.del(RKEY); receipt = null;
    var src2 = data.state.source; data = { v: 1, messages: [], state: E.newState(), prefs: {} }; data.state.source = src2;
    renderAll(); start();
  };

  function start() { chain = chain.then(function () { return botSay(E.greet()); }); }
  if (!S.available) $("#warn").hidden = false;
  renderAll();
  if (!data.messages.length) start();
  else {
    var last = data.messages[data.messages.length - 1];
    if (Date.now() - (last.ts || 0) > 20 * 60 * 1000) chain = chain.then(function () { return botSay(E.welcomeBack(data.state)); });
  }
})();
