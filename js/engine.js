/* TONIA local conversation engine (rule-based, NOT connected to any AI service).
   Pure logic: works in the browser and in Node for testing. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ToniaEngine = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var STATES = ["Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno","Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","Gombe","Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos","Nasarawa","Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto","Taraba","Yobe","Zamfara","FCT"];
  var LABEL = { none: "No order", enquiry: "Enquiry", collecting: "Order information being collected", eligibility: "Awaiting eligibility verification", awaiting_payment: "Awaiting payment", receipt_submitted: "Receipt submitted", awaiting_confirmation: "AWAITING CONFIRMATION" };
  var TYPO = { hw:"how", muc:"much", mch:"much", mush:"much", pric:"price", prise:"price", delivry:"delivery", delivary:"delivery", adress:"address", paymnt:"payment", avialable:"available", availble:"available", wnt:"want", wan:"want", buyy:"buy", ordr:"order", accout:"account", acount:"account", informtion:"information", infomation:"information", pls:"", plz:"", please:"", abeg:"", u:"you", ur:"your", yeah:"yes", yep:"yes", yea:"yes", wetin:"what" };
  var NUM = { one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10 };
  var EXACT_RECEIPT = "Thank you for making your payment. ❤️\n\nWe've received your payment notification. Our team is currently confirming the transaction, and we'll get back to you once verification is complete.\n\nThank you for your patience.";
  var EXACT_PENDING = "Your payment is still awaiting confirmation. We'll update you once verification is complete. Thank you for your patience.";

  function norm(t) {
    return String(t).toLowerCase().replace(/[’`]/g, "'").replace(/(\d),(\d{3})/g, "$1$2")
      .replace(/[^a-z0-9'+\s]/g, " ").split(/\s+/).filter(Boolean)
      .map(function (w) { w = w.replace(/(.)\1{2,}/g, "$1"); return w in TYPO ? TYPO[w] : w; })
      .filter(Boolean).join(" ");
  }
  function findState(n) {
    if (/\b(abuja|fct)\b/.test(n)) return "FCT";
    for (var i = 0; i < STATES.length; i++) if (new RegExp("\\b" + STATES[i].toLowerCase() + "\\b").test(n)) return STATES[i];
    return null;
  }
  function findPhone(t) {
    var m = t.replace(/[\s\-().]/g, "").match(/(?:\+?234|0)([789][01]\d{8})/);
    return m ? "0" + m[1] : null;
  }

  function create(cfg) {
    var P = cfg.product, PAY = cfg.payment, D = cfg.delivery || {};
    var money = function (v) { return P.currency + Number(v).toLocaleString("en-US"); };
    var k = P.price / 1000;
    var RE = {
      greet: /^(hi|hello|hey|hiya|good (morning|afternoon|evening|day)|how far|sannu)\b/,
      thanks: /\b(thanks?|thank you|tanx|tank you|god bless|i appreciate|well done)\b/,
      price: new RegExp("\\b(how much|price|cost|amount|" + k + " ?k|" + P.price + ")\\b"),
      buy: /\b(buy|order|purchase|get (it|am|one|two|three|some)|interested|place an order|i need (it|am)|i will take|take am|how (do )?i (go )?(order|buy))\b/,
      delivery: /\b(deliver\w*|ship\w*|dispatch\w*|waybill|logistics|arrive|reach me|how long (it|e|will|go|does|delivery)|how long delivery)\b/,
      location: /\b(where (are )?(una|you)( dey| located)?|your (location|address|office|shop)|located)\b/,
      avail: /\b(available|in stock|e dey|do you have|una get|you get)\b/,
      pay: /\b(account|payment|bank|transfer|palmpay|how (i|do i) (go )?pay|where (do i|i go) pay)\b/,
      paid: /\b(i don pay|don pay|i have paid|i paid|i've paid|payment (made|done|sent)|made (the )?payment|i (don )?(transfer|send)(ed)?|sent (the )?money|i don send)\b/,
      confirmedQ: /\b(have you confirm\w*|you (don )?confirm\w*|confirm\w* my (payment|money|transfer)|received my (payment|money|transfer)|payment (confirm\w*|received|verified)|has my payment)\b/,
      info: /\b(info\w*|more|tell me|what is|what's|about (it|the|this)|details|explain|describe|know more|what be)\b/,
      noUnd: /\b(no understand|don't understand|do not understand|confused|explain (am )?(again|well|simple)|simple english)\b/,
      medical: /\b(dose|dosage|side effects?|how (do i|to|i go) (take|use|drink)|how many (times|tablets|pills)|cure\w*|treat\w*|ingredient\w*|does it work|effective|safe|pregnan\w*|alcohol|cd4|viral load|diagnos\w*|symptom\w*|what is it for|work for)\b/,
      yes: /^(yes|ok|okay|sure|i do|i have|i get|correct|right|na so|confirm\w*|proceed|continue|go ahead|oya|alright|fine|all correct|e correct)\b/,
      no: /^(no|nope|not yet|i (do not|dont|don't|no) (have|get)|i have not|dont have|no i)\b/
    };
    function detect(n) {
      var I = {};
      for (var key in RE) I[key] = RE[key].test(n);
      I.greet = I.greet && n.split(" ").length <= 5;
      return I;
    }
    var Q = {
      rx: "This is a prescription medicine. Do you have a valid prescription from a doctor or treatment centre?\n\nPlease don't share details about your health here. I only need to know if you have a prescription.",
      name: function () { return "May I have your full name, please?"; },
      phone: function (o) { return "Thank you, " + (o.name || "").split(" ")[0] + ". 😊 What phone number can our team reach you on?"; },
      state: function () { return "Which state should we deliver to?"; },
      city: function (o) { return "Which city or town in " + o.state + "?"; },
      address: function () { return "Please send your full delivery address (street, house number and a landmark if you have one)."; },
      qty: function () { return "How many would you like to order?"; }
    };
    var FIELDS = ["name", "phone", "state", "city", "address"];

    function newState() { return { stage: "none", step: null, expect: null, receipt: false, paymentStatus: null, lastKey: null, source: null, order: { qty: 1 } }; }
    function snapshot(o) { return { name: o.name, phone: o.phone, state: o.state, city: o.city, address: o.address, qty: o.qty, unit: P.price, total: o.qty * P.price, product: P.name }; }
    function askStep(st, say) {
      var q = Q[st.step];
      if (st.step === "summary") return askNext(st, say);
      if (st.step === "rx") return say(Q.rx, { replies: ["Yes, I have one", "No, I don't"] });
      if (q) say(q(st.order));
    }
    function askNext(st, say) {
      var o = st.order, miss = FIELDS.filter(function (f) { return !o[f]; })[0];
      if (!miss) {
        st.step = "summary";
        return say("Please check your order details. Are they correct?", { card: { type: "summary", data: snapshot(o) }, replies: ["Yes, confirm", "Change something"] });
      }
      st.step = miss; say(Q[miss](o));
    }
    function startOrder(st, say, qty) {
      var o = st.order;
      if (!P.available) return say(P.unavailableMessage);
      if (qty) o.qty = qty;
      st.stage = "collecting";
      say("Certainly! 😊 I'll help you with the ordering process. First, let's confirm the necessary product and prescription requirements.");
      if (o.hasRx) return askNext(st, say);
      st.step = "rx"; say(Q.rx, { replies: ["Yes, I have one", "No, I don't"] });
    }
    function confirmOrder(st, say) {
      var o = st.order; st.stage = "eligibility";
      o.rxStatus = "declared by customer - pending pharmacist verification";
      st.stage = "awaiting_payment"; st.step = null;
      say("Thank you, " + o.name.split(" ")[0] + ". ✅ Your order details have been saved.\n\nBecause this is a prescription medicine, our team must verify your prescription before the order is dispatched. Please keep it ready.");
      say("Here are the payment details for your order:", { card: { type: "payment", amount: o.qty * P.price }, replies: ["@receipt"] });
    }
    function qtyOf(n) {
      var m = n.match(/\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\b/);
      if (!m) return null; var v = NUM[m[1]] || parseInt(m[1], 10); return v >= 1 && v <= 20 ? v : null;
    }

    function respond(st, raw) {
      var out = [], say = function (t, x) { out.push(Object.assign({ role: "bot", text: t }, x || {})); };
      var text = String(raw || "").trim(); if (!text) return out;
      var n = norm(text), I = detect(n), o = st.order, exp = st.expect; st.expect = null;
      var YES = I.yes, NO = I.no && !I.noUnd, words = n.split(" ").length;
      var other = I.price || I.delivery || I.avail || I.pay || I.info || I.medical || I.location || I.noUnd || I.thanks || I.confirmedQ || I.paid;
      var hasReceipt = st.receipt;

      // ---- payment status questions (any stage) ----
      if (I.confirmedQ) {
        if (hasReceipt) say(EXACT_PENDING);
        else if (st.stage === "awaiting_payment") say("I haven't received your payment receipt yet. Once you have paid, please upload it below. 😊", { replies: ["@receipt"] });
        else say("I don't see any payment on record for you yet. Would you like help with an order?", { replies: ["I want to buy"] });
        return out;
      }
      if (I.paid) {
        if (hasReceipt) say("Thank you. We already have your payment notification, and it is still awaiting confirmation. We'll update you once verification is complete. 🙏");
        else if (st.stage === "awaiting_payment") say("Thank you! 😊 Please upload your payment receipt so our team can start confirming it.", { replies: ["@receipt"] });
        else say("I don't see an order from you yet. Would you like me to help you place one? 😊", { replies: ["I want to buy"] });
        return out;
      }

      // ---- collecting order details ----
      if (st.stage === "collecting") {
        var step = st.step, done = false;
        var ph = findPhone(text), stt = findState(n);
        if (ph && (!o.phone || step === "phone")) o.phone = ph;
        if (stt && (!o.state || step === "state")) o.state = stt;
        var isQ = /\?/.test(text) || (other && words <= 8);
        if (step === "rx") {
          if (NO) { o.hasRx = false; st.stage = "enquiry"; st.step = null; done = true;
            say("Thank you for being honest. 🙏 We can only supply this medicine with a valid prescription, so I can't continue with an order for now. Please see your doctor or treatment centre. You're welcome to come back once you have a prescription.", { replies: ["How much?", "Delivery"] }); }
          else if (YES) { o.hasRx = true; done = true; askNext(st, say); }
        } else if (step === "summary") {
          if (/\b(change|edit|wrong|not correct|incorrect|update)\b/.test(n) || NO) { st.step = "edit"; done = true; say("No problem. What would you like to change?", { replies: ["Name", "Phone", "State", "City", "Address", "Quantity"] }); }
          else if (YES) { done = true; confirmOrder(st, say); }
        } else if (step === "edit") {
          var f = /quant|qty|how many|pack/.test(n) ? "qty" : /phone|number/.test(n) ? "phone" : /name/.test(n) ? "name" : /state/.test(n) ? "state" : /city|town/.test(n) ? "city" : /address/.test(n) ? "address" : null;
          if (f) { done = true; if (f === "qty") { st.step = "qty"; say(Q.qty()); } else { o[f] = null; askNext(st, say); } }
        } else if (step === "qty") {
          var q = qtyOf(n); if (q) { o.qty = q; done = true; askNext(st, say); }
        } else if (step === "phone") {
          if (o.phone) { done = true; askNext(st, say); }
          else if (!isQ) { done = true; say("That number doesn't look complete. Please send an 11-digit phone number, for example 08012345678."); }
        } else if (step === "state") {
          if (o.state) { done = true; askNext(st, say); }
          else if (!isQ) { done = true; say("I couldn't match that to a Nigerian state. Please tell me the state (for example Lagos, Abuja or Enugu)."); }
        } else if (step === "name" && !isQ) {
          var nm = text.replace(/^(my name is|i am|i'm|this is|name:?|it is|its|na)\s+/i, "").trim();
          if (/^[A-Za-z][A-Za-z.' -]{1,59}$/.test(nm) && nm.split(/\s+/).length <= 6) { o.name = nm.replace(/\s+/g, " "); done = true; askNext(st, say); }
          else { done = true; say("Please type your name using letters only, for example Ngozi Okafor."); }
        } else if ((step === "city" || step === "address") && !isQ) {
          if (text.length >= (step === "city" ? 2 : 6)) { o[step] = text.replace(/\s+/g, " "); done = true; askNext(st, say); }
          else { done = true; say("Please give a little more detail so our team can find you."); }
        }
        if (done) return out;
        // a question during collecting: answer, then gently re-ask
        answerGeneral(st, I, n, say, true);
        if (out.length) { askStep(st, say); return out; }
      }

      // ---- buying ----
      if (I.buy && !I.confirmedQ) {
        if (st.stage === "awaiting_payment") { say("Your order is ready for payment. 😊 Here are the details again:", { card: { type: "payment", amount: o.qty * P.price }, replies: ["@receipt"] }); return out; }
        if (st.stage === "awaiting_confirmation") { say("You already have an order awaiting payment confirmation. 😊 Once it is confirmed, our team will assist with anything else. Is there anything else I can help you with?"); return out; }
        startOrder(st, say, qtyOf(n)); return out;
      }
      if (exp === "proceed" && !other) {
        if (YES) { if (st.stage === "awaiting_payment" || st.stage === "awaiting_confirmation") say("Your order is already in progress. 😊"); else startOrder(st, say, null); return out; }
        if (NO) { say("No problem at all. 😊 Feel free to ask me anything else."); return out; }
      }
      if (exp === "state" && findState(n)) {
        o.state = findState(n); if (st.stage === "none") st.stage = "enquiry";
        say("Thank you. 😊 We can arrange delivery to " + o.state + ". Our team will confirm the delivery fee and timing once your order details are in. Would you like to go ahead with an order?", { replies: ["Yes, I want to buy", "Not now"] });
        st.expect = "proceed"; return out;
      }

      // ---- general questions ----
      if (answerGeneral(st, I, n, say, false)) return out;

      if (I.thanks) { say(hasReceipt ? "You're welcome! 😊 We'll update you once your payment has been verified." : "You're welcome! 😊 Let me know if you need anything else."); return out; }
      if (I.greet) { say("Hello again! 😊 How can I help you today?", { replies: ["How much?", "I want to buy", "Delivery"] }); return out; }
      if (/\b(bye|goodbye|see you)\b/.test(n)) { say("Goodbye! 👋 Thank you for contacting us. You can come back any time."); return out; }
      say("Sorry, I didn't quite get that. 🙏 You can ask me about the price, delivery or availability, or say \"I want to buy\" to start an order.", { replies: ["How much?", "I want to buy", "Delivery", "More information"] });
      return out;
    }

    // Returns true if something was said. quiet=true means no follow-up prompts.
    function answerGeneral(st, I, n, say, quiet) {
      var parts = [], key = null, follow = null, reps = null, o = st.order;
      var faq = (P.faqs || []).filter(function (f) { return f.keywords.some(function (w) { return n.indexOf(w) >= 0; }); })[0];
      if (faq) { parts.push(faq.answer); key = "faq"; }
      else if (I.medical) { parts.push("I'm not able to give medical advice, diagnose, or advise on how to take or dose any medicine. 🙏 Please follow your doctor's or pharmacist's instructions." + (P.approvedInfo.length ? "\n\nVerified product information:\n" + P.approvedInfo.map(function (x) { return "• " + x; }).join("\n") : "")); key = "med"; }
      if (I.price) { parts.push((/^(na|is|e be|it)\b/.test(n) ? "Yes, the" : "The") + " advertised product goes for " + money(P.price) + ". 😊"); key = key || "price"; follow = "Would you like to know more about it or get assistance with an order?"; reps = ["More information", "I want to buy"]; }
      if (I.avail) { parts.push(P.available ? "Yes, the product is available at the moment. 😊" : P.unavailableMessage); key = key || "avail"; follow = follow || "Would you like to place an order?"; reps = reps || ["I want to buy", "How much?"]; }
      if (I.delivery) { parts.push("Delivery arrangements will depend on your location. Which state are you ordering from?"); key = key || "delivery"; follow = null; st.expect = "state"; reps = null; }
      if (I.location) { parts.push(D.locationAnswer); key = key || "location"; }
      if (I.info && !I.price && !faq && !I.medical) {
        var d = [P.description].concat((P.approvedInfo || []).map(function (x) { return "• " + x; })).filter(Boolean);
        parts.push(d.length ? "Here is what I can share about " + P.name + ":\n" + d.join("\n") : "I only share verified product information from our supplier pharmacy, so I won't guess about the product. 🙏 For medical questions, please speak with your doctor or pharmacist.\n\nWhat I can tell you: the price is " + money(P.price) + (P.available ? " and it is currently available" : "") + ". I can also help with delivery and ordering.");
        key = key || "info"; follow = "Would you like help with an order?"; reps = ["I want to buy", "Delivery"];
      }
      if (I.pay) {
        if (st.stage === "awaiting_payment") { say("Here are the payment details for your order:", { card: { type: "payment", amount: o.qty * P.price }, replies: ["@receipt"] }); return true; }
        if (st.stage === "awaiting_confirmation") { say(EXACT_PENDING); return true; }
        parts.push("I share payment details once your order information and prescription have been confirmed, so there are no mistakes. 😊"); key = key || "pay"; follow = "Would you like to start your order?"; reps = ["Yes, start my order"]; st.expect = "proceed";
      }
      if (I.noUnd) {
        parts.push("No problem, let me say it simply. 😊\n\n• The product costs " + money(P.price) + ".\n• To order, I ask a few short questions: your prescription, your name, phone number and delivery address.\n• Then I send the account details for payment.");
        key = key || "noUnd"; follow = "Which part should I explain again?"; reps = ["Price", "Delivery", "How to order"];
      }
      if (!parts.length) return false;
      if (key && key === st.lastKey && !quiet) parts[0] = "Sure, let me say that again. " + parts[0];
      st.lastKey = key;
      if (!quiet && follow && st.stage !== "awaiting_confirmation" && st.stage !== "awaiting_payment") { parts.push(follow); if (!st.expect) st.expect = "proceed"; }
      if (st.stage === "none") st.stage = "enquiry";
      say(parts.join("\n\n"), reps && !quiet ? { replies: reps } : {});
      return true;
    }

    return {
      newState: newState,
      respond: respond,
      label: function (st) { return LABEL[st.stage] || ""; },
      greet: function () { return [{ role: "bot", text: cfg.greeting }, { role: "bot", text: "", card: { type: "product" }, replies: ["How much?", "I want to buy", "Delivery", "More information"] }]; },
      receipt: function (st) { st.receipt = true; st.stage = "awaiting_confirmation"; st.step = null; st.paymentStatus = "AWAITING CONFIRMATION"; return [{ role: "bot", text: EXACT_RECEIPT }]; },
      welcomeBack: function (st) {
        var out = [], say = function (t, x) { out.push(Object.assign({ role: "bot", text: t }, x || {})); };
        if (st.stage === "awaiting_confirmation") say("Welcome back! 😊 " + EXACT_PENDING);
        else if (st.stage === "awaiting_payment") say("Welcome back! 😊 Your order is ready for payment.", { card: { type: "payment", amount: st.order.qty * P.price }, replies: ["@receipt"] });
        else if (st.stage === "collecting") { say("Welcome back! 😊 Let's continue where we stopped."); askStep(st, say); }
        else say("Welcome back! 😊 How can I help you today?", { replies: ["How much?", "I want to buy", "Delivery"] });
        return out;
      },
      EXACT_RECEIPT: EXACT_RECEIPT, EXACT_PENDING: EXACT_PENDING
    };
  }
  return { create: create, norm: norm };
});
