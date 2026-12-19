import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Helpdesk & Tiket IT Cavallery",
  description:
    "Pusat bantuan dan pelaporan kendala teknis (error bayar kas, login, KTA digital, bug website) untuk seluruh anggota Cavallery.",
  openGraph: {
    title: "Helpdesk & Tiket IT | Cavallery",
    description: "Buat tiket laporan kendala agar ditangani oleh Divisi IT Cavallery.",
    url: "https://cavallery.id/helpdesk",
    images: ["https://cavallery.id/images/cava-logo-round.png"],
  },
};

export default function HelpdeskLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
