import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs";
import { saveFileToDb, syncLocalUploadsToDb } from "@/lib/mysqlStorage";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ status: false, message: "File tidak ditemukan" }, { status: 400 });
    }

    // Validate mime type (JPG, PNG, WebP, PDF)
    const validMimes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/jpg",
      "application/pdf",
    ];
    const extLower = (file.name.split(".").pop() || "").toLowerCase();
    const validExts = ["jpg", "jpeg", "png", "webp", "pdf"];
    if (!validMimes.includes(file.type) && !validExts.includes(extLower)) {
      return NextResponse.json(
        { status: false, message: "Format file harus JPG, PNG, WebP, atau PDF." },
        { status: 400 }
      );
    }

    // Max 5MB (konsisten dengan validasi client)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { status: false, message: "Ukuran file maksimal 5MB." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadsDir = path.join(process.cwd(), "public", "uploads", "bukti");
    try {
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
    } catch {}

    const ext = file.name.split(".").pop() || "jpg";
    const filename = `bukti-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
    const filePath = path.join(uploadsDir, filename);

    // 1. Simpan ke disk lokal (sebagai cache jika filesystem writable)
    try {
      fs.writeFileSync(filePath, buffer);
    } catch (fsErr: any) {
      console.warn("[Upload] Warning: Cannot write to disk, using DB only:", fsErr?.message);
    }

    // 2. SIMPAN KE DATABASE MYSQL (Backup lokal, jika koneksi drive offline)
    await saveFileToDb({
      buffer,
      filename,
      folder: "bukti",
      mimeType: file.type || "image/jpeg",
    });

    // Jalankan background sync file lama jika belum masuk database
    syncLocalUploadsToDb().catch(() => {});

    // 3. SIMPAN KE GOOGLE DRIVE VIA APPS SCRIPT (Agar foto nota permanen, ada link drive di spreadsheet & website)
    let driveUrl = "";
    let driveViewUrl = "";
    try {
      const { uploadFileToGoogleDrive } = await import("@/lib/googleSheets");
      const driveRes = await uploadFileToGoogleDrive({
        filename,
        mimeType: file.type || "image/jpeg",
        buffer,
        folderName: "Cavallery Bukti & Nota",
      });

      if (driveRes.status && (driveRes.url || driveRes.viewUrl)) {
        driveUrl = driveRes.directUrl || driveRes.url || "";
        driveViewUrl = driveRes.viewUrl || driveUrl;
        console.log(`[Upload] File ${filename} berhasil disimpan ke Google Drive:`, driveViewUrl);
      } else {
        console.warn("[Upload] Google Drive upload gagal/belum dikonfigurasi, gunakan fallback lokal:", driveRes.message);
      }
    } catch (driveErr: any) {
      console.warn("[Upload] Warning saat upload ke Google Drive:", driveErr?.message);
    }

    const publicUrl = driveUrl || `/uploads/bukti/${filename}`;

    return NextResponse.json({
      status: true,
      url: publicUrl,
      viewUrl: driveViewUrl || publicUrl,
      driveUrl: driveViewUrl || "",
      storage: driveUrl ? "google_drive" : "mysql_local",
      message: driveUrl
        ? "Bukti bayar / nota berhasil disimpan permanen ke Google Drive & Database"
        : "Bukti bayar / nota berhasil disimpan ke database",
    });
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { status: false, message: error?.message || "Gagal mengunggah file" },
      { status: 500 }
    );
  }
}

