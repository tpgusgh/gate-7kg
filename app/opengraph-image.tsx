import { og } from "@/lib/og";
export { ogSize as size } from "@/lib/og";
export const contentType = "image/png";
export const alt = "게이트 앞 7kg";
export default function Image() {
  return og("AI가 추천한 캐리어", "들고 탈 수 있을까?", "항공사 규격 틀에 넣어 보기");
}
