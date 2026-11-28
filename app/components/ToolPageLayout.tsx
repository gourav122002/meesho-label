import Link from "next/link";
import LabelCropper from "./LabelCropper";
import "./tool-v2.css";

interface ToolPageLayoutProps {
  /** Platform display name */
  name: string;
  /** Short tagline shown in the hero */
  tagline: string;
  /** Platform brand color (e.g. "#f43397") */
  color: string;
  /** SVG icon element */
  icon: React.ReactNode;
  /** Page h1 */
  heading: string;
  /** h1 sub-text */
  subtext: string;
  /** 3 benefit cards */
  benefits: { emoji: string; title: string; desc: string }[];
  /** FAQ items */
  faqs: { q: string; a: string }[];
  /** Optional custom cropper component; defaults to <LabelCropper /> */
  cropper?: React.ReactNode;
}

export default function ToolPageLayout({
  name,
  color,
  icon,
  heading,
  subtext,
  benefits,
  faqs,
  cropper,
}: ToolPageLayoutProps) {
  return (
    <main className="tv-root">
      {/* Hero header */}
      <section className="tv-hero">
        <div className="tv-wrap">
          <Link href="/" className="tv-back">← All tools</Link>
          <div className="tv-prow">
            {icon}
            <div>
              <div className="tv-eyebrow" style={{ color }}>{name} · Label Cropper</div>
              <h1 className="tv-h1">{heading}</h1>
              <p className="tv-sub">{subtext}</p>
            </div>
          </div>
        </div>
      </section>

      {/* The actual tool (unchanged, fully functional) */}
      <section className="tv-tool">
        <div className="tv-wrap">
          {cropper ?? <LabelCropper platform={name.toLowerCase()} />}
        </div>
      </section>

      {/* SEO benefit cards */}
      <section className="tv-seo">
        <div className="tv-wrap">
          <div className="tv-slabel">Why use this tool</div>
          <h2 className="tv-h2">{name} label printing — made fast &amp; simple</h2>
          <p className="tv-ssub">No software installation or account required. Runs 100% locally and securely in your browser.</p>
          <div className="tv-grid">
            {benefits.map((b) => (
              <div key={b.title} className="tv-card">
                <div className="tv-bemoji" style={{ background: `${color}14` }}>{b.emoji}</div>
                <h3>{b.title}</h3>
                <p>{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="tv-wrap tv-faq">
        <div className="tv-slabel">FAQs</div>
        <h2 className="tv-h2">Frequently asked questions</h2>
        <div className="tv-flist">
          {faqs.map((f) => (
            <details key={f.q} className="tv-fi">
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
