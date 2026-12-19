import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionFromReq } from "@/lib/auth";
import { query, isMySqlConfigured } from "@/lib/mysql";
import {
  ensureLineBotCommandsTable,
  getAllLineBotCommands,
} from "@/lib/lineBotCommandsDb";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const list = await getAllLineBotCommands();
    return NextResponse.json({ success: true, data: list });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  if (!isMySqlConfigured()) {
    return NextResponse.json({ success: false, message: "Database tidak terkonfigurasi" }, { status: 503 });
  }

  try {
    await ensureLineBotCommandsTable();
    const body = await req.json();
    const keyword = String(body.keyword || "").trim().toLowerCase();
    const aliases = Array.isArray(body.aliases)
      ? body.aliases.map((s: any) => String(s).trim().toLowerCase()).filter(Boolean)
      : String(body.aliases || keyword)
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);

    if (!keyword || !body.title || !body.button_label || !body.button_url) {
      return NextResponse.json(
        { success: false, message: "Keyword, judul, label tombol, dan URL wajib diisi" },
        { status: 400 }
      );
    }

    const res: any = await query(
      `INSERT INTO \`line_bot_commands\`
       (\`keyword\`, \`aliases\`, \`title\`, \`subtitle\`, \`description\`, \`button_label\`, \`button_url\`, \`header_color\`, \`button_color\`, \`is_active\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        keyword,
        JSON.stringify(aliases.length > 0 ? aliases : [keyword]),
        String(body.title).trim(),
        String(body.subtitle || "Cavallery Bot").trim(),
        String(body.description || "").trim(),
        String(body.button_label).trim(),
        String(body.button_url).trim(),
        String(body.header_color || "#FF6B1A").trim(),
        String(body.button_color || "#FF6B1A").trim(),
        body.is_active === false ? 0 : 1,
      ]
    );

    return NextResponse.json({
      success: true,
      message: "Keyword Bot LINE berhasil ditambahkan!",
      id: res?.insertId,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || "Gagal menambah keyword" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  if (!isMySqlConfigured()) {
    return NextResponse.json({ success: false, message: "Database tidak terkonfigurasi" }, { status: 503 });
  }

  try {
    await ensureLineBotCommandsTable();
    const body = await req.json();
    const id = Number(body.id);
    if (!id) {
      return NextResponse.json({ success: false, message: "ID wajib diisi" }, { status: 400 });
    }

    const keyword = String(body.keyword || "").trim().toLowerCase();
    const aliases = Array.isArray(body.aliases)
      ? body.aliases.map((s: any) => String(s).trim().toLowerCase()).filter(Boolean)
      : String(body.aliases || keyword)
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);

    await query(
      `UPDATE \`line_bot_commands\`
       SET \`keyword\` = ?, \`aliases\` = ?, \`title\` = ?, \`subtitle\` = ?, \`description\` = ?, \`button_label\` = ?, \`button_url\` = ?, \`header_color\` = ?, \`button_color\` = ?, \`is_active\` = ?
       WHERE \`id\` = ?`,
      [
        keyword,
        JSON.stringify(aliases.length > 0 ? aliases : [keyword]),
        String(body.title || "").trim(),
        String(body.subtitle || "Cavallery Bot").trim(),
        String(body.description || "").trim(),
        String(body.button_label || "").trim(),
        String(body.button_url || "").trim(),
        String(body.header_color || "#FF6B1A").trim(),
        String(body.button_color || "#FF6B1A").trim(),
        body.is_active === false ? 0 : 1,
        id,
      ]
    );

    return NextResponse.json({ success: true, message: "Keyword Bot LINE berhasil diperbarui!" });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || "Gagal memperbarui keyword" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  if (!isMySqlConfigured()) {
    return NextResponse.json({ success: false, message: "Database tidak terkonfigurasi" }, { status: 503 });
  }

  try {
    await ensureLineBotCommandsTable();
    const id = Number(req.nextUrl.searchParams.get("id"));
    if (!id) {
      return NextResponse.json({ success: false, message: "ID wajib diisi" }, { status: 400 });
    }
    await query("DELETE FROM `line_bot_commands` WHERE `id` = ?", [id]);
    return NextResponse.json({ success: true, message: "Keyword Bot LINE berhasil dihapus!" });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || "Gagal menghapus keyword" }, { status: 500 });
  }
}
