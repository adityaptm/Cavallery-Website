import { NextRequest, NextResponse } from "next/server";
import { jkt48Fetch, Jkt48ApiError, isJkt48ApiKeyConfigured } from "@/lib/jkt48";
import type {
  Jkt48ExclusiveRawResponse,
  Jkt48ExclusiveFlattenedResponse,
  ExclusiveFlattenedItem,
} from "@/types/jkt48";

const ERINE_KEYS = ["erine", "catherina", "catherine", "vallencia", "valencia"];

function isErineMember(name?: string): boolean {
  if (!name) return false;
  const lower = name.toLowerCase();
  return ERINE_KEYS.some((k) => lower.includes(k));
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    // Default Exclusive ID: EX79CB jika tidak disediakan
    const id = (searchParams.get("id") || "EX79CB").trim().replace(/[^a-zA-Z0-9_-]/g, "");

    // Validasi format tanggal (YYYY-MM-DD)
    const dateParam = searchParams.get("date");
    let date = dateParam ? dateParam.trim() : "";
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { success: false, error: "Format tanggal tidak valid. Gunakan format YYYY-MM-DD." },
        { status: 400 }
      );
    }

    if (!isJkt48ApiKeyConfigured()) {
      return NextResponse.json(
        {
          success: false,
          error: "JKT48CONNECT_API_KEY belum dikonfigurasi.",
          data: null,
        },
        { status: 503 }
      );
    }

    // Cache stok eksklusif: 30-60 detik (sesuai spesifikasi)
    const rawData = await jkt48Fetch<Jkt48ExclusiveRawResponse>(
      `/api/exclusives/${id}`,
      date ? { date } : {},
      { revalidate: 45 }
    );

    const sessions = Array.isArray(rawData?.sessions) ? rawData.sessions : [];

    // Filter KHUSUS Erine: Hanya sertakan lane milik Erine & sesi yang ada Erine
    const erineSessions = sessions
      .map((s) => {
        const rawLanes = Array.isArray(s?.lanes) ? s.lanes : [];
        const erineLanes = rawLanes.filter((l: any) => isErineMember(l.member_name));
        return {
          ...s,
          lanes: erineLanes,
        };
      })
      .filter((s) => s.lanes.length > 0);

    // Flatten logic khusus Erine
    const flattened: ExclusiveFlattenedItem[] = erineSessions.flatMap((s) => {
      return (s.lanes || []).map((l: any) => ({
        session: s.label || "Sesi",
        startTime: s.start_time || "",
        member: l.member_name || "Catherina Vallencia",
        status: l.status || "available",
      }));
    });

    // Hitung summary ketersediaan tiket khusus Erine
    let erineAvailable = 0;
    let erineSoldOut = 0;
    for (const item of flattened) {
      const st = (item.status || "").toLowerCase();
      if (st.includes("sold") || st.includes("habis")) {
        erineSoldOut++;
      } else {
        erineAvailable++;
      }
    }

    const responseData: Jkt48ExclusiveFlattenedResponse = {
      sales_status: rawData?.sales_status || "open",
      summary: {
        total_sessions: erineSessions.length,
        total_available: erineAvailable,
        total_sold_out: erineSoldOut,
      },
      sessions: erineSessions,
      purchase_url: rawData?.purchase_url || "https://jkt48.com",
      flattened,
    };

    return NextResponse.json({
      success: true,
      data: responseData,
    });
  } catch (error: any) {
    const status = error instanceof Jkt48ApiError ? error.status : 500;
    const isAuthErr = status === 401 || status === 403 || String(error?.message || "").toLowerCase().includes("autentikasi");
    if (isAuthErr) {
      // Return graceful empty response with purchase_url so UI remains usable without crashing
      const id = (new URL(req.url).searchParams.get("id") || "EX79CB").trim();
      return NextResponse.json({
        success: true,
        auth_notice:
          "Stok sesi real-time memerlukan paket JKT48Connect API yang mendukung endpoint exclusives. Anda tetap dapat mengecek ketersediaan langsung di website resmi JKT48.",
        data: {
          sales_status: "open",
          summary: { total_sessions: 0, total_available: 0, total_sold_out: 0 },
          sessions: [],
          purchase_url: `https://jkt48.com/purchase/exclusive?code=${encodeURIComponent(id)}`,
          flattened: [],
        },
      });
    }
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Gagal memuat data stok eksklusif.",
      },
      { status }
    );
  }
}
