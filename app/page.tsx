import type { Metadata } from "next";
import Link from "next/link";
import SeoJsonLd from "./components/SeoJsonLd";
import "./home-v2.css";

export const metadata: Metadata = {
  title: "Shipping Label Cropper – Meesho, Flipkart, Myntra & Amazon A4 Label Tool",
  description:
    "Free online tool to crop Meesho, Flipkart, Myntra and Amazon shipping labels from PDF. Arrange 4, 6 or 8 labels on one A4 page. 100% private, browser-based, no login required.",
  alternates: { canonical: "https://www.shiplabeltool.com" },
  openGraph: {
    title: "Shipping Label Cropper – Meesho, Flipkart, Myntra & Amazon A4 Label Tool",
    description:
      "Free online tool to crop Meesho, Flipkart, Myntra and Amazon shipping labels from PDF. Arrange 4, 6 or 8 labels on one A4 page. 100% private, browser-based.",
    url: "https://www.shiplabeltool.com",
    siteName: "ShipLabelTool",
    images: [
      { url: "/og-image.png", width: 1200, height: 630, alt: "ShipLabelTool – Shipping Label Cropper for Indian Sellers" },
    ],
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "Shipping Label Cropper – Meesho, Flipkart, Myntra & Amazon",
    description:
      "Free online shipping label cropper for Meesho, Flipkart, Myntra & Amazon sellers. 100% private, browser-based.",
    images: ["/og-image.png"],
  },
};

const homeFaqs = [
  { q: "Which paper size should I use?", a: "Standard A4 (210 × 297 mm). The PDF is pre-formatted in A4 landscape — just print at 100% scale with no margins." },
  { q: "Is my customer order data safe?", a: "Yes. All PDF processing happens locally inside your web browser using JavaScript. No files are sent to any server or stored anywhere." },
  { q: "Does it work for Flipkart, Myntra and Amazon too?", a: "Yes. Meesho, Flipkart, and Myntra are fully supported. Amazon support is coming very soon." },
  { q: "Can I use it on a thermal label printer?", a: "Yes. Use the 'Download Thermal 4×6 Labels' option to download individual labels for your thermal printer." },
  { q: "What if TAX INVOICE is not detected?", a: "Make sure you are uploading the actual marketplace seller PDF, not a screenshot or a re-saved file. The tool reads PDF text to find the invoice boundary." },
];

