import { airlines, bags, fullName } from "@/lib/data";
import { judge } from "@/lib/fit";
import { og } from "@/lib/og";
import { headline, reason } from "@/lib/words";
export { ogSize as size } from "@/lib/og";
export const contentType = "image/png";
export const alt = "기내 반입 확인 결과";
export const generateStaticParams = () => airlines.flatMap((a) => bags.map((b) => ({ airline: a.slug, bag: b.slug })));
export default async function Image({ params }: { params: Promise<{ airline: string; bag: string }> }) {
  const s = await params;
  const a = airlines.find((x) => x.slug === s.airline)!;
  const b = bags.find((x) => x.slug === s.bag)!;
  const r = judge(b, a);
  return og(`${a.name}, ${fullName(b)}`, headline(r.size, false, b.wheels), r.size && !r.size.fits ? reason(r.size, b.wheels) : r.leftKg === null ? "" : `짐은 ${Math.max(0, r.leftKg).toFixed(1)}kg까지`, r.size && !r.size.fits ? "#b3200f" : "#14181a");
}
