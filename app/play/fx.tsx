"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Sprite } from "../components/Sprite";

// One-shot visual effects layered over the game. Each removes itself after its animation.
type Point = { x: number; y: number };
export type Fx =
  | { kind: "stamp"; text: string; tone: Tone }
  | { kind: "float"; text: string; tone: Tone; at: Point }
  | { kind: "coins"; from: Point; to: Point; n: number }
  | { kind: "flash"; tone: Tone }
  | { kind: "stars" };
type Tone = "good" | "bad" | "gold" | "common" | "uncommon" | "rare" | "epic";

const LIFE: Record<Fx["kind"], number> = { stamp: 1100, float: 900, coins: 900, flash: 350, stars: 1200 };

export function useFx() {
  const [list, setList] = useState<(Fx & { id: number })[]>([]);
  const nextId = useRef(0);
  const add = useCallback((fx: Fx) => {
    const id = nextId.current++;
    setList((l) => [...l, { ...fx, id }]);
    setTimeout(() => setList((l) => l.filter((f) => f.id !== id)), LIFE[fx.kind]);
  }, []);
  return { list, add };
}

// Centre of an element, for aiming coins and floating text.
export const centre = (el: Element | null): Point => {
  const r = el?.getBoundingClientRect();
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 };
};

export function FxLayer({ list }: { list: (Fx & { id: number })[] }) {
  return (
    <div className="fx-layer" aria-hidden>
      {list.map((f) => {
        switch (f.kind) {
          case "stamp":
            return <div key={f.id} className={`fx-stamp ${f.tone}`}>{f.text}</div>;
          case "float":
            return <div key={f.id} className={`fx-float ${f.tone}`} style={{ left: f.at.x, top: f.at.y }}>{f.text}</div>;
          case "flash":
            return <div key={f.id} className={`fx-flash ${f.tone}`} />;
          case "stars":
            return (
              <div key={f.id} className="fx-stars">
                {Array.from({ length: 12 }, (_, i) => (
                  <span key={i} style={{ "--a": `${i * 30}deg` } as React.CSSProperties}><Sprite name="star" size={28} /></span>
                ))}
              </div>
            );
          case "coins":
            return Array.from({ length: f.n }, (_, i) => (
              <span
                key={`${f.id}-${i}`}
                className="fx-coin"
                style={{
                  left: f.from.x + (i % 3) * 14 - 14, top: f.from.y,
                  "--dx": `${f.to.x - f.from.x}px`, "--dy": `${f.to.y - f.from.y}px`,
                  animationDelay: `${i * 60}ms`,
                } as React.CSSProperties}
              >
                <Sprite name="coin" size={24} />
              </span>
            ));
        }
      })}
    </div>
  );
}

// A number that ticks up or down to its target like an arcade score counter.
export function Counter({ value, prefix = "$" }: { value: number; prefix?: string }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (shown === value) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { const t = setTimeout(() => setShown(value), 0); return () => clearTimeout(t); }
    const step = Math.max(1, Math.ceil(Math.abs(value - shown) / 12));
    const t = setTimeout(() => setShown((s) => (s < value ? Math.min(value, s + step) : Math.max(value, s - step))), 45);
    return () => clearTimeout(t);
  }, [shown, value]);
  return <span className={shown !== value ? "counting" : undefined}>{prefix}{shown}</span>;
}

// 25 one-second blocks; wrong guesses visibly knock blocks off.
export function Timer({ msLeft, limitMs }: { msLeft: number; limitMs: number }) {
  const total = limitMs / 1000;
  const left = Math.ceil(msLeft / 1000);
  return (
    <div className={`timer${left <= 5 ? " low" : ""}`} role="timer" aria-label={`${left} seconds left`}>
      {Array.from({ length: total }, (_, i) => <span key={i} className={i < left ? "on" : undefined} />)}
      <b className="timer-num">{left}</b>
    </div>
  );
}

// Owns the countdown so the rest of the game doesn't re-render with it: state only changes once a second.
export function LiveTimer({ deadline, limitMs, onExpire, onTick }: { deadline: { current: number }; limitMs: number; onExpire: () => void; onTick: () => void }) {
  const [secs, setSecs] = useState(Math.ceil(limitMs / 1000));
  useEffect(() => {
    let last = 0;
    const id = setInterval(() => {
      const left = Math.max(0, deadline.current - performance.now());
      setSecs(Math.ceil(left / 1000)); // same value = no re-render
      const s = Math.ceil(left / 1000);
      if (s <= 5 && s > 0 && s !== last) { last = s; onTick(); }
      if (left === 0) { clearInterval(id); onExpire(); }
    }, 100);
    return () => clearInterval(id);
  }, [deadline, onExpire, onTick]);
  return (
    <>
      <Timer msLeft={secs * 1000} limitMs={limitMs} />
      <p className="sr-only" aria-live="assertive">{secs === 10 || secs === 5 ? `${secs} seconds left` : ""}</p>
    </>
  );
}

export function LoadingScreen({ label }: { label: string }) {
  return (
    <div className="loading" role="status">
      <Sprite name="bigburger" size={72} />
      <p className="display">{label}</p>
      <div className="loading-bar">{Array.from({ length: 10 }, (_, i) => <span key={i} style={{ animationDelay: `${i * 90}ms` }} />)}</div>
    </div>
  );
}
