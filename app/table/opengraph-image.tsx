import { airlines, everywhere, recommended } from "@/lib/data";
import { og } from "@/lib/og";
export { ogSize as size } from "@/lib/og";
export const contentType = "image/png";
export const alt = "AI 추천 캐리어와 항공사 전체 결과";
export default function Image() {
  return og(`AI 추천 캐리어 ${recommended.length}개, 항공사 ${airlines.length}곳`, `전부 통과한 건 ${everywhere}개`, "전체 결과 표");
}
