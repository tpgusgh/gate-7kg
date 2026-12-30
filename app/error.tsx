"use client";

export default function ErrorPage() {
  return (
    <div className="lead" role="alert">
      <h1>화면을 불러오지 못했어요</h1>
      <p>인터넷 연결을 확인하고 다시 열어 주세요. 저장한 가방은 그대로 있어요.</p>
      <p className="keep"><button type="button" className="main" onClick={() => location.reload()}>다시 열기</button></p>
    </div>
  );
}
