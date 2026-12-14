import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionFromReq } from "@/lib/auth";
import {
  getJoinPageMasterData,
  saveJoinPageMasterData,
  DEFAULT_JOIN_PAGE_MASTER_DATA,
  type JoinPageMasterData,
} from "@/lib/joinPageMasterData";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await getJoinPageMasterData();
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as JoinPageMasterData;
    if (
      !body ||
      !Array.isArray(body.requirements) ||
      !Array.isArray(body.divisions) ||
      !Array.isArray(body.selectionSteps) ||
      !Array.isArray(body.faqGroups)
    ) {
      return NextResponse.json(
        { success: false, message: "Format master data tidak valid" },
        { status: 400 }
      );
    }

    await saveJoinPageMasterData(body, admin.nama || admin.username || "Admin");
    return NextResponse.json({
      success: true,
      message: "Master data halaman /join berhasil disimpan!",
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    await saveJoinPageMasterData(
      DEFAULT_JOIN_PAGE_MASTER_DATA,
      admin.nama || admin.username || "Admin"
    );
    return NextResponse.json({
      success: true,
      message: "Master data dikembalikan ke isi bawaan!",
      data: DEFAULT_JOIN_PAGE_MASTER_DATA,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message }, { status: 500 });
  }
}
