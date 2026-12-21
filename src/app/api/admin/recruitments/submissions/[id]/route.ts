import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionFromReq } from "@/lib/auth";
import { getSubmissionDetail, updateSubmissionStatus } from "@/lib/dynamicRecruitment";
import { moveToTrash } from "@/lib/trash";
import { query } from "@/lib/mysql";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = getAdminSessionFromReq(request);
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const subId = Number(id);
    if (isNaN(subId)) {
      return NextResponse.json({ success: false, message: "ID tidak valid" }, { status: 400 });
    }

    const detail = await getSubmissionDetail(subId);
    if (!detail) {
      return NextResponse.json({ success: false, message: "Data pendaftar tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: detail });
  } catch (error: any) {
    console.error("[API submission detail GET] Error:", error);
    return NextResponse.json({ success: false, message: error?.message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = getAdminSessionFromReq(request);
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const subId = Number(id);
    if (isNaN(subId)) {
      return NextResponse.json({ success: false, message: "ID tidak valid" }, { status: 400 });
    }

    const body = await request.json();
    const { status, notes, full_name, nickname, city, whatsapp, line_id, division } = body;

    if (status !== undefined && !["pending", "approved", "rejected"].includes(status)) {
      return NextResponse.json({ success: false, message: "Status tidak valid" }, { status: 400 });
    }

    const updates: string[] = [];
    const values: any[] = [];

    if (status !== undefined) {
      updates.push("status = ?");
      values.push(status);
    }
    if (notes !== undefined) {
      updates.push("notes = ?");
      values.push(notes || null);
    }
    if (full_name !== undefined && String(full_name).trim()) {
      updates.push("full_name = ?");
      values.push(String(full_name).trim());
    }
    if (nickname !== undefined) {
      updates.push("nickname = ?");
      values.push(nickname ? String(nickname).trim() : null);
    }
    if (city !== undefined) {
      updates.push("city = ?");
      values.push(String(city || "-").trim());
    }
    if (whatsapp !== undefined) {
      updates.push("whatsapp = ?");
      values.push(String(whatsapp || "-").trim());
    }
    if (line_id !== undefined) {
      updates.push("line_id = ?");
      values.push(line_id ? String(line_id).trim() : null);
    }
    if (division !== undefined) {
      updates.push("division = ?");
      values.push(division ? String(division).trim() : null);
    }

    if (updates.length === 0) {
      return NextResponse.json({ success: false, message: "Tidak ada data yang diubah." }, { status: 400 });
    }

    values.push(subId);
    const res: any = await query(
      `UPDATE recruitment_submissions SET ${updates.join(", ")} WHERE id = ?`,
      values
    );
    const ok = Boolean(res && res.affectedRows > 0);
    if (!ok) {
      return NextResponse.json({ success: false, message: "Gagal memperbarui data pendaftar." }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "Data pendaftar berhasil diperbarui!" });
  } catch (error: any) {
    console.error("[API submission status PATCH] Error:", error);
    return NextResponse.json({ success: false, message: error?.message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = getAdminSessionFromReq(request);
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const subId = Number(id);
    if (isNaN(subId)) {
      return NextResponse.json({ success: false, message: "ID tidak valid" }, { status: 400 });
    }

    // Backup to admin_trash before deleting
    const detail = await getSubmissionDetail(subId);
    if (detail) {
      try {
        await moveToTrash({
          entity_type: "recruitment_submissions",
          entity_id: subId,
          title: `Pendaftar: ${detail.full_name} (${detail.role_id})`,
          payload: detail,
          deleted_by: admin.username || admin.nama || "admin",
        });
      } catch {
        // Ignore trash error
      }
    }

    const res: any = await query("DELETE FROM recruitment_submissions WHERE id = ?", [subId]);
    const ok = Boolean(res && res.affectedRows > 0);

    // Sinkronkan hapus ke role_applications jika berasal dari pendaftar yang sama
    if (detail) {
      try {
        await query(
          `DELETE FROM \`role_applications\`
           WHERE (\`nama_anggota\` = ? OR (\`id_line\` IS NOT NULL AND \`id_line\` = ?))
             AND (\`divisi\` = ? OR \`alasan\` = ?)`,
          [detail.full_name || "", detail.line_id || "", detail.division || "", detail.reason || ""]
        );
      } catch {}
    }

    if (!ok) {
      return NextResponse.json({ success: false, message: "Gagal menghapus pendaftar." }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "Pendaftar berhasil dihapus (tersimpan di trash)!" });
  } catch (error: any) {
    console.error("[API submission DELETE] Error:", error);
    return NextResponse.json({ success: false, message: error?.message }, { status: 500 });
  }
}
