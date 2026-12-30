import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BagRows, Source } from "@/components/Lists";
import { airlines, canBoard, judged, questionUrl } from "@/lib/data";
import { ruleText } from "@/lib/words";

type Props = { params: Promise<{ airline: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => airlines.map((a) => ({ airline: a.slug }));
const find = async (p: Props["params"]) => {
  const { airline } = await p;
  return airlines.find((a) => a.slug === airline) ?? notFound();
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await find(params);
  const title = `${a.name} 기내용 캐리어, AI 추천 중 뭐가 들어갈까`;
  const description = `${a.name} 기내 수하물 규격은 ${ruleText(a)}. AI가 추천한 캐리어가 들어가는지, 짐은 몇 kg 담을 수 있는지 비교했어요.`;
  return { title, description, alternates: { canonical: `/${a.slug}` }, openGraph: { title, description, url: `/${a.slug}` } };
}

export default async function AirlinePage({ params }: Props) {
  const a = await find(params);
  const rows = judged(a);
  const yes = rows.filter((r) => canBoard(r.result));
  const no = rows.filter((r) => !canBoard(r.result));
  return (
    <>
      <div className="lead">
        <h1>{a.name}에 들고 탈 수 있는 AI 추천 캐리어는 {rows.length}개 중 {yes.length}개</h1>
        <p>{ruleText(a)}. {a.note} <a href={a.source}>항공사 안내 보기</a> · <a href={questionUrl}>AI 추천이 나온 질문 보기</a></p>
      </div>
      {yes.length > 0 && <section style={{ paddingTop: "1rem" }}><h2>들어가는 캐리어</h2><p>짐을 많이 담을 수 있는 순서예요.</p><BagRows airline={a} rows={yes} /></section>}
      {no.length > 0 && <section><h2>걸리는 캐리어</h2><BagRows airline={a} rows={no} /></section>}
      <Source />
    </>
  );
}
