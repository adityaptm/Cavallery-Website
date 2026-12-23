import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { getAdminSessionFromReq } from "@/lib/auth";
import { ensureDivisiPointsTable } from "@/lib/kasConfig";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureDivisiPointsTable();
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
