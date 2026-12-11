"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { byId } from "@/lib/menu";
import { localDay } from "@/lib/today";
import { Sprite } from "../components/Sprite";

type WallOrder = { nickname: string; items: string[]; total: number; created_at: string };
type WallData = { orders: WallOrder[]; count: number; degraded?: boolean };

export function Wall() {
  const [data, setData] = useState<WallData | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<WallOrder | null>(null);
  const [hidden, setHidden] = useState(false);
  // Bubbles only render after the fetch, so reading storage at mount can't cause a hydration mismatch.
  const [mine] = useState(() => (typeof window === "undefined" ? null : localStorage.getItem("mcd-nick")));
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const day = localDay();
    const load = () =>
      fetch(`/api/wall?day=${day}`).then((r) => r.json()).then(setData, () => setFailed(true));
    load();
    const id = setInterval(load, 30_000); // the CDN absorbs this; most polls never reach the database
    // Pause the floating animation and polling cost while the tab is hidden.
    const onVis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  useEffect(() => { if (open) dialog.current?.showModal(); }, [open]);

  if (failed && !data) return <p className="wall-note" role="alert">The Wall can&apos;t load right now. Your order is safe, so check back in a minute.</p>;
  if (!data) return <p className="wall-note" role="status">Loading today&apos;s orders…</p>;

  return (
    <>
      <h1 className="display wall-note" style={{ fontSize: 20 }}>Today&apos;s Wall</h1>
      {data.degraded && <p className="wall-note">The Wall is catching up. New orders will appear shortly.</p>}
      {data.orders.length === 0 ? (
        <p className="wall-note">No orders yet today. <Link href="/play">Play and be the first.</Link></p>
      ) : (
        <ul className={`wall${hidden ? " paused" : ""}`} style={{ listStyle: "none", padding: 0 }}>
          {data.orders.map((o, i) => (
            <li key={i}>
              <button className={`bubble${o.nickname === mine ? " mine" : ""}`} onClick={() => setOpen(o)} aria-label={`${o.nickname}'s order, $${o.total}`}>
                <span className="sprites">
                  {o.items.length
                    ? o.items.slice(0, 6).map((id, j) => <Sprite key={j} name={byId.get(id)?.sprite ?? "water"} size={28} />)
                    : <Sprite name="water" size={28} />}
                </span>
                <span>{o.nickname}</span>
                <span className="total">${o.total}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {data.count > data.orders.length && <p className="wall-note">+{data.count - data.orders.length} more orders today</p>}
      <nav className="link-row"><Link href="/play">Play today</Link><Link href="/">Home</Link></nav>

      <dialog ref={dialog} className="receipt-dialog" onClose={() => setOpen(null)} aria-label="Order receipt">
        {open && (
          <section className="receipt" style={{ marginBottom: 0 }}>
            <h2>{open.nickname}&apos;s order</h2>
            <ol>
              {open.items.length === 0 && <li className="line"><span className="what">Cup of water</span><span>$0</span></li>}
              {open.items.map((id, i) => {
                const m = byId.get(id);
                return <li key={i} className="line"><span className="what">{m?.name ?? id}</span><span>${m?.price ?? 0}</span></li>;
              })}
            </ol>
            <div className="rule" />
            <p className="line total"><span className="what">Total</span><span>${open.total}</span></p>
            <form method="dialog"><button className="btn" style={{ marginTop: 12 }}>Close</button></form>
          </section>
        )}
      </dialog>
    </>
  );
}
