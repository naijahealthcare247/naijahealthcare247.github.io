# TONIA: Customer Ordering Assistant

A mobile-first, static chat website. Customers from your Facebook ad land straight in the TONIA chat, ask questions (English, Pidgin, short or misspelt messages), and are guided through an order.

## Important: what this version can and cannot do

- **No backend, no database.** Everything is stored in the customer's own browser (LocalStorage).
- **Payment receipts are NOT sent to you.** The receipt image stays on the customer's device. When TONIA says "we've received your payment notification", nothing has reached you. **You will not be notified of orders or receipts.** Customers must be asked to contact you another way (e.g. WhatsApp), or you need a small secure backend or a form/WhatsApp integration added later.
- **TONIA is NOT connected to Claude or any AI.** It is a local, rule-based engine that understands common Nigerian English and Pidgin. A real AI connection needs a separate secure server holding the API key. **Never put an API key in these public files.**
- **TONIA does not ask for or check prescriptions.** Customers go through the normal order flow. Where verification is legally required, your pharmacy must do it through its own process before dispensing or dispatching. TONIA never says an order is approved or dispatched.
- Clearing browser data, or switching phone/browser, erases the saved chat.

## Compliance (please read)

This sells prescription HIV medication. Only dispense through a licensed pharmacy and follow PCN/NAFDAC rules and Facebook's ad policies on prescription drugs and health content. TONIA gives no medical advice, dosing, diagnosis or cure claims, and does not ask about HIV status. Put **only supplier-verified** text in `js/config.js`.

## Project structure

```
index.html        page
css/styles.css    design
js/config.js      PRODUCT, PRICE, PAYMENT DETAILS, FAQs (edit this)
js/engine.js      conversation engine (Nigerian expressions, order flow)
js/storage.js     safe LocalStorage wrapper
js/app.js         interface, receipt upload, persistence
tests/scenarios.test.js   node tests/scenarios.test.js
```

## Edit the product

Open `js/config.js`: product name, image (`assets/product.jpg`), price, description, availability, `approvedInfo` and `faqs` (`{ keywords: ["expiry"], answer: "..." }`). Payment details are under `payment`.

## Deploy on GitHub Pages

1. Create a GitHub repository (e.g. `tonia`), then upload all files (keep the folders).
2. Repository **Settings → Pages → Source: Deploy from a branch → `main` / root → Save**.
3. After about a minute your site is live at `https://YOUR-USERNAME.github.io/tonia/`.
4. Use this as your Facebook ad link: `https://YOUR-USERNAME.github.io/tonia/?source=facebook`

## Test locally

```
python3 -m http.server 8000     # then open http://localhost:8000
node tests/scenarios.test.js    # conversation tests
```

## Order flow

Enquiry → name, phone, state, city, address (one at a time, skipping what is already given) → summary (confirm or change) → payment details (only now) → customer uploads receipt → **Awaiting Payment Confirmation**. The chat stays fully open afterwards.
