import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { getAdminSessionFromReq } from "@/lib/auth";
import { ensureDivisiPointsTable } from "@/lib/kasConfig";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureDivisiPointsTable();
    // Gabungkan poin/bintang live dari `penilaian_divisi` (tabel `divisi`)
    // agar setiap kali member menilai langsung berubah realtime
    const liveRows =
      (await query<any[]>(
        `SELECT
           d.id,
           d.nama AS nama_divisi,
           COALESCE(SUM(p.nilai), 0) AS total_bintang,
           COALESCE(AVG(p.nilai), 0) AS avg_bintang,
           COUNT(p.id) AS total_penilai,
           COALESCE(dk.points, 0) AS base_points,
           COALESCE(dk.stars, 0) AS base_stars,
           dk.catatan,
           dk.updated_by,
           COALESCE(MAX(p.updated_at), dk.updated_at) AS updated_at
         FROM \`divisi\` d
         LEFT JOIN \`penilaian_divisi\` p ON p.divisi_id = d.id
         LEFT JOIN \`divisi_kas_points\` dk ON dk.nama_divisi = d.nama
         GROUP BY d.id, d.nama, dk.points, dk.stars, dk.catatan, dk.updated_by, dk.updated_at
         ORDER BY (COALESCE(SUM(p.nilai), 0) + COALESCE(dk.points, 0)) DESC,
                  COALESCE(AVG(p.nilai), dk.stars, 0) DESC,
                  d.nama ASC`
      )) || [];

    if (liveRows.length > 0) {
      const merged = liveRows.map((r) => {
        const totalPenilai = Number(r.total_penilai || 0);
        const totalBintang = Number(r.total_bintang || 0);
        const basePoints = Number(r.base_points || 0);
        return {
          id: r.id,
          nama_divisi: r.nama_divisi,
          points: totalBintang + basePoints,
          stars: totalPenilai > 0 ? Number(r.avg_bintang || 0) : Number(r.base_stars || 0),
          total_penilai: totalPenilai,
          catatan: r.catatan,
          updated_by: r.updated_by,
          updated_at: r.updated_at,
        };
      });
      return NextResponse.json({ status: true, data: merged });
    }

    const rows =
      (await query<any[]>(
        `SELECT id, nama_divisi, points, stars, catatan, updated_by, updated_at
         FROM \`divisi_kas_points\`
         ORDER BY points DESC, stars DESC, nama_divisi ASC`
      )) || [];
    return NextResponse.json({ status: true, data: rows });
  } catch (err: any) {
    return NextResponse.json(
      { status: false, message: err?.message || "Gagal memuat nilai divisi" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json(
      { status: false, message: "Hanya admin yang dapat mengubah poin/bintang divisi." },
      { status: 401 }
    );
  }

  try {
    await ensureDivisiPointsTable();
    const body = await req.json();
    const id = Number(body.id);
    const points = Math.max(0, Math.round(Number(body.points) || 0));
    const stars = Math.min(5, Math.max(0, Number(body.stars) || 0));
    const catatan = body.catatan ? String(body.catatan).trim().slice(0, 255) : null;

    if (isNaN(id) || id <= 0) {
      return NextResponse.json({ status: false, message: "ID divisi tidak valid" }, { status: 400 });
    }

    await query(
      `UPDATE \`divisi_kas_points\`
       SET \`points\` = ?, \`stars\` = ?, \`catatan\` = ?, \`updated_by\` = ?
       WHERE \`id\` = ?`,
      [points, stars, catatan, admin.nama || admin.username || "Admin", id]
    );

    return NextResponse.json({ status: true, message: "Nilai divisi berhasil diperbarui!" });
  } catch (err: any) {
    return NextResponse.json(
      { status: false, message: err?.message || "Gagal memperbarui nilai divisi" },
      { status: 500 }
    );
  }
}
