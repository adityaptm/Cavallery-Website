"use client";

import { useState, useCallback } from "react";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

interface DiagState {
  permission: string;
  swStatus: string;
  swUrl: string;
  hasSubscription: boolean;
  endpointPreview: string;
  inMysql: boolean | null;
  totalSubscriptions: number | null;
  browserKeyFingerprint: string;
  vapidDetail: string;
  vapidPairValid: boolean | null;
  serverKeyFingerprint: string;
  lastResult: string;
}

const fp = (s: string) => (s.length > 14 ? `${s.slice(0, 8)}...${s.slice(-6)}` : s || "(kosong)");

export default function AdminPushTestButton() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [diag, setDiag] = useState<DiagState | null>(null);
  const [msg, setMsg] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  const runDiagnostics = useCallback(async () => {
    setLoading(true);
    setMsg(null);
    const browserKey = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "").trim();

    let permission = "unsupported";
    let swStatus = "Tidak didukung";
    let swUrl = "-";
    let hasSubscription = false;
    let endpoint = "";

    try {
      if (typeof window !== "undefined" && "Notification" in window) {
        permission = Notification.permission;
      }

      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        let reg = await navigator.serviceWorker.getRegistration();
        if (!reg) {
          reg = await navigator.serviceWorker.register("/sw.js");
        }
        const active = reg.active || reg.waiting || reg.installing;
        swStatus = active ? active.state : "belum aktif";
        swUrl = active?.scriptURL || reg.scope || "-";

        if (reg.pushManager) {
          const sub = await reg.pushManager.getSubscription();
          if (sub) {
            hasSubscription = true;
            endpoint = sub.endpoint;
          }
        }
      }

      const res = await fetch(
        `/api/admin/push-test?endpoint=${encodeURIComponent(endpoint)}&_t=${Date.now()}`,
        { cache: "no-store" }
      );
      const json = await res.json();

      setDiag({
        permission,
        swStatus,
        swUrl,
        hasSubscription,
        endpointPreview: endpoint ? `${endpoint.slice(0, 38)}...${endpoint.slice(-10)}` : "(tidak ada)",
        inMysql: json.status ? Boolean(json.inDatabase) : null,
        totalSubscriptions: json.status ? Number(json.totalSubscriptions || 0) : null,
        browserKeyFingerprint: fp(browserKey),
        vapidDetail: json.vapid?.detail || json.message || "-",
        vapidPairValid: json.vapid?.pairValid ?? null,
        serverKeyFingerprint: json.vapid?.serverPublicFingerprint || "(kosong)",
        lastResult: "-",
      });
    } catch (err: any) {
      setMsg({ type: "error", text: err?.message || "Gagal menjalankan diagnosa." });
    } finally {
      setLoading(false);
    }
  }, []);

  const handleOpenPanel = () => {
    setOpen(true);
    runDiagnostics();
  };

  const handleLocalTest = async () => {
    setMsg(null);
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      setMsg({ type: "error", text: "Service Worker tidak didukung di browser ini." });
      return;
    }

    setLoading(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setMsg({ type: "error", text: `Izin notifikasi: ${perm}. Harus granted.` });
        return;
      }

      const reg = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;

      await reg.showNotification("Kas Cavallery (Tes Lokal)", {
        body: "Notifikasi lokal dari browser berhasil tampil tanpa server!",
        icon: "/images/cava-logo-round.png",
        badge: "/images/cava-logo-round.png",
        tag: "kas-cavallery-local-test",
        data: { url: "/cavallery-kas" },
      });

      setMsg({ type: "success", text: "Tes lokal dipanggil! Jika tidak muncul, cek pengaturan notifikasi OS/HP." });
      await runDiagnostics();
    } catch (err: any) {
      setMsg({ type: "error", text: `Tes lokal gagal: ${err?.message || err}` });
    } finally {
      setLoading(false);
    }
  };

  const handleServerTest = async () => {
    setMsg(null);
    const vapidPublicKey = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "").trim();
    if (!vapidPublicKey) {
      setMsg({ type: "error", text: "NEXT_PUBLIC_VAPID_PUBLIC_KEY belum diatur di build browser." });
      return;
    }

    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      setMsg({ type: "error", text: "Browser ini tidak mendukung Web Push." });
      return;
    }

    setLoading(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setMsg({ type: "error", text: `Izin notifikasi ditolak (${perm}).` });
        return;
      }

      const reg = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as unknown as BufferSource,
        });
      }

      const subRes = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });
      const subJson = await subRes.json();
      if (!subRes.ok || !subJson.status) {
        throw new Error(`Subscribe gagal (${subRes.status}): ${subJson.message}`);
      }

      const res = await fetch("/api/admin/push-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      });
      const json = await res.json();
      const statusText = `HTTP ${json.statusCode || res.status} — ${json.message || json.error || "-"}`;

      setDiag((prev) => (prev ? { ...prev, lastResult: statusText, inMysql: true } : prev));
      setMsg({
        type: res.ok && json.status ? "success" : "error",
        text: statusText,
      });
    } catch (err: any) {
      setMsg({ type: "error", text: `Tes server gagal: ${err?.message || err}` });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpenPanel}
        style={{
          padding: "7px 14px",
          borderRadius: 10,
          border: "1px solid rgba(255, 176, 74, 0.45)",
          background: "rgba(233, 105, 12, 0.14)",
          color: "#ffb04a",
          fontSize: "0.78rem",
          fontWeight: 700,
          cursor: "pointer",
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          whiteSpace: "nowrap",
        }}
      >
        <i className="bx bx-bell-plus" />
        Tes &amp; Diagnosa Push
      </button>

      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            background: "rgba(0,0,0,0.75)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 520,
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#181412",
              border: "1px solid rgba(255, 176, 74, 0.4)",
              borderRadius: 18,
              padding: 20,
              color: "#f5efe6",
              display: "flex",
              flexDirection: "column",
              gap: 12,
              boxShadow: "0 20px 60px rgba(0,0,0,0.7)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, color: "#ffb04a" }}>
                Diagnosa Web Push (Sementara)
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                style={{ background: "none", border: "none", color: "#a3978c", fontSize: "1.4rem", cursor: "pointer" }}
              >
                ×
              </button>
            </div>

            {msg && (
              <div
                style={{
                  padding: "9px 12px",
                  borderRadius: 10,
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  background: msg.type === "success" ? "rgba(16,185,129,0.14)" : "rgba(239,68,68,0.14)",
                  border: `1px solid ${msg.type === "success" ? "rgba(16,185,129,0.4)" : "rgba(239,68,68,0.4)"}`,
                  color: msg.type === "success" ? "#34d399" : "#f87171",
                  wordBreak: "break-word",
                }}
              >
                {msg.text}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: "0.8rem" }}>
              <DiagRow label="1. Notification.permission" value={diag?.permission || "..."} ok={diag?.permission === "granted"} />
              <DiagRow label="2. Service Worker status" value={diag?.swStatus || "..."} ok={diag?.swStatus === "activated"} />
              <DiagRow label="   Service Worker URL" value={diag?.swUrl || "..."} />
              <DiagRow
                label="3. pushManager.getSubscription()"
                value={diag ? (diag.hasSubscription ? `ADA (${diag.endpointPreview})` : "BELUM ADA") : "..."}
                ok={Boolean(diag?.hasSubscription)}
              />
              <DiagRow
                label="   Tersimpan di MySQL"
                value={
                  diag?.inMysql === null
                    ? "..."
                    : diag?.inMysql
                    ? `YA (Total ${diag.totalSubscriptions} perangkat)`
                    : `TIDAK (Total ${diag?.totalSubscriptions ?? 0} perangkat)`
                }
                ok={Boolean(diag?.inMysql)}
              />
              <DiagRow
                label="4. Pasangan VAPID Server"
                value={diag?.vapidDetail || "..."}
                ok={Boolean(diag?.vapidPairValid)}
              />
              <DiagRow
                label="   Key Browser vs Server"
                value={diag ? `${diag.browserKeyFingerprint} vs ${diag.serverKeyFingerprint}` : "..."}
                ok={Boolean(diag && diag.browserKeyFingerprint === diag.serverKeyFingerprint && diag.vapidPairValid)}
              />
              {diag?.lastResult && diag.lastResult !== "-" && (
                <DiagRow label="5. Hasil Tes Server" value={diag.lastResult} />
              )}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
              <button
                type="button"
                disabled={loading}
                onClick={handleLocalTest}
                style={{
                  flex: 1,
                  minWidth: 120,
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "1px solid rgba(59, 130, 246, 0.5)",
                  background: "rgba(59, 130, 246, 0.16)",
                  color: "#60a5fa",
                  fontWeight: 700,
                  fontSize: "0.82rem",
                  cursor: loading ? "not-allowed" : "pointer",
                }}
              >
                Tes lokal
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleServerTest}
                style={{
                  flex: 1,
                  minWidth: 120,
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "none",
                  background: "linear-gradient(135deg, #ffb04a, #e9690c)",
                  color: "#1c1108",
                  fontWeight: 800,
                  fontSize: "0.82rem",
                  cursor: loading ? "not-allowed" : "pointer",
                }}
              >
                Tes server
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={runDiagnostics}
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "1px solid rgba(255,255,255,0.2)",
                  background: "transparent",
                  color: "#f5efe6",
                  fontWeight: 600,
                  fontSize: "0.82rem",
                  cursor: loading ? "not-allowed" : "pointer",
                }}
              >
                Refresh
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function DiagRow({ label, value, ok }: { label: string; value: string; ok?: boolean }) {
  const color = ok === true ? "#34d399" : ok === false ? "#f87171" : "#e9dfd2";
  return (
    <div
      style={{
        padding: "7px 10px",
        borderRadius: 8,
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.08)",
        display: "flex",
        flexDirection: "column",
        gap: 2,
      }}
    >
      <span style={{ color: "#a3978c", fontSize: "0.72rem", fontWeight: 700 }}>{label}</span>
      <span style={{ color, fontWeight: 700, wordBreak: "break-word" }}>{value}</span>
    </div>
  );
}
