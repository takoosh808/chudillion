"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dayNumber, localDay } from "@/lib/today";
import { byId } from "@/lib/menu";
import { calMark, markText, rarityOf } from "@/lib/summary";
import { beep, useSound, type Sfx } from "./sound";
import { OrderBuilder, type Placed } from "./OrderBuilder";
import { AccountBar } from "../components/AccountBar";
import { Beat } from "../components/Beat";
import { refreshMe, useMe } from "../components/account";
import { FeedBuddy } from "../components/Buddy";
import { Receipt, type Line } from "./Receipt";
import { AnswerKey } from "./AnswerKey";
import { Counter, FxLayer, LiveTimer, LoadingScreen, centre, useFx } from "./fx";

type Question = { kind: "prompt" | "trivia"; number: number; text?: string; remainingMs?: number };
type Phase = "prompt" | "trivia" | "order" | "done";
type View = { day: string; step: number; phase: Phase; answered: number; bank: number; wallet: number; question: Question | null };
type Outcome =
  | { kind: "prompt"; matched: string | null; treat: string | null; cal: number; timeUp: boolean }
  | { kind: "trivia"; pass: boolean; amount: number; correct: string; late: boolean };

const LIMIT_MS = 25_000;
const INTRO_MS = 700;
const TRIVIA_AFTER = [3, 5, 7];

async function fetchRun(day: string, peek = false): Promise<View | "closed" | "played"> {
  const res = await fetch(`/api/run?day=${day}${peek ? "&peek=1" : ""}`, { cache: "no-store" });
  if (res.status === 404) return "closed";
  if (res.status === 409) return "played";
  if (!res.ok) throw new Error(`run ${res.status}`);
  return res.json();
}

// Answers survive a reload; the server cookie is the source of truth for money and progress.
const load = <T,>(key: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem(key) ?? "") as T; } catch { return fallback; }
};
const save = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

const noop = () => () => {};

// "Today" is the player's local date, so it is only computed in the browser (never at prerender).
export function Game() {
  const day = useSyncExternalStore(noop, localDay, () => null);
  const { me, ready } = useMe();
  if (!day || !ready) return <LoadingScreen label="Heating the grill" />;
  if (!me) return <Notice title="Connection lost"><button className="btn" onClick={refreshMe}>Try again</button></Notice>;
  const who = me.guest ? "guest" : me.username;
  return <Run key={`${day}-${who}`} day={day} who={who} />;
}

