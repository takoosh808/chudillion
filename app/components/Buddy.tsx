"use client";
import { useMemo, useState } from "react";
import { titleFor, type Buddy } from "@/lib/buddy";
import { COSMETICS } from "@/lib/cosmetics";
import { byId } from "@/lib/menu";
import { GENDERS, PAL, SIZE, SKINS, drawBuddy, type Cell, type Outfit } from "@/lib/buddy-art";
import { eatPlan } from "@/lib/eating";
import { Counter } from "../play/fx";
import { beep, useSound } from "../play/sound";
import { Sprite } from "./Sprite";
import { setMe, useMe } from "./account";

export function BuddySprite({ weight, chomp = false, size = 128, outfit }: { weight: number; chomp?: boolean; size?: number; outfit?: Outfit }) {
  const { stage, name } = titleFor(weight);
  const { hat, shirt, gender, skin } = outfit ?? {};
  const cells = useMemo(() => drawBuddy(stage, chomp, { hat, shirt, gender, skin }), [stage, chomp, hat, shirt, gender, skin]);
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

// Save a change to what the Buddy wears or how it looks.
function useWear() {
  const { me } = useMe();
  return async (change: Partial<Record<"hat" | "shirt" | "gender" | "skin", string | null>>) => {
    const res = await fetch("/api/buddy", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(change) });
    if (res.ok && me) setMe({ ...me, buddy: (await res.json()).buddy });
  };
}

// Gender and skin colour, free to change any time.
export function Look({ b }: { b: Buddy }) {
  const wear = useWear();
  return (
    <div className="wardrobe">
      <div className="wardrobe-row" role="group" aria-label="Gender">
        {GENDERS.map((g) => (
          <button type="button" key={g} className="chip" aria-pressed={(b.gender ?? "boy") === g} onClick={() => wear({ gender: g })}>{g === "boy" ? "Boy" : "Girl"}</button>
        ))}
      </div>
      <div className="wardrobe-row" role="group" aria-label="Skin colour">
        {Object.entries(SKINS).map(([id, s]) => (
          <button type="button" key={id} className="chip" aria-label={s.name} aria-pressed={(b.skin ?? "light") === id} onClick={() => wear({ skin: id })}>
            <span className="swatch" style={{ background: PAL[s.skin] }} />
          </button>
        ))}
      </div>
    </div>
  );
}

// Switch between the cosmetics you own. Nothing owned, nothing shown.
export function Wardrobe({ b }: { b: Buddy }) {
  const { me } = useMe();
  const wear = useWear();
  const mine = COSMETICS.filter((c) => b.owned?.includes(c.id));
  if (!me || mine.length === 0) return null;
  return (
    <div className="wardrobe">
      <h3>Wardrobe</h3>
      {(["hat", "shirt"] as const).map((kind) => (
        <div key={kind} className="wardrobe-row" role="group" aria-label={kind === "hat" ? "Hats" : "Shirts"}>
          <button type="button" className="chip" aria-pressed={!b[kind]} onClick={() => wear({ [kind]: null })}>{kind === "hat" ? "Rank hat" : "Red tee"}</button>
          {mine.filter((c) => c.kind === kind).map((c) => (
            <button type="button" key={c.id} className="chip" aria-pressed={b[kind] === c.id} onClick={() => wear({ [kind]: c.id })}>{c.name}</button>
          ))}
        </div>
      ))}
    </div>
  );
}

