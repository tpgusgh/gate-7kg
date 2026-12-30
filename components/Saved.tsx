"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { airlines, bags, canBoard, fullName, myBag } from "@/lib/data";
import { judge } from "@/lib/fit";
import { changes, readSaved, writeSaved, type SavedCheck } from "@/lib/saved";

export function Saved() {
  const [list, setList] = useState<SavedCheck[]>([]);
  useEffect(() => setList(readSaved()), []);
  if (!list.length) return null;
  const drop = (s: SavedCheck) => { const next = list.filter((x) => x !== s); setList(next); writeSaved(next); };
  return (
    <section>
      <h2>저장한 가방</h2>
      <p>열 때마다 최신 규정으로 다시 판정해요.</p>
      <ul className="rows saved">
        {list.map((s) => {
          const a = airlines.find((x) => x.slug === s.airline);
          const b = s.bag === "my-bag" ? { ...myBag, dims: s.dims, weight: s.weight } : bags.find((x) => x.slug === s.bag);
          if (!a || !b) return null;
          const yes = canBoard(judge(b, a));
          return (
            <li key={`${s.airline}/${s.bag}`}>
              <Link href={`/${s.airline}/${s.bag}`}>
                <b>{fullName(b)}</b><span className={`end ${yes ? "yes" : "no"}`}>{yes ? "들고 타요" : "들고 못 타요"}</span>
                <small>{a.name}{s.at && `, ${s.at} 저장`}</small>
                {changes(s, a, b).map((c) => <small key={c} className="new">{c}</small>)}
              </Link>
              <button type="button" className="drop" aria-label={`${fullName(b)}, ${a.name} 지우기`} onClick={() => drop(s)}>지우기</button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
