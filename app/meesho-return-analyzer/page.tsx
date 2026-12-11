import type { Metadata } from 'next';
import SeoJsonLd from '../components/SeoJsonLd';
import ReturnAnalyzerClient from './ReturnAnalyzerClient';
import LicenseGate from '../components/LicenseGate';

export const metadata: Metadata = {
  title: 'Meesho Return Sheet Analyzer – Advanced Return Intelligence Tool 2026',
  description:
    'Upload your Meesho Return CSV and get deep business insights: return reasons, problem SKUs, size analysis, courier performance, and actionable tips to reduce returns and grow sales.',
  keywords: [
    'meesho return sheet analyzer',
    'meesho return analysis',
    'meesho return reasons',
    'meesho seller return',
    'meesho RTO analysis',
    'meesho return rate',
  ],
  alternates: { canonical: 'https://www.shiplabeltool.com/meesho-return-analyzer' },
  openGraph: {
    title: 'Meesho Return Sheet Analyzer – Reduce Returns & Grow Business',
    description:
      'Analyze your Meesho Return CSV: see which products, sizes, and catalogs are getting the most returns—and why. Get actionable fixes.',
    url: 'https://www.shiplabeltool.com/meesho-return-analyzer',
    type: 'website',
  },
};

const returnFaqs = [
  {
    q: 'Where do I download my Meesho Return CSV file?',
    a: 'Go to your Meesho Supplier Panel → Returns & RTOs → Click on Download Return Reports (CSV format). Upload the downloaded .csv file directly.',
  },
  {
    q: 'Is my seller and customer order data secure?',
    a: '100% private. All parsing, calculations, and chart generation happen entirely inside your browser using client-side JavaScript. No data is ever sent to any remote server.',
  },
  {
    q: 'What is the difference between Customer Return and Courier Return (RTO)?',
    a: 'Customer Return happens when the buyer receives the package and initiates a return (charged reverse shipping fee). Courier Return (RTO) happens when the courier fails to deliver (undelivered/rejected at doorstep, zero commission penalty).',
  },
  {
    q: 'How does the tool help me reduce returns and save money?',
    a: 'It identifies specific SKUs causing disproportionate returns, flags sizing issues (e.g. XL running small), compares courier partner delivery reliability, and creates an automated action plan with estimated ₹ profit recovery.',
  },
];

export default function ReturnAnalyzerPage() {
  return (
    <>
      <SeoJsonLd
        path="/meesho-return-analyzer"
        title="Meesho Return Sheet Analyzer – Advanced Return Intelligence Tool"
        description="Upload your Meesho Return CSV and uncover return reasons, problem products, size fit failures, and courier RTO performance."
        appName="Meesho Return Analyzer"
        faqs={returnFaqs}
      />

      {/* Top Hero Banner */}
      <section
        style={{
          padding: '2.5rem 0 1.5rem',
          background: 'radial-gradient(ellipse 70% 40% at 50% -10%, rgba(225,29,72,0.12) 0%, transparent 70%)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div className="container-main" style={{ textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center', marginBottom: '0.65rem' }}>
            <span style={{ padding: '0.2rem 0.65rem', borderRadius: '999px', background: 'rgba(225,29,72,0.12)', color: '#e11d48', fontSize: '0.72rem', fontWeight: '800' }}>
              Meesho Return Intelligence
            </span>
            <span style={{ padding: '0.2rem 0.65rem', borderRadius: '999px', background: 'var(--success-bg)', color: 'var(--success)', fontSize: '0.72rem', fontWeight: '800' }}>
              🔒 100% Private &amp; Browser-Based
            </span>
          </div>

          <h1
            style={{
              fontSize: 'clamp(1.6rem, 4vw, 2.5rem)',
              fontWeight: '900',
              lineHeight: 1.15,
              letterSpacing: '-0.03em',
              marginBottom: '0.5rem',
              color: 'var(--text-primary)',
            }}
          >
            Meesho <span style={{ background: 'linear-gradient(135deg, #e11d48 0%, #f97316 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Return Sheet</span> Analyzer
          </h1>

          <p
            style={{
              color: 'var(--text-secondary)',
              fontSize: '0.95rem',
              maxWidth: '620px',
              margin: '0 auto',
              lineHeight: 1.55,
            }}
          >
            Upload your Meesho Returns CSV to detect problem products, size fit failures, top customer complaints, courier RTO performance, and get an automated ₹ profit recovery plan.
          </p>
        </div>
      </section>

      {/* Main Tool Application */}
      <section style={{ padding: '2rem 0 4rem' }}>
        <div className="container-main" style={{ maxWidth: 1200, margin: '0 auto', padding: '0 1rem' }}>
          <LicenseGate module="meesho-return-analyzer" title="Meesho Return Analyzer">
            <ReturnAnalyzerClient />
          </LicenseGate>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="container" style={{ maxWidth: 900, margin: '0 auto 4rem', padding: '0 1rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div className="home-section-eyebrow">Frequently Asked Questions</div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            Understanding Your Meesho Return Sheet
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {returnFaqs.map((faq) => (
            <details
              key={faq.q}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: '12px',
                padding: '1rem 1.25rem',
              }}
            >
              <summary style={{ fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer', color: 'var(--text-primary)' }}>
                {faq.q}
              </summary>
              <p style={{ marginTop: '0.6rem', fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {faq.a}
              </p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
