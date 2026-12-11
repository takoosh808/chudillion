"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dayNumber, localDay } from "@/lib/today";
import { beep, useSound } from "./sound";
import { OrderBuilder, type Placed } from "./OrderBuilder";
import { Receipt, type Line } from "./Receipt";

type Question = { kind: "prompt" | "checkout"; number: number; text: string; remainingMs: number };
type View = { day: string; step: number; phase: "prompt" | "stop" | "checkout" | "order" | "done"; answered: number; tray: number; bank: number; question: Question | null };
type Result =
  | { kind: "prompt"; typed: string; matched: string | null; tier: string | null; earned: number; golden: string; late: boolean }
  | { kind: "checkout"; typed: string; pass: boolean; amount: number; correct: string; late: boolean };

const LIMIT_MS = 25_000;

async function fetchRun(day: string): Promise<View | "closed"> {
  const res = await fetch(`/api/run?day=${day}`, { cache: "no-store" });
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
  if (!day) return <p className="wall-note" role="status">Opening the kitchen…</p>;
  return <Run key={day} day={day} />;
}

function Run({ day }: { day: string }) {
  const [view, setView] = useState<View | null>(null);
  const [failure, setFailure] = useState<"closed" | "offline" | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  // Run only renders in the browser, so reading storage here is safe.
  const [lines, setLines] = useState<Line[]>(() => load(`mcd-lines-${day}`, []));
  const [placed, setPlaced] = useState<Placed | null>(() => load(`mcd-order-${day}`, null));
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [msLeft, setMsLeft] = useState(LIMIT_MS);
  const [sound, toggleSound] = useSound();
  const input = useRef<HTMLInputElement>(null);
  const deadline = useRef(0);
  const submitted = useRef(false);

  const adopt = useCallback((v: View) => {
    setView(v);
    if (v.question) {
      deadline.current = performance.now() + v.question.remainingMs;
      setMsLeft(v.question.remainingMs);
      submitted.current = false;
    }
  }, []);

  // GET opens the current question on the server, which starts its timer.
  const open = useCallback(
    () =>
      fetchRun(day).then(
        (v) => { if (v === "closed") setFailure("closed"); else { setFailure(null); adopt(v); } },
        () => setFailure("offline"),
      ),
    [day, adopt],
  );

  useEffect(() => { open(); }, [open]);

  const act = useCallback(async (action: "answer" | "checkout" | "cashout" | "skip", value?: string) => {
    if (!view || busy) return null;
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
  }, [view, busy, day, adopt]);

  const addLine = (line: Line) =>
    setLines((prev) => { const next = [...prev, line]; save(`mcd-lines-${day}`, next); return next; });

  const submit = useCallback(async () => {
    if (!view?.question || result || submitted.current) return;
    submitted.current = true;
    const value = typed.trim();
    if (view.question.kind === "prompt") {
      const r = await act("answer", value);
      if (!r) return;
      const res = { kind: "prompt", typed: value, ...r } as Result & { kind: "prompt" };
      setResult(res);
      addLine({ kind: "prompt", text: res.matched ?? (value || "(no answer)"), earned: res.earned, golden: res.tier === "Golden" });
      if (sound) beep(res.earned > 0 ? (res.tier === "Golden" ? "golden" : "good") : "bad");
    } else {
      const r = await act("checkout", value);
      if (!r) return;
      const res = { kind: "checkout", typed: value, ...r } as Result & { kind: "checkout" };
      setResult(res);
      addLine({ kind: "checkout", amount: res.amount, pass: res.pass });
      if (sound) beep(res.pass ? "golden" : "bad");
    }
  }, [view, result, typed, act, sound]); // eslint-disable-line react-hooks/exhaustive-deps

  // Countdown for display only; the server decides what was on time.
  useEffect(() => {
    if (!view?.question || result) return;
    const id = setInterval(() => {
      const left = Math.max(0, deadline.current - performance.now());
      setMsLeft(left);
      if (left === 0) submit();
    }, 250);
    return () => clearInterval(id);
  }, [view, result, submit]);

  // Keep the keyboard up: focus synchronously inside the tap that moves on.
  const next = () => {
    input.current?.focus();
    setResult(null);
    setTyped("");
    if (view?.phase === "prompt" || view?.phase === "checkout") open();
  };
  const stopChoice = async (action: "cashout" | "skip") => {
    input.current?.focus();
    if (await act(action)) open();
  };

  if (failure === "closed") return <Notice title="Kitchen closed">Today&apos;s questions aren&apos;t ready yet. Check back soon.</Notice>;
  if (failure === "offline") return (
    <Notice title="Lost connection">Your progress is saved. <button className="btn" onClick={() => { setFailure(null); open(); }}>Try again</button></Notice>
  );
  if (!view) return <p className="wall-note" role="status">Opening the kitchen…</p>;

  const hud = (
    <div className="hud">
      <div className="tray"><span className="label">Tray</span><span className="amount">${view.tray}</span></div>
      <div><span className="label">Banked</span><span className="amount">${view.bank}</span></div>
      <div>
        <span className="label">{view.answered}/7 done</span>
        <button className="icon-btn" onClick={toggleSound} aria-pressed={sound}>{sound ? "Sound on" : "Sound off"}</button>
      </div>
    </div>
  );

  if (view.phase === "order" && !result) {
    return (
      <>
        {hud}
        <Receipt day={day} lines={lines} />
        <OrderBuilder day={day} bank={view.bank} onPlaced={(p) => { save(`mcd-order-${day}`, p); setPlaced(p); open(); }} />
      </>
    );
  }

  if (view.phase === "done" && !result) {
    return <Done day={day} lines={lines} bank={view.bank} placed={placed} />;
  }

  const q = view.question;
  const seconds = Math.ceil(msLeft / 1000);
  const atStop = view.phase === "stop" && !result;

  return (
    <>
      {hud}
      <section className="ticket" aria-live="polite">
        {atStop ? (
          <div className="stop">
            <p className="kicker">Checkout stop</p>
            <p>Check out now to bank</p>
            <p className="amount">${view.tray}</p>
            <p>You&apos;ll get one fact question. Get it right and it&apos;s yours. Get it wrong and the tray is gone.</p>
            <div className="choices">
              <button className="btn" disabled={busy} onClick={() => stopChoice("cashout")}>Check out</button>
              <button className="btn secondary" disabled={busy} onClick={() => stopChoice("skip")}>Keep going</button>
            </div>
          </div>
        ) : result ? (
          <ResultView result={result} />
        ) : q ? (
          <>
            <p className="kicker">{q.kind === "prompt" ? `Question ${q.number} of 7` : `Checkout question: $${view.tray} on the line`}</p>
            <p className="question">{q.text}</p>
            <div className={`timer${seconds <= 5 ? " low" : ""}`} role="progressbar" aria-label="Time left" aria-valuemin={0} aria-valuemax={25} aria-valuenow={seconds}>
              <div style={{ width: `${(msLeft / LIMIT_MS) * 100}%` }} />
            </div>
            <p className="sr-only" aria-live="assertive">{seconds === 10 || seconds === 5 ? `${seconds} seconds left` : ""}</p>
          </>
        ) : null}

        <form className="answer-row" onSubmit={(e) => { e.preventDefault(); if (result) next(); else submit(); }}>
          <label htmlFor="answer" className="sr-only">Your answer</label>
          <input
            id="answer" ref={input} value={typed} onChange={(e) => setTyped(e.target.value)}
            readOnly={!!result || atStop || busy} autoFocus maxLength={80}
            autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint={result ? "next" : "go"}
            placeholder={atStop ? "Choose above" : result ? "" : "Type your answer"}
          />
          {!atStop && <button className="btn" disabled={busy}>{result ? "Next" : "Submit"}</button>}
        </form>
      </section>
      <Receipt day={day} lines={lines} tray={view.tray} />
    </>
  );
}

