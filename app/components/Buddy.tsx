"use client";
import { useMemo, useState } from "react";
import { titleFor, type Buddy } from "@/lib/buddy";
import { COSMETICS } from "@/lib/cosmetics";
import { byId } from "@/lib/menu";
import { PAL, SIZE, drawBuddy, type Cell, type Outfit } from "@/lib/buddy-art";
import { Counter } from "../play/fx";
import { beep, useSound } from "../play/sound";
import { Sprite } from "./Sprite";
import { setMe, useMe } from "./account";

export function BuddySprite({ weight, chomp = false, size = 128, outfit }: { weight: number; chomp?: boolean; size?: number; outfit?: Outfit }) {
  const { stage, name } = titleFor(weight);
  const { hat, shirt } = outfit ?? {};
  const cells = useMemo(() => drawBuddy(stage, chomp, { hat, shirt }), [stage, chomp, hat, shirt]);
  const rect = (c: Cell) => <rect key={`${c.x},${c.y}`} x={c.x} y={c.y} width={1} height={1} fill={PAL[c.c]} />;
  return (
    <svg className="buddy-sprite" width={size} height={size} viewBox={`0 0 ${SIZE} ${SIZE}`} shapeRendering="crispEdges" role="img" aria-label={`Your Buddy, a ${name}`}>
      {cells.filter((c) => !c.eye).map(rect)}
      <g className="buddy-eyes">{cells.filter((c) => c.eye).map(rect)}</g>
    </svg>
  );
}

// The weight readout under the Buddy: title, pounds, and a segmented bar to the next title.
function Scale({ weight }: { weight: number }) {
  const t = titleFor(weight);
  const filled = t.next === null ? 10 : Math.floor(((weight - t.from) / (t.next - t.from)) * 10);
  return (
    <div className="scale">
      <p><span className="scale-title">{t.name}</span><span className="scale-lb"><Counter value={weight} prefix="" /> lb</span></p>
      <div className="scale-bar" aria-hidden>{Array.from({ length: 10 }, (_, i) => <span key={i} className={i < filled ? "on" : ""} />)}</div>
      <p className="scale-next">{t.next === null ? "Top title. Nowhere left to grow." : `${t.next - weight} lb to the next title`}</p>
    </div>
  );
}

// Home screen: the Buddy as it stands today.
export function BuddyCard() {
  const { me } = useMe();
  if (!me) return null;
  return (
    <section className="buddy-card" aria-label="Your Buddy">
      <BuddySprite weight={me.buddy.weight} size={96} outfit={me.buddy} />
      <Scale weight={me.buddy.weight} />
    </section>
  );
}

// Switch between the cosmetics you own. Nothing owned, nothing shown.
export function Wardrobe({ b }: { b: Buddy }) {
  const { me } = useMe();
  const mine = COSMETICS.filter((c) => b.owned?.includes(c.id));
  if (!me || mine.length === 0) return null;
  const wear = async (kind: "hat" | "shirt", id: string | null) => {
    const res = await fetch("/api/buddy", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ [kind]: id }) });
    if (res.ok) setMe({ ...me, buddy: (await res.json()).buddy });
  };
  return (
    <div className="wardrobe">
      <h3>Wardrobe</h3>
      {(["hat", "shirt"] as const).map((kind) => (
        <div key={kind} className="wardrobe-row" role="group" aria-label={kind === "hat" ? "Hats" : "Shirts"}>
          <button type="button" className="chip" aria-pressed={!b[kind]} onClick={() => wear(kind, null)}>{kind === "hat" ? "Rank hat" : "Red tee"}</button>
          {mine.filter((c) => c.kind === kind).map((c) => (
            <button type="button" key={c.id} className="chip" aria-pressed={b[kind] === c.id} onClick={() => wear(kind, c.id)}>{c.name}</button>
          ))}
        </div>
      ))}
    </div>
  );
}

// End of the Run: the Buddy was already fed on the server when the order was placed (that is what makes it count once).
// This is the show: it starts at the old weight and eats its way up to the real one.
export function FeedBuddy({ day, ids, weightBefore }: { day: string; ids: string[]; weightBefore?: number }) {
  const { me } = useMe();
  const [sound] = useSound();
  const doneKey = `fl-fed-${day}`;
  const [shown, setShown] = useState(() => !!localStorage.getItem(doneKey)); // the show was already watched
  const [eating, setEating] = useState<number | null>(null);
  const [levelUp, setLevelUp] = useState("");
  if (!me) return null;
  const b = me.buddy;
  const food = ids.map((id) => byId.get(id)).filter((m) => m !== undefined);
  const skip = shown || weightBefore === undefined;
  const weight = skip ? b.weight : weightBefore;
  // Items still on the desk: all of them before the show, none after, and the ones not yet reached during it.
  const onDesk = (i: number) => (skip ? false : eating === null ? true : i > eating);
  const bites = skip ? food.length : eating === null ? 0 : eating + 1;
  const viewers = 24 + bites * 37;

  const start = () => {
    const step = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450;
    food.forEach((_, i) => setTimeout(() => { setEating(i); if (sound) beep("chomp"); }, i * step));
    setTimeout(() => {
      setEating(null);
      setShown(true);
      localStorage.setItem(doneKey, "1");
      const now = titleFor(b.weight).name;
      if (now !== titleFor(weightBefore!).name) { setLevelUp(now); if (sound) beep("golden"); }
    }, food.length * step + 200);
  };

  return (
    <section className="panel feed screen-in" aria-label="Feed your Buddy">
      <h2 className="display">Feed your Buddy</h2>
      <div className="feed-stage">
        {/* A mukbang: the Buddy at a desk, food laid out in front, working through it while "viewers" pile in. */}
        <div className="mukbang" aria-hidden>
          <span className="mb-live">LIVE</span>
          <span className="mb-viewers">{viewers} watching</span>
          <div className={`buddy mb-buddy${eating !== null ? " munch" : ""}${levelUp ? " grew" : ""}`} key={levelUp}>
            <BuddySprite weight={weight} chomp={eating !== null && eating % 2 === 0} outfit={b} />
          </div>
          <div className="mb-desk" />
          <div className="mb-food">
            {food.map((m, i) => <span key={i} className={onDesk(i) ? undefined : "gone"}><Sprite name={m.sprite} size={28} /></span>)}
          </div>
          {eating !== null && food[eating] && <span className="mb-bite" key={eating}><Sprite name={food[eating].sprite} size={32} /></span>}
        </div>
        {levelUp && <p className="fx-stamp gold feed-level" role="status">{levelUp}!</p>}
      </div>
      <p className="sr-only" role="status">{eating !== null ? `Eating ${food[eating]?.name}` : skip ? "All eaten." : ""}</p>
      {!skip && eating === null && (
        <button className="btn big" onClick={start}>
          {food.length ? `Feed ${food.length} item${food.length > 1 ? "s" : ""} (${food.reduce((a, m) => a + m.cal, 0)} cal)` : "Give a cup of water"}
        </button>
      )}
      {skip && eating === null && <p className="hint">Fed for today. Come back tomorrow with a new order.</p>}
      <Scale weight={weight} />
      <Wardrobe b={b} />
    </section>
  );
}
