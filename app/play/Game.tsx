"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dayNumber, localDay } from "@/lib/today";
import { Sprite } from "../components/Sprite";
import { beep, useSound, type Sfx } from "./sound";
import { OrderBuilder, type Placed } from "./OrderBuilder";
import { Receipt, type Line } from "./Receipt";
import { AnswerKey } from "./AnswerKey";
import { Counter, FxLayer, LoadingScreen, Timer, centre, useFx } from "./fx";

type Question = { kind: "prompt" | "checkout"; number: number; text?: string; remainingMs?: number };
type Phase = "prompt" | "stop" | "checkout" | "choice" | "order" | "done";
type View = { day: string; step: number; phase: Phase; answered: number; tray: number; bank: number; question: Question | null };
type Outcome =
  | { kind: "prompt"; matched: string | null; tier: string | null; earned: number; timeUp: boolean }
  | { kind: "checkout"; pass: boolean; amount: number; correct: string; late: boolean };

const LIMIT_MS = 25_000;
const INTRO_MS = 1_000;
const STOPS = [3, 5, 7];

async function fetchRun(day: string, peek = false): Promise<View | "closed"> {
  const res = await fetch(`/api/run?day=${day}${peek ? "&peek=1" : ""}`, { cache: "no-store" });
  if (res.status === 404) return "closed";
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
  if (!day) return <LoadingScreen label="Heating the grill" />;
  return <Run key={day} day={day} />;
}

