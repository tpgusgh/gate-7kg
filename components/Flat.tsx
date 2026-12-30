import type { Dims } from "@/lib/fit";

// Front and side view to scale. Shown before the 3D view loads, and instead of it without WebGL.
export function Flat({ dims, box }: { dims: Dims; box: Dims | null }) {
  const [h, w, d] = [...dims].sort((a, b) => b - a);
  const lim = box && [...box].sort((a, b) => b - a);
  const view = (cx: number, wide: number, limit: number | null, label: string) => (
    <g>
      <rect x={cx - wide / 2} y={70 - h} width={wide} height={h} rx="3" fill="#e2b81f" />
      {lim && limit && <path d={`M${cx - limit / 2} ${70 - lim[0]}V70H${cx + limit / 2}V${70 - lim[0]}`} fill="none" stroke="#14181a" strokeWidth="1.2" />}
      <text x={cx} y="78" textAnchor="middle" fontSize="4.6" fill="#14181a">{label} {wide}cm</text>
    </g>
  );
  return (
    <svg viewBox="0 0 110 90" role="img" aria-label={`가방 ${dims.join("×")}cm${box ? `, 허용 ${box.join("×")}cm` : ""}`}>
      {view(36, w, lim && lim[1], "폭")}
      {view(84, d, lim && lim[2], "두께")}
    </svg>
  );
}
