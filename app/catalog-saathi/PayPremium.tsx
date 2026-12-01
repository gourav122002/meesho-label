"use client";

import { useEffect, useState } from "react";

const WORKER = "https://catalog-saathi-license.meesacces.workers.dev";
const KEY_RE = /^CS-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/;

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (e: string, cb: () => void) => void };
  }
}

function loadRazorpay(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load the payment window. Check your connection and try again."));
    document.body.appendChild(s);
  });
}

export default function PayPremium() {
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);

  // Auto-fill the key when the user arrives from the extension's "Get Premium" button (…?k=CS-…).
  useEffect(() => {
    const k = new URLSearchParams(window.location.search).get("k");
    if (k) setKey(k.trim().toUpperCase());
  }, []);

  async function buy() {
    const k = key.trim().toUpperCase();
    if (!KEY_RE.test(k)) {
      setMsg({ t: "Enter your key as CS-XXXX-XXXX-XXXX (copy it from the extension).", ok: false });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch(WORKER + "/api/pay/order", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ license_key: k, months: 1 }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.message || "Could not start checkout. Please try again.");
      await loadRazorpay();
      const rzp = new window.Razorpay!({
        key: d.keyId,
        order_id: d.orderId,
        amount: d.amount,
        currency: d.currency,
        name: "Catalog Saathi",
        description: "Premium — 1 month",
        notes: { license_key: k },
        theme: { color: "#e6117f" },
        handler: () =>
          setMsg({
            t: "Payment received ✓  Your key is being upgraded to Premium — reopen Catalog Saathi in about a minute.",
            ok: true,
          }),
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.on("payment.failed", () => setMsg({ t: "Payment failed or was cancelled. You can try again.", ok: false }));
      rzp.open();
    } catch (e) {
      setMsg({ t: (e as Error).message || "Something went wrong. Please try again.", ok: false });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="paycard">
      <div className="amt">₹29 <small>/ month</small></div>
      <p className="muted" style={{ fontSize: 13, margin: "6px 0 16px" }}>
        Pay securely by UPI, card or net-banking. Premium activates automatically — no screenshots, no waiting.
      </p>
      <label className="muted" style={{ fontSize: 12, display: "block", textAlign: "left", marginBottom: 5 }}>
        Your Catalog Saathi key
      </label>
      <input
        value={key}
        onChange={(e) => setKey(e.target.value.toUpperCase())}
        placeholder="CS-XXXX-XXXX-XXXX"
        spellCheck={false}
        autoComplete="off"
        style={{
          width: "100%",
          padding: "11px 12px",
          border: "1px solid var(--line2)",
          borderRadius: 10,
          fontSize: 15,
          letterSpacing: ".04em",
          textAlign: "center",
          fontWeight: 700,
          color: "var(--ink)",
          background: "var(--soft)",
        }}
      />
      <button
        className="btn btn-cs"
        disabled={busy}
        onClick={buy}
        style={{ width: "100%", justifyContent: "center", marginTop: 14, opacity: busy ? 0.65 : 1 }}
      >
        {busy ? "Please wait…" : "Pay ₹29 & activate"}
      </button>
      {msg && (
        <p style={{ marginTop: 12, fontSize: 13, color: msg.ok ? "#15803d" : "#dc2626", lineHeight: 1.5 }}>{msg.t}</p>
      )}
      <p className="paynote" style={{ marginTop: 12 }}>
        Tip: open this from the extension&rsquo;s &ldquo;Get Premium&rdquo; button so your key fills in automatically.
      </p>
    </div>
  );
}
