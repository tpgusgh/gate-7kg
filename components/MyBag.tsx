"use client";
import { useEffect, useState } from "react";
import type { Bag, Dims } from "@/lib/fit";

const KEY = "gate-7kg-my-bag";
const FIELDS = [["높이 (cm)", 10, 100], ["폭 (cm)", 10, 100], ["두께 (cm)", 5, 100], ["빈 무게 (kg)", 0, 30]] as const;
const ok = (s: string, i: number) => s.trim() !== "" && Number(s) >= FIELDS[i][1] && Number(s) <= FIELDS[i][2];
const round = (s: string) => Math.round(Number(s) * 10) / 10;

export function MyBag({ bag, onChange }: { bag: Bag; onChange: (b: Bag) => void }) {
  const [text, setText] = useState([...bag.dims!, bag.weight!].map(String));
  const [shape, setShape] = useState(bag.shape);

  const apply = (next: string[], nextShape: Bag["shape"]) => {
    setText(next);
    setShape(nextShape);
    if (!next.every(ok)) return; // Half-typed numbers keep the last good size on screen.
    onChange({ ...bag, shape: nextShape, dims: next.slice(0, 3).map(round) as Dims, weight: round(next[3]) });
    try { localStorage.setItem(KEY, JSON.stringify({ text: next, shape: nextShape })); } catch {}
  };
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (s?.text?.length === 4 && s.text.every((x: unknown, i: number) => typeof x === "string" && ok(x, i)) && ["hardshell", "softside", "frontopen"].includes(s.shape)) apply(s.text, s.shape);
    } catch {}
  }, []);

  return (
    <div className="mine">
      <div>
        {FIELDS.map(([name, min, max], i) => (
          <label key={name}>{name}
            <input type="number" inputMode="decimal" required min={min} max={max} step="0.1" value={text[i]} onChange={(e) => apply(text.with(i, e.target.value), shape)} />
          </label>
        ))}
        <label>모양
          <select value={shape} onChange={(e) => apply(text, e.target.value as Bag["shape"])}>
            <option value="hardshell">딱딱한 가방</option><option value="softside">천 가방</option><option value="frontopen">앞이 열리는 가방</option>
          </select>
        </label>
      </div>
      {text.every(ok) ? <p>바퀴와 손잡이까지 넣어서 재세요. 이 기기에만 저장돼요.</p> : <p className="bad" role="alert">높이와 폭은 10~100cm, 두께는 5~100cm, 무게는 0~30kg으로 적어 주세요.</p>}
    </div>
  );
}
