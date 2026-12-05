/* TONIA configuration. Edit this file to change product, payment and wording.
   This file is PUBLIC once deployed: never put API keys or passwords here. */
window.TONIA_CONFIG = {
  brand: "TONIA",
  greeting:
    "Hello! 👋 Thanks for reaching out.\n\nI'm Tonia, your customer support assistant. I'll be happy to help you with product enquiries, pricing and orders.\n\nWhat can I help you with today? 😊",

  product: {
    id: "advertised-product",
    name: "Advertised Product",        // CHANGE: exact product name
    image: "",                         // CHANGE: e.g. "assets/product.jpg" (leave "" for placeholder)
    price: 35000,
    currency: "₦",
    available: true,
    unavailableMessage: "Sorry, the product is currently unavailable. Please check back soon. 🙏",
    requiresPrescription: true,
    description: "",                   // ONLY text verified by your authorised pharmacy/supplier
    approvedInfo: [],                  // ONLY verified bullet points, e.g. ["Pack size: ..."]
    faqs: [
      // { keywords: ["expiry", "expire"], answer: "Verified answer from supplier." }
    ]
  },

  delivery: {
    locationAnswer:
      "We take orders online and arrange delivery to your location. Tell me your state and I'll guide you. 😊"
  },

  payment: {
    bank: "PalmPay",
    accountName: "EBIERE TONIA TEIBOWEI",
    accountNumber: "8900178314"
  }
};
