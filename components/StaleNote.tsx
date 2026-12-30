"use client";
import { useEffect, useState } from "react";

// The weekly job keeps the last good file when GenRank is down or empty. Say so instead of looking current.
export function StaleNote({ week }: { week: string }) {
  const [days, setDays] = useState(0);
  useEffect(() => setDays(Math.floor((Date.now() - Date.parse(week)) / 86_400_000)), [week]);
  return days > 14 ? <p className="stale" role="status">새 측정값을 받지 못해 {days}일 전 데이터를 보여 드리고 있어요. 치수와 규정 판정에는 영향이 없어요.</p> : null;
}
