'use client';
import { useState, useCallback, useMemo } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
  LineChart, Line,
} from 'recharts';

// ─── Types ─────────────────────────────────────────────────────────────────
export interface ReturnRow {
  sNo: number;
  productName: string;
  catalogName: string;
  sku: string;
  variation: string;
  category: string;
  qty: number;
  orderNumber: string;
  subOrderNumber: string;
  dispatchDate: Date | null;
  returnCreatedDate: Date | null;
  deliveredDate: Date | null;
  typeOfReturn: string;
  subType: string;
  courierPartner: string;
  awbNumber: string;
  trackingLink?: string;
  proofOfDelivery?: string;
  returnPriceType: string;
  returnReason: string;
  detailedReturnReason: string;
  otpVerifiedAt: string;
  transitDays: number;
  reverseTransitDays: number;
}

export interface SellerMeta {
  supplierId?: string;
  supplierName?: string;
  supplierEmail?: string;
  downloadTimestamp?: string;
}

// ─── Catalog extraction helper ─────────────────────────────────────────────
function extractCatalogName(title: string): string {
  if (!title) return 'Uncategorized Catalog';
  const clean = title.replace(/^"+|"+$/g, '').trim();
  if (clean.includes('|')) {
    const firstPart = clean.split('|')[0].trim();
    if (firstPart.length >= 6) return firstPart;
  }
  if (clean.includes('-')) {
    const firstPart = clean.split('-')[0].trim();
    if (firstPart.length >= 6) return firstPart;
  }
  const words = clean.split(/\s+/);
  return words.length > 5 ? words.slice(0, 5).join(' ') : clean;
}

// ─── CSV Parser ─────────────────────────────────────────────────────────────
function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function stripQ(s: string): string {
  return s.replace(/^"(.*)"$/, '$1').trim();
}

function pd(val: string): Date | null {
  if (!val || val === 'NA' || val === '') return null;
  const d = new Date(val.trim());
  return isNaN(d.getTime()) ? null : d;
}

function formatYMD(d: Date | null): string {
  if (!d) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}


function parseReturnCSV(text: string): { rows: ReturnRow[]; meta: SellerMeta } {
  const lines = text.split('\n').map(l => l.replace(/\r$/, ''));
  const meta: SellerMeta = {};

  // Extract seller metadata from first 10 rows
  for (let i = 0; i < Math.min(10, lines.length); i++) {
    const line = lines[i];
    if (line.includes('Supplier ID')) {
      const parts = parseCsvLine(line).map(stripQ);
      if (parts[1]) meta.supplierId = parts[1];
    } else if (line.includes('Supplier Registered Name')) {
      const parts = parseCsvLine(line).map(stripQ);
      if (parts[1]) meta.supplierName = parts[1];
    } else if (line.includes('Supplier Email ID')) {
      const parts = parseCsvLine(line).map(stripQ);
      if (parts[1]) meta.supplierEmail = parts[1];
    } else if (line.includes('Download Date')) {
      const parts = parseCsvLine(line).map(stripQ);
      if (parts[1]) meta.downloadTimestamp = parts[1];
    }
  }

  let headerIdx = -1;
  for (let i = 0; i < Math.min(25, lines.length); i++) {
    const lower = lines[i].toLowerCase();
    if (lower.includes('s no') && lower.includes('product name') && lower.includes('return reason')) {
      headerIdx = i;
      break;
    }
  }
  if (headerIdx === -1) return { rows: [], meta };

  const headers = parseCsvLine(lines[headerIdx]).map(h => stripQ(h).toLowerCase().trim());
  const ci = (name: string) => headers.findIndex(h => h.includes(name.toLowerCase()));

  const cols = {
    sNo: ci('s no'),
    productName: ci('product name'),
    sku: ci('sku'),
    variation: ci('variation'),
    category: ci('category'),
    qty: ci('qty'),
    orderNumber: ci('order number'),
    subOrderNumber: ci('suborder number'),
    dispatchDate: ci('dispatch date'),
    returnCreatedDate: ci('return created date'),
    deliveredDate: ci('delivered date'),
    typeOfReturn: ci('type of return'),
    subType: ci('sub type'),
    courierPartner: ci('courier partner'),
    awbNumber: ci('awb number'),
    trackingLink: ci('tracking link'),
    proofOfDelivery: ci('proof of delivery'),
    returnPriceType: ci('return price type'),
    returnReason: ci('return reason'),
    detailedReturnReason: ci('detailed return reason'),
    otpVerifiedAt: ci('otp verified'),
  };

  const rows: ReturnRow[] = [];
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line || line.trim() === '') continue;
    const cells = parseCsvLine(line).map(c => stripQ(c));
    if (cells.length < 5) continue;

    const get = (k: keyof typeof cols) => {
      const idx = cols[k];
      return idx >= 0 && idx < cells.length ? (cells[idx] || '').trim() : '';
    };

    const sNoStr = get('sNo');
    if (!sNoStr || isNaN(Number(sNoStr))) continue;

    const rr = get('returnReason');
    const dr = get('detailedReturnReason');
    const prodName = get('productName');
    const dispatch = pd(get('dispatchDate'));
    const retCreated = pd(get('returnCreatedDate'));
    const delivered = pd(get('deliveredDate'));

    const transitDays = dispatch && retCreated
      ? Math.max(0, Math.round((retCreated.getTime() - dispatch.getTime()) / 86400000))
      : 0;

    const reverseTransitDays = retCreated && delivered
      ? Math.max(0, Math.round((delivered.getTime() - retCreated.getTime()) / 86400000))
      : 0;

    rows.push({
      sNo: Number(sNoStr),
      productName: prodName,
      catalogName: extractCatalogName(prodName),
      sku: get('sku'),
      variation: get('variation') || 'Standard',
      category: get('category') || 'General',
      qty: Math.max(1, Number(get('qty')) || 1),
      orderNumber: get('orderNumber'),
      subOrderNumber: get('subOrderNumber'),
      dispatchDate: dispatch,
      returnCreatedDate: retCreated,
      deliveredDate: delivered,
      typeOfReturn: get('typeOfReturn') || 'Unknown',
      subType: get('subType'),
      courierPartner: get('courierPartner') || 'Other',
      awbNumber: get('awbNumber'),
      trackingLink: get('trackingLink'),
      proofOfDelivery: get('proofOfDelivery'),
      returnPriceType: get('returnPriceType'),
      returnReason: rr === 'NA' ? '' : rr,
      detailedReturnReason: dr === 'NA' ? '' : dr,
      otpVerifiedAt: get('otpVerifiedAt'),
      transitDays,
      reverseTransitDays,
    });
  }

  return { rows, meta };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function count<T extends string | number>(arr: T[]): Record<string, number> {
  const m: Record<string, number> = {};
  arr.forEach(v => { m[String(v)] = (m[String(v)] || 0) + 1; });
  return m;
}

function topN(rec: Record<string, number>, n: number) {
  return Object.entries(rec).sort((a, b) => b[1] - a[1]).slice(0, n);
}

function pct(a: number, b: number) {
  return b === 0 ? 0 : Math.round((a / b) * 100);
}

function shortReason(r: string) {
  if (!r) return 'RTO / Unreachable';
  if (r.includes('size / fit')) return 'Size / Fit Issue';
  if (r.includes('wrong product')) return 'Wrong Product Sent';
  if (r.includes('defective')) return 'Defective / Damaged';
  if (r.includes('quality')) return 'Fabric / Quality';
  if (r.includes("Don't need")) return 'Buyer Changed Mind';
  if (r.includes('price')) return 'Price Discrepancy';
  return r.length > 24 ? r.slice(0, 24) + '…' : r;
}

const REASON_COLORS: Record<string, string> = {
  'Have size / fit related issues': '#f97316',
  'Received wrong product (different color / size / product)': '#ef4444',
  'Received defective product (stains / damaged / torn)': '#8b5cf6',
  'Have other quality related issues': '#f59e0b',
  "Don't need the product anymore": '#64748b',
  '': '#94a3b8',
};

const COURIER_COLORS: Record<string, string> = {
  Valmo: '#f59e0b',
  Delhivery: '#0ea5e9',
  Shadowfax: '#6366f1',
  'Xpress Bees': '#f43f5e',
  PocketShip: '#10b981',
};

type TabId =
  | 'overview'
  | 'catalogs'
  | 'financial'
  | 'reasons'
  | 'products'
  | 'size'
  | 'courier'
  | 'timeline'
  | 'explorer'
  | 'action';

interface TabDef {
  id: TabId;
  label: string;
  icon: string;
  badge?: string;
  color: string;
}

const TABS: TabDef[] = [
  { id: 'overview',   label: 'Overview & Health',    icon: '📊', color: '#6366f1' },
  { id: 'catalogs',   label: 'Catalog Intelligence', icon: '🏷️', color: '#ec4899', badge: 'PRO' },
  { id: 'financial',  label: '₹ Loss & Recovery',    icon: '💸', color: '#ef4444', badge: 'HOT' },
  { id: 'reasons',    label: 'Return Reasons',       icon: '🔍', color: '#f97316' },
  { id: 'products',   label: 'Problem SKUs',         icon: '📦', color: '#06b6d4' },
  { id: 'size',       label: 'Size & Fit Analysis',  icon: '📐', color: '#10b981' },
  { id: 'courier',    label: 'Courier & Transit',    icon: '🚚', color: '#8b5cf6' },
  { id: 'timeline',   label: 'Timeline & Velocity',  icon: '📅', color: '#f59e0b' },
  { id: 'explorer',   label: 'Returns Explorer',     icon: '🔎', color: '#3b82f6', badge: 'CSV' },
  { id: 'action',     label: 'Action Plan',          icon: '🎯', color: '#10b981' },
];

// ─── Custom Chart Tooltip ────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CT = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 10,
      padding: '0.65rem 0.95rem',
      fontSize: '0.78rem',
      boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
      zIndex: 10,
    }}>
      <div style={{ fontWeight: 800, marginBottom: 4, color: 'var(--text-primary)' }}>{label}</div>
      {payload.map((p: { name: string; value: number; color: string }) => (
        <div key={p.name} style={{ color: p.color || 'var(--text-primary)', fontWeight: 700, display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
          <span>{p.name}:</span>
          <span>{p.value}</span>
        </div>
      ))}
    </div>
  );
};

