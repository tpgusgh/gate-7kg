import { subject } from "./cutscene.ts";
import type { Airline, Bag, Over, Size } from "./fit";

const side: Record<Over["side"], string> = { long: "긴 변", middle: "폭", short: "두께", sum: "세 변의 합" };

export const overText = (over: Over[]) => over.map((o) => `${side[o.side]} ${o.cm}cm`).join(", ");

export function headline(size: Size | null, open: boolean, wheels: Bag["wheels"]): string {
  if (!size) return "치수를 확인하지 못했어요";
  if (!size.fits) return open ? "지퍼를 열면 들고 못 타요" : "들고 못 타요";
  if (wheels === "unstated") return "표기 치수로는 들고 탈 수 있어요";
  return "들고 탈 수 있어요";
}

export function reason(size: Size | null, wheels: Bag["wheels"]): string {
  if (!size) return "제조사가 공개한 치수를 찾으면 채워 넣을게요.";
  if (!size.fits) return `항공사 규격보다 ${size.over.map((o) => `${subject[o.side]} ${o.cm}cm`).join(", ")} 커요. 위탁 수하물로 부쳐야 해요.`;
  if (wheels === "unstated") return "제조사가 바퀴 포함 치수인지 밝히지 않았어요. 바퀴까지 재 보세요.";
  return size.tight ? "규격에 딱 맞아요. 여유가 0cm라 겉주머니가 볼록하면 걸릴 수 있어요." : "항공사 규격 안에 들어와요.";
}

export function ruleText(a: Airline): string {
  const box = a.box && `${a.box.join("×")}cm`;
  const sum = a.sum && `세 변의 합 ${a.sum}cm`;
  const size = box && sum ? `${box} ${a.mode === "any" ? "또는" : "그리고"} ${sum}` : (box ?? sum);
  return `${size} 이내, ${a.weightKg}kg${a.combined ? " (작은 가방까지 합쳐서)" : ""}`;
}