function ResultView({ result }: { result: Result }) {
  if (result.kind === "prompt") {
    if (result.late) return <p className="verdict bad">Time ran out before your answer arrived. $0 this round.</p>;
    if (!result.matched) return (
      <>
        <p className="verdict bad">{result.typed ? `"${result.typed}" isn't on our list.` : "No answer."} $0 this round.</p>
        <p>The golden answer was {result.golden}.</p>
      </>
    );
    return (
      <>
        <p className="verdict good">{result.matched}: {result.tier}, +${result.earned}</p>
        {result.tier !== "Golden" && <p>The golden answer was {result.golden}.</p>}
      </>
    );
  }
  if (result.pass) return <p className="verdict good">Correct! ${result.amount} is banked and safe.</p>;
  return (
    <p className="verdict bad">
      {result.late ? "Right answer, but time ran out first." : `The answer was ${result.correct}.`} Your ${result.amount} tray is gone.
    </p>
  );
}

function Done({ day, lines, bank, placed }: { day: string; lines: Line[]; bank: number; placed: Placed | null }) {
  const [shared, setShared] = useState("");
  const text = shareText(day, lines, bank, placed);
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setShared("Copied to clipboard."); }
    } catch {}
  };
  return (
    <>
      <Receipt day={day} lines={lines} placed={placed} />
      <button className="btn big" onClick={share}>Share my receipt</button>
      <p className="wall-note" role="status">{shared}</p>
      <nav className="link-row"><Link href="/wall">See the Wall</Link><Link href="/">Home</Link></nav>
    </>
  );
}

function shareText(day: string, lines: Line[], bank: number, placed: Placed | null) {
  const marks = lines.map((l) =>
    l.kind === "checkout" ? (l.pass ? "💰" : "💸") : l.golden ? "🌟" : l.earned >= 4 ? "🍔" : l.earned >= 2 ? "🍟" : l.earned === 1 ? "🥤" : "⬛",
  ).join("");
  const order = placed ? `\nOrdered ${placed.names.length ? placed.names.join(", ") : "a cup of water"}` : "";
  return `MC Daily #${dayNumber(day)}\n${marks}\nBanked $${bank}${order}\n${location.origin}`;
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="ticket" role="alert">
      <h2 className="display">{title}</h2>
      <p>{children}</p>
      <Link href="/">Back to the counter</Link>
    </section>
  );
}
