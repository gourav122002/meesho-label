"use client";

/**
 * LicenseGate — wrap any premium tool with this to require a Catalog Saathi license key.
 *
 *   <LicenseGate module="meesho-return-analyzer">
 *     <ReturnAnalyzer />
 *   </LicenseGate>
 *
 * Whether a module is actually locked is controlled from the admin panel
 * ("Premium modules"). If the slug is not in the admin's gated list, the tool
 * shows freely — so you can wrap every premium tool once and flip them on/off
 * from admin forever, no code change needed.
 *
 * Place this file at: app/components/LicenseGate.tsx
 */

import { useEffect, useState } from "react";

const WORKER = "https://catalog-saathi-license.meesacces.workers.dev";
const LANDING = "https://www.shiplabeltool.com/catalog-saathi";
const KEY_RE = /^CS-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/;
const STORE = "cs_web_key";

type Props = { module: string; title?: string; children: React.ReactNode };

async function validateKey(key: string): Promise<boolean> {
  try {
    const r = await fetch(WORKER + "/api/web/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ key }),
    });
    const d = await r.json();
    return !!(d && d.ok);
  } catch {
    return false;
  }
}

export default function LicenseGate({ module, title, children }: Props) {
  const [state, setState] = useState<"loading" | "open" | "locked">("loading");
  const [keyInput, setKeyInput] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let gated: string[] = [];
      try {
        const r = await fetch(WORKER + "/api/web/modules");
        const d = await r.json();
        gated = (d && d.gated) || [];
      } catch {
        gated = [];
      }
      if (cancelled) return;
      if (!gated.includes(module)) {
        setState("open");
        return;
      }
      let saved = "";
      try { saved = localStorage.getItem(STORE) || ""; } catch {}
      if (saved && (await validateKey(saved))) {
        if (!cancelled) setState("open");
        return;
      }
      if (!cancelled) setState("locked");
    })();
    return () => {
      cancelled = true;
    };
  }, [module]);

  async function unlock() {
    const k = keyInput.trim().toUpperCase();
    if (!KEY_RE.test(k)) {
      setErr("A key looks like: CS-XXXX-XXXX-XXXX");
      return;
    }
    setBusy(true);
    setErr("");
    const ok = await validateKey(k);
    setBusy(false);
    if (ok) {
      try { localStorage.setItem(STORE, k); } catch {}
      setState("open");
    } else {
      setErr("This key is not valid or has expired.");
    }
  }

  if (state === "loading") {
    return <div style={{ padding: "60px 20px", textAlign: "center", color: "#94a3b8" }}>Loading…</div>;
  }
  if (state === "open") {
    return <>{children}</>;
  }

  return (
    <div
      style={{
        maxWidth: 440,
        margin: "32px auto",
        padding: "32px 26px",
        border: "1px solid #ece9f5",
        borderRadius: 18,
        background: "linear-gradient(135deg,#faf8ff 0%,#f3eeff 100%)",
        textAlign: "center",
        boxShadow: "0 8px 30px rgba(108,43,217,0.08)",
      }}
    >
      <div style={{ fontSize: 40, marginBottom: 6 }}>🔒</div>
      <h2 style={{ margin: "0 0 6px", fontSize: 20, color: "#1e1b2e" }}>
        {title || "Premium tool"}
      </h2>
      <p style={{ margin: "0 0 18px", fontSize: 14, color: "#64748b", lineHeight: 1.5 }}>
        This tool needs a Catalog Saathi license key. Enter your key once to unlock it on this device.
      </p>

      <input
        type="text"
        value={keyInput}
        onChange={(e) => setKeyInput(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && unlock()}
        placeholder="CS-XXXX-XXXX-XXXX"
        spellCheck={false}
        autoComplete="off"
        style={{
          width: "100%",
          padding: "12px 14px",
          fontSize: 15,
          fontWeight: 700,
          letterSpacing: "0.05em",
          textAlign: "center",
          border: "1.5px solid #d9d2f0",
          borderRadius: 10,
          outline: "none",
          marginBottom: 10,
          boxSizing: "border-box",
        }}
      />
      {err && <div style={{ color: "#dc2626", fontSize: 12.5, marginBottom: 10 }}>{err}</div>}

      <button
        onClick={unlock}
        disabled={busy}
        style={{
          width: "100%",
          padding: "12px 14px",
          fontSize: 15,
          fontWeight: 700,
          color: "#fff",
          background: busy ? "#a78bda" : "#6C2BD9",
          border: "none",
          borderRadius: 10,
          cursor: busy ? "default" : "pointer",
        }}
      >
        {busy ? "Checking…" : "Unlock"}
      </button>

      <div style={{ marginTop: 16, fontSize: 13, color: "#64748b" }}>
        Don&rsquo;t have a key?{" "}
        <a href={LANDING + "#pay"} style={{ color: "#6C2BD9", fontWeight: 700 }}>
          Get Premium →
        </a>
      </div>
    </div>
  );
}
