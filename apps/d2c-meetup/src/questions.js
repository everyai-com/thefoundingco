// The 10 questions. Edit here; the form, admin counts and CSV all follow.
export const QUESTIONS = [
  { n: 1, title: 'Your brand', fields: [
    { id: 'category', label: 'Category', type: 'single', options: ['Skincare / beauty', 'Food', 'Beverages', 'Apparel', 'Home', 'Health / wellness', 'Pets', 'Other'], other: true },
    { id: 'stage', label: 'Stage (annual revenue)', type: 'single', options: ['Idea', 'Launched, < ₹1 Cr', '₹1–10 Cr', '₹10 Cr+'] },
  ] },
  { n: 2, title: 'Fundraising', hint: 'Rough is fine. We never share individual answers.', fields: [
    { id: 'raising', label: 'Are you raising?', type: 'single', options: ['Raising now', 'In the next 6 months', 'Not raising'] },
    { id: 'raise_amount', label: 'Amount you want to raise', type: 'single', options: ['< ₹50L', '₹50L–1 Cr', '₹1–3 Cr', '₹3–10 Cr', '₹10 Cr+'], other: true, showIf: ['raising', ['Raising now', 'In the next 6 months']] },
    { id: 'valuation', label: 'Target valuation', type: 'single', options: ['< ₹10 Cr', '₹10–25 Cr', '₹25–50 Cr', '₹50–100 Cr', '₹100 Cr+'], other: true, showIf: ['raising', ['Raising now', 'In the next 6 months']] },
  ] },
  { n: 3, title: 'Top problems right now', hint: 'Pick up to 3, the ones that keep you up at night.', fields: [
    { id: 'problems', type: 'multi', max: 3, options: ['CAC / ads', 'Cash flow', 'Logistics / RTO', 'Inventory', 'Hiring', 'Retail distribution', 'Marketplaces', 'Compliance'], other: true },
  ] },
  { n: 4, title: 'Biggest monthly expense', hint: 'Rough is fine.', fields: [
    { id: 'top_cost', type: 'single', options: ['Ads / marketing', 'Inventory / COGS', 'Salaries', 'Logistics', 'Packaging', 'Marketplace fees', 'Rent'], other: true },
    { id: 'top_cost_amount', label: 'Approx ₹ / month', type: 'single', options: ['< ₹1L', '₹1–5L', '₹5–20L', '₹20L+'] },
  ] },
  { n: 5, title: 'Payments', hint: 'Pick all you use. This is where group rates help most.', fields: [
    { id: 'payments', label: 'Payment gateways', type: 'multi', options: ['Razorpay', 'Cashfree', 'PayU', 'PhonePe PG', 'Stripe', 'Shopify Payments', 'Not online yet'], other: true },
    { id: 'cod', label: 'COD share of orders', type: 'single', hideIf: ['payments', ['Not online yet']], options: ['< 20%', '20–50%', '50–80%', '80%+'] },
  ] },
  { n: 6, title: 'Where you sell', hint: 'Pick all that apply.', fields: [
    { id: 'platform', label: 'Store platform', type: 'single', options: ['Shopify', 'WooCommerce', 'Dukaan', 'Custom', 'Marketplaces only'], other: true },
    { id: 'marketplaces', label: 'Marketplaces / quick commerce', type: 'multi', options: ['Amazon', 'Flipkart', 'Blinkit', 'Zepto', 'Swiggy Instamart', 'Nykaa', 'Myntra', 'BigBasket', 'Offline retail'], other: true },
  ] },
  { n: 7, title: 'Rest of the stack', hint: 'Tap what you use. Skip what you don\'t.', fields: [
    { id: 'logistics', label: 'Logistics', type: 'multi', options: ['Shiprocket', 'Delhivery', 'Blue Dart', 'Xpressbees', 'Ithink', 'Self / local'], other: true },
    { id: 'marketing', label: 'Marketing / CRM', type: 'multi', options: ['Meta ads', 'Google ads', 'Interakt', 'Wati', 'Gupshup', 'Klaviyo', 'Gokwik / checkout'], other: true },
    { id: 'accounting', label: 'Accounting', type: 'multi', options: ['Tally', 'Zoho Books', 'CA handles it', 'Excel'], other: true },
  ] },
  { n: 8, title: 'Content & social', hint: 'Rough is fine.', fields: [
    { id: 'content_by', label: 'Who makes it', type: 'multi', options: ['Founder', 'In-house team', 'Agency', 'Creators / UGC'] },
    { id: 'channels', label: 'Main channels', type: 'multi', options: ['Instagram', 'YouTube', 'WhatsApp', 'LinkedIn', 'X', 'Pinterest'], other: true },
    { id: 'content_spend', label: 'Monthly content spend', type: 'single', options: ['₹0', '< ₹50K', '₹50K–2L', '₹2L+'] },
  ] },
  { n: 9, title: 'TFC D2C association', hint: 'Better rates and credits with partners, negotiated together.', fields: [
    { id: 'join', label: 'Would you join?', type: 'single', options: ['Yes', 'Maybe', 'No'] },
    { id: 'deals', label: 'Deals that matter most', type: 'multi', options: ['Payment gateway rates', 'Shopify / tech credits', 'Logistics rates', 'Ad credits', 'Packaging', 'Warehousing', 'Legal / compliance', 'Banking / credit'], other: true },
  ] },
  { n: 10, title: 'Anything else?', hint: 'How can TFC help? Intros, investors, hiring… (optional)', fields: [
    { id: 'notes', type: 'textarea', placeholder: 'Intros, investors, hiring…' },
  ] },
];
export const FIELDS = QUESTIONS.flatMap((q) => q.fields);