function Run({ day }: { day: string }) {
  const [view, setView] = useState<View | null>(null);
  const [failure, setFailure] = useState<"closed" | "offline" | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [intro, setIntro] = useState<{ big: string; small: string } | null>(null);
  const [lines, setLines] = useState<Line[]>(() => load(`mcd-lines-${day}`, []));
  const [placed, setPlaced] = useState<Placed | null>(() => load(`mcd-order-${day}`, null));
  const [typed, setTyped] = useState("");
  const [misses, setMisses] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msLeft, setMsLeft] = useState(LIMIT_MS);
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
  const lastTick = useRef(0);

  const sfx = useCallback((s: Sfx) => { if (sound) beep(s); }, [sound]);

  const adopt = useCallback((v: View) => {
    setView(v);
    if (v.question?.remainingMs !== undefined) {
      setShown(v.question);
      deadline.current = performance.now() + v.question.remainingMs;
      setMsLeft(v.question.remainingMs);
      ending.current = false;
    }
  }, []);

  const fail = useCallback((e: unknown) => setFailure(e === "closed" ? "closed" : "offline"), []);

  // Opens the current question on the server (starting its timer) after a short round intro.
  const enter = useCallback((v: View) => {
    if (!v.question || v.question.text) return adopt(v);
    const q = v.question;
    setIntro(q.kind === "prompt" ? { big: `Round ${q.number}`, small: "of 7" } : { big: "Checkout!", small: "one shot" });
    setTimeout(() => {
      fetchRun(day).then((r) => { if (r === "closed") fail(r); else adopt(r); setIntro(null); }, fail);
    }, INTRO_MS);
  }, [day, adopt, fail]);

  useEffect(() => {
    fetchRun(day, true).then((r) => (r === "closed" ? fail(r) : enter(r)), fail);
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
    setLines((prev) => { const next = [...prev, line]; save(`mcd-lines-${day}`, next); return next; }), [day]);

  const bump = () => setShake((n) => n + 1);

  // ---- Answering -------------------------------------------------------------------------------
  const guess = async () => {
    const value = typed.trim();
    if (!value || busy || ending.current) return;
    const r = await act("guess", value);
    if (!r) return;
    const res = r as { done: boolean; matched: string | null; tier: string | null; earned: number; late: boolean };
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
    finishPrompt({ matched: res.matched, tier: res.tier, earned: res.earned, timeUp: res.late });
  };

  const finishPrompt = (o: { matched: string | null; tier: string | null; earned: number; timeUp: boolean }) => {
    setOutcome({ kind: "prompt", ...o });
    addLine({ kind: "prompt", text: o.matched ?? "Time's up", earned: o.earned, golden: o.tier === "Golden", guesses: misses.length + (o.matched ? 1 : 0) });
    if (o.earned > 0) {
      const golden = o.tier === "Golden";
      fx.add({ kind: "stamp", text: `${o.tier}!`, tone: golden ? "gold" : "good" });
      fx.add({ kind: "coins", from: centre(input.current), to: centre(trayEl.current), n: Math.min(8, o.earned) });
      if (golden) { fx.add({ kind: "stars" }); fx.add({ kind: "flash", tone: "gold" }); }
      sfx(golden ? "golden" : "good");
    } else {
      fx.add({ kind: "stamp", text: "Time!", tone: "bad" });
      bump();
      sfx("time");
    }
  };

  const checkout = async (value: string) => {
    if (busy || ending.current) return;
    ending.current = true;
    const r = await act("checkout", value);
    if (!r) return;
    const res = r as { pass: boolean; amount: number; correct: string; late: boolean };
    setOutcome({ kind: "checkout", ...res });
    addLine({ kind: "checkout", amount: res.amount, pass: res.pass });
    if (res.pass) {
      fx.add({ kind: "stamp", text: "Ka-ching!", tone: "gold" });
      fx.add({ kind: "coins", from: centre(trayEl.current), to: centre(bankEl.current), n: 8 });
      sfx("kaching");
    } else {
      fx.add({ kind: "stamp", text: "Tray dropped", tone: "bad" });
      fx.add({ kind: "flash", tone: "bad" });
      bump();
      sfx("drop");
    }
  };

  const timeUp = useCallback(async () => {
    if (!view?.question || ending.current) return;
    ending.current = true;
    if (view.question.kind === "checkout") {
      ending.current = false; // let checkout() claim it
      return checkout("");
    }
    const r = await act("timeout");
    if (r) finishPrompt({ matched: null, tier: null, earned: 0, timeUp: true });
  }, [view, act]); // eslint-disable-line react-hooks/exhaustive-deps

  // Countdown for display only; the server decides what was on time.
  const live = !!view?.question?.text && !outcome && !intro;
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => {
      const left = Math.max(0, deadline.current - performance.now());
      setMsLeft(left);
      const s = Math.ceil(left / 1000);
      if (s <= 5 && s > 0 && s !== lastTick.current) { lastTick.current = s; sfx("tick"); }
      if (left === 0) timeUp();
    }, 100);
    return () => clearInterval(id);
  }, [live, timeUp, sfx]);

  // ---- Moving on -------------------------------------------------------------------------------
  const next = () => {
    input.current?.focus(); // inside the tap, so mobile keyboards stay up
    setOutcome(null);
    setTyped("");
    setMisses([]);
    sfx("select");
    if (view) enter({ ...view, question: view.question && { kind: view.question.kind, number: view.question.number } });
  };

  const choose = async (action: "cashout" | "skip" | "orderNow" | "keepGoing") => {
    sfx("select");
    const r = await act(action);
    if (!r) return;
    if (action === "keepGoing") {
      const k = r as { kept: number; atRisk: number };
      addLine({ kind: "keep", kept: k.kept, atRisk: k.atRisk });
      fx.add({ kind: "coins", from: centre(bankEl.current), to: centre(trayEl.current), n: 6 });
    }
    // The state now points at the next question (unopened) or at ordering.
    fetchRun(day, true).then((v) => (v === "closed" ? fail(v) : enter(v)), fail);
  };

  // ---- Screens ---------------------------------------------------------------------------------
  if (failure === "closed") return <Notice title="Kitchen closed">Today&apos;s questions aren&apos;t ready yet. Check back soon.</Notice>;
  if (failure === "offline") return (
    <Notice title="Connection lost">
      Your progress is saved on the server. <button className="btn" onClick={() => { setFailure(null); fetchRun(day, true).then((v) => (v === "closed" ? fail(v) : enter(v)), fail); }}>Try again</button>
    </Notice>
  );
  if (!view) return <LoadingScreen label="Heating the grill" />;

  const q = outcome ? shown : view.question;
  const phase = outcome ? "result" : view.phase;

  const hud = (
    <header className="hud">
      <div className="hud-box tray" ref={trayEl}>
        <span className="label">Tray</span>
        <span className="amount"><Counter value={view.tray} /></span>
      </div>
      <div className="hud-box" ref={bankEl}>
        <span className="label">Banked</span>
        <span className="amount bank"><Counter value={view.bank} /></span>
      </div>
      <div className="hud-box pips" aria-label={`${view.answered} of 7 answered`}>
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} className={`pip${i < view.answered ? " done" : ""}${i === view.answered && view.phase === "prompt" ? " now" : ""}${STOPS.includes(i + 1) ? " stop" : ""}`} />
        ))}
        <button className="icon-btn" onClick={toggleSound} aria-pressed={sound} aria-label="Sound">{sound ? "♪ on" : "♪ off"}</button>
      </div>
    </header>
  );

  let stage: React.ReactNode;
  if (phase === "stop") {
    stage = (
      <section className="panel stop screen-in">
        <div className="bob"><Sprite name="register" size={72} /></div>
        <h2 className="display">Checkout stop</h2>
        <p>Your tray holds</p>
        <p className="big-money"><Counter value={view.tray} /></p>
        <p>Answer one fact question to bank it. Miss, and the tray hits the floor.</p>
        <div className="choices">
          <button className="btn" disabled={busy} onClick={() => choose("cashout")}>Check out</button>
          <button className="btn secondary" disabled={busy} onClick={() => choose("skip")}>Keep playing</button>
        </div>
      </section>
    );
  } else if (phase === "choice") {
    const kept = Math.floor(view.bank * 0.2);
    stage = (
      <section className="panel stop screen-in">
        <h2 className="display">You banked ${view.bank}!</h2>
        <p>Order now with all of it, or keep going for more. Keep going and only ${kept} stays safe; ${view.bank - kept} goes back on your tray.</p>
        <div className="choices">
          <button className="btn" disabled={busy} onClick={() => choose("orderNow")}>Order now (${view.bank})</button>
          <button className="btn secondary" disabled={busy} onClick={() => choose("keepGoing")}>Keep going</button>
        </div>
      </section>
    );
  } else if (phase === "order") {
    stage = <OrderBuilder day={day} bank={view.bank} onPlaced={(p) => { save(`mcd-order-${day}`, p); setPlaced(p); sfx("kaching"); fetchRun(day, true).then((v) => (v === "closed" ? fail(v) : adopt(v)), fail); }} />;
  } else if (phase === "done") {
    return <Done day={day} lines={lines} bank={view.bank} placed={placed} />;
  } else {
    stage = (
      <section className="panel ticket">
        <p className="kicker">
          {q?.kind === "checkout"
            ? `Checkout question: $${outcome?.kind === "checkout" ? outcome.amount : view.tray} on the line`
            : `Question ${q?.number ?? view.answered} of 7`}
        </p>
        <p className="question">{q?.text ?? (outcome ? "" : "…")}</p>
        {!outcome && q?.text && <div ref={timerEl}><Timer msLeft={msLeft} limitMs={LIMIT_MS} /></div>}
        {!outcome && misses.length > 0 && (
          <ul className="misses" aria-label="Wrong guesses">{misses.map((m, i) => <li key={i}>{m}</li>)}</ul>
        )}
        {outcome && <OutcomeView o={outcome} />}
        <form
          className="answer-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (outcome) next();
            else if (q?.kind === "checkout") checkout(typed.trim());
            else guess();
          }}
        >
          <label htmlFor="answer" className="sr-only">Your answer</label>
          <input
            id="answer" ref={input} value={typed} onChange={(e) => setTyped(e.target.value)}
            readOnly={!!outcome || !live} autoFocus maxLength={80}
            autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint={outcome ? "next" : "go"}
            placeholder={outcome ? "" : q?.kind === "checkout" ? "One shot" : "Type a guess"}
          />
          <button className="btn" disabled={busy || (!outcome && !live)}>{outcome ? "Next ▶" : "Go"}</button>
        </form>
      </section>
    );
  }

  return (
    // Alternating two identical animations restarts the shake without remounting (which would drop input focus).
    <div className={`game${shake ? (shake % 2 ? " shake-a" : " shake-b") : ""}`}>
      {hud}
      <div className="game-main">{stage}</div>
      <aside className="game-side"><Receipt day={day} lines={lines} tray={view.tray} /></aside>
      {intro && (
        <div className="intro" role="status">
          <span className="display">{intro.big}</span>
          <small>{intro.small}</small>
        </div>
      )}
      <FxLayer list={fx.list} />
      <p className="sr-only" aria-live="assertive">{live && (Math.ceil(msLeft / 1000) === 10 || Math.ceil(msLeft / 1000) === 5) ? `${Math.ceil(msLeft / 1000)} seconds left` : ""}</p>
    </div>
  );
}

