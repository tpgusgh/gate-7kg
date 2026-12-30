import type { Dims, Over } from "./fit";

export type Vec = [number, number, number];
type Ease = "smooth" | "fall";
type Key = [at: number, value: Vec, ease?: Ease];
export type Cutscene = { length: number; planeAt: number; plane: "cabin" | "hold"; bag: Key[]; tilt: Key[]; door: Key[]; camera: Key[]; aim: Key[]; captions: [at: number, text: string][] };

// Where things stand, in cm. The sizer is at 0,0.
export const FLOOR = 5; // the sizer's base above the ground
export const BELT: Vec = [-112, 26, 0];
export const GATE: Vec = [112, 0, -45];

export const BIN = { floor: 150, height: 38, front: -30, depth: 64 }; // overhead bin above the seats
export const DOOR_OPEN = -1.95;
// Loader belt outside the plane, from the ground end up to the hold door.
export const LOADER = { from: [0, 22, 92] as Vec, to: [0, 90, -66] as Vec };
export const SLOPE = Math.atan2(LOADER.to[1] - LOADER.from[1], LOADER.from[2] - LOADER.to[2]);
const PLANE = 9.7;

export const subject: Record<Over["side"], string> = { long: "길이가", middle: "폭이", short: "두께가", sum: "세 변의 합이" };

export function buildCutscene(dims: Dims, box: Dims | null, over: Over[], sumLimit: number | null): Cutscene {
  const fits = over.length === 0;
  const [h, w, d] = [...dims].sort((a, b) => b - a);
  const lim = box && [...box].sort((a, b) => b - a);
  const jammed = !!lim && (w > lim[1] || d > lim[2]);
  const rest = lim ? (jammed ? FLOOR + lim[0] : FLOOR) : 0;
  const above = lim ? FLOOR + lim[0] + 14 : 0;
  const total = Math.round((h + w + d) * 10) / 10;

  const from = lim ? -150 : -12; // without a sizer the bag is the only thing to look at
  const bag: Key[] = [[0, [from, 0, 62]], [1.5, [from, 0, 62]], [2.9, [0, 0, 62]], [3.3, [0, 0, 62]]];
  if (lim) {
    bag.push([4.1, [0, above, 34]], [4.6, [0, above, 0]], [jammed ? 4.85 : 5.2, [0, rest, 0], "fall"]);
    if (jammed) bag.push([4.97, [0, rest + 2.5, 0]], [5.1, [0, rest, 0], "fall"]);
  }
  bag.push([6.9, [0, rest, lim ? 0 : 62]]);
  if (fits) {
    if (lim) bag.push([7.5, [0, above, 0]], [8.1, [46, 0, 40]]);
    bag.push([9.6, [GATE[0], 0, GATE[2] - 30]]);
    // Inside the plane: roll up the aisle, lay the bag flat, slide it in with the wheels toward the aisle.
    const shelf = BIN.floor + d / 2;
    bag.push([PLANE, [-125, 0, 30]], [10.9, [0, 0, 30]], [11.1, [0, 0, 30]], [12.2, [0, shelf + 3, 42]], [12.4, [0, shelf + 3, 42]], [13.2, [0, shelf, BIN.front - 4]]);
  } else {
    bag.push([7.5, [-40, Math.max(above, 60), 10]], [8.1, [BELT[0], BELT[1], 10]], [9.6, [BELT[0], BELT[1], -90]]);
    // Outside: lying on the loader, handle first, up and through the hold door.
    const onBelt = (k: number): Vec => {
      const [a, b] = [LOADER.from, LOADER.to];
      return [0, a[1] + (b[1] - a[1]) * k + (Math.cos(SLOPE) * d) / 2, a[2] + (b[2] - a[2]) * k + (Math.sin(SLOPE) * d) / 2];
    };
    bag.push([PLANE, onBelt(0.08)], [10.3, onBelt(0.08)], [13.4, onBelt(1.35)]);
  }

  const side = fits ? 1 : -1;
  const lying = SLOPE - Math.PI / 2;
  const camera: Key[] = [[0, [95, 82, 215]], [1.3, [85, 88, 235]], [2.8, [40, 105, 330]], [6.9, [70, 105, 305]], [8, [side * 45, 110, 400]], [9.6, [side * 60, 110, 385]]];
  const aim: Key[] = [[0, [0, 32, 0]], [1.3, [0, 34, 0]], [2.8, [0, 50, 10]], [6.9, [0, jammed ? 56 : 44, 0]], [8, [side * 62, 48, -10]], [9.6, [side * 78, 44, -20]]];
  if (fits) {
    camera.push([PLANE, [75, 125, 470]], [11.1, [70, 130, 455]], [12.4, [60, 165, 330]], [15.4, [48, 160, 310]]);
    aim.push([PLANE, [0, 100, -30]], [11.1, [0, 102, -30]], [12.4, [0, 146, -30]], [15.4, [0, 142, -30]]);
  } else {
    camera.push([PLANE, [270, 130, 340]], [14.4, [235, 125, 300]]);
    aim.push([PLANE, [0, 105, -40]], [14.4, [0, 108, -50]]);
  }
  return {
    length: fits ? 15.6 : 14.8,
    planeAt: PLANE,
    plane: fits ? "cabin" : "hold",
    bag,
    tilt: fits ? [[0, [0, 0, 0]], [11.2, [0, 0, 0]], [12.2, [-Math.PI / 2, 0, 0]]] : [[0, [0, 0, 0]], [PLANE - 0.01, [0, 0, 0]], [PLANE, [lying, 0, 0]]],
    door: [[0, [DOOR_OPEN, 0, 0]], [13.4, [DOOR_OPEN, 0, 0]], [14.1, [0, 0, 0], "fall"]],
    camera,
    aim,
    captions: [
      [0, lim ? "탑승구 앞에는 가방 크기를 재는 틀이 있어요" : "탑승구 앞에서 가방 크기를 재요"],
      [2.2, lim ? "가방이 이 틀에 들어가야 들고 탈 수 있어요" : "이 항공사는 세 변의 길이를 더해서 재요"],
      [5, !lim ? `합치면 ${total}cm, 기준은 ${sumLimit}cm예요` : fits ? "틀 안에 들어갔어요" : `${subject[over[0].side]} ${over[0].cm}cm 커서 걸렸어요`],
      [7.1, fits ? "그대로 들고 타면 돼요" : "들고 못 타요. 위탁 수하물로 부쳐야 해요"],
      ...(fits ? ([[PLANE, "비행기에 타면 좌석 위 선반에 넣어요"], [13.9, "내릴 때 짐을 기다리지 않아도 돼요"]] as [number, string][]) : ([[PLANE, "비행기 아래 화물칸에 실려요"], [13, "도착하면 짐 나오는 곳에서 기다려야 해요"]] as [number, string][])),
    ],
  };
}

export function sample(keys: Key[], t: number): Vec {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [at, to, ease = "smooth"] = keys[i];
    if (t > at) continue;
    const [from, start] = keys[i - 1];
    const k = (t - from) / (at - from);
    const e = ease === "fall" ? k * k : k * k * (3 - 2 * k);
    return start.map((v, j) => v + (to[j] - v) * e) as Vec;
  }
  return keys[keys.length - 1][1];
}

export const captionAt = (c: Cutscene, t: number) => (c.captions.findLast(([at]) => t >= at) ?? c.captions[0])[1];
