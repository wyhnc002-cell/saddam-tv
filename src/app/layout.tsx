import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Cairo } from "next/font/google";
import "./globals.css";
import SwRegister from "@/components/SwRegister";

const cairo = Cairo({ subsets: ["arabic", "latin"], weight: ["400", "600", "700", "800", "900"], variable: "--font-cairo" });

export const metadata: Metadata = {
  title: "SADDAM TV",
  description: "SADDAM — تطبيق ذهبي للبث المباشر والأفلام والمسلسلات عبر Xtream Codes",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-512.png", apple: "/icon-512.png" },
};

export const viewport: Viewport = {
  themeColor: "#05080f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body className={`${cairo.variable} bg-[#05080f] font-[family-name:var(--font-cairo)] text-white antialiased`}>
        {children}
        <SwRegister />
      </body>
    </html>
  );
}
