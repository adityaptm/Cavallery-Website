"use client";

import { useState } from "react";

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

export default function AdminPushTestButton() {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleTest = async () => {
    setMsg(null);
    const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
    if (!vapidPublicKey) {
      setMsg({ type: "error", text: "NEXT_PUBLIC_VAPID_PUBLIC_KEY belum diatur." });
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
        setMsg({ type: "error", text: "Izin notifikasi ditolak/diblokir di browser." });
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as unknown as BufferSource,
        });
      }

      // Pastikan perangkat admin terdaftar di push_subscriptions
      await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });

      // Kirim tes hanya ke perangkat admin yang sedang dipakai (tanpa CRON_SECRET di browser)
      const res = await fetch("/api/admin/push-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      });

      const json = await res.json();
      if (!res.ok || !json.status) {
        throw new Error(json.message || "Gagal mengirim notifikasi tes.");
      }

      setMsg({ type: "success", text: json.message || "Notifikasi tes terkirim ke perangkat ini!" });
    } catch (err: any) {
      setMsg({ type: "error", text: err?.message || "Gagal menjalankan tes notifikasi." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "flex-start", gap: 4 }}>
      <button
        type="button"
        onClick={handleTest}
        disabled={loading}
        style={{
          padding: "7px 14px",
          borderRadius: 10,
          border: "1px solid rgba(255, 176, 74, 0.45)",
          background: "rgba(233, 105, 12, 0.14)",
          color: "#ffb04a",
          fontSize: "0.78rem",
          fontWeight: 700,
          cursor: loading ? "not-allowed" : "pointer",
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          whiteSpace: "nowrap",
        }}
      >
        <i className={`bx ${loading ? "bx-loader-alt bx-spin" : "bx-bell-plus"}`} />
        {loading ? "Mengirim Tes..." : "Tes notifikasi"}
      </button>
      {msg && (
        <span
          style={{
            fontSize: "0.72rem",
            color: msg.type === "success" ? "#34d399" : "#f87171",
            maxWidth: 260,
          }}
        >
          {msg.text}
        </span>
      )}
    </div>
  );
}
