import { dayNumber } from "@/lib/today";
import { Sprite } from "../components/Sprite";
import type { Placed } from "./OrderBuilder";

export type Line =
  | { kind: "prompt"; text: string; earned: number; golden: boolean; guesses: number }
  | { kind: "checkout"; amount: number; pass: boolean }
  | { kind: "keep"; kept: number; atRisk: number };

// The run printed as a receipt: answers are items, checkouts are payments.
// `printing` staggers every line in like a thermal printer (used on the final receipt).
export function Receipt({ day, lines, tray, placed, printing }: {
  day: string; lines: Line[]; tray?: number; placed?: Placed | null; printing?: boolean;
}) {
  const delay = (i: number) => (printing ? { animationDelay: `${i * 120}ms` } : undefined);
  return (
    <section className={`receipt${printing ? " printing" : ""}`} aria-label="Your receipt">
      <h2>FLIPPIN #{dayNumber(day)}</h2>
      {lines.length === 0 && <p className="hint">Your answers print here.</p>}
      <ol>
        {lines.map((l, i) => {
          if (l.kind === "prompt")
            return (
              <li key={i} className={`line new ${l.earned ? "" : "miss"}`} style={delay(i)}>
                <span className="what">{l.golden ? "★ " : ""}{l.text}{l.guesses > 1 ? ` (${l.guesses} tries)` : ""}</span><span>${l.earned}</span>
              </li>
            );
          if (l.kind === "checkout")
            return (
              <li key={i} className={`line new ${l.pass ? "banked" : "lost"}`} style={delay(i)}>
                <span className="what">{l.pass ? "Checked out" : "Tray dropped"}</span><span>{l.pass ? `+$${l.amount}` : `-$${l.amount}`}</span>
              </li>
            );
          return (
            <li key={i} className="line new keep" style={delay(i)}>
              <span className="what">Kept going: ${l.kept} safe</span><span>${l.atRisk} at risk</span>
            </li>
          );
        })}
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
          <div className="tray-items" style={delay(lines.length)}>
            {placed.items.length ? placed.items.map((s, i) => <Sprite key={i} name={s} size={32} />) : <Sprite name="water" size={32} label="Cup of water" />}
          </div>
          <p className="line total new" style={delay(lines.length + 1)}><span className="what">Order total</span><span>${placed.total}</span></p>
          <p className="line new" style={delay(lines.length + 2)}><span className="what">Change</span><span>${placed.change}</span></p>
        </>
      )}
    </section>
  );
}
