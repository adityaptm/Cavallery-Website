import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { query, isMySqlConfigured } from "@/lib/mysql";
import { getUserSessionFromReq, getAdminSessionFromReq } from "@/lib/auth";

const isVercel = process.env.VERCEL === "1";
const DATA_DIR = isVercel ? "/tmp" : path.join(process.cwd(), "src", "data");
const TICKETS_PATH = path.join(DATA_DIR, "tickets.json");

let ticketsSchemaEnsured = false;

async function ensureTicketsSchema() {
  if (!isMySqlConfigured() || ticketsSchemaEnsured) return;
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS \`tickets\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`date_label\` VARCHAR(50) NULL,
        \`name\` VARCHAR(150) NOT NULL,
        \`no_anggota\` VARCHAR(50) DEFAULT '-',
        \`kategori\` VARCHAR(100) DEFAULT 'Kritik & Saran',
        \`pesan\` TEXT NOT NULL,
        \`divisi\` VARCHAR(100) DEFAULT '-',
        \`status\` VARCHAR(50) DEFAULT 'Pending',
        \`feedback\` TEXT NULL,
        \`reviewed_by\` VARCHAR(100) NULL,
        \`image_url\` TEXT NULL,
        \`is_active\` TINYINT(1) DEFAULT 1,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    try { await query("ALTER TABLE `tickets` ADD COLUMN `status` VARCHAR(50) DEFAULT 'Pending'"); } catch {}
    try { await query("ALTER TABLE `tickets` ADD COLUMN `feedback` TEXT NULL"); } catch {}
    try { await query("ALTER TABLE `tickets` ADD COLUMN `reviewed_by` VARCHAR(100) NULL"); } catch {}
    try { await query("ALTER TABLE `tickets` ADD COLUMN `image_url` TEXT NULL"); } catch {}
    ticketsSchemaEnsured = true;
  } catch (err: any) {
    console.warn("[ensureTicketsSchema] notice:", err?.message);
  }
}

function ensureDataDirectory() {
  const dir = path.dirname(TICKETS_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function readTicketsLocal(): any[] {
  ensureDataDirectory();
  if (fs.existsSync(TICKETS_PATH)) {
    try {
      const content = fs.readFileSync(TICKETS_PATH, "utf-8");
      return JSON.parse(content);
    } catch (e) {
      console.error("Error reading tickets.json:", e);
    }
  }
  return [];
}

function writeTicketsLocal(data: any[]) {
  ensureDataDirectory();
  fs.writeFileSync(TICKETS_PATH, JSON.stringify(data, null, 2), "utf-8");
}

export async function GET(request: NextRequest) {
  try {
    const mine = request.nextUrl.searchParams.get("mine") === "1";

    if (isMySqlConfigured()) {
      await ensureTicketsSchema();

      if (mine) {
        const session = getUserSessionFromReq(request);
        if (!session) {
          return NextResponse.json({ status: false, message: "Silakan login terlebih dahulu", data: [] }, { status: 401 });
        }

        const noAnggota = session.noAnggota || "";
        const nama = session.nama || "";
        const rows = await query<any[]>(
          "SELECT * FROM `tickets` WHERE (`no_anggota` = ? AND `no_anggota` != '-' AND `no_anggota` != '') OR `name` = ? ORDER BY `id` DESC",
          [noAnggota, nama]
        );
        const formatted = (rows || []).map((r) => ({
          id: r.id,
          date: r.date_label || r.created_at,
          name: r.name,
          no_anggota: r.no_anggota || "-",
          kategori: r.kategori || "Kritik & Saran",
          pesan: r.pesan,
          divisi: r.divisi || "-",
          status: r.status || "Pending",
          feedback: r.feedback || null,
          reviewed_by: r.reviewed_by || null,
          image_url: r.image_url || null,
          created_at: r.created_at,
        }));
        return NextResponse.json({ status: true, data: formatted });
      }

      const rows = await query<any[]>("SELECT * FROM `tickets` ORDER BY `id` DESC");
      if (rows && Array.isArray(rows)) {
        const formatted = rows.map((r) => ({
          id: r.id,
          date: r.date_label || r.created_at,
          name: r.name,
          no_anggota: r.no_anggota || "-",
          kategori: r.kategori || "Lainnya",
          pesan: r.pesan,
          divisi: r.divisi || "-",
          status: r.status || "Pending",
          feedback: r.feedback || null,
          reviewed_by: r.reviewed_by || null,
          image_url: r.image_url || null,
          created_at: r.created_at,
        }));
        return NextResponse.json(formatted);
      }
    }

    const localData = readTicketsLocal();
    if (mine) {
      return NextResponse.json({ status: true, data: localData });
    }
    return NextResponse.json(localData);
  } catch (e) {
    console.error("Error fetching tickets:", e);
    return NextResponse.json(readTicketsLocal());
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = getUserSessionFromReq(request);
    let name = "";
    let no_anggota = "";
    let kategori = "";
    let pesan = "";
    let divisi = "-";
    let image_url: string | null = null;

    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("form-data") || contentType.includes("multipart")) {
      const formData = await request.formData();
      name = (formData.get("Nama") as string) || (formData.get("name") as string) || session?.nama || "Anonymous";
      no_anggota = (formData.get("no_anggota") as string) || session?.noAnggota || "-";
      kategori = (formData.get("kategori") as string) || "Kritik & Saran";
      pesan = (formData.get("pesan") as string) || "";
      divisi = (formData.get("divisi") as string) || "-";
      image_url = ((formData.get("image_url") as string) || "").trim() || null;
    } else {
      const json = await request.json();
      name = json.Nama || json.name || session?.nama || "Anonymous";
      no_anggota = json.no_anggota || session?.noAnggota || "-";
      kategori = json.kategori || "Kritik & Saran";
      pesan = json.pesan || "";
      divisi = json.divisi || "-";
      image_url = typeof json.image_url === "string" && json.image_url.trim() ? json.image_url.trim() : null;
    }

    if (!pesan.trim()) {
      return NextResponse.json({ status: false, message: "Pesan tidak boleh kosong" }, { status: 400 });
    }

    const now = new Date().toISOString();
    const dateLabel = new Date().toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

    let insertedId: number | null = null;
    if (isMySqlConfigured()) {
      await ensureTicketsSchema();
      const res: any = await query(
        "INSERT INTO `tickets` (`date_label`, `name`, `no_anggota`, `kategori`, `pesan`, `divisi`, `image_url`, `status`, `is_active`) VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending', 1)",
        [dateLabel, name.trim(), no_anggota.trim(), kategori.trim(), pesan.trim(), divisi.trim(), image_url]
      );
      insertedId = res?.insertId || null;
    }

    const data = readTicketsLocal();
    const newEntry = {
      id: insertedId || (data.length > 0 ? Math.max(...data.map((d: any) => d.id || 0)) + 1 : 1),
      date: now,
      name: name.trim(),
      no_anggota: no_anggota.trim(),
      kategori: kategori.trim(),
      pesan: pesan.trim(),
      divisi: divisi.trim(),
      image_url,
      status: "Pending",
      feedback: null,
    };
    data.unshift(newEntry);
    writeTicketsLocal(data);

    return NextResponse.json({ status: true, message: "Kritik & saran berhasil dikirim!", data: newEntry });
  } catch (error: any) {
    console.error("POST Ticket Error:", error);
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const json = await request.json();
    const { id, divisi, status, feedback, name, pesan, kategori, no_anggota } = json;

    if (!id) return NextResponse.json({ status: false, message: "ID required" }, { status: 400 });

    const admin = getAdminSessionFromReq(request);
    const reviewer = admin?.nama || admin?.username || null;

    if (isMySqlConfigured()) {
      await ensureTicketsSchema();
      await query(
        `UPDATE \`tickets\`
         SET \`name\` = COALESCE(?, \`name\`),
             \`no_anggota\` = COALESCE(?, \`no_anggota\`),
             \`kategori\` = COALESCE(?, \`kategori\`),
             \`pesan\` = COALESCE(?, \`pesan\`),
             \`divisi\` = COALESCE(?, \`divisi\`),
             \`status\` = COALESCE(?, \`status\`),
             \`feedback\` = COALESCE(?, \`feedback\`),
             \`reviewed_by\` = COALESCE(?, \`reviewed_by\`)
         WHERE \`id\` = ?`,
        [
          name ?? null,
          no_anggota ?? null,
          kategori ?? null,
          pesan ?? null,
          divisi ?? null,
          status ?? null,
          feedback !== undefined ? feedback : null,
          reviewer,
          id,
        ]
      );
    }

    const data = readTicketsLocal();
    const index = data.findIndex((item: any) => item.id === Number(id));
    if (index !== -1) {
      data[index] = { ...data[index], ...json };
      writeTicketsLocal(data);
    }

    return NextResponse.json({ status: true, message: "Tiket berhasil diperbarui!" });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) return NextResponse.json({ status: false, message: "ID required" }, { status: 400 });

    if (isMySqlConfigured()) {
      await ensureTicketsSchema();
      await query("DELETE FROM `tickets` WHERE `id`=?", [id]);
    }

    const data = readTicketsLocal();
    const filtered = data.filter((item: any) => item.id !== Number(id));
    writeTicketsLocal(filtered);

    return NextResponse.json({ status: true, message: "Deleted" });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
