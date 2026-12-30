"use client";
import { useState } from "react";

/** Without onSaid the message appears next to the button. */
export function Share({ text, onSaid }: { text: string; onSaid?: (s: string) => void }) {
  const [own, setOwn] = useState("");
  const say = onSaid ?? setOwn;
  const share = async () => {
    try {
      if (navigator.share) return await navigator.share({ text, url: location.href });
      await navigator.clipboard.writeText(`${text}\n${location.href}`);
      say("결과와 주소를 복사했어요.");
    } catch (e) {
      if ((e as Error).name !== "AbortError") say("공유하지 못했어요. 주소창의 주소를 복사해 주세요.");
    }
  };
  return <><button type="button" onClick={share}>공유하기</button>{!onSaid && <span role="status">{own}</span>}</>;
}
