"use client";

import { useRef, useState } from "react";
import {
  createA4Pdf,
  createIndividualLabelPdf,
  downloadBytes,
  inspectMeeshoPdf,
  scanOrders,
  type LabelRegion,
  type LabelsPerPage,
  type OrderScan,
} from "../../lib/pdf-cropper";

interface LayoutConfig {
  value: LabelsPerPage;
  label: string;
  gridPortrait: string;
  gridLandscape: string;
  badge?: string;
  descPortrait: string;
  descLandscape: string;
}

const LAYOUT_CONFIGS: LayoutConfig[] = [
  {
    value: 4,
    label: "4 Labels / Page",
    gridPortrait: "2 × 2",
    gridLandscape: "2 × 2",
    badge: "Recommended",
    descPortrait: "Standard size • Easy to cut with scissors",
    descLandscape: "Standard size • Easy to cut with scissors",
  },
  {
    value: 6,
    label: "6 Labels / Page",
    gridPortrait: "2 × 3",
    gridLandscape: "3 × 2",
    badge: "Most Popular",
    descPortrait: "Portrait 2×3 grid • Saves 33% paper",
    descLandscape: "Landscape 3×2 grid • Saves 33% paper",
  },
  {
    value: 8,
    label: "8 Labels / Page",
    gridPortrait: "2 × 4",
    gridLandscape: "4 × 2",
    badge: "Max Savings",
    descPortrait: "Portrait 2×4 grid • Saves 50% paper",
    descLandscape: "Landscape 4×2 grid • Saves 50% paper",
  },
];

interface LabelCropperProps {
  platform?: string;
}

// Courier handover order: Delhivery first, then Valmo, Shadowfax, Xpressbees, then any others.
const COURIER_ORDER = ["Delhivery", "Valmo", "Shadowfax", "Xpressbees"];
function courierRank(c: string): number {
  const i = COURIER_ORDER.indexOf(c);
  return i === -1 ? COURIER_ORDER.length : i;
}

function getFormattedDate(): string {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, "0");
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const year = String(now.getFullYear()).slice(-2);
  return `${day}-${month}-${year}`;
}

