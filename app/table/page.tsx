import type { Metadata } from "next";
import Link from "next/link";
import { Source } from "@/components/Lists";
import { Share } from "@/components/Share";
import { airlines, fullName, nowhere, questionUrl, recommended, table, tableLine } from "@/lib/data";
import { judge, type Verdict } from "@/lib/fit";

const description = `AI가 추천한 캐리어 ${recommended.length}개를 항공사 ${airlines.length}곳의 기내 규격에 모두 넣어 본 결과예요.`;
export const metadata: Metadata = { title: tableLine, description, alternates: { canonical: "/table" }, openGraph: { title: tableLine, description, url: "/table" } };

const mark: Record<Verdict, [sign: string, look: string, words: string]> = {
  fits: ["O", "y", "들고 탈 수 있어요"],
  "closed-only": ["△", "z", "확장 지퍼를 닫아야 들고 탈 수 있어요"],
  "too-big": ["×", "n", "들고 못 타요"],
  unknown: ["?", "n", "치수를 확인하지 못했어요"],
};

export default function TablePage() {
  const none = table.airlines.filter((x) => x.count === 0).map((x) => x.airline.name);
  const best = table.airlines[0];
  return (
    <>
      <div className="lead">
        <h1>{tableLine}</h1>
        <p>
          {nowhere > 0 && `어느 항공사에도 들고 탈 수 없는 캐리어가 ${nowhere}개예요. `}
          {none.length > 0 && `${none.join(", ")}은 추천 캐리어가 모두 걸려요. `}
          가장 많이 들어가는 곳은 {best.airline.name}으로 {best.count}개예요.
        </p>
        <div className="keep"><div><Share text={tableLine} /></div></div>
      </div>
      <ul className="key">
        <li><b className="y">O</b>들고 타요</li><li><b className="z">△</b>확장 지퍼를 닫아야 타요</li><li><b className="n">×</b>들고 못 타요</li><li>* 바퀴 포함 치수인지 미표기</li>
      </ul>
      <div className="chart" tabIndex={0} role="region" aria-label="캐리어와 항공사 전체 결과 표">
        <table>
          <thead>
            <tr>
              <th scope="col">항공사와 들어가는 개수</th>
              {table.bags.map(({ bag, count }) => <th scope="col" key={bag.slug}><Link prefetch={false} href={`/${airlines[0].slug}/${bag.slug}`} aria-label={fullName(bag)}>{bag.brand}<br />{bag.name.replace(/\s\d\d\/\d\d.*/, "")}{bag.wheels === "unstated" && " *"}</Link><b>{count}</b></th>)}
            </tr>
          </thead>
          <tbody>
            {table.airlines.map(({ airline, count }) => (
              <tr key={airline.slug}>
                <th scope="row"><Link prefetch={false} href={`/${airline.slug}`}>{airline.name}<b>{count}</b></Link></th>
                {table.bags.map(({ bag }) => {
                  const [sign, look, words] = mark[judge(bag, airline).verdict];
                  // Reachable by keyboard through the airline and suitcase names, so 352 cells stay out of the tab order.
                  return <td key={bag.slug}><Link prefetch={false} tabIndex={-1} className={look} href={`/${airline.slug}/${bag.slug}`} aria-label={`${airline.name}, ${fullName(bag)}: ${words}`}>{sign}</Link></td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">칸을 누르면 3D로 재 볼 수 있어요. 크기만 본 결과이고, 100석 이상 비행기 기준이에요. <a href={questionUrl}>AI에게 한 질문</a>에는 항공사 이름이 없었어요. 그래서 AI가 틀렸다는 뜻이 아니라, 추천만 보고 사면 확인이 더 필요하다는 뜻이에요.</p>
      <Source />
    </>
  );
}
