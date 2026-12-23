import { NextRequest, NextResponse } from "next/server";
import { getUserSessionFromReq } from "@/lib/auth";
import { appendKasRow } from "@/lib/googleSheets";
import { query } from "@/lib/mysql";
import { ensureKonfirmasiKasColumns, extractBaseMonthYear } from "@/lib/kasConfig";

// ── GET: Ambil riwayat kas user yang sedang login ──
export async function GET(req: NextRequest) {
  try {
    const session = getUserSessionFromReq(req);
    if (!session || session.type !== "anggota") {
      return NextResponse.json(
        { status: false, message: "Hanya anggota yang dapat mengakses riwayat kas" },
        { status: 401 }
      );
    }

    await ensureKonfirmasiKasColumns();

    const rows = await query<any[]>(
      "SELECT * FROM konfirmasi_kas WHERE anggota_id = ? ORDER BY id DESC",
      [session.id]
    );

    let lastUpdatedAt: string | null = null;
    if (rows && rows.length > 0) {
      const timestamps = rows
        .flatMap((r) => [r.verified_at, r.created_at])
        .filter(Boolean)
        .map((t) => new Date(t).getTime())
        .filter((n) => !isNaN(n));
      if (timestamps.length > 0) {
        lastUpdatedAt = new Date(Math.max(...timestamps)).toISOString();
      }
    }

    let monthlyStatus: any[] = [];
    let anggotaSejak: string | null = null;
    try {
      monthlyStatus = (await query<any[]>(
        "SELECT tahun, bulan, status, nominal FROM iuran_kas_bulanan WHERE anggota_id = ?",
        [session.id]
      )) || [];

      const angRows = await query<any[]>(
        "SELECT anggota_sejak, created_at FROM anggota WHERE id = ? LIMIT 1",
        [session.id]
      );
      if (angRows && angRows.length > 0) {
        anggotaSejak = angRows[0].anggota_sejak || angRows[0].created_at;
      }
    } catch {
      // ignore if table not yet populated
    }

    return NextResponse.json({
      status: true,
      data: rows || [],
      monthlyStatus,
      anggotaSejak,
      lastUpdatedAt,
    });
  } catch (error: any) {
    console.error("Get kas history error:", error);
    return NextResponse.json(
      { status: false, message: error?.message || "Gagal memuat riwayat kas" },
      { status: 500 }
    );
  }
}

// ── POST: Kirim konfirmasi pembayaran kas ──
export async function POST(req: NextRequest) {
  try {
    const session = getUserSessionFromReq(req);
    if (!session || session.type !== "anggota") {
      return NextResponse.json(
        { status: false, message: "Hanya anggota resmi yang dapat melakukan pembayaran kas" },
        { status: 401 }
      );
    }

    await ensureKonfirmasiKasColumns();

    const body = await req.json();
    const { periode, nominal, buktiBayarUrl, kodeVoucher, diskonVoucher } = body;

    const netNominal = Math.max(0, Number(nominal) || 0);
    const finalProofUrl = buktiBayarUrl ? buktiBayarUrl.trim() : (netNominal === 0 && kodeVoucher ? "VOUCHER_LUNAS" : "");

    if (!periode || (!finalProofUrl && netNominal > 0)) {
      return NextResponse.json(
        { status: false, message: "Periode dan bukti transfer wajib diisi" },
        { status: 400 }
      );
    }

    let finalPeriode = periode.trim();

    // Cegah dobel pembayaran per periode (kecuali pengajuan sebelumnya berstatus 'ditolak')
    const targetMonthYear = extractBaseMonthYear(finalPeriode);
    if (targetMonthYear) {
      const existingRows = await query<any[]>(
        `SELECT id, periode, status FROM konfirmasi_kas
         WHERE anggota_id = ? AND status IN ('pending', 'diverifikasi')`,
        [session.id]
      );
      const duplicate = (existingRows || []).find(
        (r) => extractBaseMonthYear(r.periode) === targetMonthYear
      );
      if (duplicate) {
        const statusLabel =
          duplicate.status === "diverifikasi"
            ? "sudah diterima/lunas"
            : "sedang menunggu verifikasi";
        return NextResponse.json(
          {
            status: false,
            message: `Pembayaran untuk periode ${targetMonthYear.toUpperCase()} ${statusLabel}. Tidak bisa mengirim ganda untuk periode yang sama.`,
          },
          { status: 409 }
        );
      }
    }

    // Jika menggunakan voucher, validasi dan tandai sebagai digunakan
    if (kodeVoucher) {
      const cleanVoucher = String(kodeVoucher).trim().toUpperCase();
      await query(`
        UPDATE kupon_anggota 
        SET status = 'digunakan', digunakan_pada = NOW() 
        WHERE anggota_id = ? 
          AND (UPPER(kode_kupon_unik) = ? OR kupon_id IN (SELECT id FROM kupon WHERE UPPER(kode_kupon) = ?))
          AND status = 'aktif'
        LIMIT 1
      `, [session.id, cleanVoucher, cleanVoucher]);

      const diskonText = diskonVoucher && Number(diskonVoucher) > 0 
        ? ` - Potongan Rp ${Number(diskonVoucher).toLocaleString("id-ID")}` 
        : "";
      finalPeriode = `${finalPeriode} [Voucher: ${cleanVoucher}${diskonText}]`;
    }

    // 1. Simpan ke Database — pakai AUTO_INCREMENT langsung (cepat, 1 query)
    const insertRes = await query<any>(
      `INSERT INTO konfirmasi_kas (anggota_id, periode, nominal, bukti_bayar_url, status) 
       VALUES (?, ?, ?, ?, 'pending')`,
      [session.id, finalPeriode, netNominal, finalProofUrl]
    );
    const insertedId: number = insertRes?.insertId ?? 0;

    // 2. Fetch data anggota untuk Google Sheets (paralel tidak perlu await blocking)
    const anggotaRows = await query<any[]>(
      "SELECT no_anggota, nama_lengkap, id_line FROM anggota WHERE id = ? LIMIT 1",
      [session.id]
    );
    const anggota = anggotaRows && anggotaRows.length > 0 ? anggotaRows[0] : null;

    if (anggota) {
      // 3. Fire-and-forget: Push ke Google Sheets Tab "Kas"
      appendKasRow({
        id: insertedId || 0,
        noAnggota: anggota.no_anggota || "-",
        namaAnggota: anggota.nama_lengkap,
        idLine: anggota.id_line,
        periode: finalPeriode,
        nominal: netNominal,
        status: "pending",
        buktiBayarUrl: finalProofUrl,
        createdAt: new Date(),
      }).catch((err) => console.error("Background Google Sheet Kas error:", err));
    }

    return NextResponse.json({
      status: true,
      message: netNominal === 0
        ? "Konfirmasi bebas kas dengan voucher berhasil dikirim! Menunggu verifikasi admin."
        : "Konfirmasi pembayaran kas berhasil dikirim! Menunggu verifikasi admin.",
    });
  } catch (error: any) {
    console.error("Kas submission error:", error);
    return NextResponse.json(
      { status: false, message: error?.message || "Terjadi kesalahan saat memproses kas" },
      { status: 500 }
    );
  }
}
