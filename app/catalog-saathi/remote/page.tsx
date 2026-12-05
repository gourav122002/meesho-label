"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const WORKER = "https://catalog-saathi-license.meesacces.workers.dev";
const KEY_RE = /^CS-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/;

type Tpl = { id: string; name: string; host?: string };
type Cmd = { id: number; template_name: string; count: number; status: string; message: string };
type ListResp = { ok: boolean; online?: boolean; deviceName?: string; templates?: Tpl[]; recent?: Cmd[]; message?: string };

const C = {
  bg: "#0b0b12",
  card: "#15151f",
  line: "#262633",
  ink: "#f3f3f7",
  sub: "#9a9ab0",
  cs: "#e6117f",
  csd: "#c30f6c",
  green: "#22c55e",
  red: "#f0506e",
};

async function post(path: string, body: Record<string, unknown>): Promise<ListResp & Record<string, unknown>> {
  const r = await fetch(WORKER + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return r.json();
}

export default function RemotePage() {
  const [key, setKey] = useState("");
  const [connected, setConnected] = useState(false);
  const [data, setData] = useState<ListResp | null>(null);
  const [count, setCount] = useState(1);
  const [err, setErr] = useState("");
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const refresh = useCallback(async (k: string) => {
    try {
      const d = await post("/api/remote/list", { key: k });
      if (!d.ok) { setErr(d.message || "Could not connect. Check your key."); return false; }
      setData(d);
      setErr("");
      return true;
    } catch {
      setErr("Network error. Try again.");
      return false;
    }
  }, []);

  const connect = useCallback(async (k: string) => {
    const kk = k.trim().toUpperCase();
    if (!KEY_RE.test(kk)) { setErr("Enter your key as CS-XXXX-XXXX-XXXX."); return; }
    const ok = await refresh(kk);
    if (ok) {
      localStorage.setItem("cs_remote_key", kk);
      setKey(kk);
      setConnected(true);
    }
  }, [refresh]);

  // auto-connect if a key was saved
  useEffect(() => {
    const saved = localStorage.getItem("cs_remote_key");
    if (saved && KEY_RE.test(saved)) { setKey(saved); connect(saved); }
  }, [connect]);

  // poll while connected
  useEffect(() => {
    if (!connected) return;
    timer.current = setInterval(() => refresh(key), 3000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [connected, key, refresh]);

  async function run(t: Tpl) {
    setRunning(true);
    setErr("");
    try {
      const d = await post("/api/remote/run", { key, templateId: t.id, count });
      if (!d.ok) setErr((d as ListResp).message || "Could not send the command.");
      await refresh(key);
    } finally {
      setTimeout(() => setRunning(false), 600);
    }
  }

  function disconnect() {
    localStorage.removeItem("cs_remote_key");
    setConnected(false);
    setData(null);
    if (timer.current) clearInterval(timer.current);
  }

  const online = !!data?.online;
  const last = data?.recent?.[0];
  const lastView = (() => {
    if (!last) return null;
    const m: Record<string, string> = {
      pending: "⏳ Queued…",
      taken: "📲 Picked up by laptop…",
      running: "⚙️ Running — " + (last.message || "working…"),
      done: "✅ " + (last.message || "Done"),
      error: "⚠️ " + (last.message || "Failed"),
    };
    const col = last.status === "done" ? C.green : last.status === "error" ? C.red : C.sub;
    return (
      <div style={{ border: `1px solid ${C.line}`, borderRadius: 12, padding: "12px 14px", background: C.card }}>
        <div style={{ fontSize: 12, color: C.sub, marginBottom: 3 }}>
          {last.template_name} · {last.count} catalog{last.count > 1 ? "s" : ""}
        </div>
        <div style={{ fontSize: 14, color: col, fontWeight: 600, lineHeight: 1.4 }}>{m[last.status] || last.status}</div>
      </div>
    );
  })();

  return (
    <div style={{ minHeight: "100dvh", background: C.bg, color: C.ink, fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif" }}>
      <div style={{ maxWidth: 460, margin: "0 auto", padding: "22px 16px 40px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 4 }}>
          <span style={{ width: 26, height: 26, borderRadius: 7, background: C.cs, display: "grid", placeItems: "center", fontSize: 15 }}>⚡</span>
          <strong style={{ fontSize: 17 }}>Catalog Saathi — Remote</strong>
        </div>
        <p style={{ color: C.sub, fontSize: 13, margin: "0 0 20px" }}>Run your saved catalog templates on your laptop, from here.</p>

        {!connected ? (
          <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 14, padding: 18 }}>
            <label style={{ fontSize: 12, color: C.sub, display: "block", marginBottom: 6 }}>Your Catalog Saathi key</label>
            <input
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              placeholder="CS-XXXX-XXXX-XXXX"
              autoComplete="off"
              spellCheck={false}
              style={{ width: "100%", boxSizing: "border-box", padding: "12px 13px", borderRadius: 10, border: `1px solid ${C.line}`, background: C.bg, color: C.ink, fontSize: 16, letterSpacing: ".04em", textAlign: "center", fontWeight: 700 }}
            />
            <button
              onClick={() => connect(key)}
              style={{ width: "100%", marginTop: 12, padding: "13px", borderRadius: 10, border: "none", background: C.cs, color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer" }}
            >
              Connect
            </button>
            {err && <p style={{ color: C.red, fontSize: 13, marginTop: 10 }}>{err}</p>}
            <p style={{ color: C.sub, fontSize: 11.5, marginTop: 14, lineHeight: 1.5 }}>
              Find your key in the extension on your laptop. Turn on <b>“📱 Remote control”</b> there first.
            </p>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
              <span style={{ width: 9, height: 9, borderRadius: 999, background: online ? C.green : C.red, boxShadow: online ? `0 0 8px ${C.green}` : "none" }} />
              <span style={{ fontSize: 13, color: online ? C.green : C.red, fontWeight: 600 }}>
                {online ? `Laptop online${data?.deviceName ? " · " + data.deviceName : ""}` : "Laptop offline"}
              </span>
              <button onClick={disconnect} style={{ marginLeft: "auto", background: "none", border: "none", color: C.sub, fontSize: 12.5, cursor: "pointer", textDecoration: "underline" }}>Change key</button>
            </div>

            {!online && (
              <p style={{ color: C.sub, fontSize: 12.5, lineHeight: 1.5, margin: "0 0 16px" }}>
                Open Chrome on your laptop, make sure Catalog Saathi&rsquo;s <b>Remote control</b> is ON, and keep a Meesho <b>Catalog Uploads</b> tab open.
              </p>
            )}

            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
              <span style={{ fontSize: 13, color: C.sub }}>How many catalogs</span>
              <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 0, border: `1px solid ${C.line}`, borderRadius: 10, overflow: "hidden" }}>
                <button onClick={() => setCount((c) => Math.max(1, c - 1))} style={stepBtn}>−</button>
                <input
                  type="number"
                  inputMode="numeric"
                  value={count}
                  min={1}
                  max={50}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    setCount(Number.isNaN(n) ? 1 : Math.max(1, Math.min(50, n)));
                  }}
                  onBlur={(e) => { if (!e.target.value) setCount(1); }}
                  style={{ width: 52, textAlign: "center", fontWeight: 700, fontSize: 16, border: "none", background: "transparent", color: C.ink, outline: "none", MozAppearance: "textfield" }}
                />
                <button onClick={() => setCount((c) => Math.min(50, c + 1))} style={stepBtn}>+</button>
              </div>
            </div>

            {lastView}

            <div style={{ marginTop: 18, fontSize: 12, color: C.sub, textTransform: "uppercase", letterSpacing: ".06em" }}>Your templates</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 10 }}>
              {(data?.templates || []).length === 0 && (
                <p style={{ color: C.sub, fontSize: 13, lineHeight: 1.5 }}>
                  No templates yet. Save a template in the extension on your laptop — it will appear here.
                </p>
              )}
              {(data?.templates || []).map((t) => (
                <button
                  key={t.id}
                  disabled={running || !online}
                  onClick={() => run(t)}
                  style={{
                    display: "flex", alignItems: "center", gap: 12, textAlign: "left",
                    padding: "14px 15px", borderRadius: 12, border: `1px solid ${C.line}`,
                    background: C.card, color: C.ink, cursor: running || !online ? "not-allowed" : "pointer",
                    opacity: running || !online ? 0.5 : 1,
                  }}
                >
                  <span style={{ width: 34, height: 34, flex: "none", borderRadius: 9, background: C.cs, color: "#fff", display: "grid", placeItems: "center", fontSize: 15 }}>▶</span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontWeight: 700, fontSize: 14.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name}</span>
                    {t.host && <span style={{ display: "block", fontSize: 11.5, color: C.sub }}>{t.host}</span>}
                  </span>
                  <span style={{ fontSize: 12.5, color: C.cs, fontWeight: 700, flex: "none" }}>Run {count}</span>
                </button>
              ))}
            </div>

            {err && <p style={{ color: C.red, fontSize: 13, marginTop: 12 }}>{err}</p>}
            <p style={{ color: C.sub, fontSize: 11.5, marginTop: 20, lineHeight: 1.5 }}>
              Catalogs are filled and saved to <b>Drafts</b> on your laptop. You still press Submit yourself on Meesho.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

const stepBtn: React.CSSProperties = {
  width: 42, height: 40, border: "none", background: "transparent", color: "#f3f3f7", fontSize: 20, cursor: "pointer",
};
