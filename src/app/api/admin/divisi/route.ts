import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { getAdminSessionFromReq } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json({ status: false, message: "Akses ditolak." }, { status: 401 });
  }

  try {
    const rows =
      (await query<any[]>(
        `SELECT d.id, d.nama, d.created_at,
          COUNT(p.id) AS total_penilai,
          COALESCE(AVG(p.nilai), 0) AS rata_nilai
         FROM \`divisi\` d
         LEFT JOIN \`penilaian_divisi\` p ON p.divisi_id = d.id
         GROUP BY d.id, d.nama, d.created_at
         ORDER BY d.nama ASC`
      )) || [];
    return NextResponse.json({ status: true, data: rows });
  } catch (err: any) {
    return NextResponse.json({ status: false, message: err?.message || "Gagal memuat divisi" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json({ status: false, message: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const nama = String(body.nama || "").trim();
    if (!nama || nama.length > 100) {
      return NextResponse.json({ status: false, message: "Nama divisi wajib diisi (maks. 100 karakter)." }, { status: 400 });
    }

    const res: any = await query("INSERT INTO `divisi` (`nama`) VALUES (?)", [nama]);
    if (!res) {
      return NextResponse.json({ status: false, message: "Divisi gagal ditambahkan (mungkin nama sudah ada)." }, { status: 400 });
    }
    return NextResponse.json({ status: true, id: res.insertId, message: `Divisi "${nama}" berhasil ditambahkan.` });
  } catch (err: any) {
    return NextResponse.json({ status: false, message: err?.message || "Gagal menambah divisi" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json({ status: false, message: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const id = Number(body.id);
    const nama = String(body.nama || "").trim();
    if (!Number.isInteger(id) || id <= 0 || !nama || nama.length > 100) {
      return NextResponse.json({ status: false, message: "ID atau nama divisi tidak valid." }, { status: 400 });
    }

    await query("UPDATE `divisi` SET `nama` = ? WHERE `id` = ?", [nama, id]);
    return NextResponse.json({ status: true, message: "Nama divisi berhasil diperbarui." });
  } catch (err: any) {
    return NextResponse.json({ status: false, message: err?.message || "Gagal mengubah divisi" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json({ status: false, message: "Akses ditolak." }, { status: 401 });
  }

  try {
    const id = Number(req.nextUrl.searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ status: false, message: "ID divisi tidak valid." }, { status: 400 });
    }

    await query("DELETE FROM `divisi` WHERE `id` = ?", [id]);
    return NextResponse.json({ status: true, message: "Divisi berhasil dihapus." });
  } catch (err: any) {
    return NextResponse.json({ status: false, message: err?.message || "Gagal menghapus divisi" }, { status: 500 });
  }
}
