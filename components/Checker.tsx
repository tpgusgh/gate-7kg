"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { genrank, productUrl } from "@/lib/data";
import { checkSize, judge, type Airline, type Bag, type Dims } from "@/lib/fit";
import { packing } from "@/lib/packing";
import { headline, reason, ruleText } from "@/lib/words";
import { loadFlight, planeRule, type Trip } from "@/lib/flight";
import { Flat } from "./Flat";
import { FlightBox } from "./FlightBox";
import { Keep } from "./Keep";
import { MyBag } from "./MyBag";
import { Picker } from "./Picker";

// If the 3D code itself does not arrive, report it like any other 3D failure.
const NoSizer = ({ onFail }: { onFail: () => void }) => { useEffect(onFail, []); return null; };
const Sizer = dynamic(() => import("./Sizer").then((m) => m.default).catch(() => NoSizer as unknown as typeof import("./Sizer").default), { ssr: false });

const KEY = "gate-7kg-packing";
const SEEN = "gate-7kg-seen";
const kg = (n: number) => `${n.toFixed(1)}kg`;

export function Checker({ airline: listed, bag: chosen }: { airline: Airline; bag: Bag }) {
  const mine = chosen.slug === "my-bag";
  const [bag, setBag] = useState(chosen);
  const [trip, setTrip] = useState<Trip | null>(null);
  const flight = trip?.flights[trip.at];
  const airline = planeRule(listed, trip?.kind ?? null);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState<Bag["shape"] | null>(null);
  const said = genrank.products[bag.slug];
  const ready = loaded === bag.shape;
  const [failed, setFailed] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const [play, setPlay] = useState(0);
  const [caption, setCaption] = useState<string | null>(null);
  const [items, setItems] = useState(() => packing.map((p) => ({ ...p, count: 0 })));

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
      setItems((now) => now.map((i) => {
        const s = saved[i.id];
        return s && Number.isFinite(s.kg) && Number.isInteger(s.count) ? { ...i, kg: s.kg, count: s.count } : i;
      }));
    } catch {} // Private mode or damaged value: start with an empty bag.
  }, []);

  useEffect(() => {
    const saved = loadFlight();
    if (saved?.flights[saved.at].airline === listed.slug) setTrip(saved);
  }, [listed.slug]);

  // Explain the check once per visit; after that it is a button.
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SEEN)) return;
      sessionStorage.setItem(SEEN, "1");
    } catch {}
    setPlay(1);
  }, []);

  // Coming from a flight number: the panel above is tall, so bring the scene into view.
  useEffect(() => {
    if (play && trip) stage.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [play]);

  const change = (id: string, part: { kg?: number; count?: number }) => {
    const next = items.map((i) => (i.id === id ? { ...i, ...part } : i));
    setItems(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(next.map((i) => [i.id, { kg: i.kg, count: i.count }]))));
    } catch {}
  };

  const result = judge(bag, airline);
  const size = open ? result.expanded : result.size;
  const dims: Dims | null = bag.dims && (open && bag.expandedDepth !== null ? [bag.dims[0], bag.dims[1], bag.expandedDepth] : bag.dims);
  // Airlines that accept either rule: do not draw a frame the bag legitimately exceeds.
  const boxOnly = dims && airline.box ? checkSize(dims, { ...airline, sum: null, mode: "all" }) : null;
  const box = boxOnly && (boxOnly.fits || !size?.fits) ? airline.box : null;

  const load = items.reduce((t, i) => t + i.kg * i.count, 0);
  const left = result.leftKg === null ? null : Math.round((result.leftKg - load) * 10) / 10;
  const pct = (n: number) => `${Math.min(100, (n / airline.weightKg) * 100)}%`;

  return (
    <>
      <FlightBox airline={listed} bag={bag} trip={trip} onTrip={setTrip} onPlay={() => setPlay(Date.now())} />
      <div className="pick">
        <Picker kind="airline" airline={airline} bag={bag} />
        <Picker kind="bag" airline={airline} bag={bag} />
      </div>
      {mine && <MyBag bag={bag} onChange={setBag} />}
      <div className="check">
        <div className="stage" ref={stage}>
          {dims && (
            <>
              <div style={{ opacity: ready ? 0 : 1 }}><Flat dims={dims} box={box} /></div>
              <Sizer key={bag.shape} shape={bag.shape} dims={dims} box={box} over={size?.over ?? []} sumLimit={airline.sum} play={play} flight={flight?.code ?? null} seats={trip?.kind === "small" ? 2 : 3} onCaption={(text) => { setCaption(text); if (!text) setPlay(0); }} onReady={() => { setLoaded(bag.shape); setFailed(false); }} onFail={() => setFailed(true)} />
              {caption && (
                <div className="caption">
                  <span aria-hidden="true">{caption}</span>
                  <button type="button" onClick={() => setPlay(0)}>건너뛰기</button>
                </div>
              )}
              {!ready && (
                <div className="wait" role="status">
                  {failed ? <>3D를 불러오지 못해 그림으로 보여 드려요. 판정은 그대로 맞아요. <button type="button" onClick={() => location.reload()}>다시 불러오기</button></> : "3D 가방을 불러오고 있어요. 먼저 그림으로 보세요."}
                </div>
              )}
              {!caption && ready && <small>{!box && "세 변의 합으로만 재는 규정이라 틀이 없어요. "}모양은 예시, 크기는 실제 치수예요. 돌려 볼 수 있어요.</small>}
            </>
          )}
        </div>
        <div className="answer">
          <div aria-live="polite">
            <p className={`verdict ${size ? (size.fits ? "yes" : "no") : ""}`}>{headline(size, open, bag.wheels)}</p>
            <p className="why">{reason(size, bag.wheels)}</p>
          </div>
          {ready && !caption && (
            <button type="button" className="replay" onClick={() => { stage.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); setPlay(Date.now()); }}>
              탑승구에서 재는 장면 보기
            </button>
          )}
          {bag.expandedDepth !== null && (
            <label className="zip">
              <input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} />
              확장 지퍼 열기 (두께 {bag.expandedDepth}cm)
            </label>
          )}
          <dl className="sizes">
            <dt>가방</dt><dd>{dims ? `${dims.join("×")}cm` : "확인 필요"}{bag.weight !== null && `, 빈 무게 ${bag.weight}kg`}</dd>
            <dt>허용</dt><dd>{ruleText(airline)}</dd>
            {said && said.mentions > 0 && <><dt>추천</dt><dd>AI 답변에 적어도 {said.mentions}번. <a href={productUrl(said.pages[0])}>GenRank.com에서 보기</a></dd></>}
          </dl>
          {airline.note && <p className="note">{airline.note}</p>}
          {!mine && <p className="note">목록에 없는 가방이면 <Link href={`/${airline.slug}/my-bag`} scroll={false}>치수를 직접 넣어 보세요</Link>.</p>}
          {bag.note && <p className="note">{bag.note}</p>}
        </div>
      </div>

      <section>
        <h2>{result.leftKg === null ? "빈 가방 무게를 확인하지 못했어요" : `${size?.fits === false ? "크기가 맞더라도 " : ""}짐은 ${kg(Math.max(0, result.leftKg))}까지예요`}</h2>
        {left !== null && bag.weight !== null && (
          <>
            <p>{airline.weightKg}kg에서 빈 가방 {bag.weight}kg을 뺐어요.{airline.combined && " 따로 드는 작은 가방 무게도 여기서 나가요."}</p>
            <div className="scale" aria-hidden="true">
              <span className="bag" style={{ flexBasis: pct(bag.weight) }}>빈 가방</span>
              <span className={`load ${left < 0 ? "over" : ""}`} style={{ flexBasis: pct(load) }}>{load > 0 ? "짐" : null}</span>
            </div>
            <p className={`remain ${left < 0 ? "no" : ""}`} aria-live="polite">{left < 0 ? `${kg(-left)} 넘었어요` : `${kg(left)} 남았어요`}</p>
            <ul className="items">
              {items.map((i) => (
                <li key={i.id}>
                  <span>{i.name}</span>
                  <span>
                    <input className="kg" type="number" inputMode="decimal" min="0" max="20" step="0.1" value={i.kg} aria-label={`${i.name} 무게(kg)`}
                      onChange={(e) => change(i.id, { kg: Math.min(20, Math.max(0, Number(e.target.value) || 0)) })} /> kg
                  </span>
                  <span className="count">
                    <button type="button" aria-label={`${i.name} 빼기`} disabled={i.count === 0} onClick={() => change(i.id, { count: i.count - 1 })}>−</button>
                    <span>{i.count}</span>
                    <button type="button" aria-label={`${i.name} 넣기`} disabled={i.count >= 20} onClick={() => change(i.id, { count: i.count + 1 })}>+</button>
                  </span>
                </li>
              ))}
            </ul>
            <p className="note">짐 무게는 어림값이에요. 집에서 잰 값으로 고쳐 쓰세요.</p>
          </>
        )}
      </section>
      <Keep airline={airline} bag={bag} open={open} flight={flight?.code ?? null} small={trip?.kind === "small" && !!listed.small} left={left} />
    </>
  );
}
