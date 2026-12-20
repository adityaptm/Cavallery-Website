import type { Metadata } from "next";
import { Fraunces } from "next/font/google";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Bergabung Bersama Cavallery",
  description:
    "Pendaftaran resmi pengurus dan komunitas Cavallery, fanbase resmi Erine JKT48. Lihat syarat, pilihan divisi, alur seleksi, dan FAQ.",
  openGraph: {
    title: "Cavallery | Bergabung Bersama Komunitas Cavallery",
    description:
      "Pendaftaran resmi pengurus dan komunitas Cavallery untuk mendukung Erine JKT48.",
    url: "https://cavallery.id/join",
    type: "website",
    images: ["https://cavallery.id/images/cava-logo-round.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Cavallery | Bergabung Bersama Komunitas Cavallery",
    description:
      "Pendaftaran resmi pengurus dan komunitas Cavallery untuk mendukung Erine JKT48.",
    images: ["https://cavallery.id/images/cava-logo-round.png"],
  },
};

export default function JoinLayout({ children }: { children: React.ReactNode }) {
  return <div className={fraunces.variable}>{children}</div>;
}
