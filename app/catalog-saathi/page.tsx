import type { Metadata } from "next";
import "../catalog-saathi.css";
import PayPremium from "./PayPremium";

export const metadata: Metadata = {
  title: "Catalog Saathi – Meesho Auto Listing & Bulk Catalog Upload Tool (Chrome Extension)",
  description:
    "Catalog Saathi is a Chrome extension for Meesho sellers that auto-fills the 'Add Single Catalog' form in one click — category, details, price and photos — and bulk-lists 10+ catalogs at once. 7-day free trial, no credit card.",
  keywords: [
    "Meesho catalog upload tool", "Meesho auto listing", "Meesho bulk listing",
    "Meesho catalog kaise banaye", "Add Single Catalog", "Meesho listing tool",
    "Meesho seller tools", "Meesho product listing extension",
  ],
  alternates: { canonical: "https://www.shiplabeltool.com/catalog-saathi" },
  openGraph: {
    title: "Catalog Saathi – List on Meesho in one click",
    description:
      "Auto-fill Meesho's Add Single Catalog form in one click, or bulk-list 10+ catalogs at once. 7-day free trial.",
    url: "https://www.shiplabeltool.com/catalog-saathi",
    siteName: "ShipLabelTool",
    images: [{ url: "/catalog-saathi/popup.png", width: 1200, height: 630, alt: "Catalog Saathi – Meesho auto listing tool" }],
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "Catalog Saathi – Meesho Auto Listing Tool",
    description: "List on Meesho in one click. Bulk-list 10+ catalogs. 7-day free trial.",
    images: ["/catalog-saathi/popup.png"],
  },
};

const FAQS = [
  { q: "Is Catalog Saathi an official Meesho tool?", a: "No. Catalog Saathi is an independent browser extension that helps Meesho sellers list faster. It is not affiliated with or endorsed by Meesho." },
  { q: "How does one-click catalog listing work?", a: "On Meesho's 'Add Single Catalog' page, Catalog Saathi picks the category, fills Product Details, clicks Next and fills Shipping & Price from your saved template — then stops for your review." },
  { q: "Can I upload catalogs in bulk?", a: "Yes. Enter a number and Catalog Saathi creates that many catalogs and saves each one to Drafts. You always press Submit yourself." },
  { q: "Is my data safe?", a: "Your product templates are stored only in your own browser, on your computer. They are never uploaded to us." },
  { q: "How much does it cost?", a: "Catalog Saathi is free for a 7-day / 3-catalog trial. Premium is ₹29/month with unlimited catalogs, bulk listing, AI copy and price formulas. No credit card for the trial." },
  { q: "Which browsers are supported?", a: "Google Chrome and Microsoft Edge." },
];

const FEATURES = [
  { title: "One-click auto-fill", desc: "Picks the category, fills Product Details, clicks Next and fills Shipping & Price — then stops for your review.", d: "M13 2L4 14h7l-1 8 9-12h-7l1-8z" },
  { title: "Bulk catalog listing", desc: "Enter a number — it creates that many catalogs and saves each to Drafts. You stay in control of Submit.", d: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
  { title: "Price rules & auto-SKU", desc: "Type one price; formulas do the rest — e.g. MRP = price × 2.5. SKU numbers auto-increment.", d: "M4 2h16v20H4zM8 6h8M8 10h8M8 14h4" },
  { title: "AI title & description", desc: "Generate SEO titles and descriptions from your product and photo. AI can read attributes from the image too.", d: "M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z" },
  { title: "Reusable templates", desc: "Save once per category. The right template is picked automatically next time.", d: "M6 3h12v18l-6-4-6 4z" },
  { title: "Private by design", desc: "Templates stay in your browser, on your computer — never uploaded to us.", d: "M5 11V8a7 7 0 0114 0v3M4 11h16v10H4z" },
];

const STEPS = [
  { n: 1, img: "g_s1", title: "Open the Extensions menu", desc: "Click the puzzle icon in Chrome's toolbar." },
  { n: 2, img: "g_s2", title: "Go to Manage extensions", desc: "At the bottom of the menu, click Manage extensions." },
  { n: 3, img: "g_s3", title: "Developer mode & Load unpacked", desc: "Turn on Developer mode, then click Load unpacked." },
  { n: 4, img: "g_s4", title: "Open your catalog-saathi folder", desc: "Browse into the catalog-saathi folder you unzipped." },
  { n: 5, img: "g_s5", title: "Click Select Folder", desc: "With catalog-saathi chosen, click Select Folder." },
  { n: 6, img: "g_s6", title: "Pin Catalog Saathi", desc: "Open the Extensions menu again and click the pin for one-click access." },
];

const Check = () => (<svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" /></svg>);
const Cross = () => (<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>);
const Arrow = () => (<svg className="ic" viewBox="0 0 24 24"><path d="M4 12h15m0 0l-5-5m5 5l-5 5" /></svg>);

function jsonLd() {
  const data = [
    {
      "@context": "https://schema.org", "@type": "SoftwareApplication",
      name: "Catalog Saathi", applicationCategory: "BusinessApplication",
      operatingSystem: "Chrome, Microsoft Edge",
      description: "A Chrome extension that auto-fills Meesho's Add Single Catalog form in one click and bulk-lists multiple catalogs.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR", description: "7-day / 3-catalog free trial, then ₹29/month" },
      url: "https://www.shiplabeltool.com/catalog-saathi",
    },
    {
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://www.shiplabeltool.com" },
        { "@type": "ListItem", position: 2, name: "Catalog Saathi", item: "https://www.shiplabeltool.com/catalog-saathi" },
      ],
    },
  ];
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}

