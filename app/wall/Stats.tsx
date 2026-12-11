"use client";
import { useEffect, useRef } from "react";
import { byId } from "@/lib/menu";
import { Marks } from "../components/MarkSprite";
import { caloriesOf } from "./Field";
import type { WallOrder } from "./Wall";
import s from "./wall.module.css";

export function Stats({ order, onBack }: { order: WallOrder; onBack: () => void }) {
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    back.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onBack(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onBack]);

  const { run } = order;
  return (
    <div className={s.panel} role="dialog" aria-modal="true" aria-labelledby="wall-stats-nick">
      <div className={s.panelTop}>
        <button ref={back} className="btn secondary" aria-label="Back to the Wall" onClick={onBack}>← Back</button>
      </div>
      <div className={s.panelBody}>
        <section className={s.run}>
          <h2 id="wall-stats-nick" className={`display ${s.nick2}`}>{order.nickname}</h2>
          {run ? (
            <>
              <p className={s.marks}><Marks codes={run.marks} /></p>
              <dl className={s.stats}>
                {run.cal !== undefined && <div><dt>Calories earned</dt><dd>{run.cal}</dd></div>}
                <div><dt>Cash earned</dt><dd>${run.banked}</dd></div>
                <div><dt>Golden answers</dt><dd>{run.golden}</dd></div>
                <div><dt>Trivia right</dt><dd>{run.checkoutsPassed} of {run.checkouts}</dd></div>
              </dl>
            </>
          ) : (
            <p className={s.quiet}>No run stats were saved with this order.</p>
          )}
        </section>
        <section className="receipt">
          <h2 className="display">{order.nickname}&apos;s order</h2>
          <ol>
            {order.items.length === 0 && <li className="line"><span className="what">Cup of water</span><span>0 cal</span></li>}
            {order.items.map((id, i) => {
              const m = byId.get(id);
              return <li key={i} className="line"><span className="what">{m?.name ?? id}</span><span>{m?.cal ?? 0} cal</span></li>;
            })}
          </ol>
          <div className="rule" />
          <p className="line total"><span className="what">Total calories</span><span>{caloriesOf(order.items)} cal</span></p>
        </section>
      </div>
    </div>
  );
}
