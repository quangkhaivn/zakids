import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import MobileTabBar from "@/components/layout/MobileTabBar";
import ChatButtons from "@/components/layout/ChatButtons";
import Analytics from "@/components/analytics/Analytics";
import { BRAND } from "@/lib/site-config";
import { getSettings } from "@/lib/settings";

// Nunito: chữ bo tròn, thân thiện, đủ dấu tiếng Việt
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin", "vietnamese"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: `${BRAND.name} – Quần áo trẻ em 0–12 tuổi, vải mềm an toàn, đổi size miễn phí`,
    template: `%s | ${BRAND.name}`,
  },
  description: BRAND.description,
  openGraph: {
    siteName: BRAND.name,
    locale: "vi_VN",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#167a62",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSettings();

  return (
    <html lang="vi" className={`${nunito.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Suspense fallback={<div className="h-28 bg-white" />}>
          <Header />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Footer />
        <ChatButtons zalo={settings.zalo} messenger={settings.messenger} />
        <MobileTabBar zalo={settings.zalo} />
        <Analytics />
      </body>
    </html>
  );
}