// End of the Run: the Buddy was already fed on the server when the order was placed (that is what makes it count once).
// This is the show, and it only ever starts from the Feed button: the Buddy starts at the old weight and eats its way
// up to the real one. Each item is eaten its own way (see lib/eating.ts), so what you bought changes what you watch.
export function FeedBuddy({ day, ids, weightBefore }: { day: string; ids: string[]; weightBefore?: number }) {
  const { me } = useMe();
  const [sound] = useSound();
  const doneKey = `fl-fed-${day}`;
  // The page always opens on "Feed", even on a device that watched the first show (that only decides whether the Buddy grows).
  const [watchedBefore] = useState(() => !!localStorage.getItem(doneKey));
  const [shown, setShown] = useState(false); // has the show played during this visit
  const [playing, setPlaying] = useState(false);
  const [eating, setEating] = useState<number | null>(null);
  const [bite, setBite] = useState(0);
  const [levelUp, setLevelUp] = useState("");
  if (!me) return null;
  const b = me.buddy;
  const food = ids.map((id) => byId.get(id)).filter((m) => m !== undefined);
  const plan = eatPlan(food.map((m) => m.sprite));
  const first = !watchedBefore && !shown && weightBefore !== undefined; // only the first show ever grows the Buddy
  const weight = first ? weightBefore : b.weight;
  // Items on the desk: all of them before the show, the ones not yet reached during it, none once it is over.
  const onDesk = (i: number) => (playing ? eating === null || i > eating : !shown);
  const bites = playing ? (eating === null ? 0 : eating + 1) : shown ? food.length : 0;
  const viewers = 24 + bites * 37;
  const now = eating !== null ? plan[eating] : null;

  const start = () => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const grow = first;
    setPlaying(true);
    setBite(0);
    let t = 0;
    plan.forEach((p, i) => {
      const ms = reduced ? 0 : p.ms;
      setTimeout(() => setEating(i), t);
      for (let k = 0; k < p.bites; k++) {
        setTimeout(() => { setBite((n) => n + 1); if (sound) beep(p.kind === "sip" ? "slurp" : "chomp"); }, t + (ms * (k + 0.5)) / p.bites);
      }
      t += ms;
    });
    setTimeout(() => {
      setEating(null);
      setPlaying(false);
      setShown(true);
      localStorage.setItem(doneKey, "1");
      const was = titleFor(weightBefore ?? b.weight).name;
      const nowName = titleFor(b.weight).name;
      if (grow && nowName !== was) { setLevelUp(nowName); if (sound) beep("golden"); }
    }, t + 200);
  };

  return (
    <section className="panel feed screen-in" aria-label="Feed your Buddy">
      <h2 className="display">Feed your Buddy</h2>
      <div className="feed-stage">
        {/* A mukbang: the Buddy at a desk, food laid out in front, working through it while "viewers" pile in. */}
        <div className="mukbang" aria-hidden>
          <span className="mb-live">LIVE</span>
          <span className="mb-viewers">{viewers} watching</span>
          {now && eating !== null && food[eating] && <span className="mb-caption" key={`cap-${eating}`}>{now.verb}! {food[eating].name}</span>}
          <div className={`buddy mb-buddy${playing ? " munch" : ""}${levelUp ? " grew" : ""}`} key={levelUp}>
            <BuddySprite weight={weight} chomp={playing && eating !== null && bite % 2 === 1} outfit={b} />
          </div>
          <div className="mb-desk" />
          <div className="mb-food">
            {food.map((m, i) => <span key={i} className={onDesk(i) ? undefined : "gone"}><Sprite name={m.sprite} size={28} /></span>)}
          </div>
          {now && eating !== null && food[eating] && (
            <span className={`mb-bite ${now.kind}`} key={`bite-${eating}`} style={{ animationDuration: `${now.ms}ms` }}><Sprite name={food[eating].sprite} size={32} /></span>
          )}
        </div>
        {levelUp && <p className="fx-stamp gold feed-level" role="status">{levelUp}!</p>}
      </div>
      <p className="sr-only" role="status">{now && eating !== null ? `${now.verb}! ${food[eating]?.name}` : ""}</p>
      <button className="btn big" onClick={start} disabled={playing}>
        {playing ? "Eating…" : shown ? "Feed again" : food.length ? `Feed ${food.length} item${food.length > 1 ? "s" : ""} (${food.reduce((a, m) => a + m.cal, 0)} cal)` : "Give a cup of water"}
      </button>
      {shown && !playing && <p className="hint">Fed for today. Come back tomorrow with a new order.</p>}
      <Scale weight={weight} />
      <Look b={b} />
      <Wardrobe b={b} />
    </section>
  );
}