function OutcomeView({ o }: { o: Outcome }) {
  if (o.kind === "prompt") {
    if (o.earned > 0) return <p className="verdict good" role="status">{o.matched}: {o.tier}, +${o.earned}</p>;
    return <p className="verdict bad" role="status">Time&apos;s up. $0 this round. The full answer list unlocks at the end.</p>;
  }
  if (o.pass) return <p className="verdict good" role="status">Correct! ${o.amount} is banked and safe.</p>;
  return (
    <p className="verdict bad" role="status">
      {o.late ? "Right answer, but time ran out first." : `The answer was ${o.correct}.`} Your ${o.amount} tray is gone.
    </p>
  );
}

function Done({ day, lines, bank, placed }: { day: string; lines: Line[]; bank: number; placed: Placed | null }) {
  const [shared, setShared] = useState("");
  const share = async () => {
    const text = shareText(day, lines, bank, placed);
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setShared("Copied! Paste it anywhere."); }
    } catch {}
  };
  return (
    <div className="done screen-in">
      <h1 className="display done-title">Order up!</h1>
      <Receipt day={day} lines={lines} placed={placed} printing />
      <button className="btn big" onClick={share}>Share my receipt</button>
      <p className="wall-note" role="status">{shared}</p>
      <AnswerKey day={day} />
      <nav className="link-row"><Link className="btn secondary" href="/wall">See the Wall</Link><Link href="/">Home</Link></nav>
    </div>
  );
}

function shareText(day: string, lines: Line[], bank: number, placed: Placed | null) {
  const marks = lines.map((l) =>
    l.kind === "checkout" ? (l.pass ? "💰" : "💸") : l.kind === "keep" ? "➡️" : l.golden ? "🌟" : l.earned >= 4 ? "🍔" : l.earned >= 2 ? "🍟" : l.earned === 1 ? "🥤" : "⬛",
  ).join("");
  const order = placed ? `\nOrdered ${placed.names.length ? placed.names.join(", ") : "a cup of water"}` : "";
  return `Flippin #${dayNumber(day)}\n${marks}\nBanked $${bank}${order}\n${location.origin}`;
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
