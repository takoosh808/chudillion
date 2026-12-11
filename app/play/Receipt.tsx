import { dayNumber } from "@/lib/today";
import { Sprite } from "../components/Sprite";
import type { Placed } from "./OrderBuilder";

export type Line =
  | { kind: "prompt"; text: string; earned: number; golden: boolean }
  | { kind: "checkout"; amount: number; pass: boolean };

// The run printed as a receipt: answers are items, checkouts are payments.
export function Receipt({ day, lines, tray, placed }: { day: string; lines: Line[]; tray?: number; placed?: Placed | null }) {
  // A prompt line is banked or lost by the next checkout after it; until then it's at risk.
  const fate = lines.map((_, i) => {
    const settle = lines.slice(i).find((l) => l.kind === "checkout");
    return settle?.kind === "checkout" ? (settle.pass ? "banked" : "lost") : "risk";
  });
  return (
    <section className="receipt" aria-label="Your receipt">
      <h2>MC DAILY #{dayNumber(day)}</h2>
      {lines.length === 0 && <p>Your answers print here.</p>}
      <ol>
        {lines.map((l, i) =>
          l.kind === "prompt" ? (
            <li key={i} className={`line new ${l.earned ? fate[i] : "miss"}`}>
              <span className="what">{l.golden ? "★ " : ""}{l.text}</span><span>${l.earned}</span>
            </li>
          ) : (
            <li key={i} className={`line new ${l.pass ? "banked" : "lost"}`}>
              <span className="what">{l.pass ? "Checked out" : "Checkout missed"}</span><span>{l.pass ? `+$${l.amount}` : `-$${l.amount}`}</span>
            </li>
          ),
        )}
      </ol>
      {tray !== undefined && tray > 0 && (
        <>
          <div className="rule" />
          <p className="line total"><span className="what">Unpaid tray</span><span>${tray}</span></p>
        </>
      )}
      {placed && (
        <>
          <div className="rule" />
          <div className="tray-items">
            {placed.items.length ? placed.items.map((s, i) => <Sprite key={i} name={s} size={32} />) : <Sprite name="water" size={32} label="Cup of water" />}
          </div>
          <p className="line total"><span className="what">Order total</span><span>${placed.total}</span></p>
          <p className="line"><span className="what">Change</span><span>${placed.change}</span></p>
        </>
      )}
    </section>
  );
}