export default function CatalogSaathiPage() {
  return (
    <>
      {jsonLd()}
      <main className="csp">
        {/* HERO */}
        <header className="cs-hero">
          <div className="aura"><b className="b1" /><b className="b2" /></div>
          <div className="dots" />
          <div className="wrap hgrid">
            <div>
              <span className="badge"><span className="d" /> Built for Meesho suppliers</span>
              <h1>List on Meesho<br /><span className="hl">in one click</span>.</h1>
              <p className="lead">
                Catalog Saathi is a browser extension that fills Meesho&apos;s <strong>&quot;Add Single Catalog&quot;</strong> form
                for you — category, details, price and photos. Need volume? <strong>Bulk-list 10+ catalogs</strong> at once.
                You just review and submit.
              </p>
              <div className="hcta">
                <a href="/catalog-saathi.zip" download className="btn btn-cs"><Arrow /> Download free</a>
                <a href="#install" className="btn btn-ghost">See how to install</a>
              </div>
              <div className="hmeta">
                <span><svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" /></svg> 7-day free trial</span>
                <span><svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" /></svg> No key needed</span>
                <span><svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" /></svg> Private to your device</span>
              </div>
            </div>
            <div className="window">
              <div className="top"><i /><i /><i /></div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/catalog-saathi/popup.png" alt="Catalog Saathi popup with saved Meesho templates and one-click Fill" width={760} height={900} />
            </div>
          </div>
        </header>

        {/* STAT BAR */}
        <div className="bar"><div className="wrap">
          <div className="it"><b>~1 min</b><small>per catalog</small></div>
          <div className="it"><b>10×</b><small>bulk at once</small></div>
          <div className="it"><b>3 steps</b><small>filled for you</small></div>
          <div className="it"><b>₹0</b><small>free trial</small></div>
        </div></div>

        {/* FEATURES */}
        <section><div className="wrap">
          <div className="sec-head center">
            <span className="eyebrow">Features</span>
            <h2>Everything the Meesho catalog form needs, automated</h2>
            <p className="lead">Stop typing the same product details over and over.</p>
          </div>
          <div className="grid">
            {FEATURES.map((f) => (
              <div key={f.title} className="cell">
                <div className="ic-box"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d={f.d} /></svg></div>
                <h3>{f.title}</h3><p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div></section>

        {/* REMOTE CONTROL */}
        <section id="remote"><div className="wrap">
          <div style={{
            background: "linear-gradient(135deg, rgba(230,17,127,.07), rgba(230,17,127,.02))",
            border: "1px solid var(--line2)", borderRadius: 20, padding: "clamp(24px,4vw,40px)",
          }}>
            <div className="sec-head" style={{ textAlign: "left", maxWidth: 660, margin: 0 }}>
              <span className="eyebrow">New · Premium</span>
              <h2 style={{ marginBottom: 10 }}>📱 Run it from your phone</h2>
              <p className="lead" style={{ margin: 0 }}>Away from your desk? Pick a template and start listing on your laptop — straight from your phone. The extension keeps running on your computer; your phone is just the remote.</p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 22, alignItems: "center", marginTop: 22 }}>
              <ol style={{ margin: 0, paddingLeft: 20, color: "var(--sub)", fontSize: 14.5, lineHeight: 1.95, flex: "1 1 340px" }}>
                <li>Turn on <strong>&ldquo;📱 Remote control&rdquo;</strong> in the extension on your laptop.</li>
                <li>Open this remote page on your phone and enter your key.</li>
                <li>Choose a template, set how many, tap <strong>Run</strong> — your laptop does the rest.</li>
              </ol>
              <a href="/catalog-saathi/remote" className="btn btn-cs" style={{ flex: "none" }}><Arrow /> Open Remote Control</a>
            </div>
          </div>
        </div></section>

        {/* INSTALL */}
        <section id="install" className="alt"><div className="wrap">
          <div className="sec-head center">
            <span className="eyebrow">Installation</span>
            <h2>Up and running in under 2 minutes</h2>
            <p className="lead">No Chrome Web Store needed — load it straight into your browser. No sign-up, no key.</p>
          </div>
          <div className="igrid">
            {STEPS.map((s) => (
              <div key={s.n} className="icard">
                <div className="ihead"><span className="ipill">{s.n}</span><div><h3>{s.title}</h3><p>{s.desc}</p></div></div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <div className="ishot"><img src={`/catalog-saathi/${s.img}.png`} alt={s.title} /></div>
              </div>
            ))}
          </div>
          <p className="center muted" style={{ marginTop: 28, fontSize: 14 }}>Works on Google Chrome &amp; Microsoft Edge. Your 7-day / 3-catalog free trial starts automatically — nothing to type.</p>
        </div></section>

        {/* PRICING */}
        <section id="pricing"><div className="wrap">
          <div className="sec-head center">
            <span className="eyebrow">Pricing</span>
            <h2>Try it free, then upgrade</h2>
            <p className="lead">7 days or 3 catalogs free — whichever comes first. No card required.</p>
          </div>
          <div className="prices">
            <div className="price">
              <div className="tag">FREE TRIAL</div><h3>Get started</h3>
              <div className="amt">₹0</div><div className="muted" style={{ fontSize: 14 }}>7 days or 3 catalogs</div>
              <ul>
                <li className="on"><Check /> 3 catalogs or 7 days</li>
                <li className="on"><Check /> Starts automatically, no key</li>
                <li className="on"><Check /> Full one-click auto-fill</li>
                <li className="off"><Cross /> Bulk &amp; AI off</li>
              </ul>
              <a href="/catalog-saathi.zip" download className="btn btn-ghost">Download</a>
              <div className="ptrust"><span><Check /> No credit card required</span></div>
            </div>
            <div className="price feat">
              <div className="tag">PREMIUM</div><h3>For daily sellers</h3>
              <div className="amt">₹29 <small>/ month</small></div><div className="muted" style={{ fontSize: 14 }}>Billed monthly, cancel anytime</div>
              <ul>
                <li className="on"><Check /> Unlimited catalogs</li>
                <li className="on"><Check /> Bulk — 10× at once</li>
                <li className="on"><Check /> Price formulas &amp; auto-SKU</li>
                <li className="on"><Check /> AI title, description &amp; attributes</li>
                <li className="on"><Check /> Priority WhatsApp support</li>
              </ul>
              <a href="/catalog-saathi.zip" download className="btn btn-cs">Start free trial</a>
              <div className="ptrust"><span><Check /> No credit card required</span><span><Check /> Secure checkout</span></div>
              <a href="#pay" style={{ display: "block", textAlign: "center", marginTop: 12, color: "var(--cs-d)", fontWeight: 700, fontSize: 13.5 }}>Already on trial? Upgrade to Premium →</a>
            </div>
          </div>
        </div></section>

        {/* HOW TO PAY / UPGRADE */}
        <section id="pay" className="alt"><div className="wrap">
          <div className="sec-head center">
            <span className="eyebrow">Upgrade to Premium</span>
            <h2>How to pay</h2>
            <p className="lead">Pay ₹29 securely by UPI, card or net-banking. Your key upgrades to Premium automatically — no screenshots, no waiting.</p>
          </div>
          <div className="paygrid">
            <div>
              <div className="paystep"><span className="n">1</span><div><h3>Confirm your key</h3><p>Open this from the extension&rsquo;s <strong>&ldquo;Get Premium&rdquo;</strong> button and your Catalog Saathi key fills in automatically.</p></div></div>
              <div className="paystep"><span className="n">2</span><div><h3>Pay ₹29 securely</h3><p>UPI, card or net-banking via Razorpay. Your card and bank details stay with Razorpay — never with us.</p></div></div>
              <div className="paystep"><span className="n">3</span><div><h3>Premium activates automatically</h3><p>Your key upgrades within about a minute — just reopen Catalog Saathi. No manual step.</p></div></div>
            </div>
            <PayPremium />
          </div>
        </div></section>

        {/* FAQ */}
        <section className="alt"><div className="wrap">
          <div className="sec-head center"><span className="eyebrow">FAQ</span><h2>Questions, answered</h2></div>
          <div className="faq">
            {FAQS.map((f) => (
              <details key={f.q}><summary>{f.q}</summary><p className="fa">{f.a}</p></details>
            ))}
          </div>
        </div></section>

        {/* CTA */}
        <section><div className="wrap">
          <div className="cta-band">
            <span className="eyebrow">Free download</span>
            <h2>Start listing on Meesho faster today</h2>
            <p className="lead">For Chrome and Microsoft Edge. Your free trial starts right away.</p>
            <div className="hcta"><a href="/catalog-saathi.zip" download className="btn btn-cs"><Arrow /> Download the extension</a></div>
          </div>
        </div></section>
      </main>
    </>
  );
}
