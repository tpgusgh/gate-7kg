"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { airlines } from "@/lib/data";
import type { Airline, Bag } from "@/lib/fit";
import { readTicket, saveFlight, type Kind, type Trip } from "@/lib/flight";

const ROWS: Record<Kind, string> = { narrow: "111 111", wide: "111 111 111", small: "11 11" };

function planeText(kind: Kind | null, a: Airline) {
  if (!kind) return "편명만으로는 기종을 알 수 없어요. 예매 내역에 적힌 기종을 골라 주세요.";
  if (kind === "narrow") return "통로가 하나인 비행기예요. 규격은 항공사 기준 그대로예요.";
  if (kind === "wide") return "통로가 두 개인 비행기예요. 규격은 항공사 기준 그대로예요.";
  return a.small ? `100석 미만은 규격이 더 작아요. ${a.small.box.join("×")}cm, 세 변의 합 ${a.small.sum}cm까지예요. 화면 아래 추천 목록은 100석 이상 기준이에요.` : "이 항공사의 소형기 규격은 따로 확인하지 못했어요. 항공사에 물어보세요.";
}

export function FlightBox({ airline, bag, trip, onTrip, onPlay }: { airline: Airline; bag: Bag; trip: Trip | null; onTrip: (t: Trip) => void; onPlay: () => void }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const go = (next: Trip) => {
    saveFlight(next);
    const slug = next.flights[next.at].airline!;
    if (slug === airline.slug) { onTrip(next); return onPlay(); }
    try { sessionStorage.removeItem("gate-7kg-seen"); } catch {} // the next page plays the scene once
    router.push(`/${slug}/${bag.slug}`, { scroll: false });
  };
  const submit = () => {
    const all = readTicket(text, airlines);
    const flights = all.filter((f) => f.airline);
    if (!flights.length) {
      const f = all[0];
      return setError(!f ? "편명을 찾지 못했어요. KE713처럼 적어 주세요." : f.operator ? `${f.code}편은 다른 항공사가 운항해요. 그 항공사 규정은 아직 없어요.` : `${f.code}편 항공사의 규정은 아직 없어요.`);
    }
    setError("");
    setText("");
    go({ flights, at: 0, kind: flights[0].kind });
  };
  const flight = trip?.flights[trip.at];

  return (
    <div className="flight">
      <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <label htmlFor="ticket">항공편으로 해 보기</label>
        <div className="ask">
          <textarea id="ticket" rows={1} value={text} placeholder="KE713 또는 예매 내역" autoComplete="off" spellCheck={false} aria-describedby="ticket-help"
            onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }} />
          <button type="submit">시작</button>
        </div>
        {error ? <p className="bad" role="alert">{error}</p> : !trip && <p id="ticket-help">붙여넣은 내용은 이 화면에서만 읽고 어디에도 보내지 않아요.</p>}
      </form>
      {trip && flight && (
        <div className="trip">
          {trip.flights.length > 1 && (
            <div className="legs">
              {trip.flights.map((f, i) => <button type="button" key={f.code} aria-pressed={i === trip.at} onClick={() => go({ ...trip, at: i, kind: f.kind })}>{f.code}</button>)}
            </div>
          )}
          <b>{flight.code === airline.name ? airline.name : `${flight.code}, ${airline.name}`}{flight.operator && " 운항"}</b>
          <label>비행기 종류{flight.plane && trip.kind === flight.kind && ` (${flight.plane})`}
            <select value={trip.kind ?? ""} onChange={(e) => { const next = { ...trip, kind: (e.target.value || null) as Kind | null }; saveFlight(next); onTrip(next); }}>
              <option value="">아직 몰라요</option>
              <option value="narrow">통로 하나 (737, A320, A321)</option>
              <option value="wide">통로 둘 (777, 787, A330, A350)</option>
              <option value="small">100석 미만 (ATR, DHC-8, 엠브라에르)</option>
            </select>
          </label>
          {trip.kind && <div className="row-seats" aria-hidden="true">{[...ROWS[trip.kind]].map((c, i) => <i key={i} className={c === " " ? "aisle" : ""} />)}</div>}
          <p>{planeText(trip.kind, airline)} 공동운항이면 실제로 운항하는 항공사 규정을 따라요.</p>
        </div>
      )}
    </div>
  );
}
