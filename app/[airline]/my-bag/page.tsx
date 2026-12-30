import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Checker } from "@/components/Checker";
import { BagRows, Source } from "@/components/Lists";
import { airlines, canBoard, judged, myBag } from "@/lib/data";

type Props = { params: Promise<{ airline: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => airlines.map((a) => ({ airline: a.slug }));
const find = async (p: Props["params"]) => {
  const { airline } = await p;
  return airlines.find((a) => a.slug === airline) ?? notFound();
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await find(params);
  return { title: `내 캐리어, ${a.name}에 들고 탈 수 있을까`, description: `캐리어 치수와 무게를 넣으면 ${a.name} 기내 규격에 맞는지 알려 드려요.`, alternates: { canonical: `/${a.slug}/my-bag` } };
}

export default async function MyBagPage({ params }: Props) {
  const airline = await find(params);
  const others = judged(airline).filter((x) => canBoard(x.result));
  return (
    <>
      <div className="lead"><h1>내 캐리어, {airline.name}에 들고 탈 수 있을까?</h1></div>
      <Checker airline={airline} bag={myBag} />
      {others.length > 0 && <section><h2>{airline.name}에 들어가는 추천 캐리어</h2><BagRows airline={airline} rows={others} /></section>}
      <Source />
      <p className="note"><a href={airline.source}>항공사 규정 보기</a> ({airline.checkedAt} 확인)</p>
    </>
  );
}
