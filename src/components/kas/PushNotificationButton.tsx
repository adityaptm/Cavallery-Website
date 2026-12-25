"use client";

import { useEffect, useState, useCallback } from "react";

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

export default function PushNotificationButton() {
  const [supported, setSupported] = useState(true);
  const [permission, setPermission] = useState<NotificationPermission | "default">("default");
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isIosNotInstalled, setIsIosNotInstalled] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error" | "info"; msg: string } | null>(null);

  const checkStatus = useCallback(async () => {
    if (typeof window === "undefined") return;

    const ua = window.navigator.userAgent.toLowerCase();
    const isIOS = /iphone|ipad|ipod/.test(ua);
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;

    if (isIOS && !isStandalone) {
      setIsIosNotInstalled(true);
    }

    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      setSupported(false);
      return;
    }

    setPermission(Notification.permission);

    try {
      const reg = await navigator.serviceWorker.ready;
      const existingSub = await reg.pushManager.getSubscription();
      if (existingSub) {
        const res = await fetch(`/api/subscribe?endpoint=${encodeURIComponent(existingSub.endpoint)}`);
        if (res.ok) {
          const json = await res.json();
          setSubscribed(Boolean(json.subscribed));
        } else {
          setSubscribed(true);
        }
      } else {
        setSubscribed(false);
      }
    } catch {
      setSubscribed(false);
    }
  }, []);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  const handleEnable = async () => {
    setFeedback(null);
    const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
    if (!vapidPublicKey) {
      setFeedback({
        type: "error",
        msg: "Kunci notifikasi (NEXT_PUBLIC_VAPID_PUBLIC_KEY) belum diatur oleh admin.",
      });
      return;
    }

    if (isIosNotInstalled) {
      setFeedback({
        type: "info",
        msg: "Di iPhone, tambahkan situs ke Layar Utama (Share → Add to Home Screen) terlebih dahulu agar notifikasi bisa aktif.",
      });
      return;
    }

    setLoading(true);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);

      if (perm !== "granted") {
        setFeedback({
          type: "error",
          msg: "Izin notifikasi diblokir. Aktifkan izin notifikasi di pengaturan browser perangkatmu.",
        });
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

      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });

      const json = await res.json();
      if (!res.ok || !json.status) {
        throw new Error(json.message || "Gagal menyimpan langganan notifikasi.");
      }

      setSubscribed(true);
      setFeedback({
        type: "success",
        msg: "Notifikasi aktif! Kamu akan menerima pengingat bayar kas setiap bulan.",
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        msg: err?.message || "Gagal mengaktifkan notifikasi.",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!supported && !isIosNotInstalled) {
    return null;
  }

  return (
    <div
      style={{
        padding: "12px 14px",
        borderRadius: 14,
        background: "var(--km-subpanel, var(--surface))",
        border: subscribed
          ? "1px solid rgba(22, 163, 74, 0.42)"
          : "1px solid var(--km-border, var(--border))",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <i
            className={`bx ${subscribed ? "bxs-bell-ring" : "bx-bell"}`}
            style={{ fontSize: "1.2rem", color: subscribed ? "#16a34a" : "var(--km-accent-text, var(--gold))" }}
          />
          <div>
            <div style={{ fontSize: "0.86rem", fontWeight: 700, color: "var(--km-text, var(--fg))" }}>
              Pengingat Iuran Kas{" "}
              <span
                style={{
                  fontSize: "0.72rem",
                  fontWeight: 800,
                  padding: "2px 8px",
                  borderRadius: 999,
                  marginLeft: 4,
                  background: subscribed ? "rgba(22,163,74,0.16)" : "rgba(245,158,11,0.16)",
                  color: subscribed ? "#15803d" : "#b45309",
                }}
              >
                {subscribed ? "Aktif" : "Belum aktif"}
              </span>
            </div>
            <div style={{ fontSize: "0.74rem", color: "var(--km-text-muted, var(--fg-muted))" }}>
              {permission === "denied"
                ? "Izin notifikasi diblokir di browser. Buka pengaturan situs untuk mengizinkan kembali."
                : isIosNotInstalled
                ? "iPhone: Ketuk ikon Share di Safari lalu pilih \"Add to Home Screen\" untuk mengaktifkan notifikasi."
                : "Dapatkan pengingat otomatis setiap tanggal 25 pukul 08.00 WIB."}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleEnable}
          disabled={loading || permission === "denied"}
          style={{
            padding: "8px 14px",
            borderRadius: 10,
            border: subscribed ? "1px solid rgba(22,163,74,0.45)" : "none",
            background: subscribed
              ? "rgba(22,163,74,0.12)"
              : "linear-gradient(135deg, #ffb04a, #e9690c)",
            color: subscribed ? "#15803d" : "#1c1108",
            fontSize: "0.8rem",
            fontWeight: 800,
            cursor: loading || permission === "denied" ? "not-allowed" : "pointer",
            whiteSpace: "nowrap",
            opacity: permission === "denied" ? 0.6 : 1,
          }}
        >
          {loading ? "Mengaktifkan..." : subscribed ? "Notifikasi Aktif" : "Aktifkan notifikasi"}
        </button>
      </div>

      {feedback && (
        <div
          style={{
            fontSize: "0.78rem",
            fontWeight: 600,
            color:
              feedback.type === "success"
                ? "#15803d"
                : feedback.type === "error"
                ? "#dc2626"
                : "var(--km-accent-text, var(--gold))",
          }}
        >
          {feedback.msg}
        </div>
      )}
    </div>
  );
}