export default function LabelCropper({ platform = "meesho" }: LabelCropperProps = {}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [labels, setLabels] = useState<LabelRegion[]>([]);
  const [working, setWorking] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [checkFake, setCheckFake] = useState(false);
  const [scan, setScan] = useState<OrderScan | null>(null);

  const orientation = "portrait" as const;
  const [selectedLayout, setSelectedLayout] = useState<LabelsPerPage>(4);
  const [downloadingFormat, setDownloadingFormat] = useState<string | null>(null);
  const [excludedCouriers, setExcludedCouriers] = useState<Set<string>>(new Set());
  const [excludedSkus, setExcludedSkus] = useState<Set<string>>(new Set());

  async function handleFileSelect(selected: File) {
    if (!selected.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF file.");
      return;
    }
    setError("");
    setMessage("");
    setFile(selected);
    setWorking(true);

    try {
      const detected = await inspectMeeshoPdf(selected);

      if (detected.length === 0) {
        setError(
          "Could not detect shipping labels in this PDF. Please check if it is a valid marketplace shipping label file."
        );
        setLabels([]);
        setScan(null);
      } else {
        setLabels(detected);
        setScan(checkFake ? scanOrders(detected) : null);
        setExcludedCouriers(new Set());
        setExcludedSkus(new Set());
      }
    } catch (e) {
      setError("Error processing PDF: " + String(e));
      setLabels([]);
      setScan(null);
    } finally {
      setWorking(false);
    }
  }

  function selectedLabels() {
    return labels
      .filter((l) => !excludedCouriers.has(l.courier || "Other") && !excludedSkus.has(l.sku || "No SKU"))
      .slice()
      .sort((a, b) => {
        const ca = a.courier || "Other", cb = b.courier || "Other";
        const ra = courierRank(ca), rb = courierRank(cb);
        if (ra !== rb) return ra - rb;              // Delhivery > Valmo > Shadowfax > Xpressbees > others
        if (ca !== cb) return ca.localeCompare(cb); // group same-named others together
        const sa = a.sku || "~", sb = b.sku || "~"; // then SKU-wise within a courier (no-SKU last)
        return sa.localeCompare(sb, undefined, { numeric: true });
      });
  }

  async function downloadA4() {
    const subset = selectedLabels();
    if (!file || subset.length === 0) return;
    setDownloadingFormat("a4");
    const pageOrientation = selectedLayout === 6 ? "portrait" : "portrait";
    try {
      const result = await createA4Pdf(file, subset, selectedLayout, pageOrientation);
      const todayDate = getFormattedDate();
      downloadBytes(result, `${platform}-${todayDate}.pdf`);
    } catch (e) {
      alert("Error generating A4 PDF: " + String(e));
    } finally {
      setDownloadingFormat(null);
    }
  }

  async function downloadIndividual() {
    const subset = selectedLabels();
    if (!file || subset.length === 0) return;
    setDownloadingFormat("individual");
    try {
      const todayDate = getFormattedDate();
      for (let i = 0; i < subset.length; i++) {
        const result = await createIndividualLabelPdf(file, subset[i]);
        const labelNum = String(i + 1).padStart(2, "0");
        downloadBytes(result, `${platform}-${todayDate}-label-${labelNum}.pdf`);
      }
    } catch (e) {
      alert("Error generating Thermal PDF: " + String(e));
    } finally {
      setDownloadingFormat(null);
    }
  }

  function downloadFlagged() {
    if (!scan) return;
    const dupSet = new Set<number>();
    scan.duplicates.forEach((d) => d.labelNos.forEach((n) => dupSet.add(n)));
    const cluSet = new Set<number>();
    scan.clusters.forEach((c) => c.labelNos.forEach((n) => cluSet.add(n)));
    const rows: string[][] = [["Label #", "Buyer", "Pincode", "Order No", "Payment", "Reason"]];
    scan.flagged.forEach((n) => {
      const l = labels[n - 1];
      const reasons: string[] = [];
      if (dupSet.has(n)) reasons.push("duplicate buyer");
      if (cluSet.has(n)) reasons.push("pincode cluster");
      rows.push([String(n), (l?.buyerText || "").replace(/\s+/g, " "), l?.pincode || "", l?.orderNo || "", l?.cod ? "COD" : "Prepaid", reasons.join(" + ")]);
    });
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "flagged-orders.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const courierCounts: Record<string, number> = {};
  labels.forEach((l) => { const c = l.courier || "Other"; courierCounts[c] = (courierCounts[c] || 0) + 1; });
  const couriers = Object.keys(courierCounts).sort((a, b) => {
    const ra = courierRank(a), rb = courierRank(b);
    if (ra !== rb) return ra - rb;
    return courierCounts[b] - courierCounts[a];
  });
  const skuCounts: Record<string, number> = {};
  labels.forEach((l) => { const k = l.sku || "No SKU"; skuCounts[k] = (skuCounts[k] || 0) + 1; });
  const skus = Object.keys(skuCounts).sort((a, b) => skuCounts[b] - skuCounts[a]);
  const selectedCount = labels.filter(
    (l) => !excludedCouriers.has(l.courier || "Other") && !excludedSkus.has(l.sku || "No SKU")
  ).length;
  function toggleCourier(c: string) {
    setExcludedCouriers((prev) => { const n = new Set(prev); if (n.has(c)) n.delete(c); else n.add(c); return n; });
  }
  function toggleSku(k: string) {
    setExcludedSkus((prev) => { const n = new Set(prev); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  }

  return (
    <div className="label-cropper-card">
      {/* Upload area */}
      <div
        className={`drop-area ${dragging ? "dragging" : ""} ${file ? "has-file" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files[0];
          if (f) handleFileSelect(f);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf"
          style={{ display: "none" }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFileSelect(f);
          }}
        />

        <div className="drop-icon">
          {working ? (
            <div className="spinner" />
          ) : file ? (
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <polyline points="9 15 12 18 15 15" />
            </svg>
          ) : (
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="1.5">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          )}
        </div>

        <div className="drop-title">
          {file ? file.name : "Select or Drop Marketplace Shipping Labels PDF"}
        </div>
        <div className="drop-subtitle">
          {working
            ? "Analyzing and detecting label crop bounds..."
            : file
              ? `${(file.size / 1024).toFixed(0)} KB • Click to choose a different PDF`
              : "Supports Meesho, Flipkart, and Amazon shipping label PDFs"}
        </div>
      </div>

      <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
        <input
          type="checkbox"
          checked={checkFake}
          onChange={(e) => {
            const on = e.target.checked;
            setCheckFake(on);
            setScan(on && labels.length ? scanOrders(labels) : null);
          }}
        />
        <span>🔍 Check for fake / duplicate orders while cropping</span>
      </label>

      {error && <div className="alert alert-danger" style={{ marginTop: 16 }}>⚠️ {error}</div>}
      {message && <div className="alert alert-success" style={{ marginTop: 16 }}>✓ {message}</div>}

      {checkFake && scan && (
        <div style={{ marginTop: 16, border: "1px solid #eee", borderRadius: 12, padding: 14, background: "#fafafa" }}>
          <div style={{ fontWeight: 800, marginBottom: 6 }}>
            Order scan — {scan.total} orders · <span style={{ color: scan.flagged.length ? "#dc2626" : "#16a34a" }}>{scan.flagged.length} flagged</span>
          </div>
          <div style={{ fontSize: 12.5, color: "#555", marginBottom: 10 }}>
            💰 {scan.cod} COD · {scan.prepaid} prepaid · 🔁 {scan.duplicates.length} repeat buyer(s) · 📍 {scan.clusters.length} pincode cluster(s)
          </div>
          {scan.duplicates.length > 0 && (
            <div style={{ marginBottom: 8 }}>
              <b style={{ fontSize: 12 }}>Repeat buyers (same name + address):</b>
              <ul style={{ margin: "4px 0 0", paddingLeft: 18, fontSize: 12, color: "#444" }}>
                {scan.duplicates.slice(0, 8).map((d, i) => (
                  <li key={i}>×{d.count} — {d.label} <span style={{ color: "#888" }}>(labels {d.labelNos.join(", ")})</span></li>
                ))}
              </ul>
            </div>
          )}
          {scan.clusters.length > 0 && (
            <div style={{ marginBottom: 8 }}>
              <b style={{ fontSize: 12 }}>Pincode clusters:</b>
              <ul style={{ margin: "4px 0 0", paddingLeft: 18, fontSize: 12, color: "#444" }}>
                {scan.clusters.slice(0, 8).map((c, i) => (
                  <li key={i}>📍 {c.pincode} — {c.count} orders <span style={{ color: "#888" }}>(labels {c.labelNos.slice(0, 12).join(", ")}{c.labelNos.length > 12 ? "…" : ""})</span></li>
                ))}
              </ul>
            </div>
          )}
          {scan.flagged.length === 0 ? (
            <div style={{ fontSize: 12, color: "#16a34a" }}>✓ No duplicates or pincode clusters found.</div>
          ) : (
            <button type="button" className="btn btn-ghost" style={{ marginTop: 4, fontSize: 12, padding: "6px 12px" }} onClick={downloadFlagged}>
              ⬇ Download flagged list (CSV)
            </button>
          )}
        </div>
      )}

      {couriers.length > 1 && (
        <div style={{ marginTop: 16 }}>
          <div className="section-subtitle">Courier-wise order (Delhivery → Valmo → Shadowfax → Xpressbees) — {selectedCount} of {labels.length} labels:</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
            {couriers.map((c) => {
              const on = !excludedCouriers.has(c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleCourier(c)}
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 999,
                    border: on ? "2px solid #2563eb" : "1.5px solid #d9d2e8",
                    background: on ? "#eff4ff" : "#f5f3f8", color: on ? "#1e3a8a" : "#9a93ac",
                    fontSize: 13, fontWeight: 700, cursor: "pointer", textDecoration: on ? "none" : "line-through",
                  }}
                >
                  {on ? "✓ " : ""}{c} <span style={{ opacity: 0.7, fontWeight: 600 }}>{courierCounts[c]}</span>
                </button>
              );
            })}
          </div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 8 }}>
            Labels isi courier order + SKU-wise arrange ho ke crop/download honge. Kisi courier pe tap karke use hata bhi sakte ho.
          </div>
        </div>
      )}

      {skus.length > 1 && (
        <div style={{ marginTop: 16 }}>
          <div className="section-subtitle">Filter by SKU — {selectedCount} of {labels.length} labels selected:</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8, maxHeight: 180, overflowY: "auto" }}>
            {skus.map((k) => {
              const on = !excludedSkus.has(k);
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => toggleSku(k)}
                  title={k}
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 8,
                    border: on ? "2px solid #7c3aed" : "1.5px solid #d9d2e8",
                    background: on ? "#f3edff" : "#f5f3f8", color: on ? "#5b21b6" : "#9a93ac",
                    fontSize: 12.5, fontWeight: 700, cursor: "pointer", textDecoration: on ? "none" : "line-through",
                    maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }}
                >
                  {on ? "\u2713 " : ""}{k} <span style={{ opacity: 0.7, fontWeight: 600 }}>{skuCounts[k]}</span>
                </button>
              );
            })}
          </div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 8 }}>
            Har courier ke andar labels SKU-wise group ho jaate hain. Kisi SKU pe tap karke use hata bhi sakte ho.
          </div>
        </div>
      )}

      {/* {labels.length > 0 && ( */}
      <div className="crop-controls-section" style={{ marginTop: 24 }}>

        {/* Layout chooser */}
        <div className="section-subtitle">Choose A4 Print Layout:</div>
        <div className="layout-options-grid">
          {LAYOUT_CONFIGS.map((cfg) => {
            const isSelected = selectedLayout === cfg.value;
            const gridLabel = orientation === "portrait" ? cfg.gridPortrait : cfg.gridLandscape;
            const descLabel = orientation === "portrait" ? cfg.descPortrait : cfg.descLandscape;
            return (
              <div
                key={cfg.value}
                className={`layout-card ${isSelected ? "selected" : ""}`}
                onClick={() => setSelectedLayout(cfg.value)}
              >
                {cfg.badge && <span className="layout-badge">{cfg.badge}</span>}
                <div className="layout-card-title">{cfg.label}</div>
                <div className="layout-card-grid">{gridLabel} Grid</div>
                <div className="layout-card-desc">{descLabel}</div>
              </div>
            );
          })}
        </div>

        {/* Action buttons */}
        <div className="download-actions-grid" style={{ marginTop: 20 }}>
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={downloadA4}
            disabled={downloadingFormat !== null}
          >
            {downloadingFormat === "a4" ? "Download Shipping Label PDF..." : `📥 Download Shipping Label PDF `}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-lg"
            onClick={downloadIndividual}
            disabled={downloadingFormat !== null}
          >
            {downloadingFormat === "individual" ? "Generating..." : "🏷️ Download Thermal 4×6 Labels"}
          </button>
        </div>
      </div>
      {/* )} */}
    </div>
  );
}
