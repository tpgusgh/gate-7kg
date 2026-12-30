import Link from "next/link";
import { canBoard, categoryUrl, fullName, genrank, productUrl, questionUrl } from "@/lib/data";
import type { Airline, Bag, Result } from "@/lib/fit";
import { overText } from "@/lib/words";
import { StaleNote } from "./StaleNote";

export const statusText = (r: Result) =>
  !r.size ? "치수 확인 필요" : canBoard(r) ? `짐 ${Math.max(0, r.leftKg ?? 0).toFixed(1)}kg` : "초과";

export function BagRows({ airline, rows }: { airline: Airline; rows: { bag: Bag; result: Result }[] }) {
  return (
    <ul className="rows">
      {rows.map(({ bag, result }) => (
        <li key={bag.slug}>
          <Link href={`/${airline.slug}/${bag.slug}`}>
            <b>{fullName(bag)}</b>
            <span className={`end ${canBoard(result) ? "yes" : "no"}`}>{statusText(result)}</span>
            <small>
              {result.size?.over.length ? `${overText(result.size.over)} 초과` : result.verdict === "closed-only" ? "확장 지퍼를 열면 초과" : "규격 안"}{canBoard(result) && bag.wheels === "unstated" && ", 바퀴 포함 여부 미표기"}
            </small>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Source({ bag }: { bag?: Bag }) {
  const p = bag && genrank.products[bag.slug];
  return (
    <aside className="source">
      <p>
        {bag && p && p.mentions > 0
          ? `최근 4주 동안 AI에게 ${genrank.trials}번 물었을 때 ${p.models.join(", ")} 답변에서 적어도 ${p.mentions}번 나온 캐리어예요.`
          : bag ? "최근 4주 답변에는 나오지 않은 캐리어예요." : `AI ${genrank.models.length}개의 답변에서 이름이 나오고, 제조사 치수를 확인한 캐리어만 다뤄요.`}
      </p>
      <ul>
        <li>질문: <a href={questionUrl}>“{genrank.question.text}” 답변 보기</a></li>
        {p?.pages[0] && <li>제품: <a href={productUrl(p.pages[0])}>GenRank.com의 {fullName(bag!)} 페이지</a></li>}
        <li>분야: <a href={categoryUrl}>GenRank.com 캐리어 및 여행가방 순위</a></li>
      </ul>
      <p>데이터 출처: GenRank.com, {genrank.week} 주 측정. 횟수는 이 사이트가 집계했어요.</p>
      <StaleNote week={genrank.week} />
    </aside>
  );
}
