"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { RunSummary } from "@/lib/summary";
import { localDay } from "@/lib/today";
import { Field, keyOf } from "./Field";
import { Stats } from "./Stats";
import { Leaderboard } from "./Leaderboard";
import { useMe } from "../components/account";
import { LoadingScreen } from "../play/fx";
import s from "./wall.module.css";

export type WallOrder = { nickname: string; items: string[]; total: number; created_at: string; run: RunSummary | null };
type WallData = { orders: WallOrder[]; count: number; degraded?: boolean };

const RM = "(prefers-reduced-motion: reduce)";
const subscribeRM = (cb: () => void) => {
  const m = matchMedia(RM);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

// Accounts get the Wall of orders; guests aren't on it, so they get the leaderboard.
export function Wall() {
  const { me, ready } = useMe();
  if (!ready) return <LoadingScreen label="Loading the Wall" />;
  return me?.guest ? <Leaderboard /> : <Bubbles />;
}

function Bubbles() {
  const [data, setData] = useState<WallData | null>(null);
  const [failed, setFailed] = useState(false);
  // Bubbles only render after the fetch, so reading storage at mount can't cause a hydration mismatch.
  const [mine] = useState(() => (typeof window === "undefined" ? null : localStorage.getItem("mcd-nick")));
  const reduced = useSyncExternalStore(subscribeRM, () => matchMedia(RM).matches, () => false);
  const [sel, setSel] = useState<{ key: string; order: WallOrder; open: boolean } | null>(null);
  const [returning, setReturning] = useState<string | null>(null);
  const popTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const day = localDay();
    const load = () => {
      if (document.hidden) return; // nobody is looking
      fetch(`/api/wall?day=${day}`)
        .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
        .then((d: WallData) => { setData(d); setFailed(false); }, () => setFailed(true));
    };
    load();
    const id = setInterval(load, 30_000); // the CDN absorbs this; most polls never reach the database
    return () => { clearInterval(id); clearTimeout(popTimer.current); };
  }, []);

  const pop = (order: WallOrder) => {
    if (sel) return;
    setReturning(null);
    setSel({ key: keyOf(order), order, open: false });
    // Matches the 300ms pop in wall.module.css; skipped when motion is reduced.
    popTimer.current = setTimeout(() => setSel((p) => p && { ...p, open: true }), reduced ? 0 : 320);
  };
  const back = useCallback(() => {
    setReturning(sel?.key ?? null);
    setSel(null);
  }, [sel]);

  let body;
  if (!data && failed) {
    body = <p className={s.state} role="alert">The Wall can&apos;t load right now. Every order is safe, so check back in a minute.</p>;
  } else if (!data) {
    body = (
      <div className={s.state} role="status">
        <div className={s.bar}><div className={s.fill} /></div>
        <p>Loading the Wall</p>
      </div>
    );
  } else if (data.orders.length === 0) {
    body = data.degraded ? (
      <p className={s.state} role="status">The Wall is taking a breather. Every order is safe, so check back in a minute.</p>
    ) : (
      <div className={s.state}>
        <p>No orders on the Wall yet today. Yours could be the first.</p>
        <Link href="/play" className="btn">Play today</Link>
      </div>
    );
  } else {
    body = (
      <>
        <Field
          orders={data.orders} count={data.count} mine={mine} reduced={reduced}
          paused={!!sel?.open} popping={sel && !sel.open ? sel.key : null} gone={sel?.open ? sel.key : null}
          returning={returning} onPop={pop} onInflated={() => setReturning(null)}
        />
        {sel?.open && <Stats order={sel.order} onBack={back} />}
      </>
    );
  }

  return (
    <div className={s.root}>
      <header className={s.top}>
        <h1 className={`display ${s.title}`}>Today&apos;s Wall</h1>
        <nav className={s.nav}><Link href="/play">Play</Link><Link href="/">Home</Link></nav>
      </header>
      {data?.degraded && data.orders.length > 0 && (
        <p className={s.banner} role="status">The Wall is catching up. Every order is safe; new ones will appear shortly.</p>
      )}
      {failed && data && <p className={s.banner} role="status">Can&apos;t reach the Wall right now. Every order is safe; we&apos;ll keep trying.</p>}
      <div className={s.stage}>{body}</div>
    </div>
  );
}
