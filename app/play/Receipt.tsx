import { dayNumber } from "@/lib/today";
import { Sprite } from "../components/Sprite";
import type { Placed } from "./OrderBuilder";

export type Line =
  | { kind: "prompt"; text: string; cal: number; treat: string | null; golden: boolean; guesses: number }
  | { kind: "trivia"; amount: number; pass: boolean };

// The run printed as a receipt: answers are treats (calories), trivia is cash.
// `printing` staggers every line in like a thermal printer (used on the final receipt).
export function Receipt({ day, lines, placed, printing }: {
  day: string; lines: Line[]; placed?: Placed | null; printing?: boolean;
}) {
  const delay = (i: number) => (printing ? { animationDelay: `${i * 120}ms` } : undefined);
  return (
    <section className={`receipt${printing ? " printing" : ""}`} aria-label="Your receipt">
      <h2>FLIPILLION #{dayNumber(day)}</h2>
      {lines.length === 0 && <p className="hint">Your answers print here.</p>}
      <ol>
        {lines.map((l, i) => {
          if (l.kind === "prompt")
            return (
              <li key={i} className={`line new ${l.cal ? "" : "miss"}`} style={delay(i)}>
                <span className="what">{l.golden && <Sprite name="star" size={16} />}{l.text}{l.guesses > 1 ? ` (${l.guesses} tries)` : ""}</span><span>{l.cal} cal</span>
              </li>
            );
          return (
            <li key={i} className={`line new ${l.pass ? "banked" : "miss"}`} style={delay(i)}>
              <span className="what">{l.pass ? "Trivia: right" : "Trivia: missed"}</span><span>{l.pass ? `+$${l.amount}` : "$0"}</span>
            </li>
          );
        })}
      </ol>
      {placed && (
        <>
          <div className="rule" />
          <div className="tray-items" style={delay(lines.length)}>
            {placed.items.length ? placed.items.map((s, i) => <Sprite key={i} name={s} size={32} />) : <Sprite name="water" size={32} label="Cup of water" />}
          </div>
          <p className="line total new" style={delay(lines.length + 1)}><span className="what">Food bought</span><span>${placed.total}</span></p>
          <p className="line new" style={delay(lines.length + 2)}><span className="what">Cash saved</span><span>${placed.change}</span></p>
        </>
      )}
    </section>
  );
}
