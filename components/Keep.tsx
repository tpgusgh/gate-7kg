"use client";
import { useEffect, useState } from "react";
import { fullName } from "@/lib/data";
import { judge, type Airline, type Bag } from "@/lib/fit";
import { readSaved, reminder, toSaved, writeSaved } from "@/lib/saved";
import { headline, ruleText } from "@/lib/words";

type Props = { airline: Airline; bag: Bag; open: boolean; flight: string | null; small: boolean; left: number | null };

export function Keep({ airline, bag, open, flight, small, left }: Props) {
  const [date, setDate] = useState("");
  const [today, setToday] = useState("");
  const [said, setSaid] = useState("");
  useEffect(() => { const n = new Date(); setToday(new Date(n.getTime() - n.getTimezoneOffset() * 60000).toISOString().slice(0, 10)); }, []);
  useEffect(() => setSaid(""), [airline.slug, bag]);

  const r = judge(bag, airline);
  const plane = flight ? `${flight} ${airline.name}` : airline.name;
  const line = `${fullName(bag)}, ${plane}: ${headline(open ? r.expanded : r.size, open, bag.wheels)}`;

  const save = () => {
    const rest = readSaved().filter((s) => s.airline !== airline.slug || s.bag !== bag.slug || !!s.small !== small);
    setSaid(writeSaved([toSaved(airline, bag, today, small), ...rest]) ? "저장했어요. 첫 화면에서 다시 볼 수 있고, 규정이 바뀌면 거기서 알려 드려요." : "이 브라우저에서는 저장할 수 없어요. 비공개 창이라면 일반 창에서 열어 주세요.");
  };
  const share = async () => {
    try {
      if (navigator.share) return await navigator.share({ text: line, url: location.href });
      await navigator.clipboard.writeText(`${line}\n${location.href}`);
      setSaid("결과와 주소를 복사했어요.");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setSaid("공유하지 못했어요. 주소창의 주소를 복사해 주세요.");
    }
  };
  const remind = () => {
    const body = [line, `허용: ${ruleText(airline)}`, left !== null && `지금 넣은 짐 기준 ${left < 0 ? `${-left}kg 초과` : `${left}kg 남음`}`, "출발 전에 항공사 안내를 한 번 더 확인하세요.", location.href].filter(Boolean).join("\n");
    const url = URL.createObjectURL(new Blob([reminder(date, `내일 출발, 가방 무게 재기 (${plane})`, body, new Date())], { type: "text/calendar" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "gate-7kg.ics" });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setSaid("일정 파일을 만들었어요. 열어서 달력에 추가하면 출발 전날 저녁 7시에 알려 줘요.");
  };

  return (
    <section>
      <h2>출발 전에 다시 확인하기</h2>
      <p>결과를 저장하거나, 출발 전날 가방 무게를 재라는 알림을 달력에 넣으세요.</p>
      <div className="keep">
        <div>
          <button type="button" className="main" onClick={save}>이 결과 저장</button>
          <button type="button" onClick={share}>공유하기</button>
        </div>
        <div>
          <label>출발하는 날<input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <button type="button" disabled={!date || date < today} onClick={remind}>전날 알림 만들기</button>
        </div>
        <p role="status" className="note">{said}</p>
      </div>
    </section>
  );
}
