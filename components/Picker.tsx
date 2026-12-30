"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { airlines, bags, canBoard, fullName, recommended } from "@/lib/data";
import { judge, type Airline, type Bag } from "@/lib/fit";
import { matches } from "@/lib/search";

export function Picker({ kind, airline, bag }: { kind: "airline" | "bag"; airline: Airline; bag: Bag }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const plane = kind === "airline";
  const title = plane ? "타는 비행기" : "캐리어";

  const row = (a: Airline, b: Bag) => {
    const r = judge(b, a);
    const here = a.slug === airline.slug && b.slug === bag.slug;
    return (
      <li key={plane ? a.slug : b.slug}>
        <Link href={`/${a.slug}/${b.slug}`} scroll={false} prefetch={false} aria-current={here || undefined} onClick={() => dialog.current?.close()}>
          <b>{plane ? a.name : fullName(b)}</b>
          <span className={`end ${canBoard(r) ? "yes" : "no"}`}>{!r.size ? "확인 필요" : canBoard(r) ? "들고 타요" : "들고 못 타요"}</span>
        </Link>
      </li>
    );
  };
  const foundBags = plane ? [] : bags.filter((b) => matches(`${fullName(b)} ${b.alias}`, query));
  const groups = plane
    ? [{ name: `${fullName(bag)} 기준`, rows: airlines.filter((a) => matches(`${a.name} ${a.alias}`, query)).map((a) => row(a, bag)) }]
    : [
        { name: "AI가 추천한 캐리어", rows: foundBags.filter((b) => recommended.includes(b)).map((b) => row(airline, b)) },
        { name: "그 밖의 캐리어", rows: foundBags.filter((b) => !recommended.includes(b)).map((b) => row(airline, b)) },
      ];
  const count = groups.reduce((n, g) => n + g.rows.length, 0);

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => {
        setQuery("");
        dialog.current?.showModal();
        input.current?.focus(); // React drops the autofocus attribute on client navigation, so showModal alone picks the close button.
      }}>
        <small>{title}</small><b>{plane ? airline.name : fullName(bag)}</b><i>바꾸기</i>
      </button>
      <dialog ref={dialog} className="finder" aria-label={`${title} 찾기`} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <header>
          <h2>{title} 찾기</h2>
          <button type="button" onClick={() => dialog.current?.close()}>닫기</button>
          <input type="text" inputMode="search" enterKeyHint="search" ref={input} autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)}
            aria-label={`${title} 이름으로 찾기`} placeholder={plane ? "예: 대한항공, 피치, JAL" : "예: 리모와, 프록시스, away"} />
        </header>
        <div className="found">
          <p aria-live="polite" className="note">{count ? `${count}개` : `“${query.trim()}”은 아직 없어요. 다른 이름이나 브랜드로 찾아보세요.`}</p>
          {!plane && <Link className="own" href={`/${airline.slug}/my-bag`} scroll={false} prefetch={false} onClick={() => dialog.current?.close()}>내 캐리어 치수 직접 넣기</Link>}
          {groups.map((g) => g.rows.length > 0 && <section key={g.name} style={{ padding: 0 }}><h3>{g.name}</h3><ul className="rows">{g.rows}</ul></section>)}
        </div>
      </dialog>
    </>
  );
}
