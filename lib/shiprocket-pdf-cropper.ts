/**
 * shiprocket-pdf-cropper.ts
 *
 * Detects and crops Shiprocket shipping labels from an order PDF.
 *
 * Shiprocket label anatomy (top -> bottom on each PDF page):
 *   +---------------------------------+  <- label top
 *   |  Ship To  (customer address)    |
 *   |  Dimensions / Payment / AWB     |
 *   |  Shipping barcode               |
 *   |  Shipped By / Order# barcode    |
 *   |  Invoice No / Dates / GSTIN     |
 *   |  Item | Qty | Price | Total     |  (item table - KEEP)
 *   +---------------------------------+  <- CROP HERE (above "All disputes...")
 *   |  All disputes are subject to... |  (discarded)
 *   |  This is an auto generated...   |
 *   |  Powered by Shiprocket          |
 *   |  (large blank bottom half)      |
 *   +---------------------------------+
 *
 * Strategy: scan text items for known bottom-section phrases and take the
 * highest (minimum viewport Y) match as the crop line, removing the blank
 * bottom half of the A4 page.
 */

export type ShiprocketLabelRegion = {
  pageIndex: number;
  pageWidth: number;
  pageHeight: number;
  /** Height (from page top) of the label portion to keep, in PDF points */
  cropHeight: number;
  /** Order / AWB number extracted from the label, if found */
  orderNo?: string;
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

function norm(s: string) {
  return s.replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * Text patterns that mark the START of the discarded bottom section.
 * We crop just ABOVE the first (highest) match. Order matters: the
 * "all disputes" disclaimer is the tightest, preferred crop line.
 */
const BOTTOM_ANCHORS = [
  "all disputes are subject to",
  "all disputes",
  "goods once sold",
  "this is an auto generated",
  "this is a system generated",
  "powered by",
];

/**
 * Extract Order# / AWB from text items.
 */
function extractShiprocketOrderNo(items: Array<{ str: string }>) {
  const text = items.map((i) => i.str).join(" ");
  const order = text.match(/order\s*#?\s*[:\-]?\s*([A-Z0-9]{5,})/i);
  if (order) return order[1];
  const awb = text.match(/AWB\s*(?:No\.?)?\s*[:\-]?\s*([A-Z0-9]{8,})/i);
  if (awb) return awb[1];
  return undefined;
}

/**
 * Inspect a Shiprocket label PDF and return one region per page.
 */
export async function inspectShiprocketPdf(file: File): Promise<ShiprocketLabelRegion[]> {
  const pdfjs = await getPdfJs();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const task = pdfjs.getDocument({ data: bytes });
  const doc = await task.promise;
  const labels: ShiprocketLabelRegion[] = [];

  try {
    for (let pageIndex = 0; pageIndex < doc.numPages; pageIndex++) {
      const page = await doc.getPage(pageIndex + 1);
      const viewport = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();

      const rawItems = content.items as Array<{ str?: string; transform?: number[]; height?: number }>;
      const items = rawItems.filter(
        (item): item is { str: string; transform: number[]; height: number } =>
          typeof item.str === "string" && Array.isArray(item.transform)
      );

      let cropViewportY: number | null = null;

      for (const item of items) {
        const t = norm(item.str);
        if (!t) continue;
        const isAnchor = BOTTOM_ANCHORS.some((a) => t === a || t.startsWith(a) || t.includes(a));
        if (!isAnchor) continue;

        const point = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
        // small padding above the anchor so the last table row is not clipped
        const topY = Math.max(0, point[1] - Math.max(item.height || 0, 8) - 6);

        if (cropViewportY === null || topY < cropViewportY) {
          cropViewportY = topY;
        }
      }

      // Fallback: whole-page text search, else keep the top 60%.
      if (cropViewportY === null) {
        const fullText = norm(items.map((i) => i.str).join(" "));
        const hasAnchor = BOTTOM_ANCHORS.some((a) => fullText.includes(a));
        cropViewportY = hasAnchor ? viewport.height * 0.6 : viewport.height * 0.6;
      }

      if (cropViewportY > 40 && cropViewportY < viewport.height * 0.97) {
        labels.push({
          pageIndex,
          pageWidth: viewport.width,
          pageHeight: viewport.height,
          cropHeight: cropViewportY,
          orderNo: extractShiprocketOrderNo(items),
        });
      }
    }
  } finally {
    await task.destroy();
  }

  if (!labels.length) {
    throw new Error(
      "No Shiprocket shipping labels detected. Please upload a valid Shiprocket label PDF (the one with 'Ship To' and 'Powered by Shiprocket')."
    );
  }

  return labels;
}

// --- Layout & PDF generation -------------------------------------------------

export type LabelsPerPage = 4 | 6 | 8;
export type PageOrientation = "portrait" | "landscape";

interface LayoutConfig {
  cols: number;
  rows: number;
  vertical: boolean;
}

const LAYOUT_MAP_PORTRAIT: Record<LabelsPerPage, LayoutConfig> = {
  4: { cols: 2, rows: 2, vertical: false },
  6: { cols: 2, rows: 3, vertical: false },
  8: { cols: 2, rows: 4, vertical: false },
};

const LAYOUT_MAP_LANDSCAPE: Record<LabelsPerPage, LayoutConfig> = {
  4: { cols: 2, rows: 2, vertical: true },
  6: { cols: 3, rows: 2, vertical: true },
  8: { cols: 4, rows: 2, vertical: true },
};

export async function createShiprocketA4Pdf(
  file: File,
  labels: ShiprocketLabelRegion[],
  labelsPerPage: LabelsPerPage = 4,
  orientation: PageOrientation = "portrait"
) {
  const { PDFDocument, degrees } = await import("pdf-lib");
  const sourceBytes = new Uint8Array(await file.arrayBuffer());
  const sourceDoc = await PDFDocument.load(sourceBytes);
  const output = await PDFDocument.create();

  const isPortrait = orientation === "portrait";
  const PAGE_W = isPortrait ? 595.28 : 841.89;
  const PAGE_H = isPortrait ? 841.89 : 595.28;

  const layoutMap = isPortrait ? LAYOUT_MAP_PORTRAIT : LAYOUT_MAP_LANDSCAPE;
  const { cols: COLS, rows: ROWS, vertical } = layoutMap[labelsPerPage];

  const MARGIN = 12;
  const GAP = 8;
  const cellW = (PAGE_W - MARGIN * 2 - GAP * (COLS - 1)) / COLS;
  const cellH = (PAGE_H - MARGIN * 2 - GAP * (ROWS - 1)) / ROWS;

  for (let start = 0; start < labels.length; start += labelsPerPage) {
    const page = output.addPage([PAGE_W, PAGE_H]);
    const batch = labels.slice(start, start + labelsPerPage);

    for (let slot = 0; slot < batch.length; slot++) {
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

export async function createShiprocketIndividualPdf(
  file: File,
  label: ShiprocketLabelRegion
) {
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

  // 4x6 thermal label: 288 x 432 pt
  const THERMAL_W = 288;
  const THERMAL_H = 432;
  const page = output.addPage([THERMAL_W, THERMAL_H]);
  const scale = Math.min(THERMAL_W / embedded.width, THERMAL_H / embedded.height);
  const w = embedded.width * scale;
  const h = embedded.height * scale;
  page.drawPage(embedded, {
    x: (THERMAL_W - w) / 2,
    y: (THERMAL_H - h) / 2,
    width: w,
    height: h,
  });

  return output.save({ useObjectStreams: true });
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