function Run({ day, who }: { day: string; who: string }) {
  const [view, setView] = useState<View | null>(null);
  const [failure, setFailure] = useState<"closed" | "played" | "offline" | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [intro, setIntro] = useState<{ big: string; small: string } | null>(null);
  const [lines, setLines] = useState<Line[]>(() => load(`fl-lines-${day}-${who}`, []));
  const [placed, setPlaced] = useState<Placed | null>(() => load(`fl-order-${day}-${who}`, null));
  const [typed, setTyped] = useState("");
  const [misses, setMisses] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  // The question on screen. The server state moves on as soon as a question ends,
  // but the result screen should keep showing the question that was just answered.
  const [shown, setShown] = useState<Question | null>(null);
  const [shake, setShake] = useState(0);
  const [sound, toggleSound] = useSound();
  const fx = useFx();
  const input = useRef<HTMLInputElement>(null);
  const timerEl = useRef<HTMLDivElement>(null);
  const trayEl = useRef<HTMLDivElement>(null);
  const bankEl = useRef<HTMLDivElement>(null);
  const deadline = useRef(0);
  const ending = useRef(false); // the current question already ended (answer or timeout in flight)

  const sfx = useCallback((s: Sfx) => { if (sound) beep(s); }, [sound]);

  const adopt = useCallback((v: View) => {
    setView(v);
    if (v.question?.remainingMs !== undefined) {
      setShown(v.question);
      deadline.current = performance.now() + v.question.remainingMs;
      ending.current = false;
    }
  }, []);

  // Every fetchRun outcome that isn't a View ends up here.
  const fail = useCallback((e: unknown) => {
    setFailure(e === "closed" || e === "played" ? e : "offline");
  }, []);

  // Opens the current question on the server (starting its timer) after a short round intro.
  const enter = useCallback((v: View) => {
    if (!v.question || v.question.text) return adopt(v);
    const q = v.question;
    setIntro(q.kind === "prompt" ? { big: `Round ${q.number}`, small: "of 7" } : { big: "Trivia!", small: "one shot, for cash" });
    setTimeout(() => {
      fetchRun(day).then((r) => { if (typeof r === "string") fail(r); else adopt(r); setIntro(null); }, fail);
    }, INTRO_MS);
  }, [day, adopt, fail]);

  useEffect(() => {
    fetchRun(day, true).then((r) => (typeof r === "string" ? fail(r) : enter(r)), fail);
  }, [day, enter, fail]);

  const act = useCallback(async (action: string, value?: string) => {
    if (!view) return null;
    setBusy(true);
    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ day, step: view.step, action, value }),
      });
      const data = await res.json();
      if (res.status === 409 && data.state) { adopt(data.state); return null; } // another tab moved on
      if (!res.ok) throw new Error();
      adopt(data.state);
      return data.result as Record<string, unknown>;
    } catch {
      setFailure("offline");
      return null;
    } finally {
      setBusy(false);
    }
  }, [view, day, adopt]);

  const addLine = useCallback((line: Line) =>
    setLines((prev) => { const next = [...prev, line]; save(`fl-lines-${day}-${who}`, next); return next; }), [day, who]);

  const bump = () => setShake((n) => n + 1);

  // ---- Answering -------------------------------------------------------------------------------
  const guess = async () => {
    const value = typed.trim();
    if (!value || busy || ending.current) return;
    const r = await act("guess", value);
    if (!r) return;
    const res = r as { done: boolean; matched: string | null; treat: string | null; cal: number; late: boolean };
    if (!res.done) {
      // Wrong: keep the prompt open, knock a second off, clear the box for the next try.
      setMisses((m) => [...m, value]);
      setTyped("");
      bump();
      fx.add({ kind: "flash", tone: "bad" });
      fx.add({ kind: "float", text: "-1s", tone: "bad", at: centre(timerEl.current) });
      sfx("wrong");
      return;
    }
    ending.current = true;
    finishPrompt({ matched: res.matched, treat: res.treat, cal: res.cal, timeUp: res.late });
  };

  const finishPrompt = (o: { matched: string | null; treat: string | null; cal: number; timeUp: boolean }) => {
    setOutcome({ kind: "prompt", ...o });
    const golden = o.treat === "treat-g";
    const name = o.treat ? byId.get(o.treat)?.name : null;
    addLine({ kind: "prompt", text: o.matched ?? "Time's up", cal: o.cal, treat: o.treat, golden, guesses: misses.length + (o.matched ? 1 : 0) });
    if (o.cal > 0) {
      fx.add({ kind: "stamp", text: `${name}!`, tone: rarityOf(o.cal) });
      fx.add({ kind: "coins", from: centre(input.current), to: centre(trayEl.current), n: Math.max(1, Math.min(8, Math.round(o.cal / 25))) });
      if (golden) { fx.add({ kind: "stars" }); fx.add({ kind: "flash", tone: "gold" }); }
      sfx(golden ? "golden" : "good");
    } else {
      fx.add({ kind: "stamp", text: "Time!", tone: "bad" });
      bump();
      sfx("time");
    }
  };

  const trivia = async (value: string) => {
    if (busy || ending.current) return;
    ending.current = true;
    const r = await act("trivia", value);
    if (!r) return;
    const res = r as { pass: boolean; amount: number; correct: string; late: boolean };
    setOutcome({ kind: "trivia", ...res });
    addLine({ kind: "trivia", amount: res.amount, pass: res.pass });
    if (res.pass) {
      fx.add({ kind: "stamp", text: `+$${res.amount}`, tone: "gold" });
      fx.add({ kind: "coins", from: centre(input.current), to: centre(bankEl.current), n: 8 });
      sfx("kaching");
    } else {
      fx.add({ kind: "stamp", text: "Nope!", tone: "bad" });
      fx.add({ kind: "flash", tone: "bad" });
      bump();
      sfx("drop");
    }
  };

  const timeUp = useCallback(async () => {
    if (!view?.question || ending.current) return;
    ending.current = true;
    if (view.question.kind === "trivia") {
      ending.current = false; // let trivia() claim it
      return trivia("");
    }
    const r = await act("timeout");
    if (r) finishPrompt({ matched: null, treat: null, cal: 0, timeUp: true });
  }, [view, act]); // eslint-disable-line react-hooks/exhaustive-deps

  const live = !!view?.question?.text && !outcome && !intro;
  const tick = useCallback(() => sfx("tick"), [sfx]);

  // ---- Moving on -------------------------------------------------------------------------------
  const next = () => {
    input.current?.focus(); // inside the tap, so mobile keyboards stay up
    setOutcome(null);
    setTyped("");
    setMisses([]);
    sfx("select");
    if (view) enter({ ...view, question: view.question && { kind: view.question.kind, number: view.question.number } });
  };

  // ---- Screens ---------------------------------------------------------------------------------
  if (failure === "closed") return <Notice title="Kitchen closed">Today&apos;s questions aren&apos;t ready yet. Check back soon.</Notice>;
  if (failure === "played") return <Notice title="Already served">You already played today. Your cash and Buddy are saved. Come back tomorrow.</Notice>;
  if (failure === "offline") return (
    <Notice title="Connection lost">
      Your progress is saved on the server. <button className="btn" onClick={() => { setFailure(null); fetchRun(day, true).then((v) => (typeof v === "string" ? fail(v) : enter(v)), fail); }}>Try again</button>
    </Notice>
  );
  if (!view) return <LoadingScreen label="Heating the grill" />;

  const q = outcome ? shown : view.question;
  const phase = outcome ? "result" : view.phase;

  const hud = (
    <header className="hud">
      <div className="hud-box tray" ref={trayEl}>
        <span className="label">Treats</span>
        <span className="amount"><Counter value={lines.reduce((sum, l) => sum + (l.kind === "prompt" ? l.cal : 0), 0)} prefix="" /> cal</span>
      </div>
      <div className="hud-box" ref={bankEl}>
        <span className="label">Cash</span>
        <span className="amount bank"><Counter value={view.wallet + view.bank} /></span>
      </div>
      <div className="hud-box pips" aria-label={`${view.answered} of 7 answered`}>
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} className={`pip${i < view.answered ? " done" : ""}${i === view.answered && view.phase === "prompt" ? " now" : ""}${TRIVIA_AFTER.includes(i + 1) ? " stop" : ""}`} />
        ))}
        <button className="icon-btn" onClick={toggleSound} aria-pressed={sound} aria-label="Sound">{sound ? "♪ on" : "♪ off"}</button>
      </div>
    </header>
  );

  let stage: React.ReactNode;
  if (phase === "order") {
    stage = <><AccountBar /><OrderBuilder day={day} bank={view.bank} onPlaced={(p) => { save(`fl-order-${day}-${who}`, p); setPlaced(p); sfx("kaching"); fetchRun(day, true).then((v) => (typeof v === "string" ? fail(v) : adopt(v)), fail); }} /></>;
  } else if (phase === "done") {
    return <Done day={day} lines={lines} bank={view.bank} placed={placed} />;
  } else {
    stage = (
      <section className="panel ticket">
        <p className="kicker">
          {q?.kind === "trivia"
            ? `Trivia question ${q.number} of 3: $5 if you get it right`
            : `Question ${q?.number ?? view.answered} of 7`}
        </p>
        <p className="question">{q?.text ?? (outcome ? "" : "…")}</p>
        {live && <div ref={timerEl}><LiveTimer deadline={deadline} limitMs={LIMIT_MS} onExpire={timeUp} onTick={tick} /></div>}
        {!outcome && misses.length > 0 && (
          <ul className="misses" aria-label="Wrong guesses">{misses.map((m, i) => <li key={i}>{m}</li>)}</ul>
        )}
        {outcome && <OutcomeView o={outcome} />}
        <form
          className="answer-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (outcome) next();
            else if (q?.kind === "trivia") trivia(typed.trim());
            else guess();
          }}
        >
          <label htmlFor="answer" className="sr-only">Your answer</label>
          <input
            id="answer" ref={input} value={typed} onChange={(e) => { if (live) setTyped(e.target.value); }}
            // Never read-only, so the keyboard stays up between questions. Phones only open it from a tap, so
            // focusing on load there would leave a focused box with no keyboard.
            autoFocus={matchMedia("(pointer: fine)").matches} maxLength={80}
            autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint={outcome ? "next" : "go"}
            placeholder={outcome ? "" : q?.kind === "trivia" ? "One shot" : "Type a guess"}
          />
          {/* preventDefault keeps focus (and the keyboard) in the box when the button is tapped. */}
            <button className="btn" onPointerDown={(e) => e.preventDefault()} disabled={busy || (!outcome && !live)}>{outcome ? "Next ▶" : "Go"}</button>
        </form>
      </section>
    );
  }

  return (
    // Alternating two identical animations restarts the shake without remounting (which would drop input focus).
    <div className={`game${shake ? (shake % 2 ? " shake-a" : " shake-b") : ""}`}>
      {hud}
      <div className="game-main">{stage}</div>
      <aside className="game-side"><Receipt day={day} lines={lines} /></aside>
      {intro && (
        <div className="intro" role="status">
          <span className="display">{intro.big}</span>
          <small>{intro.small}</small>
        </div>
      )}
      <FxLayer list={fx.list} />
    </div>
  );
}

