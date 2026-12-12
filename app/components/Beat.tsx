"use client";
import { useEffect, useState } from "react";
import { percentBeaten } from "@/lib/summary";

// How this score stacks up today. Says nothing if the standing can't be loaded.
export function Beat({ day, score, ranked }: { day: string; score: number; ranked: boolean }) {
  const [percent, setPercent] = useState<number | null>(null);
  useEffect(() => {
    fetch(`/api/wall?day=${day}&score=${score}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => { if (!d.degraded) setPercent(percentBeaten(score, d, ranked)); }, () => {});
  }, [day, score, ranked]);
  return percent === null ? null : <p className="account-bar" role="status">You beat {percent}% of players</p>;
}
