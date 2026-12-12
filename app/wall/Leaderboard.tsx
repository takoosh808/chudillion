"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { localDay } from "@/lib/today";
import type { TopScore } from "@/lib/wall";
import { AccountBar } from "../components/AccountBar";
import { Beat } from "../components/Beat";

type Data = { scores: TopScore[]; degraded?: boolean };

// The guest's score for today from the receipt kept in this browser, or null until all ten questions are done.
function myScore(): number | null {
  try {
    const lines: { kind: string; cal?: number }[] = JSON.parse(localStorage.getItem(`fl-lines-${localDay()}-guest`) ?? "[]");
    return lines.length < 10 ? null : lines.reduce((sum, l) => sum + (l.kind === "prompt" ? l.cal! : 0), 0);
  } catch {
    return null;
  }
}

// Today's best scores, laid out like a menu board: players are the items, calories the price.
export function Leaderboard() {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [score] = useState(myScore); // only rendered in the browser, so reading storage here is safe

  useEffect(() => {
    fetch(`/api/wall?day=${localDay()}&top=1`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData, () => setFailed(true));
  }, []);

  let body;
  if (failed || data?.degraded) body = <p role="alert">The leaderboard can&apos;t load right now. Check back in a minute.</p>;
  else if (!data) body = <p role="status">Loading the leaderboard…</p>;
  else if (data.scores.length === 0) body = <p>No scores yet today.</p>;
  else body = (
    <ol className="scores">
      {data.scores.map((s, i) => (
        <li key={i}><span>{i + 1}</span><span>{s.nickname}</span><span className="price">{s.cal} cal</span></li>
      ))}
    </ol>
  );

  return (
    <>
      <section className="board" aria-labelledby="leaders">
        <h1 id="leaders">TOP ORDERS</h1>
        <p className="order-no">Today</p>
        {body}
      </section>
      {score !== null && <Beat day={localDay()} score={score} ranked={false} />}
      <p className="account-bar">Guest orders aren&apos;t ranked. Sign in before you place an order to get on the board and the Wall.</p>
      <AccountBar />
      <nav className="link-row"><Link className="btn" href="/play">Play</Link><Link href="/">Home</Link></nav>
    </>
  );
}
