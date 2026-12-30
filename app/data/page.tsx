import type { Metadata } from "next";
import { Source } from "@/components/Lists";
import { airlines, bags, fullName, genrank, productUrl, questionUrl, recommended } from "@/lib/data";
import { ruleText } from "@/lib/words";

export const metadata: Metadata = { title: "숫자 출처와 계산 방법", description: "캐리어 치수, 항공사 기내 규정, AI 추천 데이터를 어디서 가져와 어떻게 계산했는지 설명합니다.", alternates: { canonical: "/data" } };

export default function DataPage() {
  return (
    <>
      <div className="lead">
        <h1>숫자 출처와 계산 방법</h1>
        <p>가방의 세 변과 허용되는 세 변을 긴 순서대로 놓고 하나씩 비교해요. 짐 무게는 허용 무게에서 빈 가방 무게를 뺀 값이에요. 3D 가방의 모양은 예시이고, 크기는 제조사 치수에 맞췄어요.</p>
      </div>
      <Source />
      <section>
        <h2>AI가 추천한 캐리어</h2>
        <p><a href={questionUrl}>“{genrank.question.text}”</a>라는 질문의 최근 4주 답변 {genrank.trials}번에서 센 횟수예요. 순위가 아니에요.</p>
        <div className="scroll"><table>
          <thead><tr><th>캐리어</th><th>나온 횟수</th><th>답한 AI</th><th>GenRank.com</th></tr></thead>
          <tbody>{recommended.map((b) => { const p = genrank.products[b.slug]; return <tr key={b.slug}><td>{fullName(b)}</td><td>적어도 {p.mentions}번</td><td>{p.models.join(", ")}</td><td><a href={productUrl(p.pages[0])}>제품 페이지</a></td></tr>; })}</tbody>
        </table></div>
      </section>
      <section>
        <h2>항공사 규정</h2>
        <p>“검색 사본” 표시는 공식 페이지를 직접 열지 못해 검색엔진에 저장된 같은 페이지의 내용으로 확인했다는 뜻이에요.</p>
        <div className="scroll"><table>
          <thead><tr><th>항공사</th><th>규정</th><th>확인</th></tr></thead>
          <tbody>{airlines.map((a) => <tr key={a.slug}><td>{a.name}</td><td>{ruleText(a)}{a.note && <><br />{a.note}</>}{a.small && <><br />100석 미만 비행기: {a.small.box.join("×")}cm 그리고 세 변의 합 {a.small.sum}cm 이내 (<a href={a.small.source}>공식 안내</a>)</>}</td><td><a href={a.source}>공식 안내</a><br />{a.checkedAt}{a.via === "search" && ", 검색 사본"}</td></tr>)}</tbody>
        </table></div>
      </section>
      <section>
        <h2>캐리어 치수</h2>
        <div className="scroll"><table>
          <thead><tr><th>캐리어</th><th>치수</th><th>확장 두께</th><th>빈 무게</th><th>확인</th></tr></thead>
          <tbody>{bags.map((b) => <tr key={b.slug}><td>{fullName(b)}{b.note && <><br />{b.note}</>}</td><td>{b.dims ? `${b.dims.join("×")}cm` : "확인 필요"}{b.wheels === "unstated" && <><br />바퀴 포함 여부 미표기</>}</td><td>{b.expandedDepth ? `${b.expandedDepth}cm` : "표기 없음"}</td><td>{b.weight ?? "확인 필요"}kg</td><td><a href={b.source}>제조사</a><br />{b.checkedAt}{b.via === "search" && ", 검색 사본"}</td></tr>)}</tbody>
        </table></div>
      </section>
    </>
  );
}