// ─── Reusable UI Components ──────────────────────────────────────────────────
function Card({ title, children, badge, rightEl }: { title: string; children: React.ReactNode; badge?: string; rightEl?: React.ReactNode }) {
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 14,
      padding: '1.25rem',
      boxShadow: 'var(--glass-card-shadow)',
      minWidth: 0,
      width: '100%',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <h3 style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--text-primary)', margin: 0 }}>{title}</h3>
          {badge && (
            <span style={{ fontSize: '0.65rem', fontWeight: 800, background: 'rgba(239,68,68,0.12)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 6, padding: '0.12rem 0.5rem' }}>
              {badge}
            </span>
          )}
        </div>
        {rightEl}
      </div>
      {children}
    </div>
  );
}

function KPI({ icon, label, value, sub, color, alert }: { icon: string; label: string; value: string; sub: string; color: string; alert?: boolean }) {
  return (
    <div style={{
      background: alert ? 'rgba(239,68,68,0.06)' : 'var(--bg-card)',
      border: alert ? '1px solid rgba(239,68,68,0.3)' : '1px solid var(--border)',
      borderRadius: 14,
      padding: '1rem 1.15rem',
      boxShadow: 'var(--glass-card-shadow)',
      display: 'flex',
      flexDirection: 'column',
      gap: '0.25rem',
      minWidth: 0,
      position: 'relative',
      overflow: 'hidden',
    }}>
      {alert && (
        <span style={{ position: 'absolute', top: 8, right: 8, fontSize: '0.6rem', fontWeight: 800, padding: '0.1rem 0.35rem', borderRadius: 4, background: '#ef4444', color: '#fff' }}>
          LEAK
        </span>
      )}
      <div style={{ fontSize: '1.4rem' }}>{icon}</div>
      <div style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        {label}
      </div>
      <div style={{ fontSize: '1.5rem', fontWeight: 900, color, lineHeight: 1.2 }}>
        {value}
      </div>
      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
        {sub}
      </div>
    </div>
  );
}

