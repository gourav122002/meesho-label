export type LabelRegion = {
  pageIndex: number;
  pageWidth: number;
  pageHeight: number;
  cropHeight: number;
  orderNo?: string;
  // Order-scan fields (for fake/duplicate detection)
  pincode?: string;
  cod?: boolean;
  sku?: string;
  buyerKey?: string;   // normalized name+address, for duplicate matching
  buyerText?: string;  // readable snippet for display
  courier?: string;    // detected logistics partner (Valmo, Delhivery, Shadowfax, Xpressbees...)
};

type PDFJSModule = typeof import("pdfjs-dist/legacy/build/pdf.mjs");

let pdfjsPromise: Promise<PDFJSModule> | null = null;

async function getPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist/legacy/build/pdf.mjs").then((mod) => {
      mod.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      return mod;
    });
  }
  return pdfjsPromise;
}

function normalizeToken(value: string) {
  return value.replace(/\s+/g, " ").trim().toLowerCase();
}

function extractOrderNo(items: Array<{ str: string }>) {
  const text = items.map((item) => item.str).join(" ");
  const match = text.match(/(?:purchase\s+order\s+no\.?|order\s+no\.?)\s*[:#]?\s*([A-Z0-9_\-]+)/i);
  return match?.[1];
}

/** Pull buyer + order details from a label's text, for fake/duplicate detection. */
function extractOrderDetails(items: Array<{ str: string }>) {
  const full = items.map((i) => i.str).join(" ").replace(/\s+/g, " ").trim();
  const lower = full.toLowerCase();
  const pinMatch = full.match(/\b\d{6}\b/);
  const pincode = pinMatch ? pinMatch[0] : undefined;
  // The customer shipping block ends at the customer pincode; use that as the fingerprint.
  let buyerBlock = full;
  if (pinMatch && typeof pinMatch.index === "number") buyerBlock = full.slice(0, pinMatch.index + 6);
  const buyerKey = buyerBlock.toLowerCase().replace(/[^a-z0-9]/g, "");
  const buyerText = buyerBlock.trim().slice(0, 100);
  const prepaid = /prepaid/.test(lower);
  const cod = !prepaid && (/\bcod\b/.test(lower) || /cash on delivery/.test(lower));
  const skuM = full.match(/sku(?:\s*id)?\s*[:#]?\s*([a-z0-9][a-z0-9._\-/]{1,})/i);
  const sku = skuM ? skuM[1] : undefined;
  const courier = detectCourier(lower);
  return { pincode, buyerKey, buyerText, cod, sku, courier };
}

// Known Meesho logistics partners, matched against the label text. Order matters (specific first).
const COURIERS: Array<[string, RegExp]> = [
  ["Valmo", /\bvalmo\b/],
  ["Delhivery", /delhivery/],
  ["Shadowfax", /shadowfax|\bsfx\b/],
  ["Xpressbees", /xpressbees|xpress\s*bees/],
  ["Ecom Express", /ecom\s*express|ecomexpress|\becom\b/],
  ["Shiprocket", /shiprocket/],
  ["Bluedart", /bluedart|blue\s*dart/],
  ["Ekart", /ekart/],
  ["India Post", /india\s*post|speed\s*post/],
  ["DTDC", /\bdtdc\b/],
  ["Amazon", /amazon\s*(shipping|transport|logistics)/],
];
function detectCourier(lowerText: string): string {
  for (const [name, re] of COURIERS) if (re.test(lowerText)) return name;
  return "Other";
}

export async function inspectMeeshoPdf(file: File): Promise<LabelRegion[]> {
  const pdfjs = await getPdfJs();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const task = pdfjs.getDocument({ data: bytes });
  const doc = await task.promise;
  const labels: LabelRegion[] = [];

  try {
    for (let pageIndex = 0; pageIndex < doc.numPages; pageIndex += 1) {
      const page = await doc.getPage(pageIndex + 1);
      const viewport = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      const items = content.items.filter((item): item is typeof item & { str: string; transform: number[]; height: number } =>
        "str" in item && "transform" in item,
      );

      let taxTopViewport: number | null = null;
      for (const item of items) {
        const text = normalizeToken(item.str);
        if (text === "tax invoice" || text.startsWith("tax invoice ") || text === "tax") {
          const point = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
          const top = Math.max(0, point[1] - Math.max(item.height || 0, 8));
          if (taxTopViewport === null || top < taxTopViewport) taxTopViewport = top;
        }
      }

      if (taxTopViewport === null) {
        const combined = normalizeToken(items.map((item) => item.str).join(" "));
        if (combined.includes("tax invoice")) {
          for (const item of items) {
            if (normalizeToken(item.str).startsWith("tax")) {
              const point = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
              taxTopViewport = Math.max(0, point[1] - Math.max(item.height || 0, 8));
              break;
            }
          }
        }
      }

      if (taxTopViewport !== null && taxTopViewport > 20 && taxTopViewport < viewport.height) {
        const cropHeight = taxTopViewport;
        const det = extractOrderDetails(items);
        labels.push({
          pageIndex,
          pageWidth: viewport.width,
          pageHeight: viewport.height,
          cropHeight,
          orderNo: extractOrderNo(items),
          pincode: det.pincode,
          cod: det.cod,
          sku: det.sku,
          buyerKey: det.buyerKey,
          buyerText: det.buyerText,
          courier: det.courier,
        });
      }
    }
  } finally {
    await task.destroy();
  }

  if (!labels.length) {
    throw new Error("No TAX INVOICE section was detected. Please use a Meesho PDF where the shipping label appears above the tax invoice.");
  }

  return labels;
}

export type LabelsPerPage = 4 | 6 | 8;
export type PageOrientation = "portrait" | "landscape";

interface LayoutConfig {
  cols: number;
  rows: number;
  vertical: boolean;
}

// Portrait layout: Meesho labels are landscape-shaped (wider than tall).
// We rotate them 90° CW to fill the tall-narrow portrait cells.
// Each cell on a portrait A4 is taller than wide, so a rotated label fits well.
const LAYOUT_MAP_PORTRAIT: Record<LabelsPerPage, LayoutConfig> = {
  4: { cols: 2, rows: 2, vertical: true }, // 2×2 portrait cells — labels rotated 90° to fit
  6: { cols: 2, rows: 3, vertical: false }, // 2×3 portrait cells — labels rotated 90° to fit
  8: { cols: 2, rows: 4, vertical: false }, // 2×4 portrait cells — labels rotated 90° to fit
};

const LAYOUT_MAP_LANDSCAPE: Record<LabelsPerPage, LayoutConfig> = {
  4: { cols: 2, rows: 2, vertical: false }, // 2×2 landscape cells — labels horizontal
  6: { cols: 3, rows: 2, vertical: true }, // 3×2 landscape cells — labels rotated vertical
  8: { cols: 4, rows: 2, vertical: true }, // 4×2 landscape cells — labels rotated vertical
};

export async function createA4Pdf(
  file: File,
  labels: LabelRegion[],
  labelsPerPage: LabelsPerPage = 4,
  orientation: PageOrientation = "portrait"
) {
  const { PDFDocument, degrees } = await import("pdf-lib");
  const sourceBytes = new Uint8Array(await file.arrayBuffer());
  const sourceDoc = await PDFDocument.load(sourceBytes);
  const output = await PDFDocument.create();

  const isPortrait = orientation === "portrait";
  // A4 Standard Dimensions: 595.2756 × 841.8898 pt (210 × 297 mm)
  const PAGE_W = isPortrait ? 595.2756 : 841.8898;
  const PAGE_H = isPortrait ? 841.8898 : 595.2756;

  const layoutMap = isPortrait ? LAYOUT_MAP_PORTRAIT : LAYOUT_MAP_LANDSCAPE;
  const { cols: COLS, rows: ROWS, vertical } = layoutMap[labelsPerPage];

  const MARGIN = 12;
  const GAP = 8;
  const cellW = (PAGE_W - MARGIN * 2 - GAP * (COLS - 1)) / COLS;
  const cellH = (PAGE_H - MARGIN * 2 - GAP * (ROWS - 1)) / ROWS;

  for (let start = 0; start < labels.length; start += labelsPerPage) {
    const page = output.addPage([PAGE_W, PAGE_H]);
    const batch = labels.slice(start, start + labelsPerPage);

    for (let slot = 0; slot < batch.length; slot += 1) {
      const label = batch[slot];
      const sourcePage = sourceDoc.getPages()[label.pageIndex];
      const pageSize = sourcePage.getSize();
      const top = pageSize.height;
      const bottom = Math.max(0, top - label.cropHeight);

      const embedded = await output.embedPage(sourcePage, {
        left: 0,
        right: pageSize.width,
        bottom,
        top,
      });

      const row = Math.floor(slot / COLS);
      const col = slot % COLS;
      const cellX = MARGIN + col * (cellW + GAP);
      const cellY = MARGIN + (ROWS - 1 - row) * (cellH + GAP);

      if (vertical) {
        // Rotate 90° CCW so label renders in vertical orientation.
        const scale = Math.min(cellW / embedded.height, cellH / embedded.width);
        const rw = embedded.height * scale;
        const rh = embedded.width * scale;

        const px = cellX + (cellW - rw) / 2;
        const py = cellY + (cellH - rh) / 2;

        page.drawPage(embedded, {
          x: px + rw,
          y: py,
          width: rh,
          height: rw,
          rotate: degrees(90),
        });
      } else {
        const scale = Math.min(cellW / embedded.width, cellH / embedded.height);
        const width = embedded.width * scale;
        const height = embedded.height * scale;
        const x = cellX + (cellW - width) / 2;
        const y = cellY + (cellH - height) / 2;
        page.drawPage(embedded, { x, y, width, height });
      }
    }
  }

  return output.save({ useObjectStreams: true });
}

export async function createA4LandscapePdf(
  file: File,
  labels: LabelRegion[],
  labelsPerPage: LabelsPerPage = 4
) {
  return createA4Pdf(file, labels, labelsPerPage, "landscape");
}

export async function createIndividualLabelPdf(file: File, label: LabelRegion) {
  const { PDFDocument } = await import("pdf-lib");
  const sourceBytes = new Uint8Array(await file.arrayBuffer());
  const sourceDoc = await PDFDocument.load(sourceBytes);
  const output = await PDFDocument.create();
  const sourcePage = sourceDoc.getPages()[label.pageIndex];
  const pageSize = sourcePage.getSize();
  const top = pageSize.height;
  const bottom = Math.max(0, top - label.cropHeight);
  const embedded = await output.embedPage(sourcePage, {
    left: 0,
    right: pageSize.width,
    bottom,
    top,
  });
  const page = output.addPage([embedded.width, embedded.height]);
  page.drawPage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
  return output.save({ useObjectStreams: true });
}

export type OrderScan = {
  total: number;
  cod: number;
  prepaid: number;
  duplicates: { label: string; pincode?: string; count: number; labelNos: number[] }[];
  clusters: { pincode: string; count: number; labelNos: number[] }[];
  flagged: number[]; // 1-based label numbers that are flagged (duplicate or in a cluster)
};

/**
 * Scan detected labels for fake/duplicate signals:
 *  - duplicates: same buyer (name+address) appearing 2+ times
 *  - clusters: a single pincode getting an unusual number of orders (>= clusterMin)
 * Returns 1-based label numbers so it maps to the PDF page order the user sees.
 */
export function scanOrders(labels: LabelRegion[], clusterMin = 8): OrderScan {
  const byBuyer = new Map<string, number[]>();
  const byPin = new Map<string, number[]>();
  let cod = 0;
  const buyerSample = new Map<string, string>();

  labels.forEach((l, i) => {
    const no = i + 1;
    if (l.cod) cod++;
    if (l.buyerKey) {
      if (!byBuyer.has(l.buyerKey)) byBuyer.set(l.buyerKey, []);
      byBuyer.get(l.buyerKey)!.push(no);
      if (!buyerSample.has(l.buyerKey)) buyerSample.set(l.buyerKey, l.buyerText || "");
    }
    if (l.pincode) {
      if (!byPin.has(l.pincode)) byPin.set(l.pincode, []);
      byPin.get(l.pincode)!.push(no);
    }
  });

  const duplicates = [...byBuyer.entries()]
    .filter(([, nos]) => nos.length >= 2)
    .map(([key, nos]) => ({ label: buyerSample.get(key) || "(unknown)", count: nos.length, labelNos: nos }))
    .sort((a, b) => b.count - a.count);

  const clusters = [...byPin.entries()]
    .filter(([, nos]) => nos.length >= clusterMin)
    .map(([pincode, nos]) => ({ pincode, count: nos.length, labelNos: nos }))
    .sort((a, b) => b.count - a.count);

  const flagged = new Set<number>();
  duplicates.forEach((d) => d.labelNos.forEach((n) => flagged.add(n)));
  clusters.forEach((c) => c.labelNos.forEach((n) => flagged.add(n)));

  return {
    total: labels.length,
    cod,
    prepaid: labels.length - cod,
    duplicates,
    clusters,
    flagged: [...flagged].sort((a, b) => a - b),
  };
}

export function downloadBytes(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes as unknown as BlobPart], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
