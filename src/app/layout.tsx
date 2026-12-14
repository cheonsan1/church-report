import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

const pretendard = localFont({
  src: "./fonts/PretendardVariable.woff2",
  variable: "--font-pretendard",
  display: "swap",
  weight: "45 920",
  fallback: [
    "-apple-system",
    "BlinkMacSystemFont",
    "Apple SD Gothic Neo",
    "Malgun Gothic",
    "Noto Sans KR",
    "system-ui",
    "sans-serif",
  ],
});

export const viewport: Viewport = {
  themeColor: "#1e3a5f",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: {
    default: "천산중앙교회 사역보고서",
    template: "%s · 천산중앙교회 사역보고서",
  },
  description: "천산중앙교회 주일학교·교구·소그룹 사역보고서 제출 및 조회 시스템",
  applicationName: "사역보고서",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "사역보고서",
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${pretendard.variable} h-full`}>
      <body className="canvas-glow flex min-h-full flex-col bg-canvas text-ink antialiased">
        <Header />
        <main className="w-full flex-1">
          <div className="mx-auto w-full max-w-6xl px-4 pb-14 pt-5 sm:px-6 sm:pt-8 lg:px-8">
            {children}
          </div>
        </main>
        <Footer />
      </body>
    </html>
  );
}
