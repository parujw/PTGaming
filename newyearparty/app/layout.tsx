import type { Metadata, Viewport } from "next";
import "./globals.css";

const site = process.env.NEXT_PUBLIC_SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: "พ.แพะ พาเฮ 2027 · ปาร์ตี้ปีใหม่ บขย.",
  description: "บัตรเชิญงานปีใหม่ บขย. ตอบรับเข้าร่วมงาน ดูกำหนดการ และจับฉลากแลกของขวัญธีม พ.",
  openGraph: {
    title: "พ.แพะ พาเฮ 2027",
    description: "พี่ให้ พี่ลุ้น พี่รวย! เปิดบัตรเชิญของคุณแล้วมาลุ้นจับฉลากแลกของขวัญ พ.",
    images: [{ url: "/art/og.jpg", width: 1200, height: 630 }],
    type: "website",
    locale: "th_TH",
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#2a0b52", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Kanit:wght@400;500;700;800;900&family=Sarabun:wght@400;600&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
