import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_KR } from "next/font/google";
import Link from "next/link";
import { siteUrl } from "@/lib/data";
import "./globals.css";

const font = IBM_Plex_Sans_KR({ weight: ["400", "500", "700"], subsets: ["latin"], variable: "--font", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "게이트 앞 7kg: AI가 추천한 캐리어, 들고 탈 수 있을까", template: "%s | 게이트 앞 7kg" },
  description: "AI가 추천한 기내용 캐리어를 항공사 규격 틀에 넣어 보고, 빈 가방을 뺀 짐 무게를 확인하세요.",
  openGraph: { siteName: "게이트 앞 7kg", locale: "ko_KR", type: "website" },
};
export const viewport: Viewport = { themeColor: "#14181a" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={font.variable}>
      <body>
        <header className="sign">
          <div className="wrap">
            <Link href="/">게이트 앞 7kg</Link>
            <nav><Link href="/table">전체 표</Link><Link href="/data">숫자 출처</Link></nav>
          </div>
        </header>
        <main className="wrap">{children}</main>
        <footer className="wrap">탑승 여부는 공항 직원이 최종 결정합니다. 규정은 바뀔 수 있으니 출발 전에 항공사 안내를 확인하세요.</footer>
      </body>
    </html>
  );
}