function OutcomeView({ o }: { o: Outcome }) {
  if (o.kind === "prompt") {
    const treat = o.treat ? byId.get(o.treat) : null;
    if (treat) return <p className={`verdict ${rarityOf(treat.cal)}`} role="status">{o.matched}: {treat.name}! +{treat.cal} cal</p>;
    return <p className="verdict bad" role="status">Time&apos;s up. No treat this round. The full answer list unlocks at the end.</p>;
  }
  if (o.pass) return <p className="verdict good" role="status">Correct! +${o.amount} for the shop.</p>;
  return (
    <p className="verdict bad" role="status">
      {o.late ? "Right answer, but time ran out first." : `The answer was ${o.correct}.`} No cash this time.
    </p>
  );
}

function Done({ day, lines, bank, placed }: { day: string; lines: Line[]; bank: number; placed: Placed | null }) {
  const [shared, setShared] = useState("");
  const { me } = useMe();
  const share = async () => {
    const text = shareText(day, lines, bank);
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setShared("Copied! Paste it anywhere."); }
    } catch {}
  };
  return (
    <div className="done screen-in">
      <h1 className="display done-title">Order up!</h1>
      <Receipt day={day} lines={lines} placed={placed} printing />
      <Beat day={day} score={lines.reduce((sum, l) => sum + (l.kind === "prompt" ? l.cal : 0), 0)} ranked={!me?.guest} />
      {placed && <FeedBuddy day={day} ids={placed.ids} weightBefore={placed.weightBefore} />}
      <button className="btn big" onClick={share}>Share my receipt</button>
      <p className="wall-note" role="status">{shared}</p>
      <AccountBar />
      <AnswerKey day={day} />
      <nav className="link-row"><Link className="btn secondary" href="/wall">{me?.guest ? "Leaderboard" : "See the Wall"}</Link><Link className="btn secondary" href="/shop">Shop</Link><Link href="/">Home</Link></nav>
    </div>
  );
}

function shareText(day: string, lines: Line[], bank: number) {
  const marks = markText(lines.map((l) => (l.kind === "trivia" ? (l.pass ? "$" : "x") : calMark(l.cal, l.golden))));
  const cal = lines.reduce((sum, l) => sum + (l.kind === "prompt" ? l.cal : 0), 0);
  return `Chudillion #${dayNumber(day)}\n${marks}\n${cal} cal of treats, $${bank} earned\n${location.origin}`;
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel ticket screen-in" role="alert">
      <h2 className="display">{title}</h2>
      <p>{children}</p>
      <Link href="/">Back to the counter</Link>
    </section>
  );
}
