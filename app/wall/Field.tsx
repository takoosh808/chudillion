"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { byId } from "@/lib/menu";
import { Sprite } from "../components/Sprite";
import type { WallOrder } from "./Wall";
import s from "./wall.module.css";

export const MAX_BUBBLES = 60;
export const keyOf = (o: WallOrder) => `${o.nickname}|${o.created_at}`;
// $0 is a 112px bubble; growth flattens out so a $100 order isn't a planet.
// A bubble shows the day's total calories (treats earned plus food bought) and grows with them.
export const caloriesOf = (items: string[]) => items.reduce((sum, id) => sum + (byId.get(id)?.cal ?? 0), 0);
const radiusOf = (o: { items: string[] }) => Math.round(56 + Math.min(Math.sqrt(caloriesOf(o.items) / 40), 8) * 5);

type Body = { x: number; y: number; vx: number; vy: number; r: number };
type Props = {
  orders: WallOrder[];
  count: number;
  mine: string | null;
  reduced: boolean;
  paused: boolean; // the stats panel covers the field
  popping: string | null;
  gone: string | null;
  returning: string | null;
  onPop: (o: WallOrder) => void;
  onInflated: () => void;
};

export function Field({ orders, count, mine, reduced, paused, popping, gone, returning, onPop, onInflated }: Props) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const els = useRef(new Map<string, HTMLButtonElement>());
  const bodies = useRef(new Map<string, Body>());
  const live = useRef<{ key: string; r: number }[]>([]);
  const size = useRef({ w: 0, h: 0 });
  const pausedRef = useRef(paused);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const el = fieldRef.current!;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Only as many bubbles as fit comfortably (about half the area), never more than 60.
  // The player's own bubble always makes the cut; DOM order stays as the API sent it.
  const shown = useMemo(() => {
    if (reduced) return orders.slice(0, MAX_BUBBLES);
    if (!box) return [];
    const budget = box.w * box.h * 0.5;
    const picked = new Set<WallOrder>();
    let used = 0;
    const ranked = [...orders.filter((o) => o.nickname === mine), ...orders.filter((o) => o.nickname !== mine)];
    for (const o of ranked) {
      const r = radiusOf(o);
      if (picked.size >= MAX_BUBBLES || (picked.size > 0 && used + Math.PI * r * r > budget)) break;
      used += Math.PI * r * r;
      picked.add(o);
    }
    return orders.filter((o) => picked.has(o));
  }, [orders, mine, reduced, box]);

  // Sync bodies with the shown bubbles and place them before paint, so nothing flashes at 0,0.
  useLayoutEffect(() => {
    if (reduced || !box) return;
    size.current = box;
    live.current = shown.map((o) => ({ key: keyOf(o), r: radiusOf(o) }));
    for (const { key, r } of live.current) {
      if (bodies.current.has(key)) continue;
      const a = Math.random() * Math.PI * 2;
      bodies.current.set(key, {
        x: r + Math.random() * Math.max(box.w - 2 * r, 1),
        y: r + Math.random() * Math.max(box.h - 2 * r, 1),
        vx: Math.cos(a) * 0.4, vy: Math.sin(a) * 0.4, r,
      });
    }
    draw();
  });

  useEffect(() => { pausedRef.current = paused; }, [paused]);

  function draw() {
    for (const { key } of live.current) {
      const b = bodies.current.get(key), el = els.current.get(key);
      if (b && el) el.style.transform = `translate3d(${Math.round(b.x - b.r)}px, ${Math.round(b.y - b.r)}px, 0)`;
    }
  }

  // One rAF loop for every bubble. Velocities are in px per 60fps frame.
  useEffect(() => {
    if (reduced) return;
    let raf = 0, last = 0;
    const step = (t: number) => {
      const dt = last ? Math.min((t - last) / 16.67, 3) : 1;
      last = t;
      if (!pausedRef.current) { simulate(dt); draw(); }
      raf = requestAnimationFrame(step);
    };
    const simulate = (dt: number) => {
      const { w, h } = size.current;
      const list = live.current.map((l) => bodies.current.get(l.key)!).filter(Boolean);
      for (const b of list) {
        b.vx += (Math.random() - 0.5) * 0.03 * dt; // gentle drift so they never settle
        b.vy += (Math.random() - 0.5) * 0.03 * dt;
        const sp = Math.hypot(b.vx, b.vy);
        const k = sp > 0.8 ? 0.8 / sp : sp < 0.2 ? 0.2 / (sp || 1) : 0.999;
        b.vx *= k; b.vy *= k;
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
        if (b.x > w - b.r) { b.x = Math.max(b.r, w - b.r); b.vx = -Math.abs(b.vx); }
        if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); }
        if (b.y > h - b.r) { b.y = Math.max(b.r, h - b.r); b.vy = -Math.abs(b.vy); }
      }
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i], c = list[j];
          let dx = c.x - a.x, dy = c.y - a.y;
          const R = a.r + c.r, d2 = dx * dx + dy * dy;
          if (d2 >= R * R) continue;
          if (d2 === 0) { dx = 1; dy = 0; }
          const d = Math.sqrt(d2) || 1, nx = dx / d, ny = dy / d;
          const ma = a.r * a.r, mc = c.r * c.r, overlap = (R - d) * 0.5; // ease apart, no snapping
          a.x -= nx * overlap * (mc / (ma + mc)); a.y -= ny * overlap * (mc / (ma + mc));
          c.x += nx * overlap * (ma / (ma + mc)); c.y += ny * overlap * (ma / (ma + mc));
          const rel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
          if (rel >= 0) continue;
          const J = (-(1 + 0.9) * rel) / (1 / ma + 1 / mc); // restitution 0.9: elastic with a little damping
          a.vx -= (J / ma) * nx; a.vy -= (J / ma) * ny;
          c.vx += (J / mc) * nx; c.vy += (J / mc) * ny;
        }
      }
    };
    const start = () => { cancelAnimationFrame(raf); last = 0; if (!document.hidden) raf = requestAnimationFrame(step); };
    start();
    document.addEventListener("visibilitychange", start);
    return () => { cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", start); };
  }, [reduced]);

  // Closing the stats panel hands focus back to the bubble that was popped.
  useEffect(() => {
    if (returning) els.current.get(returning)?.focus({ preventScroll: true });
  }, [returning]);

  const more = count - shown.length;
  return (
    <>
      <div ref={fieldRef} className={`${s.field} ${reduced ? s.grid : ""}`} inert={paused || popping !== null}>
        <ul className={s.list}>
          {shown.map((o) => {
            const key = keyOf(o);
            const cls = [s.bubble, o.nickname === mine && s.mine, key === popping && s.popping, key === gone && s.gone, key === returning && s.inflate];
            const d = radiusOf(o) * 2;
            return (
              <li key={key}>
                <button
                  ref={(el) => { if (el) els.current.set(key, el); return () => { els.current.delete(key); }; }}
                  className={cls.filter(Boolean).join(" ")}
                  style={{ width: d, height: d }}
                  onClick={() => onPop(o)}
                  onAnimationEnd={(e) => { if (key === returning && e.target === e.currentTarget.firstChild) onInflated(); }}
                  aria-label={`${o.nickname}${o.nickname === mine ? " (you)" : ""}: $${caloriesOf(o.items)} calories. Show stats`}
                >
                  <span className={s.face}>
                    <span className={s.sprites}>
                      {(o.items.length ? o.items.slice(0, 4) : ["water"]).map((id, j) => (
                        <Sprite key={j} name={id === "water" ? "water" : byId.get(id)?.sprite ?? "water"} size={24} />
                      ))}
                    </span>
                    <span className={s.nick}>{o.nickname}</span>
                    <span className={s.total}>{caloriesOf(o.items)} cal</span>
                  </span>
                  {key === popping &&
                    Array.from({ length: 10 }, (_, i) => {
                      const a = (i / 10) * Math.PI * 2, dist = d / 2 + 28;
                      return <i key={i} className={s.particle} style={{ "--dx": `${Math.round(Math.cos(a) * dist)}px`, "--dy": `${Math.round(Math.sin(a) * dist)}px` } as CSSProperties} />;
                    })}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {more > 0 && <p className={s.more}>+{more} more order{more === 1 ? "" : "s"} today</p>}
    </>
  );
}
