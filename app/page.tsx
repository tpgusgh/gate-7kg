import type { Metadata } from "next";
import Link from "next/link";
import { Checker } from "@/components/Checker";
import { Source } from "@/components/Lists";
import { Saved } from "@/components/Saved";
import { airlines, bags, canBoard, judged, questionUrl, recommended } from "@/lib/data";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const airline = airlines[0];
  const count = judged(airline).filter((x) => canBoard(x.result)).length;
  return (
    <>
      <div className="lead">
        <h1>AI가 추천한 캐리어 {recommended.length}개 중 {airline.name}에 들고 탈 수 있는 건 {count}개</h1>
        <p><a href={questionUrl}>AI 답변</a>에 나온 캐리어 중 제조사 치수를 확인한 {recommended.length}개 기준이에요. 결제하기 전에 내가 탈 비행기의 규격 틀에 넣어 보세요.</p>
      </div>
      <Checker airline={airline} bag={recommended[0] ?? bags[0]} />
      <Saved />
      <section>
        <h2>항공사마다 결과가 달라요</h2>
        <p>추천 캐리어 {recommended.length}개 중 규격에 들어가는 개수예요. <Link href="/table">캐리어별 결과까지 한 표로 보기</Link></p>
        <ul className="rows">
          {airlines.map((a) => {
            const n = judged(a).filter((x) => canBoard(x.result)).length;
            return (
              <li key={a.slug}>
                <Link href={`/${a.slug}`}><b>{a.name}</b><span className="end">{n}개</span><small>{a.weightKg}kg까지{a.combined && ", 작은 가방 포함"}</small></Link>
              </li>
            );
          })}
        </ul>
      </section>
      <Source />
    </>
  );
}
