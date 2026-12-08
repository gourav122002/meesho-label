import type { Metadata } from "next";
import SeoJsonLd from "../components/SeoJsonLd";
import ToolPageLayout from "../components/ToolPageLayout";
import ShiprocketLabelCropper from "../components/ShiprocketLabelCropper";

export const metadata: Metadata = {
  title: "Shiprocket Label Cropper – Free A4 Shipping Label PDF Tool",
  description:
    "Crop Shiprocket shipping labels and remove the blank bottom half. Print 4, 6 or 8 labels on one A4 page. 100% free, browser-based, no sign-up needed.",
  keywords: [
    "shiprocket label cropper",
    "shiprocket shipping label",
    "shiprocket pdf label print",
    "shiprocket a4 label",
    "shiprocket label crop tool",
    "shiprocket thermal label",
  ],
  alternates: { canonical: "https://www.shiplabeltool.com/shiprocket-label-cropper" },
  openGraph: {
    title: "Shiprocket Label Cropper – Free A4 Shipping Label PDF Tool",
    description: "Crop Shiprocket shipping labels and remove the blank bottom half. Print 4, 6 or 8 labels on one A4 page. Free and browser-based.",
    url: "https://www.shiplabeltool.com/shiprocket-label-cropper",
    siteName: "ShipLabelTool",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Shiprocket Label Cropper Tool" }],
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "Shiprocket Label Cropper – Free A4 Shipping Label PDF Tool",
    description: "Crop Shiprocket shipping labels and remove the blank bottom half. 100% private, browser-based.",
    images: ["/og-image.png"],
  },
};

const ICON = (
  <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
    <rect width="44" height="44" rx="12" fill="#6C2BD9" />
    <path d="M22 10c4 2 6.5 6 6.5 11l-2.5 6h-8l-2.5-6c0-5 2.5-9 6.5-11Z" fill="white" />
    <circle cx="22" cy="20" r="2.4" fill="#6C2BD9" />
    <path d="M17.5 28l-2 5 4-2M26.5 28l2 5-4-2" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function ShiprocketPage() {
  return (
    <>
      <SeoJsonLd
        path="/shiprocket-label-cropper"
        title="Shiprocket Label Cropper – Free A4 Shipping Label PDF Tool"
        description="Crop Shiprocket shipping labels and remove the blank bottom half. Print 4, 6 or 8 labels on one A4 page. Completely free and browser-based."
        appName="Shiprocket Label Cropper"
        faqs={[
          { q: "Which Shiprocket PDF should I upload?", a: "Download the shipping label / invoice PDF from your Shiprocket panel (Orders → Print → Label). Upload that PDF here." },
          { q: "What does this tool crop out?", a: "It keeps the address, barcodes and item table, and removes the blank bottom half of the A4 page (below the 'All disputes' line) so labels print tight and save paper." },
          { q: "Is my customer data safe?", a: "Yes. All PDF processing happens locally in your web browser. No data is uploaded to any server." },
          { q: "Can I choose how many labels go on each page?", a: "Yes. After uploading, use the layout selector to choose 4, 6, or 8 labels per A4 page." },
          { q: "Does it work on mobile?", a: "Yes. The tool works in any modern browser including mobile Chrome and Safari, though printing is easiest from a desktop or laptop." },
        ]}
      />
      <ToolPageLayout
        name="Shiprocket"
        tagline="Shiprocket Shipping Label Cropper"
        color="#6C2BD9"
        icon={ICON}
        heading="Shiprocket Shipping Label Cropper"
        subtext="Upload your Shiprocket label PDF → auto-crop the blank bottom → download a print-ready A4 sheet"
        benefits={[
          {
            emoji: "✂️",
            title: "Removes the Blank Half",
            desc: "Shiprocket labels leave the bottom half of the page empty. This tool crops to just the label + invoice so you waste no paper.",
          },
          {
            emoji: "📄",
            title: "4, 6 or 8 Labels / Page",
            desc: "Arrange multiple cropped labels on one A4 sheet to print a whole day's orders at once.",
          },
          {
            emoji: "🖨️",
            title: "Any Printer Compatible",
            desc: "Download a standard PDF. Print at 100% scale on any inkjet, laser, or thermal printer.",
          },
        ]}
        faqs={[
          {
            q: "Which Shiprocket PDF should I upload?",
            a: "Download the shipping label / invoice PDF from your Shiprocket panel under Orders → Print → Label, then upload that PDF here.",
          },
          {
            q: "What does this tool crop out?",
            a: "It keeps the address, barcodes and item table and removes the blank bottom half (below the 'All disputes' line) so labels print tight.",
          },
          {
            q: "Is my customer data safe?",
            a: "Yes. All PDF processing happens locally in your web browser. No data is uploaded to any server.",
          },
          {
            q: "Can I choose how many labels go on each page?",
            a: "Yes. After uploading, use the layout selector to choose 4, 6, or 8 labels per A4 page.",
          },
        ]}
        cropper={<ShiprocketLabelCropper />}
      />
    </>
  );
}
