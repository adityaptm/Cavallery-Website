import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { getUserSessionFromReq } from "@/lib/auth";
import { getCurrentJakartaMonthYear } from "@/lib/kasShared";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = getUserSessionFromReq(req);
    const jakarta = getCurrentJakartaMonthYear();
    const tahunParam = parseInt(req.nextUrl.searchParams.get("tahun") || String(jakarta.tahun), 10);
    const tahun = !isNaN(tahunParam) && tahunParam >= 2020 && tahunParam <= 2035 ? tahunParam : jakarta.tahun;

    const divisions =
      (await query<any[]>(
        `SELECT d.id, d.nama,
          COUNT(p.id) AS total_penilai,
          COALESCE(AVG(p.nilai), 0) AS rata_nilai
         FROM \`divisi\` d
         LEFT JOIN \`penilaian_divisi\` p
           ON p.divisi_id = d.id AND p.tahun = ?
         GROUP BY d.id, d.nama
         ORDER BY d.nama ASC`,
        [tahun]
      )) || [];

    let myRating: any = null;
    if (session && session.type === "anggota") {
      const mine = await query<any[]>(
        `SELECT p.id, p.divisi_id, d.nama AS nama_divisi, p.tahun, p.nilai, p.alasan, p.updated_at
         FROM \`penilaian_divisi\` p
         JOIN \`divisi\` d ON d.id = p.divisi_id
         WHERE p.member_id = ? AND p.tahun = ?
         LIMIT 1`,
        [session.id, tahun]
      );
      if (mine && mine.length > 0) {
        myRating = mine[0];
      }
    }

    return NextResponse.json({
      status: true,
      tahun,
      divisions,
      myRating,
    });
  } catch (err: any) {
    console.error("[GET /api/kas/penilaian-divisi] error:", err?.message);
    return NextResponse.json(
      { status: false, message: "Gagal memuat data divisi dan penilaian." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = getUserSessionFromReq(req);
  if (!session || session.type !== "anggota") {
    return NextResponse.json(
      { status: false, message: "Silakan login sebagai anggota untuk memberi penilaian divisi." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const divisiId = Number(body.divisi_id);
    const nilai = Number(body.nilai);
    const alasan = String(body.alasan || "").trim();
    const jakarta = getCurrentJakartaMonthYear();
    const tahunParam = Number(body.tahun || jakarta.tahun);
    const tahun = !isNaN(tahunParam) && tahunParam >= 2020 && tahunParam <= 2035 ? tahunParam : jakarta.tahun;

    if (!Number.isInteger(divisiId) || divisiId <= 0) {
      return NextResponse.json({ status: false, message: "Pilih salah satu divisi." }, { status: 400 });
    }
    if (!Number.isInteger(nilai) || nilai < 1 || nilai > 5) {
      return NextResponse.json({ status: false, message: "Nilai harus berupa angka 1 sampai 5." }, { status: 400 });
    }
    if (!alasan) {
      return NextResponse.json({ status: false, message: "Alasan penilaian wajib diisi." }, { status: 400 });
    }
    if (alasan.length > 500) {
      return NextResponse.json({ status: false, message: "Alasan maksimal 500 karakter." }, { status: 400 });
    }

    // Pastikan divisi ada di tabel `divisi`
    const divRows = await query<any[]>("SELECT id, nama FROM `divisi` WHERE id = ? LIMIT 1", [divisiId]);
    if (!divRows || divRows.length === 0) {
      return NextResponse.json({ status: false, message: "Divisi yang dipilih tidak ditemukan." }, { status: 404 });
    }

    // Prepared statement upsert: satu penilaian per member per tahun
    await query(
      `INSERT INTO \`penilaian_divisi\` (\`member_id\`, \`divisi_id\`, \`tahun\`, \`nilai\`, \`alasan\`)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         \`divisi_id\` = VALUES(\`divisi_id\`),
         \`nilai\` = VALUES(\`nilai\`),
         \`alasan\` = VALUES(\`alasan\`),
         \`updated_at\` = CURRENT_TIMESTAMP`,
      [session.id, divisiId, tahun, nilai, alasan]
    );

    return NextResponse.json({
      status: true,
      message: `Penilaian untuk ${divRows[0].nama} (${tahun}) berhasil disimpan!`,
    });
  } catch (err: any) {
    console.error("[POST /api/kas/penilaian-divisi] error:", err?.message);
    return NextResponse.json(
      { status: false, message: "Gagal menyimpan penilaian divisi." },
      { status: 500 }
    );
  }
}