// ── line icons ──────────────────────────────
const S = (p: React.SVGProps<SVGSVGElement>) => ({
  viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, ...p,
});
const IcCursor = () => (<svg className="ic" {...S({})}><path d="M5 3l6 15 2.2-6.2L19.5 9.5z" /></svg>);
const IcUpload = () => (<svg className="ic" {...S({})}><path d="M12 15V4m0 0l-4 4m4-4l4 4M5 17v2a1 1 0 001 1h12a1 1 0 001-1v-2" /></svg>);
const IcGrid = () => (<svg className="ic" {...S({})}><rect x="4" y="4" width="7" height="7" rx="1.3" /><rect x="13" y="4" width="7" height="7" rx="1.3" /><rect x="4" y="13" width="7" height="7" rx="1.3" /><rect x="13" y="13" width="7" height="7" rx="1.3" /></svg>);
const IcDownload = () => (<svg className="ic" {...S({})}><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" /></svg>);
const IcScissors = () => (<svg className="ic" {...S({})}><circle cx="6" cy="6" r="2.4" /><circle cx="6" cy="18" r="2.4" /><path d="M8.1 7.6L20 18M8.1 16.4L20 6" /></svg>);
const IcLock = () => (<svg className="ic" {...S({})}><rect x="4.5" y="10.5" width="15" height="9.5" rx="2" /><path d="M8 10.5V7a4 4 0 018 0v3.5" /></svg>);
const IcBolt = () => (<svg className="ic" {...S({})}><path d="M13 3L5 13h6l-1 8 8-10h-6l1-8z" /></svg>);
const IcPrinter = () => (<svg className="ic" {...S({})}><path d="M7 9V3h10v6M7 19H5a2 2 0 01-2-2v-4a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2h-2" /><rect x="7" y="15" width="10" height="6" rx="1" /></svg>);
const IcGift = () => (<svg className="ic" {...S({})}><path d="M12 8v13M4 12h16M5 8h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V9a1 1 0 011-1zm2 4v7a1 1 0 001 1h8a1 1 0 001-1v-7M9 8a2.2 2.2 0 11.01-4.4C11 3.6 12 8 12 8s1-4.4 2.99-4.4A2.2 2.2 0 1115 8" /></svg>);
const IcRefresh = () => (<svg className="ic" {...S({})}><path d="M4 5v5h5M20 19v-5h-5M19 9a7 7 0 00-12.3-3.3L4 8M5 15a7 7 0 0012.3 3.3L20 16" /></svg>);
const IcChart = () => (<svg className="ic" {...S({})}><path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-7" /></svg>);
const IcArrow = ({ cls = "ic" }: { cls?: string }) => (<svg className={cls} {...S({ strokeWidth: 2 })}><path d="M4 12h15m0 0l-5-5m5 5l-5 5" /></svg>);
const Chk = ({ color }: { color: string }) => (<svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke={color} strokeWidth={2.6}><path d="M5 13l4 4L19 7" /></svg>);

const PlatGlyph = ({ g }: { g: string }) => {
  if (g === "bag") return (<svg viewBox="0 0 24 24"><path d="M6 8h12l-1 12H7z" fill="none" stroke="#fff" strokeWidth="1.7" /><path d="M9 8V6a3 3 0 016 0v2" fill="none" stroke="#fff" strokeWidth="1.7" /></svg>);
  if (g === "dress") return (<svg viewBox="0 0 24 24"><path d="M9 3l3 3 3-3 2 5-2 1 1 11H8l1-11-2-1z" fill="none" stroke="#fff" strokeWidth="1.6" /></svg>);
  return (<svg viewBox="0 0 24 24"><path d="M4 8l8-4 8 4-8 4z" fill="none" stroke="#fff" strokeWidth="1.6" /><path d="M4 8v8l8 4 8-4V8" fill="none" stroke="#fff" strokeWidth="1.6" /><path d="M12 12v8" stroke="#fff" strokeWidth="1.6" /></svg>);
};

const PLATFORMS = [
  { name: "Meesho", href: "/meesho-label-cropper", color: "#F43397", glyph: "bag", available: true },
  { name: "Flipkart", href: "/flipkart-label-cropper", color: "#2874F0", glyph: "box", available: true },
  { name: "Myntra", href: "/myntra-label-cropper", color: "#FF3F6C", glyph: "dress", available: true },
  { name: "Shiprocket", href: "/shiprocket-label-cropper", color: "#6C2BD9", glyph: "box", available: true },
  { name: "Amazon", href: "#", color: "#FF9900", glyph: "box", available: false },
];

const STEPS = [
  { n: "01", icon: <IcCursor />, title: "Click Your Platform", desc: "Select Meesho, Flipkart, or Myntra from the cards above." },
  { n: "02", icon: <IcUpload />, title: "Upload Your PDF", desc: "Drop the bulk orders PDF downloaded from your seller panel." },
  { n: "03", icon: <IcGrid />, title: "Choose Label Count", desc: "Pick 4, 6, or 8 labels per A4 page to fit your printing needs." },
  { n: "04", icon: <IcDownload />, title: "Download & Print", desc: "Download the A4 landscape PDF and print at 100% scale — done." },
];

const FEATURES = [
  { icon: <IcScissors />, title: "Auto Invoice Detection", desc: "Finds the exact boundary between the shipping label and tax invoice — no manual cropping ever." },
  { icon: <IcGrid />, title: "4, 6 & 8 Labels / Page", desc: "Standard 4-up, compact 6-up, or max-saving 8-up layouts on A4 landscape." },
  { icon: <IcLock />, title: "100% Private", desc: "All PDF processing runs inside your browser. Customer data never touches any server." },
  { icon: <IcBolt />, title: "Batch Processing", desc: "Process an entire day of orders at once — 10, 50 or 200 labels — in seconds." },
  { icon: <IcPrinter />, title: "Printer Ready", desc: "Clean A4 landscape PDF. Print at 100% scale on inkjet, laser or thermal." },
  { icon: <IcGift />, title: "Always Free", desc: "No subscription, no account, no watermarks. Free for any number of orders." },
];

const MINIBARS = [90, 55, 80, 45, 70, 95, 50, 75];
const LabelThumb = () => (
  <div style={{ flex: "none", width: 80, height: 80, borderRadius: 18, background: "#eff4ff", border: "1px solid #dbe6ff", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5, padding: 10, boxShadow: "0 12px 26px -12px rgba(37,99,235,.4)" }}>
    {[0, 1, 2, 3].map((k) => (
      <div key={k} style={{ border: "1px solid #dbe6ff", borderRadius: 5, background: "#fff", display: "flex", alignItems: "flex-end", gap: 2, padding: 5, height: "100%" }}>
        {MINIBARS.map((h, i) => <span key={i} style={{ flex: 1, background: "#2563eb", borderRadius: 1, height: `${h}%` }} />)}
      </div>
    ))}
  </div>
);

export default function Home() {
  return (
    <>
      <SeoJsonLd
        path="/"
        title="Shipping Label Cropper – Meesho, Flipkart, Myntra & Amazon A4 Label Tool"
        description="Free online tool to crop Meesho, Flipkart, Myntra and Amazon shipping labels. Arrange 4, 6 or 8 labels on one A4 page. 100% private and processed in your browser."
        appName="ShipLabelTool"
        faqs={homeFaqs}
      />

      <main className="nh-root">
        {/* HERO — auto-listing led + two product cards */}
        <header className="hero">
          <div className="aura">
            <b className="b1" style={{ background: "radial-gradient(circle at 40% 40%,#ff5fa2,transparent 66%)" }} />
            <b className="b2" style={{ background: "radial-gradient(circle at 60% 40%,#8b5cf6,transparent 66%)" }} />
          </div>
          <div className="dots" />
          <div className="wrap hgrid">
            <div>
              <span className="badge"><span className="d" style={{ background: "#e11d74" }} /> ⚡ Meesho Auto-Listing Extension · New</span>
              <h1>List on Meesho in{" "}
                <span style={{ background: "linear-gradient(90deg,#e11d74,#9b2cf5)", WebkitBackgroundClip: "text", backgroundClip: "text", WebkitTextFillColor: "transparent" }}>1 click</span>
                <br />— not 1 hour.
              </h1>
              <p className="lead">
                Catalog Saathi auto-fills your <strong>entire Meesho catalog</strong> — category, details, price &amp; photos —
                or <strong>bulk-lists 10+ at once</strong>. Plus free shipping-label cropping for all your orders.
              </p>
              <div className="hcta">
                <Link href="/catalog-saathi" className="btn" style={{ background: "linear-gradient(90deg,#e11d74,#9b2cf5)", color: "#fff", border: "none", boxShadow: "0 10px 26px -8px rgba(225,29,116,.55)" }}>
                  Install Catalog Saathi — free <IcDownload />
                </Link>
                <a href="#platforms" className="btn btn-ghost">Crop labels</a>
              </div>
              <div className="hmeta" style={{ display: "flex", gap: 22, flexWrap: "wrap", marginTop: 24, color: "var(--sub)", fontSize: 14 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 7 }}><Chk color="#e11d74" /> 7-day free trial</span>
                <span style={{ display: "flex", alignItems: "center", gap: 7 }}><Chk color="#e11d74" /> No credit card</span>
                <span style={{ display: "flex", alignItems: "center", gap: 7 }}><Chk color="#e11d74" /> Chrome &amp; Edge</span>
              </div>
            </div>

            <div style={{ display: "grid", gap: 14, position: "relative", zIndex: 2 }}>
              {/* Catalog Saathi card */}
              <Link href="/catalog-saathi" style={{ display: "block", background: "linear-gradient(135deg,#1b1436,#34195f)", borderRadius: 18, boxShadow: "0 26px 50px -22px rgba(225,29,116,.55)", padding: 22, position: "relative", overflow: "hidden", color: "inherit" }}>
                <div style={{ position: "absolute", width: 260, height: 260, right: -80, top: -90, background: "radial-gradient(circle,#e11d74,transparent 65%)", opacity: 0.55, filter: "blur(34px)" }} />
                <div style={{ display: "flex", gap: 16, alignItems: "center", position: "relative", zIndex: 2 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/catalog-saathi-icon.png" alt="Catalog Saathi" width={80} height={80} style={{ flex: "none", width: 80, height: 80, borderRadius: 20, boxShadow: "0 16px 32px -10px rgba(225,29,116,.6)" }} />
                  <div>
                    <div style={{ display: "inline-block", background: "rgba(255,255,255,.12)", border: "1px solid rgba(255,255,255,.2)", color: "#fff", fontSize: 10.5, fontWeight: 800, padding: "3px 10px", borderRadius: 99, marginBottom: 7, letterSpacing: ".04em" }}>★ NEW · PREMIUM TOOL</div>
                    <div style={{ fontWeight: 800, color: "#fff", fontSize: 19, lineHeight: 1.2 }}>Catalog Saathi</div>
                    <div style={{ color: "#c9c2e4", fontSize: 14, marginTop: 4, lineHeight: 1.5 }}>One-click Meesho auto-listing. Bulk-list 10+ catalogs, AI titles, price formulas.</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 16, marginTop: 16, position: "relative", zIndex: 2, flexWrap: "wrap" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, color: "#e7e3f5", fontSize: 13, fontWeight: 500 }}><Chk color="#ff5fa2" /> One-click fill</span>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, color: "#e7e3f5", fontSize: 13, fontWeight: 500 }}><Chk color="#ff5fa2" /> Bulk listing</span>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, color: "#e7e3f5", fontSize: 13, fontWeight: 500 }}><Chk color="#ff5fa2" /> AI copy</span>
                </div>
              </Link>

              {/* Label Cropper card */}
              <a href="#platforms" style={{ display: "block", background: "#fff", border: "1px solid #e1e4ec", borderRadius: 18, boxShadow: "0 1px 3px rgba(11,18,33,.06),0 22px 45px -26px rgba(11,18,33,.25)", padding: 22, position: "relative", overflow: "hidden", color: "inherit" }}>
                <div style={{ position: "absolute", width: 240, height: 240, right: -80, top: -90, background: "radial-gradient(circle,#5b9bff,transparent 65%)", opacity: 0.22, filter: "blur(32px)" }} />
                <div style={{ display: "flex", gap: 16, alignItems: "center", position: "relative", zIndex: 2 }}>
                  <LabelThumb />
                  <div>
                    <div style={{ display: "inline-block", background: "#eff4ff", border: "1px solid #dbe6ff", color: "#1663e0", fontSize: 10.5, fontWeight: 800, padding: "3px 10px", borderRadius: 99, marginBottom: 7, letterSpacing: ".04em" }}>FREE · NO LOGIN</div>
                    <div style={{ fontWeight: 800, color: "var(--ink)", fontSize: 19, lineHeight: 1.2 }}>Label Cropper</div>
                    <div style={{ color: "var(--sub)", fontSize: 14, marginTop: 4, lineHeight: 1.5 }}>Crop Meesho, Flipkart &amp; Myntra labels. Invoice removed, 4/6/8 per A4 sheet.</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 16, marginTop: 16, position: "relative", zIndex: 2, flexWrap: "wrap" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--body)", fontSize: 13, fontWeight: 500 }}><Chk color="#2563eb" /> Auto invoice crop</span>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--body)", fontSize: 13, fontWeight: 500 }}><Chk color="#2563eb" /> 4, 6 &amp; 8 per A4</span>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--body)", fontSize: 13, fontWeight: 500 }}><Chk color="#2563eb" /> Thermal &amp; A4</span>
                </div>
              </a>
            </div>
          </div>
        </header>

        {/* PLATFORM PICKER */}
        <section id="platforms">
          <div className="wrap">
            <div className="sec-head center">
              <span className="eyebrow">Choose your platform</span>
              <h2>Select your marketplace to get started</h2>
              <p className="lead">Click your platform, upload your PDF, pick a layout and download — that&apos;s it.</p>
            </div>
            <div className="plats">
              {PLATFORMS.map((p) =>
                p.available ? (
                  <Link key={p.name} href={p.href} className="plat" style={{ "--pc": p.color } as React.CSSProperties}>
                    <span className="plat-ic" style={{ background: p.color }}><PlatGlyph g={p.glyph} /></span>
                    <span className="plat-name">{p.name}<small>Label Cropper</small></span>
                    <IcArrow cls="pa" />
                  </Link>
                ) : (
                  <div key={p.name} className="plat off" style={{ "--pc": p.color } as React.CSSProperties}>
                    <span className="plat-ic" style={{ background: p.color }}><PlatGlyph g={p.glyph} /></span>
                    <span className="plat-name">{p.name}<small>Label Cropper</small></span>
                    <span className="soon">Coming soon</span>
                  </div>
                )
              )}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="alt">
          <div className="wrap">
            <div className="sec-head center">
              <span className="eyebrow">Simple 4 steps</span>
              <h2>How it works</h2>
              <p className="lead">Get labels ready to print in under 30 seconds.</p>
            </div>
            <div className="steps">
              {STEPS.map((s) => (
                <div key={s.n} className="step">
                  <div className="step-top"><span className="step-n">{s.n}</span><span className="step-ic">{s.icon}</span></div>
                  <h3>{s.title}</h3><p>{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section>
          <div className="wrap">
            <div className="sec-head center">
              <span className="eyebrow">Why sellers use this</span>
              <h2>Everything you need for label printing</h2>
            </div>
            <div className="feats">
              {FEATURES.map((f) => (
                <div key={f.title} className="fcard">
                  <span className="fic">{f.icon}</span>
                  <h3>{f.title}</h3><p>{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SMART SELLER TOOLS */}
        <section className="alt">
          <div className="wrap">
            <div className="sec-head center">
              <span className="eyebrow">Smart seller tools</span>
              <h2>Analyze Meesho payments &amp; returns</h2>
              <p className="lead">Free, in-browser intelligence tools to recover lost profits and stop RTO bleeding.</p>
            </div>
            <div className="tools">
              <Link href="/meesho-return-analyzer" className="tcard" style={{ borderColor: "#fda4af", background: "linear-gradient(135deg,rgba(225,29,72,.03),rgba(244,63,94,.07))" }}>
                <div className="th"><span className="tic" style={{ background: "#e11d48" }}><IcRefresh /></span><span className="tg" style={{ background: "#e11d48" }}>New · 7 tabs</span></div>
                <h3>Meesho Return Sheet Analyzer</h3>
                <p>Upload your Return CSV. Pinpoint top return reasons, problem SKUs, size-fit failures, courier RTO performance, and get a ₹ savings action plan.</p>
                <span className="tl" style={{ color: "#e11d48" }}>Upload Return CSV <IcArrow cls="pa" /></span>
              </Link>
              <Link href="/meesho-payment-analyzer" className="tcard" style={{ borderColor: "#d8b4fe", background: "linear-gradient(135deg,rgba(124,58,237,.03),rgba(147,51,234,.07))" }}>
                <div className="th"><span className="tic" style={{ background: "#7c3aed" }}><IcChart /></span><span className="tg" style={{ background: "#7c3aed" }}>P&amp;L sheet</span></div>
                <h3>Meesho Payment Sheet Analyzer</h3>
                <p>Upload your Payment Excel to calculate true net margin, hidden deductions, SKU unit economics, and auto-detect loss-making catalogs.</p>
                <span className="tl" style={{ color: "#7c3aed" }}>Analyze Payment Sheet <IcArrow cls="pa" /></span>
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section>
          <div className="wrap">
            <div className="sec-head center"><span className="eyebrow">FAQs</span><h2>Common questions</h2></div>
            <div className="faq">
              {homeFaqs.map((item) => (
                <details key={item.q}><summary>{item.q}</summary><p>{item.a}</p></details>
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