function HBar({ label, value, max, color, sub }: { label: string; value: number; max: number; color: string; sub?: string }) {
  const w = max > 0 ? (value / max) * 100 : 0;
  return (
    <div style={{ marginBottom: '0.65rem', minWidth: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: '0.78rem', marginBottom: '0.25rem', gap: '0.5rem' }}>
        <span style={{ color: 'var(--text-primary)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{label}</span>
        <span style={{ color, fontWeight: 800, flexShrink: 0 }}>{value}</span>
      </div>
      {sub && <div style={{ fontSize: '0.66rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>└ {sub}</div>}
      <div style={{ height: 7, borderRadius: 4, background: 'var(--border)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${w}%`, background: color, borderRadius: 4, transition: 'width 0.5s ease' }} />
      </div>
    </div>
  );
}

// ─── Upload Drop Zone ─────────────────────────────────────────────────────────
function UploadZone({ onFile, onLoadDemo, loading }: { onFile: (f: File) => void; onLoadDemo: () => void; loading: boolean }) {
  const [drag, setDrag] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer.files[0];
    if (f) onFile(f);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1rem 0 2rem', width: '100%' }}>
      <label
        onDragOver={e => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={handleDrop}
        style={{
          width: '100%',
          maxWidth: 680,
          border: `2px dashed ${drag ? '#e11d48' : '#fda4af'}`,
          borderRadius: 20,
          padding: '3rem 2rem',
          textAlign: 'center',
          cursor: 'pointer',
          background: drag ? 'rgba(225,29,72,0.06)' : 'var(--bg-card)',
          transition: 'all 0.2s ease',
          boxShadow: drag ? '0 0 0 4px rgba(225,29,72,0.15)' : 'var(--glass-card-shadow)',
          display: 'block',
        }}
      >
        <input
          type="file"
          accept=".csv"
          style={{ display: 'none' }}
          onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f); }}
        />
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
            <div className="analyzer-loading-spinner" />
            <div style={{ color: '#e11d48', fontWeight: 800, fontSize: '1.15rem' }}>Analyzing Return Sheet...</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Calculating Catalogs, Size Fit Heatmaps, Reverse Penalties &amp; Courier Latency</div>
          </div>
        ) : (
          <>
            <div style={{ width: 68, height: 68, margin: '0 auto 1.25rem', borderRadius: 18, background: 'rgba(225,29,72,0.1)', display: 'grid', placeItems: 'center', fontSize: '2.2rem' }}>
              📦
            </div>
            <div style={{ fontWeight: 800, fontSize: '1.3rem', color: 'var(--text-primary)', marginBottom: '0.4rem' }}>
              Drop your Meesho Return Sheet CSV here
            </div>
            <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              or <span style={{ color: '#e11d48', fontWeight: 700, textDecoration: 'underline' }}>browse from your computer</span> (.csv file)
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.35rem 0.85rem', borderRadius: '999px', background: 'var(--border)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <span>💡</span> Supplier Panel → Returns &amp; RTOs → Download Return Reports (CSV)
            </div>
          </>
        )}
      </label>

      {/* Demo Data Button */}
      <div style={{ marginTop: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button
          onClick={onLoadDemo}
          disabled={loading}
          style={{
            padding: '0.65rem 1.4rem',
            borderRadius: 30,
            border: '1px solid rgba(225,29,72,0.4)',
            background: 'linear-gradient(135deg, rgba(225,29,72,0.12), rgba(249,115,22,0.12))',
            color: '#e11d48',
            fontWeight: 800,
            fontSize: '0.85rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            boxShadow: '0 4px 12px rgba(225,29,72,0.1)',
            transition: 'all 0.2s',
          }}
        >
          <span>⚡</span> Try with Demo Data (415 Real Meesho Returns)
        </button>
      </div>

      {/* Feature badges */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', justifyContent: 'center', marginTop: '1.75rem', maxWidth: 740 }}>
        {[
          '📊 Overview & Return Health',
          '🏷️ Catalog Sizing Leaks',
          '💸 ₹ Reverse Penalty Calculator',
          '📐 Size Heatmap (Too Tight vs Loose)',
          '🚚 Reverse Courier Transit Time',
          '🔎 Live Returns Table with POD links',
          '🎯 Automated Profit Recovery Plan',
        ].map(f => (
          <span key={f} style={{ fontSize: '0.75rem', fontWeight: 700, padding: '0.35rem 0.75rem', borderRadius: 20, background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
            {f}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── Filter Bar Component ────────────────────────────────────────────────────
interface FilterState {
  search: string;
  returnType: string;
  category: string;
  courier: string;
  variation: string;
  priceType: string;
  dateType: 'returnCreated' | 'delivered' | 'dispatch';
  dateFrom: string;
  dateTo: string;
}

function FilterToolbar({
  rows,
  filters,
  setFilters,
  totalCount,
  filteredCount,
}: {
  rows: ReturnRow[];
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  totalCount: number;
  filteredCount: number;
}) {
  const categories = useMemo(() => ['All', ...new Set(rows.map(r => r.category).filter(Boolean))].sort(), [rows]);
  const couriers = useMemo(() => ['All', ...new Set(rows.map(r => r.courierPartner).filter(Boolean))].sort(), [rows]);
  const variations = useMemo(() => ['All', ...new Set(rows.map(r => r.variation).filter(Boolean))].sort(), [rows]);

  // Compute min & max date bounds for the selected dateType from all available rows
  const dateRangeBounds = useMemo(() => {
    let minT = Infinity;
    let maxT = -Infinity;
    rows.forEach(r => {
      const d = filters.dateType === 'delivered'
        ? (r.deliveredDate || r.returnCreatedDate)
        : filters.dateType === 'dispatch'
        ? r.dispatchDate
        : (r.returnCreatedDate || r.deliveredDate);
      if (d) {
        const t = d.getTime();
        if (t < minT) minT = t;
        if (t > maxT) maxT = t;
      }
    });
    if (minT === Infinity || maxT === -Infinity) return { min: '', max: '' };
    return {
      min: formatYMD(new Date(minT)),
      max: formatYMD(new Date(maxT)),
    };
  }, [rows, filters.dateType]);

  const applyDatePreset = (days: number | 'all') => {
    if (days === 'all') {
      setFilters(f => ({ ...f, dateFrom: '', dateTo: '' }));
      return;
    }
    if (!dateRangeBounds.max) return;
    const maxDate = new Date(dateRangeBounds.max);
    const fromDate = new Date(maxDate);
    fromDate.setDate(fromDate.getDate() - (days - 1));
    setFilters(f => ({
      ...f,
      dateFrom: formatYMD(fromDate),
      dateTo: dateRangeBounds.max,
    }));
  };

  const hasActiveFilters =
    filters.search !== '' ||
    filters.returnType !== 'All' ||
    filters.category !== 'All' ||
    filters.courier !== 'All' ||
    filters.variation !== 'All' ||
    filters.priceType !== 'All' ||
    filters.dateFrom !== '' ||
    filters.dateTo !== '';

  const resetFilters = () => {
    setFilters({
      search: '',
      returnType: 'All',
      category: 'All',
      courier: 'All',
      variation: 'All',
      priceType: 'All',
      dateType: 'returnCreated',
      dateFrom: '',
      dateTo: '',
    });
  };

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 14,
      padding: '0.85rem 1rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '0.75rem',
      width: '100%',
    }}>
      {/* Top Bar: Title & Reset */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-primary)' }}>⚡ Active Filters</span>
          <span style={{
            fontSize: '0.72rem',
            fontWeight: 700,
            padding: '0.15rem 0.5rem',
            borderRadius: 6,
            background: hasActiveFilters ? 'rgba(239,68,68,0.12)' : 'var(--border)',
            color: hasActiveFilters ? '#ef4444' : 'var(--text-muted)',
          }}>
            Showing {filteredCount} of {totalCount} returns
          </span>
          {(filters.dateFrom || filters.dateTo) && (
            <span style={{
              fontSize: '0.7rem',
              fontWeight: 800,
              padding: '0.15rem 0.5rem',
              borderRadius: 6,
              background: 'rgba(99,102,241,0.12)',
              color: 'var(--accent-purple)',
            }}>
              📅 {filters.dateFrom || 'Start'} → {filters.dateTo || 'End'}
            </span>
          )}
        </div>
        {hasActiveFilters && (
          <button
            onClick={resetFilters}
            style={{
              padding: '0.2rem 0.6rem',
              borderRadius: 6,
              fontSize: '0.72rem',
              fontWeight: 700,
              background: 'transparent',
              border: '1px solid var(--border)',
              color: '#ef4444',
              cursor: 'pointer',
            }}
          >
            ✕ Reset All Filters
          </button>
        )}
      </div>

      {/* Date Filtration Panel */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        padding: '0.65rem 0.85rem',
        borderRadius: 10,
        background: 'var(--bg-secondary)',
        border: '1px solid var(--border)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--text-primary)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              📅 Date Field:
            </span>
            <select
              value={filters.dateType}
              onChange={e => setFilters(f => ({ ...f, dateType: e.target.value as FilterState['dateType'] }))}
              style={{
                padding: '0.3rem 0.55rem',
                borderRadius: 6,
                fontSize: '0.72rem',
                fontWeight: 700,
                border: '1px solid var(--border)',
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              <option value="returnCreated">Return Created Date</option>
              <option value="delivered">Return Delivered Date</option>
              <option value="dispatch">Order Dispatch Date</option>
            </select>
            {dateRangeBounds.min && dateRangeBounds.max && (
              <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                (Sheet: {dateRangeBounds.min} to {dateRangeBounds.max})
              </span>
            )}
          </div>

          {/* Quick Presets */}
          <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)' }}>Quick Presets:</span>
            {[
              { label: 'All Dates', value: 'all' as const },
              { label: 'Last 7 Days', value: 7 },
              { label: 'Last 14 Days', value: 14 },
              { label: 'Last 30 Days', value: 30 },
            ].map(p => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyDatePreset(p.value)}
                style={{
                  padding: '0.2rem 0.55rem',
                  borderRadius: 6,
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-card)',
                  color: 'var(--text-secondary)',
                }}
              >
                {p.label}
              </button>
            ))}
            {(filters.dateFrom || filters.dateTo) && (
              <button
                type="button"
                onClick={() => setFilters(f => ({ ...f, dateFrom: '', dateTo: '' }))}
                style={{
                  padding: '0.2rem 0.55rem',
                  borderRadius: 6,
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: '1px solid rgba(239,68,68,0.3)',
                  background: 'rgba(239,68,68,0.08)',
                  color: '#ef4444',
                }}
              >
                ✕ Clear Dates
              </button>
            )}
          </div>
        </div>

        {/* Date From & Date To Inputs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flex: '1 1 200px' }}>
            <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
              Date From:
            </label>
            <input
              type="date"
              value={filters.dateFrom}
              min={dateRangeBounds.min}
              max={filters.dateTo || dateRangeBounds.max}
              onChange={e => setFilters(f => ({ ...f, dateFrom: e.target.value }))}
              style={{
                flex: 1,
                padding: '0.35rem 0.6rem',
                borderRadius: 6,
                fontSize: '0.75rem',
                border: '1px solid var(--border)',
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flex: '1 1 200px' }}>
            <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
              Date To:
            </label>
            <input
              type="date"
              value={filters.dateTo}
              min={filters.dateFrom || dateRangeBounds.min}
              max={dateRangeBounds.max}
              onChange={e => setFilters(f => ({ ...f, dateTo: e.target.value }))}
              style={{
                flex: 1,
                padding: '0.35rem 0.6rem',
                borderRadius: 6,
                fontSize: '0.75rem',
                border: '1px solid var(--border)',
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                outline: 'none',
              }}
            />
          </div>
        </div>
      </div>

      {/* Attribute Filters Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.5rem' }}>
        {/* Search */}
        <input
          type="text"
          placeholder="🔍 Search SKU, Product, AWB..."
          value={filters.search}
          onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
          style={{
            padding: '0.4rem 0.65rem',
            borderRadius: 8,
            fontSize: '0.75rem',
            border: '1px solid var(--border)',
            background: 'var(--bg-secondary)',
            color: 'var(--text-primary)',
            outline: 'none',
          }}
        />

        {/* Return Type */}
        <select
          value={filters.returnType}
          onChange={e => setFilters(f => ({ ...f, returnType: e.target.value }))}
          style={{
            padding: '0.4rem 0.65rem',
            borderRadius: 8,
            fontSize: '0.75rem',
            border: '1px solid var(--border)',
            background: 'var(--bg-secondary)',
            color: 'var(--text-primary)',
            outline: 'none',
          }}
        >
          <option value="All">All Return Types</option>
          <option value="Customer Return">Customer Returns Only</option>
          <option value="Courier Return (RTO)">Courier RTOs Only</option>
        </select>

        {/* Courier */}
        <select
          value={filters.courier}
          onChange={e => setFilters(f => ({ ...f, courier: e.target.value }))}
          style={{
            padding: '0.4rem 0.65rem',
            borderRadius: 8,
            fontSize: '0.75rem',
            border: '1px solid var(--border)',
            background: 'var(--bg-secondary)',
            color: 'var(--text-primary)',
            outline: 'none',
          }}
        >
          <option value="All">All Couriers</option>
          {couriers.filter(c => c !== 'All').map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        {/* Size / Variation */}
        <select
          value={filters.variation}
          onChange={e => setFilters(f => ({ ...f, variation: e.target.value }))}
          style={{
            padding: '0.4rem 0.65rem',
            borderRadius: 8,
            fontSize: '0.75rem',
            border: '1px solid var(--border)',
            background: 'var(--bg-secondary)',
            color: 'var(--text-primary)',
            outline: 'none',
          }}
        >
          <option value="All">All Sizes</option>
          {variations.filter(v => v !== 'All').map(v => (
            <option key={v} value={v}>Size: {v}</option>
          ))}
        </select>

        {/* Category */}
        <select
          value={filters.category}
          onChange={e => setFilters(f => ({ ...f, category: e.target.value }))}
          style={{
            padding: '0.4rem 0.65rem',
            borderRadius: 8,
            fontSize: '0.75rem',
            border: '1px solid var(--border)',
            background: 'var(--bg-secondary)',
            color: 'var(--text-primary)',
            outline: 'none',
          }}
        >
          <option value="All">All Categories</option>
          {categories.filter(c => c !== 'All').map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

// ─── TAB 1: Overview Tab ──────────────────────────────────────────────────────
function OverviewTab({ rows }: { rows: ReturnRow[] }) {
  const total = rows.length;
  const customerReturns = rows.filter(r => r.typeOfReturn === 'Customer Return').length;
  const rto = rows.filter(r => r.typeOfReturn === 'Courier Return (RTO)').length;
  const firstRet = rows.filter(r => r.subType === 'FIRST_RET').length;
  const secondRet = rows.filter(r => r.subType === 'SECOND_RET').length;
  const exchangeRto = rows.filter(r => r.subType === 'EXCHANGE_RTO').length;
  const wrongDefective = rows.filter(r => r.returnPriceType === 'Wrong/Defective Return Price').length;
  const meeshoPrice = rows.filter(r => r.returnPriceType === 'Meesho Price').length;

  const avgReverseTransit = useMemo(() => {
    const list = rows.filter(r => r.reverseTransitDays > 0).map(r => r.reverseTransitDays);
    return list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : 0;
  }, [rows]);

  // Estimated reverse shipping loss (₹175 reverse fee for CR + ₹45 handling/flyer for RTO)
  const estLoss = customerReturns * 175 + rto * 45;

  const pieData = [
    { name: 'Customer Return', value: customerReturns, color: '#ef4444', pct: pct(customerReturns, total) },
    { name: 'Courier RTO', value: rto, color: '#f59e0b', pct: pct(rto, total) },
  ];

  const returnPricePie = [
    { name: 'Meesho Price', value: meeshoPrice, color: '#10b981' },
    { name: 'Wrong/Defective', value: wrongDefective, color: '#ef4444' },
    { name: 'RTO / NA', value: Math.max(0, total - meeshoPrice - wrongDefective), color: '#94a3b8' },
  ];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const PieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, pct: p }: any) => {
    if (p < 5) return null;
    const r = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + r * Math.cos(-midAngle * Math.PI / 180);
    const y = cy + r * Math.sin(-midAngle * Math.PI / 180);
    return <text x={x} y={y} fill="#fff" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={700}>{p}%</text>;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

      {/* Main KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
        <KPI icon="📦" label="Total Returns" value={String(total)} sub="analyzed in period" color="var(--text-primary)" />
        <KPI icon="🔄" label="Customer Returns" value={String(customerReturns)} sub={`${pct(customerReturns, total)}% of total`} color="#ef4444" alert />
        <KPI icon="🚚" label="Courier RTO" value={String(rto)} sub={`${pct(rto, total)}% rejected at door`} color="#f59e0b" />
        <KPI icon="💸" label="Est. ₹ Hemorrhage" value={`₹${estLoss.toLocaleString()}`} sub="reverse penalty & packing" color="#ef4444" alert />
        <KPI icon="⏱️" label="Reverse Transit" value={`${avgReverseTransit} days`} sub="return to doorstep" color="#8b5cf6" />
        <KPI icon="⚠️" label="Defective Flagged" value={String(wrongDefective)} sub="wrong/defective price" color="#f43f5e" />
      </div>

      {/* Charts Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
        <Card title="Return Type Distribution">
          <ResponsiveContainer width="100%" height={210}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" labelLine={false} label={PieLabel}>
                {pieData.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Pie>
              <Tooltip formatter={(v, n) => [v, n]} />
              <Legend iconSize={10} wrapperStyle={{ fontSize: '0.75rem' }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Return Price Type">
          <ResponsiveContainer width="100%" height={210}>
            <PieChart>
              <Pie data={returnPricePie} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" labelLine={false} label={PieLabel}>
                {returnPricePie.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Pie>
              <Tooltip />
              <Legend iconSize={10} wrapperStyle={{ fontSize: '0.75rem' }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Return Subtypes">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.25rem' }}>
            {[
              { label: 'First Customer Return (FIRST_RET)', value: firstRet, color: '#ef4444' },
              { label: 'Second Return (SECOND_RET)', value: secondRet, color: '#f97316' },
              { label: 'Forward RTO (Courier Undelivered)', value: Math.max(0, rto - exchangeRto), color: '#f59e0b' },
              { label: 'Exchange RTO', value: exchangeRto, color: '#8b5cf6' },
            ].map(b => (
              <HBar key={b.label} label={b.label} value={b.value} max={total} color={b.color} />
            ))}
          </div>
        </Card>
      </div>

      {/* Categories Breakdown */}
      <Card title="Returns by Product Category">
        {(() => {
          const cats = count(rows.map(r => r.category || 'General'));
          const entries = topN(cats, 10);
          const mx = entries[0]?.[1] ?? 1;
          return (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.5rem' }}>
              {entries.map(([cat, cnt]) => (
                <HBar key={cat} label={cat} value={cnt} max={mx} color="#6366f1" sub={`${pct(cnt, total)}% of all returns`} />
              ))}
            </div>
          );
        })()}
      </Card>
    </div>
  );
}

// ─── TAB 2: Catalog Intelligence Tab ─────────────────────────────────────────
function CatalogTab({ rows }: { rows: ReturnRow[] }) {
  const [expandedCat, setExpandedCat] = useState<string | null>(null);

  // Group by catalog
  const catalogMap = useMemo(() => {
    const map: Record<string, {
      name: string;
      total: number;
      cr: number;
      rto: number;
      skus: Set<string>;
      sizes: Record<string, number>;
      reasons: Record<string, number>;
      defective: number;
    }> = {};

    rows.forEach(r => {
      const cat = r.catalogName;
      if (!map[cat]) {
        map[cat] = {
          name: cat,
          total: 0,
          cr: 0,
          rto: 0,
          skus: new Set(),
          sizes: {},
          reasons: {},
          defective: 0,
        };
      }
      map[cat].total++;
      if (r.typeOfReturn === 'Customer Return') map[cat].cr++;
      else map[cat].rto++;

      map[cat].skus.add(r.sku);
      map[cat].sizes[r.variation] = (map[cat].sizes[r.variation] || 0) + 1;
      const res = r.returnReason || 'RTO';
      map[cat].reasons[res] = (map[cat].reasons[res] || 0) + 1;
      if (r.returnPriceType.includes('Wrong/Defective')) map[cat].defective++;
    });

    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [rows]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{
        padding: '0.85rem 1.15rem',
        borderRadius: 12,
        background: 'rgba(236,72,153,0.08)',
        border: '1px solid rgba(236,72,153,0.25)',
        fontSize: '0.82rem',
        color: 'var(--text-secondary)',
        lineHeight: 1.5,
      }}>
        💡 <strong>Meesho Catalog Analysis</strong> aggregates individual SKUs into parent catalog listings.
        This reveals whether an entire product design, fabric, or sizing pattern is flawed across multiple SKUs.
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        {catalogMap.map(c => {
          const isExp = expandedCat === c.name;
          const topSize = topN(c.sizes, 1)[0];
          const topReason = topN(c.reasons, 1)[0];
          const estLoss = c.cr * 175 + c.rto * 45;

          // Action verdict
          const crRate = pct(c.cr, c.total);
          let verdict = { text: '✅ Balanced', color: '#10b981', bg: 'rgba(16,185,129,0.1)' };
          if (c.total >= 30 && crRate > 70) {
            verdict = { text: '🚨 Severe Sizing/Quality Leak', color: '#ef4444', bg: 'rgba(239,68,68,0.1)' };
          } else if (c.rto > 20) {
            verdict = { text: '⚠️ High Doorstep RTO', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' };
          }

          return (
            <div
              key={c.name}
              style={{
                borderRadius: 14,
                border: '1px solid var(--border)',
                background: 'var(--bg-card)',
                boxShadow: 'var(--glass-card-shadow)',
                overflow: 'hidden',
              }}
            >
              <div
                onClick={() => setExpandedCat(isExp ? null : c.name)}
                style={{
                  padding: '1.1rem 1.25rem',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ flex: '1 1 320px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.65rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: 4, background: verdict.bg, color: verdict.color }}>
                      {verdict.text}
                    </span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {c.skus.size} SKU{c.skus.size > 1 ? 's' : ''} in catalog
                    </span>
                  </div>
                  <h4 style={{ fontWeight: 800, fontSize: '0.98rem', color: 'var(--text-primary)', margin: 0, lineHeight: 1.35 }}>
                    {c.name}
                  </h4>
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', flexWrap: 'wrap', fontSize: '0.75rem' }}>
                    <span>Total: <strong style={{ color: 'var(--text-primary)' }}>{c.total} returns</strong></span>
                    <span style={{ color: '#ef4444' }}>Customer Returns: <strong>{c.cr}</strong> ({pct(c.cr, c.total)}%)</span>
                    <span style={{ color: '#f59e0b' }}>Courier RTO: <strong>{c.rto}</strong> ({pct(c.rto, c.total)}%)</span>
                    {topSize && (
                      <span style={{ color: '#ec4899', fontWeight: 700 }}>
                        Worst Size: <strong>{topSize[0]}</strong> ({topSize[1]} ret)
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.3rem' }}>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 700 }}>ESTIMATED LOSS</div>
                  <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#ef4444' }}>
                    ₹{estLoss.toLocaleString()}
                  </div>
                  <span style={{ fontSize: '0.72rem', color: 'var(--accent-purple)', fontWeight: 700 }}>
                    {isExp ? '▲ Hide breakdown' : '▼ View SKUs & Reasons'}
                  </span>
                </div>
              </div>

              {isExp && (
                <div style={{ padding: '1rem 1.25rem', borderTop: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>
                        Size Breakdown in this Catalog
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                        {topN(c.sizes, 6).map(([sz, countVal]) => (
                          <HBar key={sz} label={`Size ${sz}`} value={countVal} max={c.total} color="#ec4899" sub={`${pct(countVal, c.total)}% of catalog returns`} />
                        ))}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>
                        Top Reasons for this Catalog
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                        {topN(c.reasons, 5).map(([res, countVal]) => (
                          <HBar key={res} label={shortReason(res)} value={countVal} max={c.total} color="#f97316" sub={`${pct(countVal, c.total)}% of returns`} />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: '1rem', padding: '0.75rem', borderRadius: 8, background: 'var(--bg-card)', border: '1px solid var(--border)', fontSize: '0.76rem' }}>
                    <strong>🎯 Prescribed Catalog Fix:</strong>{' '}
                    {topReason && topReason[0].includes('size') ? (
                      <span>
                        Size <strong>{topSize?.[0]}</strong> is responsible for the majority of complaints. Update the measurement chart in your listing. If customers complain it&apos;s tight, add 1-2 inches or note &quot;Slim fit, order one size larger&quot;.
                      </span>
                    ) : (
                      <span>
                        Doorstep RTO rate is high. Check courier assignments and consider triggering automated WhatsApp confirmations upon dispatch.
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── TAB 3: Financial Loss & ROI Recovery Tab ─────────────────────────────────
function FinancialTab({ rows }: { rows: ReturnRow[] }) {
  const [reverseFee, setReverseFee] = useState<number>(175);
  const [rtoPackagingCost, setRtoPackagingCost] = useState<number>(45);
  const [damagedScrapCost, setDamagedScrapCost] = useState<number>(220);

  const crCount = rows.filter(r => r.typeOfReturn === 'Customer Return').length;
  const rtoCount = rows.filter(r => r.typeOfReturn === 'Courier Return (RTO)').length;
  const defectiveCount = rows.filter(r => r.returnPriceType.includes('Wrong/Defective')).length;

  const totalReverseLoss = crCount * reverseFee;
  const totalRtoLoss = rtoCount * rtoPackagingCost;
  const totalDefectiveLoss = defectiveCount * damagedScrapCost;
  const grandTotalLoss = totalReverseLoss + totalRtoLoss + totalDefectiveLoss;

  // SKU loss ranking
  const skuLosses = useMemo(() => {
    const map: Record<string, { sku: string; name: string; loss: number; cr: number; rto: number }> = {};
    rows.forEach(r => {
      if (!map[r.sku]) {
        map[r.sku] = { sku: r.sku, name: r.productName, loss: 0, cr: 0, rto: 0 };
      }
      if (r.typeOfReturn === 'Customer Return') {
        map[r.sku].cr++;
        map[r.sku].loss += reverseFee;
      } else {
        map[r.sku].rto++;
        map[r.sku].loss += rtoPackagingCost;
      }
    });
    return Object.values(map).sort((a, b) => b.loss - a.loss).slice(0, 5);
  }, [rows, reverseFee, rtoPackagingCost]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Assumptions Customizer */}
      <Card title="⚙️ Reverse Cost Assumptions (Adjust for your business)">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', fontSize: '0.8rem' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
              Customer Return Reverse Shipping Fee (₹)
            </label>
            <input
              type="number"
              value={reverseFee}
              onChange={e => setReverseFee(Math.max(0, Number(e.target.value)))}
              style={{ width: '100%', padding: '0.45rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontWeight: 800 }}
            />
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Meesho typically charges ₹140–₹210 based on weight slab</span>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
              RTO Packaging &amp; Forward Handling Loss (₹)
            </label>
            <input
              type="number"
              value={rtoPackagingCost}
              onChange={e => setRtoPackagingCost(Math.max(0, Number(e.target.value)))}
              style={{ width: '100%', padding: '0.45rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontWeight: 800 }}
            />
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Wasted polybag flyer, barcode label, tape, labor</span>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
              Defective / Damaged Item Write-off (₹)
            </label>
            <input
              type="number"
              value={damagedScrapCost}
              onChange={e => setDamagedScrapCost(Math.max(0, Number(e.target.value)))}
              style={{ width: '100%', padding: '0.45rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontWeight: 800 }}
            />
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Torn, stained, or unsellable stock manufacturing COGS</span>
          </div>
        </div>
      </Card>

      {/* Main Financial Loss KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
        <KPI icon="💸" label="Total Profit Drained" value={`₹${grandTotalLoss.toLocaleString()}`} sub="across this return batch" color="#ef4444" alert />
        <KPI icon="🔄" label="Reverse Shipping Penalties" value={`₹${totalReverseLoss.toLocaleString()}`} sub={`${crCount} Customer Returns`} color="#ef4444" />
        <KPI icon="📦" label="Wasted Packing on RTO" value={`₹${totalRtoLoss.toLocaleString()}`} sub={`${rtoCount} Doorstep Rejections`} color="#f59e0b" />
        <KPI icon="🗑️" label="Defective Product Loss" value={`₹${totalDefectiveLoss.toLocaleString()}`} sub={`${defectiveCount} Damaged/Wrong items`} color="#8b5cf6" />
      </div>

      {/* Top 5 Money Bleeding SKUs */}
      <Card title="🔥 Top 5 Money-Bleeding SKUs (Highest Financial Hemorrhage)">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {skuLosses.map((p, idx) => (
            <div
              key={p.sku}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.75rem 1rem',
                borderRadius: 10,
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border)',
                gap: '0.75rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: '1 1 240px' }}>
                <span style={{ fontSize: '1rem', fontWeight: 900, color: '#ef4444', width: 24 }}>#{idx + 1}</span>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{p.sku}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 360 }}>{p.name}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                    {p.cr} CRs (₹{(p.cr * reverseFee).toLocaleString()}) · {p.rto} RTOs (₹{(p.rto * rtoPackagingCost).toLocaleString()})
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#ef4444' }}>
                  -₹{p.loss.toLocaleString()}
                </div>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>lost in reverse freight</div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Profit Recovery Simulator */}
      <Card title="🚀 Profit Recovery Simulation (What if you take action?)">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
          {[
            {
              target: 'Reduce Returns by 10%',
              savings: Math.round(grandTotalLoss * 0.1),
              method: 'Add detailed size chart with cm & model measurements',
              color: '#06b6d4',
            },
            {
              target: 'Reduce Returns by 25%',
              savings: Math.round(grandTotalLoss * 0.25),
              method: 'Fix top sizing defects & verify addresses with WhatsApp',
              color: '#10b981',
            },
            {
              target: 'Cut Reverse Losses by 40%',
              savings: Math.round(grandTotalLoss * 0.4),
              method: 'Pause worst 2 SKUs & implement barcode pack-verification',
              color: '#6366f1',
            },
          ].map(sim => (
            <div
              key={sim.target}
              style={{
                borderRadius: 12,
                border: `1px solid ${sim.color}44`,
                background: `${sim.color}0a`,
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem',
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: sim.color }}>{sim.target}</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 900, color: sim.color }}>
                +₹{sim.savings.toLocaleString()}
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>recovered pure profit per similar period</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '0.35rem', lineHeight: 1.4 }}>
                💡 {sim.method}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ─── TAB 4: Reasons Tab ───────────────────────────────────────────────────────
function ReasonsTab({ rows }: { rows: ReturnRow[] }) {
  const custRows = rows.filter(r => r.typeOfReturn === 'Customer Return');
  const total = custRows.length;

  const mainReasons = count(custRows.map(r => r.returnReason || 'No Reason Specified'));
  const detailedReasons = count(custRows.map(r => r.detailedReturnReason || 'Not specified'));

  const mainEntries = topN(mainReasons, 10);
  const detailedEntries = topN(detailedReasons, 15);

  const barData = mainEntries.map(([reason, cnt]) => ({
    name: shortReason(reason),
    count: cnt,
    pct: pct(cnt, total),
    color: REASON_COLORS[reason] || '#6b7280',
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ padding: '0.65rem 1rem', borderRadius: 10, background: 'rgba(249,115,22,0.08)', border: '1px solid rgba(249,115,22,0.25)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
        📊 Analyzing <strong style={{ color: '#f97316' }}>{total} Customer Returns</strong> with buyer-reported reasons. Doorstep RTO rejections are excluded from this tab.
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
        <Card title="Primary Return Reasons">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={barData} layout="vertical" margin={{ left: 0, right: 30 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
              <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" width={110} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip content={<CT />} />
              <Bar dataKey="count" name="Returns" radius={[0, 5, 5, 0]} maxBarSize={18}>
                {barData.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Return Reason Percentages">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {mainEntries.map(([reason, cnt]) => {
              const p = pct(cnt, total);
              const color = REASON_COLORS[reason] || '#6b7280';
              return (
                <div key={reason}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', marginBottom: '0.2rem' }}>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600, maxWidth: '75%' }}>{reason || 'Not specified'}</span>
                    <span style={{ color, fontWeight: 800 }}>{p}%</span>
                  </div>
                  <div style={{ height: 6, borderRadius: 4, background: 'var(--border)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${p}%`, background: color, borderRadius: 4 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <Card title="Detailed Buyer Feedback (Exact Feedback from Meesho)">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.5rem' }}>
          {detailedEntries.map(([detail, cnt]) => {
            const p = pct(cnt, total);
            return (
              <div key={detail} style={{ padding: '0.6rem 0.85rem', borderRadius: 10, background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.3rem', lineHeight: 1.3 }}>
                  {detail || 'Not specified'}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <div style={{ flex: 1, height: 5, borderRadius: 4, background: 'var(--border)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${p}%`, background: '#f97316', borderRadius: 4 }} />
                  </div>
                  <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#f97316', flexShrink: 0 }}>
                    {cnt} ({p}%)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

// ─── TAB 5: Problem Products Tab ─────────────────────────────────────────────
function ProductsTab({ rows }: { rows: ReturnRow[] }) {
  const [sortBy, setSortBy] = useState<'total' | 'cr' | 'rto'>('total');

  const skuMap: Record<string, { sku: string; name: string; category: string; total: number; cr: number; rto: number; reasons: Record<string, number> }> = {};
  rows.forEach(r => {
    if (!skuMap[r.sku]) {
      skuMap[r.sku] = { sku: r.sku, name: r.productName, category: r.category, total: 0, cr: 0, rto: 0, reasons: {} };
    }
    skuMap[r.sku].total++;
    if (r.typeOfReturn === 'Customer Return') skuMap[r.sku].cr++;
    else skuMap[r.sku].rto++;
    const reason = r.returnReason || 'RTO';
    skuMap[r.sku].reasons[reason] = (skuMap[r.sku].reasons[reason] || 0) + 1;
  });

  const products = Object.values(skuMap)
    .sort((a, b) => sortBy === 'total' ? b.total - a.total : sortBy === 'cr' ? b.cr - a.cr : b.rto - a.rto);
  const maxTotal = products[0]?.total ?? 1;

  const severity = (p: typeof products[0]) => {
    const crPct = pct(p.cr, p.total);
    if (crPct >= 40 || p.total >= 20) return { label: '🚨 CRITICAL', color: '#ef4444', bg: 'rgba(239,68,68,0.06)' };
    if (crPct >= 25 || p.total >= 10) return { label: '⚠️ HIGH', color: '#f97316', bg: 'rgba(249,115,22,0.06)' };
    if (crPct >= 15 || p.total >= 5) return { label: '🟡 MEDIUM', color: '#f59e0b', bg: 'rgba(245,158,11,0.06)' };
    return { label: '✅ LOW', color: '#10b981', bg: 'rgba(16,185,129,0.06)' };
  };

  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>Sort Products by:</span>
        {[
          ['total', 'Total Returns'],
          ['cr', 'Customer Returns (High Reverse Penalty)'],
          ['rto', 'Doorstep RTOs'],
        ].map(([k, l]) => (
          <button
            key={k}
            onClick={() => setSortBy(k as typeof sortBy)}
            style={{
              padding: '0.25rem 0.75rem',
              borderRadius: 20,
              fontSize: '0.72rem',
              fontWeight: 700,
              cursor: 'pointer',
              border: `1px solid ${sortBy === k ? '#06b6d4' : 'var(--border)'}`,
              background: sortBy === k ? 'rgba(6,182,212,0.12)' : 'transparent',
              color: sortBy === k ? '#06b6d4' : 'var(--text-muted)',
              transition: 'all 0.15s',
            }}
          >
            {l}
          </button>
        ))}
      </div>

      <Card title="Top Problem SKUs (Stacked Customer Return vs RTO)">
        <ResponsiveContainer width="100%" height={230}>
          <BarChart data={products.slice(0, 8).map(p => ({ name: p.sku, cr: p.cr, rto: p.rto }))} margin={{ left: 0, right: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
            <Tooltip content={<CT />} />
            <Legend iconSize={10} wrapperStyle={{ fontSize: '0.72rem' }} />
            <Bar dataKey="cr" name="Customer Return" stackId="a" fill="#ef4444" maxBarSize={28} />
            <Bar dataKey="rto" name="Courier RTO" stackId="a" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {products.map(p => {
        const sev = severity(p);
        const topReason = topN(p.reasons, 1)[0];
        const isExp = expanded === p.sku;
        return (
          <div
            key={p.sku}
            onClick={() => setExpanded(isExp ? null : p.sku)}
            style={{
              borderRadius: 12,
              border: `1px solid ${sev.color}44`,
              background: sev.bg,
              cursor: 'pointer',
              overflow: 'hidden',
              transition: 'box-shadow 0.2s',
              width: '100%',
            }}
          >
            <div style={{ padding: '0.9rem 1.1rem' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 280px', minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                    <span style={{ fontSize: '0.62rem', fontWeight: 800, padding: '0.12rem 0.45rem', borderRadius: 4, background: sev.color, color: '#fff' }}>{sev.label}</span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'monospace', fontWeight: 700 }}>{p.sku}</span>
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 4, padding: '0.08rem 0.4rem' }}>{p.category}</span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--text-primary)', marginBottom: '0.35rem', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', lineHeight: 1.35 }}>
                    {p.name}
                  </div>
                  <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', fontSize: '0.75rem', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Total: <strong style={{ color: 'var(--text-primary)' }}>{p.total}</strong></span>
                    <span style={{ color: '#ef4444' }}>CR: <strong>{p.cr}</strong> ({pct(p.cr, p.total)}%)</span>
                    <span style={{ color: '#f59e0b' }}>RTO: <strong>{p.rto}</strong> ({pct(p.rto, p.total)}%)</span>
                    {topReason && <span style={{ color: 'var(--text-secondary)' }}>Top: <em>{shortReason(topReason[0])}</em></span>}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem', flexShrink: 0, minWidth: 120 }}>
                  <div style={{ width: 130 }}>
                    <HBar label="" value={p.total} max={maxTotal} color={sev.color} />
                  </div>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>{isExp ? '▲ Less details' : '▼ View return reasons'}</span>
                </div>
              </div>
            </div>

            {isExp && (
              <div style={{ padding: '0 1.1rem 1rem', borderTop: `1px solid ${sev.color}33` }}>
                <div style={{ paddingTop: '0.85rem' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                    Return Reasons Breakdown for {p.sku}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    {topN(p.reasons, 5).map(([reason, cnt]) => (
                      <HBar key={reason} label={reason || 'RTO/Unspecified'} value={cnt} max={p.total} color={REASON_COLORS[reason] || '#94a3b8'} />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── TAB 6: Size & Fit Analysis Tab ──────────────────────────────────────────
function SizeTab({ rows }: { rows: ReturnRow[] }) {
  const custRows = rows.filter(r => r.typeOfReturn === 'Customer Return');

  const sizeCount = count(rows.map(r => r.variation || 'Unknown'));
  const sizeCustCount = count(custRows.map(r => r.variation || 'Unknown'));
  const sizeRtoCount = count(rows.filter(r => r.typeOfReturn !== 'Customer Return').map(r => r.variation || 'Unknown'));

  const sizes = Object.keys(sizeCount).sort((a, b) => {
    const order = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '26', '28', '30', '32', '34', '36', '38', '40', 'Free Size'];
    const ai = order.indexOf(a), bi = order.indexOf(b);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return a.localeCompare(b);
  });

  const barData = sizes.map(s => ({
    name: s,
    'Customer Return': sizeCustCount[s] || 0,
    'Courier RTO': sizeRtoCount[s] || 0,
    total: sizeCount[s],
  }));

  // Size × reason heatmap
  const sizeReasonMap: Record<string, Record<string, number>> = {};
  custRows.forEach(r => {
    const s = r.variation || 'Unknown';
    const reason = shortReason(r.returnReason || '');
    if (!sizeReasonMap[s]) sizeReasonMap[s] = {};
    sizeReasonMap[s][reason] = (sizeReasonMap[s][reason] || 0) + 1;
  });
  const allReasonLabels = [...new Set(custRows.map(r => shortReason(r.returnReason || '')))].slice(0, 5);

  // Fit diagnosis: Too Tight vs Too Loose
  const tooTight = custRows.filter(r => r.detailedReturnReason?.toLowerCase().includes('too tight')).length;
  const tooLoose = custRows.filter(r => r.detailedReturnReason?.toLowerCase().includes('too loose')).length;
  const notLikeFit = custRows.filter(r => r.detailedReturnReason?.toLowerCase().includes('not like the fit')).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Fit Diagnosis Card */}
      <Card title="🎯 Fit Diagnosis: Tightness vs Looseness Ratio">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
          <div style={{ padding: '0.85rem', borderRadius: 10, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#ef4444' }}>SIZE TOO TIGHT</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#ef4444' }}>{tooTight} complaints</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Buyers couldn&apos;t fit into garment</div>
          </div>

          <div style={{ padding: '0.85rem', borderRadius: 10, background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.25)' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#3b82f6' }}>SIZE TOO LOOSE</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#3b82f6' }}>{tooLoose} complaints</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Garment was baggier than expected</div>
          </div>

          <div style={{ padding: '0.85rem', borderRadius: 10, background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#f59e0b' }}>DID NOT LIKE THE FIT</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#f59e0b' }}>{notLikeFit} complaints</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Cut/styling shape mismatch</div>
          </div>
        </div>

        {tooTight > tooLoose * 2 && (
          <div style={{ marginTop: '0.75rem', padding: '0.65rem 0.85rem', borderRadius: 8, background: 'rgba(239,68,68,0.1)', color: '#ef4444', fontSize: '0.78rem', fontWeight: 700 }}>
            🚨 Sizing Diagnosis Alert: &quot;Too Tight&quot; complaints outnumber &quot;Too Loose&quot; by {tooLoose > 0 ? (tooTight / tooLoose).toFixed(1) : tooTight}x! Your manufacturing pattern runs smaller than standard Indian sizes. Increase waist/hip allowance by 1.5–2 inches across your catalog.
          </div>
        )}
      </Card>

      {/* Sizing Chart */}
      <Card title="Returns by Size / Variation">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={barData} margin={{ left: 0, right: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
            <Tooltip content={<CT />} />
            <Legend iconSize={10} wrapperStyle={{ fontSize: '0.72rem' }} />
            <Bar dataKey="Customer Return" stackId="a" fill="#ef4444" maxBarSize={32} />
            <Bar dataKey="Courier RTO" stackId="a" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={32} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Size cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.65rem' }}>
        {sizes.map(s => {
          const tot = sizeCount[s];
          const cr = sizeCustCount[s] || 0;
          const maxV = Math.max(...Object.values(sizeCount)) || 1;
          const intensity = tot / maxV;
          const bgColor = intensity > 0.7 ? 'rgba(239,68,68,0.12)' : intensity > 0.4 ? 'rgba(245,158,11,0.10)' : 'rgba(16,185,129,0.08)';
          const textColor = intensity > 0.7 ? '#ef4444' : intensity > 0.4 ? '#f59e0b' : '#10b981';
          return (
            <div key={s} style={{ borderRadius: 12, border: `2px solid ${textColor}44`, background: bgColor, padding: '0.85rem 0.75rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 900, color: textColor }}>{s}</div>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.2rem', fontWeight: 700 }}>SIZE</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.4rem' }}>{tot}</div>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>total returns</div>
              <div style={{ fontSize: '0.75rem', color: '#ef4444', fontWeight: 700, marginTop: '0.2rem' }}>{cr} CR</div>
            </div>
          );
        })}
      </div>

      {/* Size × Reason heatmap */}
      {allReasonLabels.length > 0 && (
        <Card title="Size vs. Return Reason Heatmap Matrix">
          <div style={{ overflowX: 'auto', width: '100%', borderRadius: 10, border: '1px solid var(--border)' }}>
            <table style={{ width: '100%', minWidth: 540, borderCollapse: 'collapse', fontSize: '0.76rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-card)', borderBottom: '2px solid var(--border)' }}>
                  <th style={{ padding: '0.6rem 0.85rem', textAlign: 'left', color: 'var(--text-muted)', fontWeight: 800, fontSize: '0.72rem' }}>Size</th>
                  {allReasonLabels.map(r => (
                    <th key={r} style={{ padding: '0.6rem 0.75rem', textAlign: 'center', color: 'var(--text-muted)', fontWeight: 800, fontSize: '0.72rem', minWidth: 90 }}>{r}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sizes.map((s, idx) => (
                  <tr key={s} style={{ borderBottom: idx === sizes.length - 1 ? 'none' : '1px solid var(--border)' }}>
                    <td style={{ padding: '0.55rem 0.85rem', fontWeight: 800, color: 'var(--text-primary)', borderRight: '1px solid var(--border)', background: 'var(--bg-card)' }}>{s}</td>
                    {allReasonLabels.map(r => {
                      const v = sizeReasonMap[s]?.[r] || 0;
                      const maxRowVal = Math.max(...sizes.map(sz => sizeReasonMap[sz]?.[r] || 0));
                      const intensity = maxRowVal > 0 ? v / maxRowVal : 0;
                      const bg = v === 0 ? 'transparent' : `rgba(249,115,22,${0.12 + intensity * 0.55})`;
                      return (
                        <td key={r} style={{ padding: '0.55rem 0.75rem', textAlign: 'center', background: bg, fontWeight: v > 0 ? 800 : 400, color: v > 0 ? 'var(--text-primary)' : 'var(--text-muted)', borderRight: '1px solid var(--border)' }}>
                          {v > 0 ? v : '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

// ─── TAB 7: Courier & Transit Logistics Tab ──────────────────────────────────
function CourierTab({ rows }: { rows: ReturnRow[] }) {
  const rtoRows = rows.filter(r => r.typeOfReturn === 'Courier Return (RTO)');
  const total = rows.length;

  const courierAll = count(rows.map(r => r.courierPartner || 'Unknown'));
  const courierRto = count(rtoRows.map(r => r.courierPartner || 'Unknown'));

  const couriers = topN(courierAll, 10);

  // Reverse transit days per courier
  const reverseDaysByCourier = useMemo(() => {
    const map: Record<string, number[]> = {};
    rows.forEach(r => {
      if (r.reverseTransitDays > 0) {
        if (!map[r.courierPartner]) map[r.courierPartner] = [];
        map[r.courierPartner].push(r.reverseTransitDays);
      }
    });
    const avgMap: Record<string, number> = {};
    Object.entries(map).forEach(([c, days]) => {
      avgMap[c] = Math.round(days.reduce((a, b) => a + b, 0) / days.length);
    });
    return avgMap;
  }, [rows]);

  const barData = couriers.map(([courier, allCnt]) => {
    const rtoCnt = courierRto[courier] || 0;
    const crCnt = allCnt - rtoCnt;
    return {
      name: courier,
      'Customer Return': crCnt,
      'RTO': rtoCnt,
      'RTO Rate': allCnt > 0 ? pct(rtoCnt, allCnt) : 0,
      'Avg Reverse Days': reverseDaysByCourier[courier] || 0,
    };
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem' }}>
        <KPI icon="🚚" label="Total RTOs" value={String(rtoRows.length)} sub={`${pct(rtoRows.length, total)}% of all returns`} color="#f59e0b" />
        <KPI icon="⚡" label="Fastest Reverse Courier" value={(() => {
          const sorted = Object.entries(reverseDaysByCourier).sort((a, b) => a[1] - b[1]);
          return sorted[0] ? `${sorted[0][0]} (${sorted[0][1]}d)` : 'N/A';
        })()} sub="least inventory idle time" color="#10b981" />
        <KPI icon="🐌" label="Slowest Reverse Courier" value={(() => {
          const sorted = Object.entries(reverseDaysByCourier).sort((a, b) => b[1] - a[1]);
          return sorted[0] ? `${sorted[0][0]} (${sorted[0][1]}d)` : 'N/A';
        })()} sub="inventory locked in transit" color="#ef4444" />
      </div>

      <Card title="Courier Performance — Customer Returns vs Doorstep RTO">
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={barData} margin={{ left: 0, right: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
            <Tooltip content={<CT />} />
            <Legend iconSize={10} wrapperStyle={{ fontSize: '0.72rem' }} />
            <Bar dataKey="Customer Return" stackId="a" fill="#ef4444" maxBarSize={32} />
            <Bar dataKey="RTO" stackId="a" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={32} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Courier cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.75rem' }}>
        {couriers.map(([courier, allCnt]) => {
          const rtoCnt = courierRto[courier] || 0;
          const crCnt = allCnt - rtoCnt;
          const rtoRate = pct(rtoCnt, allCnt);
          const revDays = reverseDaysByCourier[courier] || 0;
          const color = COURIER_COLORS[courier] || '#6b7280';
          return (
            <div key={courier} style={{ borderRadius: 12, border: `1px solid ${color}44`, background: `${color}08`, padding: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{courier}</span>
                {revDays > 0 && (
                  <span style={{ fontSize: '0.65rem', fontWeight: 800, padding: '0.1rem 0.4rem', borderRadius: 4, background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                    ⏱️ ~{revDays}d back
                  </span>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.35rem', fontSize: '0.72rem' }}>
                <div><span style={{ color: 'var(--text-muted)' }}>Total</span><br /><strong style={{ color: 'var(--text-primary)', fontSize: '1rem' }}>{allCnt}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>RTO</span><br /><strong style={{ color: '#f59e0b', fontSize: '1rem' }}>{rtoCnt}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>CR</span><br /><strong style={{ color: '#ef4444', fontSize: '1rem' }}>{crCnt}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>RTO%</span><br /><strong style={{ color: rtoRate > 40 ? '#ef4444' : '#10b981', fontSize: '1rem' }}>{rtoRate}%</strong></div>
              </div>
              <div style={{ marginTop: '0.6rem', height: 5, borderRadius: 4, background: 'var(--border)', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${rtoRate}%`, background: rtoRate > 40 ? '#ef4444' : color, borderRadius: 4 }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── TAB 8: Timeline & Velocity Tab ──────────────────────────────────────────
function TimelineTab({ rows }: { rows: ReturnRow[] }) {
  const weekMap: Record<string, { total: number; cr: number; rto: number }> = {};
  rows.forEach(r => {
    const d = r.deliveredDate || r.returnCreatedDate;
    if (!d) return;
    const week = d.toISOString().slice(0, 10);
    if (!weekMap[week]) weekMap[week] = { total: 0, cr: 0, rto: 0 };
    weekMap[week].total++;
    if (r.typeOfReturn === 'Customer Return') weekMap[week].cr++;
    else weekMap[week].rto++;
  });

  const timelineData = Object.entries(weekMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({ date: date.slice(5), ...v }));

  const monthMap: Record<string, { total: number; cr: number; rto: number }> = {};
  rows.forEach(r => {
    const d = r.deliveredDate || r.returnCreatedDate;
    if (!d) return;
    const month = d.toISOString().slice(0, 7);
    if (!monthMap[month]) monthMap[month] = { total: 0, cr: 0, rto: 0 };
    monthMap[month].total++;
    if (r.typeOfReturn === 'Customer Return') monthMap[month].cr++;
    else monthMap[month].rto++;
  });
  const monthData = Object.entries(monthMap).sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({ month: month.slice(0, 7), ...v }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <Card title="Daily Return Trend">
        <ResponsiveContainer width="100%" height={230}>
          <LineChart data={timelineData} margin={{ left: 0, right: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 9 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
            <Tooltip content={<CT />} />
            <Legend iconSize={10} wrapperStyle={{ fontSize: '0.72rem' }} />
            <Line type="monotone" dataKey="cr" name="Customer Return" stroke="#ef4444" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="rto" name="Courier RTO" stroke="#f59e0b" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="total" name="Total Returns" stroke="#6366f1" strokeWidth={2} dot={false} strokeDasharray="4 2" />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      <Card title="Monthly Return Volume">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={monthData} margin={{ left: 0, right: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
            <Tooltip content={<CT />} />
            <Legend iconSize={10} wrapperStyle={{ fontSize: '0.72rem' }} />
            <Bar dataKey="cr" name="Customer Return" stackId="a" fill="#ef4444" maxBarSize={36} />
            <Bar dataKey="rto" name="Courier RTO" stackId="a" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={36} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}

// ─── TAB 9: Returns Explorer & CSV Export Tab ─────────────────────────────────
function ExplorerTab({ rows }: { rows: ReturnRow[] }) {
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const totalPages = Math.ceil(rows.length / pageSize) || 1;
  const currentRows = rows.slice((page - 1) * pageSize, page * pageSize);

  const exportFilteredCSV = () => {
    const headers = [
      'S No',
      'Product Name',
      'SKU',
      'Variation',
      'Category',
      'Order Number',
      'Suborder Number',
      'Dispatch Date',
      'Return Created Date',
      'Delivered Date',
      'Type of Return',
      'Courier Partner',
      'AWB Number',
      'Return Reason',
      'Detailed Return Reason',
      'Tracking Link',
      'Proof of Delivery',
    ];

    const csvLines = [headers.join(',')];
    rows.forEach(r => {
      const escape = (val: string | null | undefined) => `"${String(val || '').replace(/"/g, '""')}"`;
      csvLines.push([
        r.sNo,
        escape(r.productName),
        escape(r.sku),
        escape(r.variation),
        escape(r.category),
        escape(r.orderNumber),
        escape(r.subOrderNumber),
        escape(r.dispatchDate ? r.dispatchDate.toISOString().slice(0, 10) : ''),
        escape(r.returnCreatedDate ? r.returnCreatedDate.toISOString().slice(0, 10) : ''),
        escape(r.deliveredDate ? r.deliveredDate.toISOString().slice(0, 10) : ''),
        escape(r.typeOfReturn),
        escape(r.courierPartner),
        escape(r.awbNumber),
        escape(r.returnReason),
        escape(r.detailedReturnReason),
        escape(r.trackingLink || ''),
        escape(r.proofOfDelivery || ''),
      ].join(','));
    });

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meesho_filtered_returns_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)' }}>
          Detailed Records Table ({rows.length} returns)
        </div>
        <button
          onClick={exportFilteredCSV}
          style={{
            padding: '0.45rem 1rem',
            borderRadius: 8,
            background: 'var(--accent-purple)',
            color: '#fff',
            fontWeight: 800,
            fontSize: '0.78rem',
            border: 'none',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            boxShadow: '0 2px 8px rgba(99,102,241,0.25)',
          }}
        >
          <span>📥</span> Export Filtered Rows to CSV
        </button>
      </div>

      <div style={{ overflowX: 'auto', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-card)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem', minWidth: 900 }}>
          <thead>
            <tr style={{ background: 'var(--bg-secondary)', borderBottom: '2px solid var(--border)' }}>
              <th style={{ padding: '0.65rem 0.85rem', textAlign: 'left', color: 'var(--text-muted)' }}>#</th>
              <th style={{ padding: '0.65rem 0.85rem', textAlign: 'left', color: 'var(--text-muted)' }}>Product &amp; SKU</th>
              <th style={{ padding: '0.65rem 0.85rem', textAlign: 'center', color: 'var(--text-muted)' }}>Size</th>
              <th style={{ padding: '0.65rem 0.85rem', textAlign: 'left', color: 'var(--text-muted)' }}>Return Type</th>
              <th style={{ padding: '0.65rem 0.85rem', textAlign: 'left', color: 'var(--text-muted)' }}>Reason</th>
              <th style={{ padding: '0.65rem 0.85rem', textAlign: 'left', color: 'var(--text-muted)' }}>Courier / AWB</th>
              <th style={{ padding: '0.65rem 0.85rem', textAlign: 'center', color: 'var(--text-muted)' }}>Direct Links</th>
            </tr>
          </thead>
          <tbody>
            {currentRows.map((r, i) => (
              <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '0.6rem 0.85rem', color: 'var(--text-muted)' }}>{r.sNo}</td>
                <td style={{ padding: '0.6rem 0.85rem', maxWidth: 280 }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {r.productName}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                    SKU: {r.sku} · Suborder: {r.subOrderNumber}
                  </div>
                </td>
                <td style={{ padding: '0.6rem 0.85rem', textAlign: 'center', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {r.variation}
                </td>
                <td style={{ padding: '0.6rem 0.85rem' }}>
                  <span style={{
                    padding: '0.15rem 0.5rem',
                    borderRadius: 4,
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    background: r.typeOfReturn === 'Customer Return' ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)',
                    color: r.typeOfReturn === 'Customer Return' ? '#ef4444' : '#f59e0b',
                  }}>
                    {r.typeOfReturn === 'Customer Return' ? 'Customer Ret' : 'Courier RTO'}
                  </span>
                </td>
                <td style={{ padding: '0.6rem 0.85rem', maxWidth: 220 }}>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{shortReason(r.returnReason)}</div>
                  {r.detailedReturnReason && (
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{r.detailedReturnReason}</div>
                  )}
                </td>
                <td style={{ padding: '0.6rem 0.85rem' }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{r.courierPartner}</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>{r.awbNumber}</div>
                </td>
                <td style={{ padding: '0.6rem 0.85rem', textAlign: 'center' }}>
                  <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                    {r.trackingLink && (
                      <a
                        href={r.trackingLink}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          padding: '0.2rem 0.5rem',
                          borderRadius: 4,
                          background: 'rgba(59,130,246,0.12)',
                          color: '#3b82f6',
                          fontWeight: 700,
                          fontSize: '0.68rem',
                          textDecoration: 'none',
                        }}
                      >
                        🚚 Track
                      </a>
                    )}
                    {r.proofOfDelivery && (
                      <a
                        href={r.proofOfDelivery}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          padding: '0.2rem 0.5rem',
                          borderRadius: 4,
                          background: 'rgba(16,185,129,0.12)',
                          color: '#10b981',
                          fontWeight: 700,
                          fontSize: '0.68rem',
                          textDecoration: 'none',
                        }}
                      >
                        📄 POD
                      </a>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
        <div>
          Page {page} of {totalPages}
        </div>
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            style={{ padding: '0.3rem 0.75rem', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)', cursor: page === 1 ? 'not-allowed' : 'pointer', opacity: page === 1 ? 0.5 : 1 }}
          >
            Previous
          </button>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            style={{ padding: '0.3rem 0.75rem', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)', cursor: page === totalPages ? 'not-allowed' : 'pointer', opacity: page === totalPages ? 0.5 : 1 }}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── TAB 10: Action Plan Tab ──────────────────────────────────────────────────
function ActionTab({ rows }: { rows: ReturnRow[] }) {
  const [checkedActions, setCheckedActions] = useState<Record<number, boolean>>({});

  const total = rows.length;
  const custRows = rows.filter(r => r.typeOfReturn === 'Customer Return');
  const rtoRows = rows.filter(r => r.typeOfReturn !== 'Customer Return');

  const sizeFit = custRows.filter(r => r.returnReason.includes('size / fit')).length;
  const wrongProduct = custRows.filter(r => r.returnReason.includes('wrong product')).length;
  const defective = custRows.filter(r => r.returnReason.includes('defective')).length;
  const quality = custRows.filter(r => r.returnReason.includes('quality')).length;

  type Action = { icon: string; title: string; detail: string; impact: string; effort: string; urgent?: boolean };
  const actions: Action[] = [];

  if (pct(sizeFit, total) > 25) {
    actions.push({
      icon: '📐',
      title: 'Fix Sizing Chart (Your #1 Profit Leak)',
      detail: `${sizeFit} returns (${pct(sizeFit, total)}%) are due to size/fit issues. Add exact measurements in centimeters for bust, waist, and hip. Add note: "Runs small, order one size larger" if customers report tight fit.`,
      impact: '₹15,000+ saved',
      effort: 'Low (1 hour)',
      urgent: true,
    });
  }

  if (wrongProduct > 2) {
    actions.push({
      icon: '📦',
      title: 'Eliminate Wrong Product Dispatch Errors',
      detail: `${wrongProduct} buyers received the wrong item/color/size. Implement a double-check barcode verification before sealing bags. A single wrong item costs you reverse shipping + unhappy buyer rating.`,
      impact: 'Immediate',
      effort: 'Medium',
      urgent: true,
    });
  }

  if (defective > 2) {
    actions.push({
      icon: '🔧',
      title: 'Enforce QC Inspection on Inward Goods',
      detail: `${defective} items returned broken or torn. Inspect vendor stock before dispatching. Reject stained or misstitched garments at receiving.`,
      impact: 'High',
      effort: 'Medium',
    });
  }

  if (pct(rtoRows.length, total) > 20) {
    actions.push({
      icon: '🚚',
      title: 'Reduce Doorstep RTO Rejections',
      detail: `${rtoRows.length} RTO orders (${pct(rtoRows.length, total)}%). Send an automated WhatsApp notification when order ships so buyer is ready with cash. Contact customers in high-RTO zones before shipping.`,
      impact: '₹10,000+ saved',
      effort: 'Medium',
    });
  }

  if (quality > 2) {
    actions.push({
      icon: '⭐',
      title: 'Align Product Photos with Real Fabric',
      detail: `${quality} returns cite fabric or quality dissatisfaction. Ensure photos accurately reflect fabric thickness, transparency, and texture. Avoid overly retouched studio images.`,
      impact: 'Catalog Rating +0.3★',
      effort: 'Low',
    });
  }

  // Top problem SKU
  const skuCounts = count(rows.map(r => r.sku));
  const topSku = topN(skuCounts, 1)[0];
  if (topSku && topSku[1] >= 5) {
    actions.push({
      icon: '🛑',
      title: `Temporarily Pause or Redesign SKU: ${topSku[0]}`,
      detail: `SKU ${topSku[0]} alone generated ${topSku[1]} returns in this batch. Audit its fit and photos before spending any more advertising budget on it.`,
      impact: 'Stops ongoing cash drain',
      effort: 'Immediate (5 mins)',
    });
  }

  const toggleAction = (idx: number) => {
    setCheckedActions(c => ({ ...c, [idx]: !c[idx] }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{
        padding: '1.25rem',
        borderRadius: 14,
        background: 'linear-gradient(135deg, rgba(239,68,68,0.08), rgba(249,115,22,0.05))',
        border: '1px solid rgba(239,68,68,0.25)',
      }}>
        <div style={{ fontWeight: 900, fontSize: '1.1rem', color: '#ef4444', marginBottom: '0.4rem' }}>
          🎯 Automated Profit Recovery Action Plan
        </div>
        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          Complete the checklist below to systematically eliminate return root causes. Check items off as you finish them:
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {actions.map((act, idx) => {
          const isDone = !!checkedActions[idx];
          return (
            <div
              key={idx}
              onClick={() => toggleAction(idx)}
              style={{
                borderRadius: 12,
                border: isDone ? '1px solid var(--border)' : act.urgent ? '1px solid rgba(239,68,68,0.35)' : '1px solid var(--border)',
                background: isDone ? 'var(--bg-secondary)' : act.urgent ? 'rgba(239,68,68,0.04)' : 'var(--bg-card)',
                padding: '1rem',
                cursor: 'pointer',
                display: 'flex',
                gap: '0.85rem',
                alignItems: 'flex-start',
                opacity: isDone ? 0.6 : 1,
                transition: 'all 0.15s',
              }}
            >
              <input
                type="checkbox"
                checked={isDone}
                onChange={() => toggleAction(idx)}
                style={{ marginTop: '0.25rem', width: 18, height: 18, cursor: 'pointer' }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '1.1rem' }}>{act.icon}</span>
                  <span style={{ fontWeight: 800, fontSize: '0.9rem', color: isDone ? 'var(--text-muted)' : 'var(--text-primary)', textDecoration: isDone ? 'line-through' : 'none' }}>
                    {act.title}
                  </span>
                  {act.urgent && !isDone && (
                    <span style={{ fontSize: '0.62rem', fontWeight: 800, padding: '0.1rem 0.4rem', borderRadius: 4, background: '#ef4444', color: '#fff' }}>
                      URGENT
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '0.4rem' }}>
                  {act.detail}
                </div>
                <div style={{ display: 'flex', gap: '0.85rem', fontSize: '0.7rem' }}>
                  <span style={{ color: '#10b981', fontWeight: 700 }}>Impact: {act.impact}</span>
                  <span style={{ color: 'var(--text-muted)' }}>Effort: {act.effort}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Main Root Component ──────────────────────────────────────────────────────
export default function ReturnAnalyzerClient() {
  const [allRows, setAllRows] = useState<ReturnRow[] | null>(null);
  const [sellerMeta, setSellerMeta] = useState<SellerMeta | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [filename, setFilename] = useState('');

  // Global filters
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    returnType: 'All',
    category: 'All',
    courier: 'All',
    variation: 'All',
    priceType: 'All',
    dateType: 'returnCreated',
    dateFrom: '',
    dateTo: '',
  });

  const handleFile = useCallback(async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const text = await file.text();
      const { rows, meta } = parseReturnCSV(text);
      if (rows.length === 0) {
        setError('Could not parse this file. Please make sure it is a Meesho Return Sheet CSV (downloaded from Meesho Supplier Panel → Returns).');
        setLoading(false);
        return;
      }
      setAllRows(rows);
      setSellerMeta(meta);
      setFilename(file.name);
      setActiveTab('overview');
    } catch (e) {
      setError('Error reading file: ' + String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLoadDemo = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/sample-meesho-returns.csv');
      if (!res.ok) throw new Error('Demo file not found');
      const text = await res.text();
      const { rows, meta } = parseReturnCSV(text);
      if (rows.length === 0) throw new Error('Could not parse demo file');
      setAllRows(rows);
      setSellerMeta(meta);
      setFilename('sample-meesho-returns.csv (Demo Data: 415 Returns)');
      setActiveTab('overview');
    } catch (e) {
      setError('Failed to load demo data: ' + String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  // Filtered dataset
  const filteredRows = useMemo(() => {
    if (!allRows) return [];
    return allRows.filter(r => {
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const matches =
          r.productName.toLowerCase().includes(q) ||
          r.sku.toLowerCase().includes(q) ||
          r.awbNumber.toLowerCase().includes(q) ||
          r.subOrderNumber.toLowerCase().includes(q);
        if (!matches) return false;
      }
      if (filters.returnType !== 'All' && r.typeOfReturn !== filters.returnType) return false;
      if (filters.category !== 'All' && r.category !== filters.category) return false;
      if (filters.courier !== 'All' && r.courierPartner !== filters.courier) return false;
      if (filters.variation !== 'All' && r.variation !== filters.variation) return false;

      // Date filtration: Date From - Date To
      if (filters.dateFrom || filters.dateTo) {
        const rowDate =
          filters.dateType === 'delivered'
            ? (r.deliveredDate || r.returnCreatedDate)
            : filters.dateType === 'dispatch'
            ? r.dispatchDate
            : (r.returnCreatedDate || r.deliveredDate);

        if (rowDate) {
          const ymd = formatYMD(rowDate);
          if (filters.dateFrom && ymd < filters.dateFrom) return false;
          if (filters.dateTo && ymd > filters.dateTo) return false;
        } else {
          return false;
        }
      }

      return true;
    });
  }, [allRows, filters]);

  if (!allRows) {
    return (
      <div className="analyzer-page-container" style={{ width: '100%', maxWidth: 880, margin: '0 auto' }}>
        <UploadZone onFile={handleFile} onLoadDemo={handleLoadDemo} loading={loading} />
        {error && (
          <div style={{ maxWidth: 540, margin: '1rem auto', padding: '0.85rem 1.25rem', borderRadius: 10, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', fontSize: '0.85rem', textAlign: 'center', fontWeight: 600 }}>
            ❌ {error}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="analyzer-page-container" style={{ width: '100%', maxWidth: 1240, margin: '0 auto' }}>
      <div className="analyzer-results-wrap" style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {/* Top Header Bar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0.85rem 1.25rem',
            borderRadius: 14,
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            boxShadow: 'var(--glass-card-shadow)',
            flexWrap: 'wrap',
            gap: '0.75rem',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '1.25rem' }}>📦</span>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
              {allRows.length} Returns Loaded
            </div>
            {filename && (
              <span style={{
                color: 'var(--text-muted)',
                fontSize: '0.72rem',
                padding: '0.2rem 0.55rem',
                borderRadius: '6px',
                background: 'var(--border)',
                maxWidth: 280,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                📄 {filename}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button
              onClick={handleLoadDemo}
              style={{
                padding: '0.4rem 0.8rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                borderRadius: 8,
                cursor: 'pointer',
                border: '1px solid rgba(225,29,72,0.3)',
                background: 'rgba(225,29,72,0.08)',
                color: '#e11d48',
              }}
            >
              ⚡ Load Demo Data
            </button>
            <button
              onClick={() => { setAllRows(null); setSellerMeta(null); setError(null); setFilename(''); }}
              style={{
                padding: '0.4rem 0.8rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                borderRadius: 8,
                cursor: 'pointer',
                border: '1px solid var(--border)',
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
              }}
            >
              🔄 Upload New CSV
            </button>
          </div>
        </div>

        {/* Global Filter Bar */}
        <FilterToolbar
          rows={allRows}
          filters={filters}
          setFilters={setFilters}
          totalCount={allRows.length}
          filteredCount={filteredRows.length}
        />

        {/* Tabs Bar */}
        <div
          style={{
            display: 'flex',
            gap: '0.35rem',
            borderBottom: '1px solid var(--border)',
            marginBottom: '0.25rem',
            overflowX: 'auto',
            paddingBottom: '0.35rem',
            width: '100%',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {TABS.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.55rem 0.85rem',
                  borderRadius: '10px 10px 0 0',
                  border: 'none',
                  borderBottom: isActive ? `3px solid ${tab.color}` : '3px solid transparent',
                  background: isActive ? 'var(--bg-card)' : 'transparent',
                  color: isActive ? tab.color : 'var(--text-secondary)',
                  fontWeight: isActive ? 800 : 600,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease',
                  position: 'relative',
                }}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                {tab.badge && (
                  <span style={{
                    fontSize: '0.58rem',
                    fontWeight: 900,
                    padding: '0.08rem 0.35rem',
                    borderRadius: 4,
                    background: tab.color,
                    color: '#fff',
                  }}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div style={{ width: '100%', minWidth: 0 }}>
          {activeTab === 'overview'  && <OverviewTab rows={filteredRows} />}
          {activeTab === 'catalogs'  && <CatalogTab rows={filteredRows} />}
          {activeTab === 'financial' && <FinancialTab rows={filteredRows} />}
          {activeTab === 'reasons'   && <ReasonsTab rows={filteredRows} />}
          {activeTab === 'products'  && <ProductsTab rows={filteredRows} />}
          {activeTab === 'size'      && <SizeTab rows={filteredRows} />}
          {activeTab === 'courier'   && <CourierTab rows={filteredRows} />}
          {activeTab === 'timeline'  && <TimelineTab rows={filteredRows} />}
          {activeTab === 'explorer'  && <ExplorerTab rows={filteredRows} />}
          {activeTab === 'action'    && <ActionTab rows={filteredRows} />}
        </div>
      </div>
    </div>
  );
}
