/* ============================================================
   site-content.js — the distributor's own content pages.

   Every footer link points at Merchsmith Page.html?p=<slug>. The page registry
   below defines each page's TYPE, and the type determines its section template:

     editorial  hero + standfirst, body sections (optional image), stat band, CTA
     legal      title + last-reviewed date + numbered clauses + contact note
     faq        grouped question/answer accordions
     contact    intro + enquiry form + contact details + offices

   Defaults ship as scaffolding, NOT finished copy. Legal pages deliberately
   carry no invented legal wording — headings and a note only; the distributor
   (or their solicitor) supplies the text. Edits persist to 'ms-site-pages'.
   Read/written by Merchsmith Page.html and Distributor Settings → Pages.
   ============================================================ */
(function(){
  'use strict';
  const KEY='ms-site-pages';

  const PAGES=[
    {slug:'about',       title:'About us',               type:'editorial', nav:'Company'},
    {slug:'environment', title:'Environmental footprint',type:'editorial', nav:'Company'},
    {slug:'value-chain', title:'Value chain',            type:'editorial', nav:'Company'},
    {slug:'people',      title:'People & culture',       type:'editorial', nav:'Company'},
    // platform page: written and edited by Merchsmith (Platform Admin › Sustainability › Rules page); distributors can link to it but not edit it
    {slug:'evermerch-scoring', title:'How products are scored', type:'scoring', nav:'Sustainability', platform:true},
    {slug:'faq',         title:'FAQ',                    type:'faq',       nav:'Let us help'},
    {slug:'terms',       title:'Terms & conditions',     type:'legal',     nav:'Let us help'},
    {slug:'privacy',     title:'Privacy',                type:'legal',     nav:'Let us help'},
    {slug:'returns',     title:'Returns',                type:'legal',     nav:'Let us help'},
    {slug:'contact',     title:'Contact us',             type:'contact',   nav:'Let us help'},
    {slug:'cookies',     title:'Cookie policy',          type:'legal',     nav:'Legal'},
    {slug:'accessibility',title:'Accessibility',         type:'legal',     nav:'Legal'},
    // Merchsmith's own legal documents (draft, Nov 2026): platform pages, never in a store's footer or Pages list;
    // linked from Platform Admin, Distributor Settings › Customer terms / Subscription and the Supplier Portal
    {slug:'merchsmith-distributor-agreement', title:'Distributor Agreement', type:'legal', nav:'Merchsmith', platform:true, group:'merchsmith'},
    {slug:'merchsmith-data-processing', title:'Data Processing Schedule', type:'legal', nav:'Merchsmith', platform:true, group:'merchsmith'},
    {slug:'merchsmith-supplier-terms', title:'Supplier Terms', type:'legal', nav:'Merchsmith', platform:true, group:'merchsmith'},
    {slug:'merchsmith-ai', title:'How Merchsmith uses AI', type:'legal', nav:'Merchsmith', platform:true, group:'merchsmith'},
    // Merchsmith's own site pages (Dec 2026): the same page types a distributor has, for Merchsmith itself. They sit in Merchsmith's
    // footer (shown to suppliers and on the Merchsmith default store) and are edited by Platform Admin in Default store › Pages.
    // Never in a distributor's Pages list or footer. URL: Merchsmith Page.html?store=merchsmith&p=<slug>
    {slug:'merchsmith-about', title:'About Merchsmith', type:'editorial', nav:'Merchsmith', group:'merchsmith-site'},
    {slug:'merchsmith-how-it-works', title:'How Merchsmith works', type:'editorial', nav:'Merchsmith', group:'merchsmith-site'},
    {slug:'merchsmith-for-suppliers', title:'For suppliers', type:'editorial', nav:'Merchsmith', group:'merchsmith-site'},
    {slug:'merchsmith-for-distributors', title:'For distributors', type:'editorial', nav:'Merchsmith', group:'merchsmith-site'},
    {slug:'merchsmith-sustainability', title:'Sustainability', type:'editorial', nav:'Merchsmith', group:'merchsmith-site'},
    {slug:'merchsmith-faq', title:'FAQ', type:'faq', nav:'Let us help', group:'merchsmith-site'},
    {slug:'merchsmith-contact', title:'Contact us', type:'contact', nav:'Let us help', group:'merchsmith-site'},
    {slug:'merchsmith-privacy', title:'Privacy', type:'legal', nav:'Legal', group:'merchsmith-site'},
    {slug:'merchsmith-cookies', title:'Cookie policy', type:'legal', nav:'Legal', group:'merchsmith-site'},
    {slug:'merchsmith-accessibility', title:'Accessibility', type:'legal', nav:'Legal', group:'merchsmith-site'},
  ];

  const TODO='Replace this with your own wording.';
  const LEGAL_NOTE='This page needs your own wording — legal text should come from you or your solicitor rather than a template.';

  const DEFAULTS={
    about:{
      standfirst:'We source, brand and deliver promotional merchandise for organisations that care what their merch is made of and where it came from.',
      sections:[
        {h:'What we do',body:'Mojo Promotions runs branded merchandise programmes end to end: sourcing the product, managing the branding, holding the stock and getting it to the people who need it. Our clients come to us when buying merch piecemeal has stopped working.',img:true},
        {h:'How we work',body:'Every product in our range is chosen before it is offered, not listed because a supplier sent a feed. That means a smaller catalogue than most, with a known supply chain behind each item.'},
        {h:'Who we work with',body:TODO},
      ],
      stats:[{v:'2009',l:'Founded'},{v:'40+',l:'Team'},{v:'500+',l:'Clients'},{v:'B Corp',l:'Certified'}],
      cta:{h:'Work with us',b:'Tell us what you are trying to achieve and we will tell you honestly whether we can help.',t:"Let's Talk."},
    },
    environment:{
      standfirst:'Promotional merchandise has a material footprint. Here is ours, what we are doing about it, and where we are still falling short.',
      sections:[
        {h:'Our footprint',body:'We measure scope 1, 2 and 3 emissions annually. The overwhelming majority sits in scope 3 — the products themselves and their freight — which is where the work has to happen.',img:true},
        {h:'What we are doing',body:'Product selection is the biggest lever: recycled and bio-based materials, fewer air freight routes, and rejecting products that cannot be made responsibly. We fund certified reduction projects for what remains.'},
        {h:'Where we fall short',body:'Being straight about this matters more than a good-news page. '+TODO},
      ],
      stats:[{v:'Climate positive',l:'Workforce'},{v:'Ecologi',l:'Reduction partner'},{v:'Annual',l:'Reporting'}],
      cta:{h:'Ask us anything',b:'Happy to share our full reporting and methodology.',t:'Get in touch'},
      susLink:false,   // show the Evermerch “How products are scored” block (Distributor Settings › Pages)
    },
    'value-chain':{
      standfirst:'Who makes our products, where, and how we check. A short catalogue with a known supply chain behind it.',
      sections:[
        {h:'Supplier standards',body:'Every supplier we buy from is audited against recognised social and environmental standards before we list a single product. We publish which standards and hold the certificates on file.',img:true},
        {h:'Traceability',body:'We record country of manufacture, material composition and certification against every product in our range, and pass it through to the store so buyers can see it at the point of choosing.'},
        {h:'Audits and reviews',body:TODO},
      ],
      stats:[{v:'BSCI / Sedex',l:'Audited'},{v:'100%',l:'Origin recorded'},{v:'Annual',l:'Review cycle'}],
      cta:{h:'Request our supplier list',b:'Available to clients on request.',t:'Contact us'},
    },
    people:{
      standfirst:'The team behind the programmes, and the terms we employ them on.',
      sections:[
        {h:'How we hire',body:TODO,img:true},
        {h:'How we pay',body:'We are an accredited Living Wage Employer. Every role, including entry level and contract positions, is paid at or above the real Living Wage for its location.'},
        {h:'Working here',body:TODO},
      ],
      stats:[{v:'Living Wage',l:'Accredited'},{v:'40+',l:'Team'},{v:'Hybrid',l:'Working'}],
      cta:{h:'Open roles',b:'We list vacancies as they come up.',t:'See openings'},
    },
    faq:{
      standfirst:'The questions we get asked most. If yours is not here, ask us directly.',
      groups:[
        {h:'Ordering',items:[
          {q:'Is there a minimum order quantity?',a:'Minimums are set per product by the supplier and shown on every product page. They vary from 25 to 250 units depending on the item and the branding method.'},
          {q:'How do I get a price?',a:'Prices shown in the store are per unit at the minimum quantity, and drop at higher volumes. Add a product to a project and we will confirm the exact price against your quantity and branding.'},
          {q:'Can I order a sample first?',a:'Yes. Samples can be ordered unbranded, or branded as a pre-production proof. Sample costs are quoted per product and are often credited against the bulk order.'},
        ]},
        {h:'Branding',items:[
          {q:'What branding methods are available?',a:'It depends on the product — screen print, pad print, embroidery, laser engraving and digital transfer are the most common. Each product page lists the methods available, the print area and the number of colours.'},
          {q:'What artwork do you need?',a:'Vector artwork is best: EPS, AI or PDF with fonts outlined. We will tell you if what you have sent will not reproduce well before anything goes to print.'},
          {q:'Will I see a proof before production?',a:'Always. Nothing goes to production without your written approval of a visual, and for most products a technical proof as well.'},
        ]},
        {h:'Delivery',items:[
          {q:'How long does an order take?',a:'Lead times are shown per product and start from the point your order and artwork are both approved. Standard is typically two to three weeks; we will tell you the order-by date for any deadline you give us.'},
          {q:'Can you hit a fixed date?',a:'Mark the date as critical and we will confirm it with the supplier before you commit. If they cannot meet it, you will know before the order is placed rather than after.'},
          {q:'Can you deliver to multiple addresses?',a:'Yes — per-line delivery addresses are supported, including direct-to-recipient fulfilment.'},
        ]},
      ],
    },
    contact:{
      standfirst:'Tell us what you need and we will come back within one working day.',
      // email, phone and addresses fill from the Organisation profile; type over them here to override
      email:'',phone:'',
      offices:[
        {h:'Registered office',body:'{Registered office}'},
      ],
      hours:'Monday to Friday, 9am to 5.30pm',
    },
    terms:{
      standfirst:LEGAL_NOTE,
      reviewed:'',
      clauses:[
        {h:'Definitions',body:TODO},{h:'Orders and acceptance',body:TODO},
        {h:'Prices and payment',body:TODO},{h:'Artwork and approvals',body:TODO},
        {h:'Delivery',body:TODO},{h:'Cancellation and changes',body:TODO},
        {h:'Liability',body:TODO},{h:'Governing law',body:TODO},
      ],
    },
    privacy:{
      standfirst:LEGAL_NOTE,
      reviewed:'',
      clauses:[
        {h:'Who we are',body:TODO},{h:'What data we collect',body:TODO},
        {h:'How we use it',body:TODO},{h:'Lawful basis',body:TODO},
        {h:'Who we share it with',body:TODO},{h:'How long we keep it',body:TODO},
        {h:'Your rights',body:TODO},{h:'How to contact us or complain',body:TODO},
      ],
    },
    returns:{
      standfirst:LEGAL_NOTE+' Branded goods are made to order, so a returns policy for merchandise usually differs from standard consumer returns.',
      reviewed:'',
      clauses:[
        {h:'Branded and bespoke goods',body:TODO},{h:'Faulty or damaged goods',body:TODO},
        {h:'Shortages and discrepancies',body:TODO},{h:'How to raise a return',body:TODO},
        {h:'Unbranded stock items',body:TODO},
      ],
    },
    cookies:{
      standfirst:LEGAL_NOTE,
      reviewed:'',
      clauses:[
        {h:'What cookies we use',body:TODO},{h:'Essential cookies',body:TODO},
        {h:'Analytics cookies',body:TODO},{h:'Managing your preferences',body:TODO},
      ],
    },
    accessibility:{
      standfirst:'We want this platform to be usable by everyone who needs it. This page states where we are and how to tell us when we get it wrong.',
      reviewed:'',
      clauses:[
        {h:'Standard we aim for',body:'We aim to meet WCAG 2.2 level AA. '+TODO},
        {h:'Known issues',body:'Being specific here is more useful than claiming full compliance. '+TODO},
        {h:'Assistive technology',body:TODO},
        {h:'Reporting a problem',body:'If something on this site is not accessible to you, tell us and we will fix it. '+TODO},
      ],
    },
  };

  // Nov 2026: Terms & conditions and Privacy now ship with full draft wording (from the legal draft set),
  // plus Merchsmith's own documents. Placeholders stay in [square brackets] until the distributor fills them in.
  // The distributor's own details are {Legal name}-style tokens, filled from the Organisation profile when the page is shown (chrome.js MSORGD).
  Object.assign(DEFAULTS, {
 "terms": {
  "standfirst": "These terms apply to every order you place with {Legal name}, through our online store, by email or by phone. Version 1.0, 20 November 2026.",
  "reviewed": "",
  "clauses": [
   {
    "h": "About us and these terms",
    "body": "1.1 We are {Legal name}, a company registered in England and Wales (number {Company number}), registered office {Registered office}, VAT number {VAT number}. Contact us at {Email} or {Phone}.\n\n1.2 These terms apply to every quote, order and service we supply to you through our online store and platform (the \"Platform\"), by email or by phone. They replace any terms you send us, including terms printed on your purchase orders. When we acknowledge your order, you accept these terms as the only terms that apply.\n\n1.3 \"You\" means the business named on your account. The person who agrees to these terms confirms they are authorised to bind that business.\n\n1.4 We sell only to businesses and organisations, not to individuals buying for personal use."
   },
   {
    "h": "Your account",
    "body": "2.1 You must keep account details accurate, including billing and delivery addresses and the people who can order.\n\n2.2 Your Admins decide who can use your account and what they can do. Anything done through a user's login is treated as done by you, until you tell us or remove that user.\n\n2.3 Keep logins private. Tell us straight away if you think one has been misused."
   },
   {
    "h": "Quotes and prices",
    "body": "3.1 Quotes are valid for 30 days unless they say otherwise, and exclude errors and omissions. Prices shown on the Platform and our website are guides until we confirm them against your quantity, branding, final artwork, delivery date and address.\n\n3.2 Prices exclude VAT and, unless stated, delivery. VAT is added at the rate in force when we invoice. Artwork and origination charges apply where needed, unless we've told you otherwise.\n\n3.3 We may change a quoted price before you approve the order if our costs change because of something outside our control (for example a supplier price increase, exchange rates or a change you ask for). We'll tell you before going ahead, and you can cancel without charge. Changes in taxes, import, customs or excise duties made by law may be passed on at any time.\n\n3.4 If we've made an obvious error in a price, we can correct it before we accept your order.\n\n3.5 Price match: if you find an identical product with identical branding, stocked in the UK, for less, we'll try to match the price. Matching is at our discretion."
   },
   {
    "h": "Orders",
    "body": "4.1 An order is accepted when we confirm it in writing (including by email or on the Platform). A contract then exists on these terms.\n\n4.2 You're responsible for checking the order is right: products, colours, sizes, quantities, branding positions and delivery details.\n\n4.3 Minimum order quantities are set per product and shown on the Platform or in the quote. Smaller quantities are often possible, with a small-order surcharge that we'll show you first.\n\n4.4 Changes to quantities must be made in writing before production starts. An increase asked for after work has started is treated as a new order.\n\n4.5 Where a product becomes unavailable, we'll offer an alternative of similar specification and price. We won't substitute without your agreement. Suppliers may change product details or designs without notice; we'll tell you if a change affects your order."
   },
   {
    "h": "Artwork and proofs",
    "body": "5.1 You must supply artwork in the format we ask for (ideally vector) and make sure you have the right to use it, including any logos, trade marks, images and fonts. We may adjust or redraw artwork so it prints well, and we'll tell you if we do.\n\n5.2 We send a proof (artwork approval) before production. Check it thoroughly. Nothing goes into production until you approve it in writing or on the Platform.\n\n5.3 Approving a proof means you accept the spelling, layout, colours, size and position shown. We're not responsible for errors you approve.\n\n5.4 Visuals and mock-ups show how the finished item will look. They're illustrations, not exact representations. They're created by our designers, not by AI.\n\n5.5 Printed and embroidered colours can vary from screen colours and from Pantone references, depending on the material and method. We'll match as closely as we can, but exact matches aren't guaranteed and small variations aren't a defect."
   },
   {
    "h": "Production and quantities",
    "body": "6.1 Branded goods are made to order. Because of how they're produced, we may deliver up to 5% more or fewer than ordered. You pay for the quantity delivered, at the order price.\n\n6.2 Natural variations in materials (for example wood grain, leather or recycled content) aren't defects."
   },
   {
    "h": "Samples",
    "body": "7.1 Samples are charged at the lowest-quantity price, as quoted, and are paid by card. Where we say so, the sample cost is credited against a later bulk order of the same product. We don't give credit for returned samples worth less than £10.\n\n7.2 A pre-production sample is approved in the same way as a proof."
   },
   {
    "h": "Delivery",
    "body": "8.1 Delivery dates and lead times start from when your order and proof are both approved in writing. They're our best estimates unless we've confirmed a date as guaranteed in writing.\n\n8.2 If you mark a date as critical, we'll check it with our supplier before you commit, and tell you if it can't be met. Rush production and delivery may be possible at an extra charge.\n\n8.3 We're not liable for a late delivery we didn't guarantee, or for delay caused by late approval, late artwork or something outside our control. If we're more than 14 days late with a guaranteed date, you can cancel the late items and get a full refund for them.\n\n8.4 Delivery is charged at the rates in force on the delivery date, and is to the address on your order. If nobody is there to receive it, we may charge for redelivery or storage. Deliveries outside the UK may carry local taxes and duties, payable by the recipient.\n\n8.5 Risk in the goods passes to you on delivery."
   },
   {
    "h": "Checking your goods",
    "body": "9.1 Check deliveries when they arrive and note any visible damage on the courier's delivery record. Tell us in writing within 5 days of delivery about damage in transit, a shortage or partial loss, or any quality or quantity problem you could see on inspection, with photos where you can. If we don't hear from you, the goods are treated as accepted.\n\n9.2 If goods haven't arrived, tell us in writing within 4 days of receiving our invoice.\n\n9.3 Tell us about any hidden fault within a reasonable time of finding it, and no later than 30 days after delivery."
   },
   {
    "h": "Faulty goods, returns and cancellation",
    "body": "10.1 Goods must match the approved proof and be of satisfactory quality and fit for their usual purpose. If they're not, we'll repair, replace, rebrand or refund them (our choice, after discussing it with you), provided you've told us as set out in clause 9.\n\n10.2 Because branded goods are made for you, we can't accept returns for change of mind.\n\n10.3 You can cancel an order without charge before you approve the proof. After approval, you'll pay a cancellation charge covering work already done and materials or goods already bought for the order, up to the date you cancel in writing. We'll keep it as low as we reasonably can.\n\n10.4 Unbranded stock items in their original condition may be returned within 14 days if we agree in advance. We may charge a restocking fee of up to 15%. Our Returns & Refunds policy has more detail."
   },
   {
    "h": "Payment",
    "body": "11.1 Orders are paid for when you place them, unless we've given you a credit account. You pay by the method set on your account: on account (if we've given you credit), by bank transfer before dispatch, or by card. Card payments may carry a fee, shown before you pay.\n\n11.2 On-account invoices are due in full within 28 days of the invoice date, unless we've agreed other terms in writing.\n\n11.3 We may ask for a deposit or payment in advance, and may set or change a credit limit.\n\n11.4 If you pay late, we may charge interest at 5% a year above the Barclays Bank base rate from the due date until you pay, and recover our reasonable collection and legal costs. We won't deliver further goods on an account that is more than 14 days overdue, and may pause work on your orders.\n\n11.5 You may not withhold or set off payment because of a claim against us, unless we agree or a court orders it."
   },
   {
    "h": "Ownership",
    "body": "12.1 Goods stay ours until we've been paid in full for them. Until then you must store them separately, keep them identifiable as ours and insured, and hold any money from selling them on trust for us.\n\n12.2 If payment is overdue, we may recover the goods, and you allow us to enter your premises to do so."
   },
   {
    "h": "Your artwork and content",
    "body": "13.1 You keep all rights in your artwork, logos and brand materials. You give us and our suppliers a licence to use them only to quote, prepare, produce, deliver and show your orders on the Platform.\n\n13.2 You promise your artwork doesn't infringe anyone's rights and isn't unlawful, and you'll cover our losses if it does.\n\n13.3 We may refuse to produce designs we consider unlawful, offensive or infringing.\n\n13.4 We may show photos of your finished branded products in our marketing, unless you tell us in writing that you'd rather we didn't."
   },
   {
    "h": "Product information and sustainability claims",
    "body": "14.1 Product details, certifications and sustainability scores come from our suppliers and Merchsmith's scoring method. We take care to check them, but we can't guarantee every supplier statement.\n\n14.2 If you rely on a specific claim in your own marketing (for example \"recycled\" or \"carbon neutral\"), ask us for the supporting evidence first.\n\n14.3 Products are supplied for their usual business or promotional use. Tell us if they'll be given to children or used for food, cosmetics or safety purposes, so we can check the right standards apply."
   },
   {
    "h": "Our liability",
    "body": "15.1 Nothing in these terms limits liability for death or personal injury caused by negligence, for fraud, or for anything else the law doesn't allow us to limit.\n\n15.2 We're not liable for loss of profit, revenue, business, goodwill or data, or for indirect or consequential loss.\n\n15.3 Our total liability for each order is limited to the price of that order. We can only accept claims made in line with clause 9.\n\n15.4 All terms implied by law are excluded, except those that can't be excluded."
   },
   {
    "h": "Confidentiality",
    "body": "16.1 Each of us will keep the other's confidential information private and use it only for the orders. This includes your designs before launch and our pricing."
   },
   {
    "h": "How we use AI",
    "body": "17.1 Our team uses business-grade AI tools (currently Anthropic's Claude, under a business plan) to help with some tasks, such as drafting messages, summarising enquiries, and preparing quotes and product information. Our Platform provider doesn't currently use AI on your data, and will tell you before any AI feature starts to.\n\n17.2 A person on our team checks anything that affects your order (prices, proofs, quantities and delivery dates) before it's sent to you or used. AI never approves a proof, sets a price or makes a decision about your account on its own.\n\n17.3 Visuals, mock-ups and proofs are created by our designers, not by AI. You can switch AI off for your company, or just for yourself, in Settings › AI in your service, and we'll respect that choice in every tool we use.\n\n17.4 Your artwork and information are not used to train AI models. Our AI providers act under contract, process data only to provide the service, and are described in our Privacy notice (a full list is available on request)."
   },
   {
    "h": "Our online platform",
    "body": "18.1 The Platform is provided to us by Merchsmith Ltd (\"Merchsmith\") as our software provider.\n\n18.2 Merchsmith is not a party to any contract between you and us. Merchsmith isn't responsible for the goods, their delivery, payment or any dispute about them. Those are between you and us.\n\n18.3 Merchsmith processes the personal data you give through the Platform on our behalf, as our data processor, in line with our Privacy notice.\n\n18.4 The Platform is provided as available. Neither we nor Merchsmith guarantee it will always be available or free of errors.\n\n18.5 You must keep your login details private, use the Platform only to work with us, and not try to misuse, copy, scrape or disrupt it."
   },
   {
    "h": "Personal data",
    "body": "19.1 We use personal data as explained in our Privacy notice. You'll make sure anyone whose details you give us (for example colleagues or delivery recipients) knows we'll use them to handle your orders."
   },
   {
    "h": "Events outside our control",
    "body": "20.1 Neither of us is liable for delay or failure caused by events outside our reasonable control, such as supplier failure, being unable to get materials except at much higher prices, transport disruption, extreme weather, war, pandemic or industrial action. If an event lasts more than 30 days, either of us can cancel the affected order and we'll refund anything paid for goods not delivered."
   },
   {
    "h": "Changes to these terms",
    "body": "21.1 We may update these terms. Each version is numbered and dated. Orders are governed by the version in force when we accept them.\n\n21.2 When we publish a new version, you'll be asked to agree to it before your next order."
   },
   {
    "h": "General",
    "body": "22.1 You may not transfer this contract without our written consent.\n\n22.2 If a court finds part of these terms invalid, the rest still applies.\n\n22.3 If we don't enforce a right straight away, we can still enforce it later.\n\n22.4 Nobody else has rights under these terms under the Contracts (Rights of Third Parties) Act 1999, except Merchsmith for clause 18.\n\n22.5 Notices may be sent by email to the addresses on your account and ours."
   },
   {
    "h": "Law and disputes",
    "body": "23.1 These terms are governed by the law of England and Wales, and the courts of England and Wales have exclusive jurisdiction. Before going to court, we'll both try to settle any dispute by discussion within 30 days."
   }
  ]
 },
 "privacy": {
  "standfirst": "How {Legal name} collects, uses and protects your personal information when you use our website and online store, contact us or place an order with us. We may update this policy from time to time; the latest version is always on this page. Version 1.0, 20 November 2026.",
  "reviewed": "",
  "clauses": [
   {
    "h": "Who we are",
    "body": "{Legal name} (\"{Trading name}\", \"we\", \"us\") is the controller of your personal information under the UK General Data Protection Regulation (UK GDPR) and the Data Protection Act 2018. Company number {Company number}, registered office {Registered office}.\n\nWrite to us at {Legal name}, {Postal address}. Email {Email} or call {Phone}.\n\nOur ordering platform is run for us by Merchsmith Ltd, which processes data on our behalf and only on our instructions."
   },
   {
    "h": "What data we collect",
    "body": "• Your name, job title, the organisation you work for, and your role on its account.\n• Contact details, including email address, telephone number, and billing and delivery addresses (including delivery recipients).\n• Details of your enquiries, quotes and orders, including products, quantities and branding requirements, invoices and payment records. Card payments are handled by our payment provider, Stripe; we never see or store your full card number.\n• Logos, artwork and other files you send us for personalising your products.\n• Correspondence between you and our team, including emails, messages, enquiry forms and phone calls. If we record or transcribe phone calls, we tell you at the start of the call.\n• Your marketing preferences.\n• How you use our website and store: log-ins, pages viewed, device and browser information, collected through cookies and similar technologies.\n• From others: a colleague may add you to their company's account, or give your details as a delivery recipient."
   },
   {
    "h": "How we use it, and our lawful basis",
    "body": "We only use your personal information where the law allows us to:\n\n• Respond to enquiries and prepare quotes: Contract, or legitimate interests where there's no contract yet\n• Process, produce and deliver your orders, including artwork proofs and approvals: Contract\n• Manage your account, invoices and payments: Contract\n• Keep accurate business and financial records, including those HMRC requires: Legal obligation and legitimate interests\n• Keep the store secure and prevent fraud: Legitimate interests\n• Improve our products, services, website and store: Legitimate interests\n• Send news, offers and product updates to business contacts who haven't opted out: Legitimate interests, or consent where we ask for it\n• Non-essential cookies: Consent\n• Use AI tools (below): The same basis as the task they help with\n\nWhere we rely on consent, you can withdraw it at any time."
   },
   {
    "h": "How we use AI",
    "body": "To help us respond quickly and accurately, our team uses business-grade AI tools. They help with tasks such as drafting email replies, summarising enquiries, and preparing quotes and product information. Our current AI provider is Anthropic (Claude), used under a business plan. Our phone system may also summarise recorded calls.\n\n• A person is always in charge. Everything we send you is reviewed by a member of our team. We don't make decisions about you using automated processing alone.\n• Your information isn't used to train AI. Our provider acts as a data processor under a written data processing agreement, which doesn't allow the information we share to be used to train its AI models.\n• We keep it to a minimum. We share only what the task needs, and don't knowingly enter sensitive personal information into AI tools.\n• Your artwork and confidential information are handled with the same care as everything else you give us. Visuals and proofs are made by our designers, not AI.\n\nIf you'd prefer your communications aren't handled with the help of AI, switch AI off for your company, or just for yourself, in Settings › AI in your service, or tell us at {Email}. We'll respect your request in every tool we use."
   },
   {
    "h": "Who we share it with",
    "body": "We never sell, rent or lease your personal information. We share it only with trusted organisations that help us run our business and fulfil your orders:\n\n• Product suppliers and decorators who make and brand your products (only what they need for your order).\n• Couriers and delivery partners.\n• Merchsmith Ltd, our ordering platform provider, and its sub-processors (hosting, email delivery, support tools), and the providers of our website, customer relationship management, email and IT systems.\n• Payment, banking and accounting providers, including Stripe.\n• AI service providers, as explained above.\n• Professional advisers, such as our accountants and legal advisers, and our insurers.\n\nThese organisations may only use your information on our instructions and must keep it secure. A current list is available on request. We may also share information where the law requires it."
   },
   {
    "h": "Transfers outside the UK",
    "body": "Some of our service providers, including our AI, email and IT providers, may process information outside the UK, for example in the United States or the European Economic Area. Where this happens, we make sure appropriate safeguards are in place, such as a UK adequacy decision, the UK International Data Transfer Agreement or the UK Addendum approved by the Information Commissioner."
   },
   {
    "h": "How long we keep it",
    "body": "• Customer and order records, invoices and payment records: 6 years after your last order, to meet accounting and legal requirements\n• Enquiries that don't lead to an order: 2 years after last contact\n• Emails, messages and call recordings or transcripts: 2 years, unless part of an order record\n• Artwork: while your account is active, then deleted on request or after 2 years\n• Marketing preferences: until you unsubscribe or ask us to remove you\n• Security logs: 12 months\n\nAfter these periods, your information is securely deleted."
   },
   {
    "h": "Security",
    "body": "We're committed to keeping your information secure. We have suitable physical, electronic and managerial procedures in place to protect the information we collect, and we only work with service providers who do the same."
   },
   {
    "h": "Cookies",
    "body": "Our website and store use cookies: small files placed on your device that help the site work and help us understand how visitors use it, so we can improve it. Essential cookies are needed for logging in and ordering. You can accept or decline other cookies through your browser settings; declining some may stop parts of the site working properly."
   },
   {
    "h": "Marketing",
    "body": "We may send you information about our products, offers and news. You can opt out at any time by clicking the unsubscribe link in any of our emails, or by contacting us at {Email}."
   },
   {
    "h": "Links to other websites",
    "body": "Our website may contain links to other websites. We have no control over those websites and aren't responsible for how they protect your information. Please read the privacy policy of any website you visit."
   },
   {
    "h": "Your rights, and how to contact us or complain",
    "body": "Under UK data protection law, you have the right to:\n\n• ask for a copy of the personal information we hold about you;\n• ask us to correct information that is inaccurate or incomplete;\n• ask us to delete your information;\n• ask us to restrict or stop using your information, including for direct marketing;\n• object to us using your information on the basis of legitimate interests;\n• ask for your information to be transferred to another organisation;\n• withdraw consent, where we rely on it.\n\nThere is normally no charge for making a request, and we'll respond within one month. To make a request, email {Email} or write to us at {Legal name}, {Postal address}.\n\nIf you have any concerns about how we use your information, please contact us first and we'll do our best to help. You also have the right to complain to the Information Commissioner's Office (ICO), the UK's data protection regulator, at ico.org.uk or on 0303 123 1113.\n\nLast updated: 20 November 2026, version 1.0."
   }
  ]
 },


 "merchsmith-distributor-agreement": {
  "standfirst": "The subscription agreement between Merchsmith Ltd and each distributor using the platform, including Merchsmith's required points for customer terms (Annex A). Draft for legal review. Version [1.0], [date].",
  "reviewed": "",
  "clauses": [
   {
    "h": "Parties and definitions",
    "body": "1.1 This agreement is between Merchsmith Ltd, registered in England and Wales (number [00000000]), registered office [address] (\"Merchsmith\", \"we\"), and the business that signs up as a distributor (\"you\").\n\n1.2 \"Platform\" means Merchsmith's software and services, including your branded store, projects, quotes, orders, finance, emails, calls, chat, supplier feeds and AI features. \"Customer\" means a business you invite to buy from you on the Platform. \"Supplier\" means a business whose products or services are listed on the Platform. \"Your Data\" means data you, your users or your Customers put into the Platform. \"Plan\" means the subscription plan, seats and fees shown on your order form or Subscription page."
   },
   {
    "h": "What we provide",
    "body": "2.1 We give you and your authorised users a non-exclusive, non-transferable right to use the Platform for your business during the subscription.\n\n2.2 We host, maintain and support the Platform and aim to make it available [99.5]% of each month, excluding planned maintenance (announced at least [48] hours ahead) and events outside our control. If we miss that level, you can claim a credit of [5]% of that month's fee for each [0.5]% below it, up to [25]%. Claims must be made within [30] days of the month's end. Credits are your only remedy for availability.\n\n2.3 Support is available [9am to 5.30pm, Monday to Friday, excluding UK bank holidays] by [email and in-app chat].\n\n2.4 We may improve and change the Platform. We won't make a change that materially reduces the core features of your Plan without at least [60] days' notice, and you may end the agreement without penalty if we do."
   },
   {
    "h": "Your responsibilities",
    "body": "3.1 You're responsible for your users and for anything done through their logins. Keep logins private and remove leavers promptly.\n\n3.2 You're the seller to your Customers. You set your own prices, terms, credit and returns, and you're responsible for the goods and services you sell, your marketing claims and your tax.\n\n3.3 You must publish your own Terms & conditions and Privacy notice on your store, and keep them current. Your Terms & conditions must cover our five required points (Annex A). The Platform won't send Customer invitations until they're confirmed.\n\n3.4 You'll use the Platform lawfully, and not: resell or sub-license it except to your Customers as intended; reverse-engineer or copy it; extract data from it in bulk by automated means (an AI assistant helping a signed-in user with their own work is allowed, see clause 8.7); upload malware; overload it; or use it to send spam or unlawful content.\n\n3.5 If you connect your own mailbox, phone system or other service, you're responsible for that account and for having the right to connect it. If you record or transcribe calls, you must tell callers and have a lawful basis to do so."
   },
   {
    "h": "Fees and payment",
    "body": "4.1 You pay the fees for your Plan, including any onboarding fee and extra seats, monthly or yearly in advance as shown on your Plan. Fees exclude VAT.\n\n4.2 We collect fees by [direct debit or card]. Invoices not paid by card are due within [14] days.\n\n4.3 If fees are more than [14] days overdue, we may charge statutory interest and, after [7] days' written notice, suspend access until paid. We'll keep Your Data safe while suspended.\n\n4.4 We may change prices from your next renewal by giving at least [60] days' notice.\n\n4.5 Card payments from your Customers are processed by our payment partner [Stripe] under its own terms, which you accept when you switch card payments on. Card fees are as shown in your Finance settings."
   },
   {
    "h": "Term and ending the agreement",
    "body": "5.1 The agreement starts when you sign up and runs for your Plan's initial term ([12 months]). It then renews for the same period unless either of us gives at least [30] days' notice before renewal.\n\n5.2 Either of us may end it immediately by notice if the other seriously breaks it and doesn't put that right within [30] days of being asked, or becomes insolvent.\n\n5.3 When it ends, your access stops, unpaid fees fall due, and your store stops taking orders. For [30] days afterwards you can export Your Data in standard formats (CSV and PDF). We then delete it within [90] days, except what we must keep by law."
   },
   {
    "h": "Your Data and personal data",
    "body": "6.1 You own Your Data. You give us a licence to use it only to provide, support and secure the Platform, and as allowed by clause 6.4.\n\n6.2 For personal data in Your Data, you're the controller and we're your processor. The Data Processing Schedule (Schedule 1) applies.\n\n6.3 Our staff can see Your Data only to provide support, keep the Platform secure, or when the law requires. Support access to your account (\"ghost mode\") needs your approval each time, is time-limited, and is logged. Calls and email content are hidden unless you also allow them.\n\n6.4 We may create anonymised, aggregated statistics from use of the Platform (for example average lead times or which product categories are popular) to improve the Platform and produce benchmarks. These never identify you, your Customers or any person."
   },
   {
    "h": "Product data and supplier feeds",
    "body": "7.1 Product information, prices, stock and certifications come from Suppliers. We check feeds for completeness and apply our scoring method, but we don't guarantee Supplier information is accurate.\n\n7.2 Our Evermerch sustainability scores follow the published method on the \"How products are scored\" page. You may show the scores to your Customers but mustn't change them or present them as your own assessment."
   },
   {
    "h": "AI features",
    "body": "8.1 The Platform doesn't currently include AI features that use Your Data. We may add optional ones (for example product suggestions or reply drafts), listed on the \"How Merchsmith uses AI\" page. Each will start switched off, and your Admins can switch it on or off in Settings.\n\n8.2 AI output can be wrong. Features that affect a Customer (prices, proofs, quantities, dates, terms or account decisions) always need a person on your team to review and approve them. You're responsible for what you send to Customers.\n\n8.3 We don't use Your Data, your Customers' data or their artwork to train AI models, ours or anyone else's. Our AI providers act as our sub-processors under contract and may not use the data for their own purposes.\n\n8.4 As between us, you own the output the AI features create for you, to the extent the law allows. We don't promise output is unique, or that it can be protected by copyright or trade mark.\n\n8.5 We'll tell you at least [30] days before adding a new AI provider (Schedule 1) or an AI feature that processes personal data in a new way.\n\n8.6 Annex B sets out our AI principles, which form part of this agreement.\n\n8.7 If you or your users use your own AI tools with the Platform, such as a browser extension like Claude in Chrome, those tools are yours, not Merchsmith's. You're responsible for them and must: have a contract with the provider that protects personal data and stops it being used to train AI models; cover them in your Privacy notice; check their output before it reaches a Customer; and honour each Customer's AI choices, which the Platform shows to your team. Merchsmith isn't responsible for those tools or what they do."
   },
   {
    "h": "Intellectual property",
    "body": "9.1 We own the Platform and everything in it except Your Data, Supplier content and third-party materials. Nothing in this agreement transfers our rights to you.\n\n9.2 You give us a licence to show your name, logos and branding on your store and in the Platform. We may name you as a customer in our marketing only with your consent.\n\n9.3 If someone claims your use of the Platform as permitted infringes their UK intellectual property rights, we'll defend that claim and pay any damages awarded, provided you tell us promptly, let us control the defence and help us reasonably. This doesn't cover Your Data, Supplier content or misuse."
   },
   {
    "h": "Confidentiality",
    "body": "10.1 Each of us will keep the other's confidential information private, use it only for this agreement, and share it only with staff, advisers and sub-contractors who need it and are bound by confidentiality. This lasts for [5] years after the agreement ends."
   },
   {
    "h": "Liability",
    "body": "11.1 Nothing in this agreement limits liability for death or personal injury caused by negligence, fraud, or anything else the law doesn't allow to be limited.\n\n11.2 Neither of us is liable for loss of profit, revenue, business, goodwill or anticipated savings, or for indirect or consequential loss.\n\n11.3 Each party's total liability in any year of the agreement is limited to the fees paid and payable in the [12] months before the claim. For breaches of data protection obligations, the limit is [two] times that amount.\n\n11.4 We're not liable for sales between you and your Customers, Supplier goods or information, third-party services you connect, or AI output you choose to use without review.\n\n11.5 The Platform is provided with reasonable skill and care. Other warranties and implied terms are excluded as far as the law allows."
   },
   {
    "h": "Events outside our control",
    "body": "12.1 Neither of us is liable for failure caused by events outside reasonable control, including failure of internet or hosting providers not caused by us. If an event stops the Platform for more than [30] days, either of us may end the agreement and you'll get a refund of prepaid fees for the unused period."
   },
   {
    "h": "Changes to this agreement",
    "body": "13.1 We may update this agreement by giving [30] days' notice in the Platform and by email. If a change materially disadvantages you, you may end the agreement before it takes effect and get a refund of prepaid fees for the unused period."
   },
   {
    "h": "General",
    "body": "14.1 Neither of us may transfer this agreement without the other's consent, except to a successor of the whole business.\n\n14.2 We may use sub-contractors, and stay responsible for them.\n\n14.3 This agreement, the Plan and the schedules are the whole agreement. Neither of us has relied on anything not written in them.\n\n14.4 No one else has rights under the Contracts (Rights of Third Parties) Act 1999.\n\n14.5 Notices are sent by email to your Admin address and to [legal@merchsmith.com].\n\n14.6 English law applies and the courts of England and Wales have exclusive jurisdiction. Before going to court, we'll each escalate a dispute to a director, and try to resolve it within [30] days."
   },
   {
    "h": "Annex A: Merchsmith's required points for your Customer terms",
    "body": "1. Name Merchsmith as the software provider that runs your ordering platform.\n2. Say Merchsmith isn't a party to any sale and isn't liable for goods, delivery, payment or disputes.\n3. Say Merchsmith processes Customer data on your behalf, under your Privacy notice.\n4. Say the Platform is provided as available, without guarantees from Merchsmith.\n5. Say Customers mustn't misuse the Platform or share their login."
   },
   {
    "h": "Annex B: AI principles",
    "body": "Merchsmith's AI principles, published on the page \"How Merchsmith uses AI\", form part of this agreement."
   }
  ]
 },
 "merchsmith-data-processing": {
  "standfirst": "Schedule 1 to the Distributor Agreement: Merchsmith processes personal data for each distributor as its processor, under Article 28 of the UK GDPR. Draft for legal review. Version [1.0], [date].",
  "reviewed": "",
  "clauses": [
   {
    "h": "Roles",
    "body": "1.1 The Distributor is the controller of personal data in Your Data. Merchsmith is its processor.\n\n1.2 Merchsmith is a controller for its own purposes only: billing the Distributor, managing its account, keeping the Platform secure, meeting legal duties and the anonymised statistics in clause 6.4 of the agreement."
   },
   {
    "h": "Details of the processing",
    "body": "• Subject matter and duration: Providing the Platform, for the term of the agreement and until deletion under clause 7 below\n• Purpose: Hosting the store, projects, quotes, orders, invoices, onboarding, messages, emails, calls and support; AI features the Distributor switches on\n• People the data is about: Distributor staff; Customer users and contacts; delivery recipients; Supplier contacts; enquirers and website visitors\n• Types of data: Names, job titles, work email, phone and addresses; login and activity records; order, quote and payment records (no full card numbers); messages, emails and call recordings or transcripts where connected; artwork and uploaded files\n• Special category data: Not intended. The Distributor will not ask for it through the Platform"
   },
   {
    "h": "Merchsmith's obligations",
    "body": "3.1 Process personal data only on the Distributor's documented instructions. The agreement, the Distributor's settings and its use of the Platform are those instructions. Merchsmith will tell the Distributor if it thinks an instruction breaks data protection law.\n\n3.2 Make sure everyone authorised to process the data is bound by confidentiality.\n\n3.3 Keep appropriate technical and organisational security measures (Article 32), including: encryption in transit and at rest; role-based access; multi-factor sign-in for Merchsmith staff; logged and permission-based support access; backups; and regular security testing.\n\n3.4 Help the Distributor respond to requests from people exercising their rights (access, correction, erasure, objection and so on), mainly through Platform tools such as export and deletion.\n\n3.5 Help the Distributor with security, breach notification, data protection impact assessments and consultation with the Information Commission, taking into account the information Merchsmith has.\n\n3.6 Tell the Distributor without undue delay, and within [48] hours, after becoming aware of a personal data breach affecting Your Data, with what it knows and what it's doing about it.\n\n3.7 At the end of the agreement, delete or return the personal data as set out in clause 5.3 of the agreement, unless the law requires it to be kept.\n\n3.8 Make available the information needed to show it complies, and allow audits. Audits are met first by current certifications or independent reports ([ISO 27001 / SOC 2 / Cyber Essentials Plus]); on-site audits need [30] days' notice, at most once a year, at the Distributor's cost unless a serious breach is found."
   },
   {
    "h": "Sub-processors",
    "body": "4.1 The Distributor gives general authorisation for Merchsmith to use the sub-processors below. Merchsmith will give at least [30] days' notice of any new or replaced sub-processor, by email and in the Platform. The Distributor may object on reasonable data protection grounds; if the objection can't be resolved, it may end the agreement and get a refund of prepaid fees for the unused period.\n\n4.2 Merchsmith will put the same data protection terms in each sub-processor contract and remains responsible for them.\n\n• [Hosting provider, e.g. AWS]: What it does: Hosting, database, file storage, backups · Data location: [UK, London region] · Transfer safeguard: Not needed (UK)\n• [Email sending service]: What it does: Sends automatic emails · Data location: [EU or US] · Transfer safeguard: [Adequacy or UK IDTA / Addendum]\n• [AI provider 1]: What it does: Future AI features, only once switched on (none at present) · Data location: [US or EU] · Transfer safeguard: [UK Extension to the EU-US Data Privacy Framework or UK IDTA]; no training on data; zero or limited retention\n• [AI provider 2, if used]: What it does: [Only if a further AI feature needs it] · Data location: [Location] · Transfer safeguard: [Safeguard]\n• [Error monitoring service]: What it does: Fault logs (personal data minimised) · Data location: [Location] · Transfer safeguard: [Safeguard]\n• [Support chat service]: What it does: In-app support conversations · Data location: [Location] · Transfer safeguard: [Safeguard]\n\nNot sub-processors: services the Distributor connects itself (its Google Workspace or Microsoft 365 mailbox, its phone system, and any AI assistant or browser extension its staff use, such as Claude in Chrome) are its own providers; card payments are handled by [Stripe] as a separate controller under its own terms."
   },
   {
    "h": "International transfers",
    "body": "5.1 Merchsmith will transfer personal data outside the UK only where UK law allows it: to a country covered by UK adequacy regulations, or with a safeguard such as the UK International Data Transfer Agreement or the UK Addendum to the EU Standard Contractual Clauses, after checking the transfer meets the data protection test in UK law."
   },
   {
    "h": "AI processing",
    "body": "6.1 Personal data sent to AI providers is limited to what each feature needs. It is not used to train AI models, is not kept by the provider beyond [0 to 30] days for abuse monitoring, unless the law requires, and is covered by clause 4.\n\n6.2 No AI feature makes a decision based solely on automated processing that has a legal or similarly significant effect on a person. Decisions such as giving credit, refusing an account or approving an order are made by a person.\n\n6.3 Merchsmith will give the Distributor the information it needs about AI features to complete its own impact assessments and privacy notice."
   }
  ]
 },
 "merchsmith-supplier-terms": {
  "standfirst": "The terms for suppliers using the Merchsmith Supplier Portal and sharing product data. Purchase orders are separate contracts with each distributor. Draft for legal review. Version [1.0], [date].",
  "reviewed": "",
  "clauses": [
   {
    "h": "Parties and scope",
    "body": "1.1 These terms are between Merchsmith Ltd (number [00000000]) (\"Merchsmith\", \"we\") and the business that registers as a supplier (\"you\").\n\n1.2 They cover the Supplier Portal, product feeds and connections, and how product information is shown to Distributors and their Customers. They don't cover the sale of goods to Distributors.\n\n1.3 Using the Portal is [free of charge / charged as shown in your Supplier plan]."
   },
   {
    "h": "Your account",
    "body": "2.1 You're responsible for your users, their logins and everything done through them. Remove leavers promptly.\n\n2.2 Only people authorised by your business may accept these terms or connect feeds."
   },
   {
    "h": "Product data",
    "body": "3.1 You'll provide accurate, complete and current product information: descriptions, specifications, materials, country of manufacture, certifications, prices, minimum quantities, lead times, stock, branding methods and print areas, images and safety information.\n\n3.2 You'll update it promptly when anything changes, and mark products discontinued before you stop supplying them.\n\n3.3 Prices and lead times in your feed are what Distributors rely on when quoting. You'll honour feed prices for orders placed while they were live, unless the price was an obvious error.\n\n3.4 We may check, correct formatting in, categorise, translate or hide product data that's incomplete, inconsistent or appears wrong. We'll tell you if we hide a product."
   },
   {
    "h": "Licence to use your content",
    "body": "4.1 You give Merchsmith a non-exclusive, worldwide, royalty-free licence to copy, store, adapt, format and display your product data, images and documents on the Platform, and to sub-license this to Distributors and their Customers for promoting, quoting and selling your products.\n\n4.2 The licence includes designers creating mock-ups and visuals showing your products with a Customer's branding.\n\n4.3 It lasts while the products are listed and for [12] months afterwards, so existing quotes and orders still make sense.\n\n4.4 You promise you own or have permission to license everything you upload, and you'll cover our losses if a claim is made that your content infringes someone's rights."
   },
   {
    "h": "Product compliance",
    "body": "5.1 Your products must be safe and comply with the law where they're supplied, including the General Product Safety Regulations 2005, the Product Regulation and Metrology Act 2025 and its regulations, UKCA or CE marking where required, REACH chemical rules, and specific rules for toys, electrical items, cosmetics and food-contact materials.\n\n5.2 You'll keep test reports, declarations of conformity and certificates, and provide them on request within [5] working days.\n\n5.3 You'll tell us and affected Distributors straight away about any recall, safety notice or serious risk, and support the recall."
   },
   {
    "h": "Sustainability and other claims",
    "body": "6.1 Every environmental or ethical claim you make (for example \"recycled\", \"organic\", \"carbon neutral\" or \"plastic-free\") must be true, specific and supported by evidence you can provide on request, in line with the CMA's Green Claims Code and the Digital Markets, Competition and Consumers Act 2024.\n\n6.2 Our Evermerch scores are calculated from your data using the published method. You can ask us to review a score you think is wrong, but you can't require us to change it without evidence."
   },
   {
    "h": "Responsible supply",
    "body": "7.1 You'll comply with the Modern Slavery Act 2015, the Bribery Act 2010 and applicable sanctions, and take reasonable steps to make sure your own suppliers do too.\n\n7.2 You'll allow reasonable checks of your audits and certifications (for example amfori BSCI or Sedex), and tell us if a certification lapses."
   },
   {
    "h": "Feeds and connections",
    "body": "8.1 If you connect a feed or API, you'll keep it secure and working, and give us [30] days' notice of format changes.\n\n8.2 API keys are confidential. Tell us at once if one may have been exposed."
   },
   {
    "h": "Data",
    "body": "9.1 For contact details of your staff, Merchsmith and each Distributor are separate controllers, each using them to work with you. Merchsmith's privacy notice explains how we use them.\n\n9.2 We may use anonymised, aggregated data about products and orders to improve the Platform and our scoring. We won't share your trade prices or terms with other suppliers."
   },
   {
    "h": "AI",
    "body": "10.1 Merchsmith doesn't currently use AI on your product data. If we start using it to help check, categorise or describe product data, we'll tell you first, and a person will review any AI-suggested change before it's published as your data. Merchsmith's AI principles (the \"How Merchsmith uses AI\" page) apply.\n\n10.2 We don't use your confidential information (trade prices, terms, unreleased products) to train AI models."
   },
   {
    "h": "Ending these terms",
    "body": "11.1 You may close your account with [30] days' notice. We may do so with [30] days' notice, or immediately if you seriously break these terms, supply unsafe products or make misleading claims.\n\n11.2 When your account closes, your products are removed from new quotes. Existing orders are unaffected."
   },
   {
    "h": "Liability",
    "body": "12.1 Nothing limits liability for death or personal injury caused by negligence, fraud or anything else the law doesn't allow to be limited.\n\n12.2 Merchsmith isn't liable for orders, payments or disputes between you and Distributors, or for loss of profit, business or indirect loss.\n\n12.3 Merchsmith's total liability under these terms in any year is limited to [£1,000 or the fees you paid in the last 12 months, whichever is higher].\n\n12.4 Your liability for unsafe products, infringing content and false claims (clauses 4.4, 5 and 6) is not limited by this clause."
   },
   {
    "h": "General",
    "body": "13.1 We may update these terms with [30] days' notice. English law applies and the courts of England and Wales have exclusive jurisdiction."
   }
  ]
 },
 "merchsmith-ai": {
  "standfirst": "The six promises behind every AI feature on the platform, and the features they cover. They form part of the Distributor Agreement and the Supplier Terms. Draft for legal review. Version [1.0], [date].",
  "reviewed": "",
  "clauses": [
   {
    "h": "The principles",
    "body": "1. A person decides. AI drafts, suggests and summarises. A person approves anything that changes a price, proof, quantity, date, term, credit or account. No AI feature makes a solely automated decision with a legal or similarly significant effect on anyone.\n2. People are told. AI-generated content is marked where it appears (for example \"Drafted with AI\" on a reply). Privacy notices say which features use AI and which providers are involved.\n3. No training on your data. Customer, Distributor and Supplier data, artwork and confidential information aren't used to train AI models. Providers are contracted not to keep or reuse it beyond [0 to 30] days for abuse monitoring.\n4. Only what's needed. Each feature sends the minimum data it needs. Special category data is never sent to an AI feature on purpose.\n5. Admins control it. Distributor Admins can switch each AI feature on or off. New AI features start switched off, with [30] days' notice of any new provider.\n6. Checked and recorded. Merchsmith keeps a register of AI features and providers, completes a data protection impact assessment before launching a feature that processes personal data, and reviews accuracy and bias at least [yearly]."
   },
   {
    "h": "Where AI is used (now and planned)",
    "body": "Merchsmith doesn't currently use AI on customer data. Visuals, mock-ups and proofs are always made by graphic designers. AI comes in today only through tools a distributor chooses to use itself.\n\n• AI assistants the distributor's team uses (for example Claude in Chrome): Status: In use where a distributor chooses · What it does: Helps staff draft messages, summarise threads and research products while they work in the platform · Personal data used: Whatever is on screen when the assistant is used · Who's responsible: The distributor; customers can switch it off for their data\n• Call summaries from a connected phone system: Status: Where a distributor's phone provider offers it · What it does: Summarises recorded calls for the account team · Personal data used: Call recordings and transcripts · Who's responsible: The distributor and its phone provider; customers can switch it off\n• Product suggestions and search: Status: Planned · What it does: Suggests products for a brief or enquiry · Personal data used: Brief text; names removed where possible · Who's responsible: Merchsmith; off until a distributor switches it on\n• Reply drafts: Status: Planned · What it does: Drafts replies to enquiries · Personal data used: Contact name, company, enquiry text · Who's responsible: Merchsmith; off until a distributor switches it on\n• Product data checks: Status: Planned · What it does: Flags missing or inconsistent supplier data · Personal data used: None · Who's responsible: Merchsmith\n• Sustainability scoring assist: Status: Planned · What it does: Reads certificates to suggest score inputs · Personal data used: None · Who's responsible: Merchsmith"
   },
   {
    "h": "Who owns AI output",
    "body": "As between the parties, the user who generates output owns it, to the extent the law allows. UK copyright law on purely computer-generated works is under review, so Merchsmith doesn't promise output can be protected."
   },
   {
    "h": "Selling into the EU",
    "body": "If a Distributor serves EU customers, the EU AI Act's transparency rules for AI-generated content may also apply. Marking AI content (principle 2) is designed to meet them; confirm with the solicitor."
   }
  ]
 }
});

  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const PUT=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ return false; } };
  function store(){ return J(KEY,{}); }
  function save(o){ PUT(KEY,o); }

  /* ---------- page editor data (Dec 2026, page-editor.js) ----------
     'ms-site-custom'    [{slug,title,type:'custom',nav,created,by}]   pages the distributor made
     'ms-page-meta'      {slug:{header,footer,order,seo:{title,desc,image,noindex},status,publishAt,approval,preview:{token,until}}}
     'ms-page-drafts'    {slug:{content,at,by}}   unpublished changes; visitors only see published content
     'ms-page-versions'  {slug:[{v,at,by,content}]}  every publish (newest first, 25 kept)
     'ms-page-redirects' {oldSlug:newSlug}   when a page's web address changes */
  const CK='ms-site-custom', MK='ms-page-meta', DK='ms-page-drafts', VK='ms-page-versions', RK='ms-page-redirects';
  const custom=()=>J(CK,[]);
  const metaAll=()=>J(MK,{});
  const all=()=>PAGES.concat(custom());
  const find=slug=>all().find(p=>p.slug===slug);
  // Merchsmith's own pages: starting copy (Platform Admin edits it in Default store › Pages)
  Object.assign(DEFAULTS,{
    'merchsmith-about':{standfirst:'Merchsmith is the platform behind branded merchandise ordering: distributors run their stores and projects on it, their customers order through it, and suppliers receive the work.',
      sections:[{h:'What we do',body:'We build and run the software that promotional merchandise distributors use to quote, sell and deliver branded products, and that connects them to the suppliers who make and brand them.'},
        {h:'Who it is for',body:'Distributors and their teams, the organisations they sell to, and the suppliers and decorators behind every product.'},
        {h:'How we are different',body:'One platform for the whole order: products from supplier feeds, Evermerch sustainability scores on every product, and purchase orders, proofs and invoices in one place for everyone involved.'}],
      stats:[{v:'2026',l:'Launched'},{v:'1 platform',l:'For the whole order'},{v:'Evermerch',l:'Scores on every product'}],
      cta:{h:'Talk to us',b:'Want to sell, or supply, through Merchsmith? Tell us about your business.',t:"Let's Talk."}},
    'merchsmith-how-it-works':{standfirst:'From a supplier’s feed to a delivered order, in four steps.',
      sections:[{h:'Products come in from suppliers',body:'Suppliers connect a product feed. Merchsmith maps it, checks it and keeps it up to date every day.'},
        {h:'Distributors build their range and stores',body:'Each distributor chooses the products they sell, sets their prices and runs their own branded store and projects.'},
        {h:'Customers approve and order',body:'Customers see proofs, approve and order in their distributor’s store, on account or by card.'},
        {h:'Suppliers make and deliver',body:'The supplier receives the purchase order, acknowledges it, uploads the proof, produces, dispatches and invoices, all on Merchsmith.'}],
      cta:{h:'Get started',b:'Ask us how Merchsmith would work for your business.',t:"Let's Talk."}},
    'merchsmith-for-suppliers':{standfirst:'Receive purchase orders, answer enquiries and get paid by every distributor on Merchsmith, in one place.',
      sections:[{h:'One account, every distributor',body:'Your purchase orders, proof requests, stock checks and delivery-date questions from every distributor arrive in one place.'},
        {h:'Your products, from your feed',body:'Connect your feed once. Merchsmith keeps your products, prices and colours up to date and shows you anything that fails.'},
        {h:'Invoices and payments',body:'Invoice each purchase order when it ships, see what has been paid and download remittance advice.'}],
      cta:{h:'Become a supplier',b:'Tell us about your products and we will be in touch.',t:"Let's Talk."}},
    'merchsmith-for-distributors':{standfirst:'Run your branded merchandise business on one platform: products, stores, projects, orders and finance.',
      sections:[{h:'Your store, your brand',body:'A branded store for your customers, with your products, your prices and your pages.'},
        {h:'Projects to proofs to orders',body:'Quote, share ideas, get proofs approved and turn them into orders without re-keying anything.'},
        {h:'Suppliers on the platform',body:'Purchase orders, acknowledgements, proofs, tracking and supplier invoices all in one place.'}],
      cta:{h:'Book a demo',b:'See Merchsmith with your own products and customers.',t:"Let's Talk."}},
    'merchsmith-sustainability':{standfirst:'Every product on Merchsmith carries an Evermerch score, so distributors and customers can see what a product is made of and where it comes from.',
      sections:[{h:'Evermerch scores',body:'Products are scored on origin, raw materials, longevity, packaging and end of life, from the information suppliers provide.'},
        {h:'Evidence, not claims',body:'Claims count for less without evidence. Suppliers can add certificates and data to raise a product’s score.'}],
      cta:{h:'How products are scored',b:'Read the full scoring rules.',t:'Read more'}},
    'merchsmith-faq':{standfirst:'The questions suppliers and distributors ask us most. If yours is not here, ask us directly.',
      groups:[{h:'For suppliers',items:[
          {q:'How do my products get onto Merchsmith?',a:'You connect a product feed (API or file) and Merchsmith maps it. Your products then update automatically every day.'},
          {q:'How do purchase orders reach me?',a:'Distributors send them through Merchsmith. You get an email with a sign-in link, and the order is in your Orders.'},
          {q:'How do I get paid?',a:'Invoice each purchase order in Finance once it has shipped. The distributor pays you directly and you can download the remittance advice.'}]},
        {h:'For distributors',items:[
          {q:'Can I use my own suppliers?',a:'Yes. Add your own suppliers and products alongside those on Merchsmith.'},
          {q:'Can my customers order on account?',a:'Yes. Set terms and credit limits per customer, and they can order on account or by card.'}]}]},
    'merchsmith-contact':{standfirst:'Questions about Merchsmith? Tell us what you need and we will come back within one working day.',email:'',phone:'',offices:[{h:'Registered office',body:'{Registered office}'}],hours:'Monday to Friday, 9am to 5.30pm'},
    'merchsmith-privacy':{standfirst:LEGAL_NOTE,reviewed:'',clauses:[{h:'Who we are',body:'{Legal name} (company number {Company number}), {Registered office}. '+TODO},{h:'What data we collect',body:TODO},{h:'How we use it',body:TODO},{h:'Lawful basis',body:TODO},{h:'Who we share it with',body:TODO},{h:'How long we keep it',body:TODO},{h:'Your rights',body:TODO},{h:'How to contact us or complain',body:'Email {Email}. '+TODO}]},
    'merchsmith-cookies':{standfirst:LEGAL_NOTE,reviewed:'',clauses:[{h:'What cookies we use',body:TODO},{h:'Essential cookies',body:TODO},{h:'Analytics cookies',body:TODO},{h:'Managing your preferences',body:TODO}]},
    'merchsmith-accessibility':{standfirst:'We want Merchsmith to be usable by everyone who needs it. This page states where we are and how to tell us when we get it wrong.',reviewed:'',clauses:[{h:'Standard we aim for',body:'We aim to meet WCAG 2.2 level AA. '+TODO},{h:'Known issues',body:TODO},{h:'Contact us',body:'Email {Email}.'}]}
  });
  const def=slug=>JSON.parse(JSON.stringify(DEFAULTS[slug]||{}));
  function page(slug){
    const meta=find(slug); if(!meta) return null;
    const saved=store()[slug]||{};
    return Object.assign({},meta,def(slug),saved);
  }
  function setPage(slug,patch){ const o=store(); o[slug]=Object.assign({},o[slug]||{},patch); save(o); }
  function resetPage(slug){ const o=store(); delete o[slug]; save(o); }
  const isEdited=slug=>Object.prototype.hasOwnProperty.call(store(),slug);
  const isPlatform=slug=>!!(PAGES.find(p=>p.slug===slug)||{}).platform;
  const isCustom=slug=>custom().some(p=>p.slug===slug);
  function meta(slug){ const m=metaAll()[slug]||{}; const p=find(slug)||{};
    return Object.assign({header:false,footer:p.platform||p.group==='merchsmith'?'':(p.nav||''),order:null,seo:{},status:isCustom(slug)?'draft':'published'},m); }
  function setMeta(slug,patch){ const o=metaAll(); o[slug]=Object.assign({},o[slug]||{},patch); PUT(MK,o); }
  const drafts=()=>J(DK,{});
  const draft=slug=>drafts()[slug]||null;
  function saveDraft(slug,content,by){ const o=drafts(); o[slug]={content,at:new Date().toISOString(),by:by||''}; return PUT(DK,o); }
  function clearDraft(slug){ const o=drafts(); delete o[slug]; PUT(DK,o); }
  const versions=slug=>(J(VK,{})[slug]||[]);
  // publish: the content becomes live, is kept as a version, and the draft is cleared
  function publish(slug,content,by){ const cur=versions(slug); const v=(cur[0]?cur[0].v:0)+1;
    setPage(slug,content); const o=J(VK,{}); o[slug]=[{v,at:new Date().toISOString(),by:by||'',content}].concat(cur).slice(0,25); PUT(VK,o);
    clearDraft(slug); setMeta(slug,{status:'published',publishAt:null,approval:null,publishedAt:new Date().toISOString(),version:v}); return v; }
  function unpublish(slug){ setMeta(slug,{status:'draft'}); }
  function createPage(rec){ const l=custom(); if(find(rec.slug)) return null; const p={slug:rec.slug,title:rec.title,type:'custom',nav:rec.nav||'',created:new Date().toISOString(),by:rec.by||''}; if(window.MS_SCOPE==='platform') p.group='merchsmith-site';   /* made on the Merchsmith default store = a Merchsmith page */ l.push(p); PUT(CK,l);
    setMeta(rec.slug,{status:'draft',header:false,footer:''}); return p; }
  function updateCustom(slug,patch){ const l=custom(); const i=l.findIndex(p=>p.slug===slug); if(i<0) return null;
    if(patch.slug&&patch.slug!==slug){ if(find(patch.slug)) return null;
      // move every store along with the new address and remember the old one
      [KEY,MK,DK,VK].forEach(k=>{ const o=J(k,{}); if(o[slug]!==undefined){ o[patch.slug]=o[slug]; delete o[slug]; PUT(k,o); } });
      const r=J(RK,{}); Object.keys(r).forEach(k=>{ if(r[k]===slug) r[k]=patch.slug; }); r[slug]=patch.slug; delete r[patch.slug]; PUT(RK,r); }
    l[i]=Object.assign({},l[i],patch); PUT(CK,l); return l[i]; }
  function removePage(slug){ if(!isCustom(slug)) return false; PUT(CK,custom().filter(p=>p.slug!==slug)); [KEY,MK,DK,VK].forEach(k=>{ const o=J(k,{}); delete o[slug]; PUT(k,o); }); return true; }
  const redirect=slug=>{ const r=J(RK,{}); let s=slug, n=0; while(r[s]&&n<5){ s=r[s]; n++; } return s; };
  // scheduled publishing: due drafts go live the next time any page loads (the real build runs this on the server)
  function applyScheduled(){ const M=metaAll(), now=Date.now(); Object.keys(M).forEach(slug=>{ const m=M[slug]; if(m&&m.publishAt&&Date.parse(m.publishAt)<=now){ const d=draft(slug); if(d) publish(slug,d.content,(m.scheduledBy||'')+' (scheduled)'); else setMeta(slug,{publishAt:null}); } }); }
  try{ applyScheduled(); }catch(e){}
  // pages shown in the store header / footer, in the order the distributor set
  function navPages(where){ return all().filter(p=>!p.platform&&!String(p.group||'').startsWith('merchsmith')).map(p=>Object.assign({},p,{m:meta(p.slug)}))
    .filter(p=>p.m.status==='published'&&(where==='header'?p.m.header:!!p.m.footer))
    .sort((a,b)=>(a.m.order==null?999:a.m.order)-(b.m.order==null?999:b.m.order)); }

  const placeholders=slug=>{ const p=page(slug); return p&&p.clauses?p.clauses.filter(c=>/\[[^\]]+\]/.test(window.MSORGD?MSORGD.fill(c.body||''):(c.body||''))).length:0; };
  window.MSSITE={ PAGES, page, setPage, resetPage, isEdited, isPlatform, placeholders, defaults:def,
    // Distributor Settings › Pages: a distributor's pages; on the Merchsmith default store (platform scope), Merchsmith's own site pages
    storePages:()=>{ const M=metaAll(), PL=window.MS_SCOPE==='platform'; return all().filter(p=>PL?p.group==='merchsmith-site':!String(p.group||'').startsWith('merchsmith')).map((p,i)=>({p,i,o:(M[p.slug]||{}).order})).sort((a,b)=>(a.o==null?100+a.i:a.o)-(b.o==null?100+b.i:b.o)).map(x=>x.p); },
    all, isCustom, custom, meta, setMeta, draft, saveDraft, clearDraft, versions, publish, unpublish, createPage, updateCustom, removePage, redirect, navPages, applyScheduled,
    url:slug=>'Merchsmith Page.html?'+((find(slug)||{}).group==='merchsmith-site'?'store=merchsmith&':'')+'p='+encodeURIComponent(slug) };
})();
