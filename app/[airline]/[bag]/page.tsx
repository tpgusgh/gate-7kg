import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Checker } from "@/components/Checker";
import { BagRows, Source } from "@/components/Lists";
import { airlines, bags, canBoard, fullName, judged } from "@/lib/data";
import { judge } from "@/lib/fit";
import { headline, reason } from "@/lib/words";

type Props = { params: Promise<{ airline: string; bag: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => airlines.flatMap((a) => bags.map((b) => ({ airline: a.slug, bag: b.slug })));
const find = async (p: Props["params"]) => {
  const s = await p;
  const airline = airlines.find((a) => a.slug === s.airline);
  const bag = bags.find((b) => b.slug === s.bag);
  return airline && bag ? { airline, bag } : notFound();
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { airline, bag } = await find(params);
  const r = judge(bag, airline);
  const title = `${fullName(bag)}, ${airline.name} 기내 반입 될까`;
  const description = `${headline(r.size, false, bag.wheels)}. ${reason(r.size, bag.wheels)}${r.leftKg !== null ? ` 빈 가방을 빼면 짐은 ${Math.max(0, r.leftKg).toFixed(1)}kg까지예요.` : ""}`;
  const url = `/${airline.slug}/${bag.slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } };
}

export default async function BagPage({ params }: Props) {
  const { airline, bag } = await find(params);
  const others = judged(airline).filter((x) => x.bag.slug !== bag.slug && canBoard(x.result));
  const planes = airlines.filter((a) => a.slug !== airline.slug && canBoard(judge(bag, a)));
  return (
    <>
      <div className="lead"><h1>{fullName(bag)}, {airline.name}에 들고 탈 수 있을까?</h1></div>
      <Checker airline={airline} bag={bag} airlines={airlines.map(({ slug, name }) => ({ slug, name }))} bags={bags.map((b) => ({ slug: b.slug, name: fullName(b) }))} />
      <section>
        <h2>{airline.name}에 들어가는 다른 추천 캐리어</h2>
        {others.length ? <BagRows airline={airline} rows={others} /> : <p>확인한 캐리어 중에는 더 없어요.</p>}
      </section>
      <section>
        <h2>이 캐리어가 들어가는 다른 항공사</h2>
        {planes.length ? (
          <ul className="rows">{planes.map((a) => <li key={a.slug}><Link href={`/${a.slug}/${bag.slug}`}><b>{a.name}</b><span className="end yes">짐 {Math.max(0, judge(bag, a).leftKg ?? 0).toFixed(1)}kg</span></Link></li>)}</ul>
        ) : <p>확인한 항공사 중에는 없어요. 위탁 수하물로 부쳐야 해요.</p>}
      </section>
      <Source bag={bag} />
      <p className="note"><a href={bag.source}>제조사 치수 보기</a> ({bag.checkedAt} 확인) · <a href={airline.source}>항공사 규정 보기</a> ({airline.checkedAt} 확인)</p>
    </>
  );
}
