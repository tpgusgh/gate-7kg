import Link from "next/link";

export default function NotFound() {
  return (
    <div className="lead">
      <h1>아직 없는 항공사나 캐리어예요</h1>
      <p>주소가 바뀌었거나 규정을 확인하지 못한 곳이에요. <Link href="/">첫 화면에서 이름으로 찾아보세요</Link>. 가방이 없으면 <Link href="/airasia/my-bag">치수를 직접 넣어도</Link> 돼요.</p>
    </div>
  );
}
