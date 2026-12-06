// Run: node tests/scenarios.test.js
global.window = {};
require("../js/config.js");
const cfg = global.window.TONIA_CONFIG;
const E = require("../js/engine.js").create(cfg);
let fails = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
const say = (st, t) => E.respond(st, t).map(m => m.text).join("\n");
let st = E.newState();

// 1 new customer
const g = E.greet();
ok(g[0].text.startsWith("Hello! 👋 Thanks for reaching out.") && g[0].text.includes("I'm Tonia, your customer support assistant"), "T1 greeting exact");
// 2/3 price
ok(/₦35,000/.test(say(st, "How much?")), "T2 How much?");
st = E.newState(); ok(/₦35,000/.test(say(st, "Abeg how much?")), "T3 Abeg how much?");
ok(/₦35,000/.test(say(E.newState(), "Na 35k?")), "Na 35k?");
ok(/₦35,000/.test(say(E.newState(), "hw muc")), "typo hw muc");
// 4 buy
let r = say(st, "I wan buy");
ok(/ordering process/.test(r) && !/prescription/i.test(r) && st.step === "name" && st.stage === "collecting", "T4 I wan buy -> straight to name, no prescription step");
// pidgin delivery mid-flow answers then re-asks
r = say(st, "How una dey deliver?");
ok(/location/.test(r) && /full name/.test(r), "delivery question mid-flow answered and re-asked");
// 5 info
ok(/verified/.test(say(E.newState(), "I need more information")), "T5 more information");
ok(/not able to give medical advice/.test(say(E.newState(), "what is the dosage?")), "no dosage advice");
ok(/simply/.test(say(E.newState(), "I no understand")), "I no understand");
// 6 delivery info
say(st, "my name is Ngozi Okafor");
say(st, "08031234567");
ok(st.order.phone === "08031234567" && st.step === "state", "phone captured, asks state");
say(st, "Enugu");
say(st, "Enugu town");
r = say(st, "12 Ogui Road near the market");
ok(st.step === "summary" && /correct/.test(r), "T6 summary shown");
ok(!JSON.stringify(E.respond(E.newState(), "how much")).includes("8900178314"), "no payment details in enquiry");
// T7 payment
let out = E.respond(st, "yes");
ok(st.stage === "awaiting_payment" && out.some(m => m.card && m.card.type === "payment" && m.card.amount === 35000), "T7 payment stage");
// T8 receipt
out = E.receipt(st);
ok(out[0].text === E.EXACT_RECEIPT && st.paymentStatus === "Awaiting Payment Confirmation" && E.label(st) === "Awaiting Payment Confirmation", "T8 receipt response exact + status");
// T9 more questions after receipt
ok(/₦35,000/.test(say(st, "how much is it again")), "T9 price after receipt");
ok(say(st, "have you confirmed my payment?") === E.EXACT_PENDING, "payment pending reply exact");
ok(!/8900178314/.test(say(st, "how una dey deliver")), "no repeated payment ask");
ok(/already/.test(say(st, "I don pay")), "I don pay after receipt");
// T10 persistence
const restored = JSON.parse(JSON.stringify(st));
ok(restored.receipt && restored.stage === "awaiting_confirmation" && /awaiting confirmation/.test(E.welcomeBack(restored)[0].text), "T10 restore + welcome back");
// quantity + no-prescription path
let s2 = E.newState(); say(s2, "I want to buy two"); ok(s2.order.qty === 2, "quantity two");
ok(s2.step === "name" && s2.stage === "collecting", "no prescription question; order continues");
ok(/doctor or pharmacist/.test(say(E.newState(), "how do I take it?")) && !/deliver/i.test(say(E.newState(), "how many times should i take it")), "dosage -> doctor/pharmacist, no invented dosage");
const legacy = E.newState(); legacy.stage = "collecting"; legacy.step = "rx"; say(legacy, "yes"); ok(legacy.step === "name", "old saved chat on rx step recovers");
ok(!/prescription|approved|dispatched/i.test(E.respond(st2(), "yes").map(m=>m.text).join(" ")), "payment stage: no approval/dispatch claims");
function st2(){ const x=E.newState(); x.stage="collecting"; x.step="summary"; Object.assign(x.order,{name:"A B",phone:"08031234567",state:"Lagos",city:"Ikeja",address:"1 Road street",qty:1}); return x; }
ok(E.respond(st2(),"yes").some(m=>m.card&&m.card.type==="payment"), "payment card shown after confirm");
// send account before order
ok(!/8900178314/.test(say(E.newState(), "send account")), "send account early: no details");
console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
