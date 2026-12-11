"use client";
import { useEffect, useState } from "react";
import { Sprite } from "../components/Sprite";

type KeyAnswer = { text: string; tier: string; value: number; golden: boolean };
type KeyPrompt = { text: string; yours: string | null; answers: KeyAnswer[] };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// Every accepted answer, revealed only after the run. Search filters across all seven questions.
export function AnswerKey({ day }: { day: string }) {
  const [prompts, setPrompts] = useState<KeyPrompt[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetch(`/api/answers?day=${day}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setPrompts(d.prompts), () => setFailed(true));
  }, [day]);

  const q = norm(query);
  return (
    <details className="answer-key">
      <summary>Answer key <span aria-hidden>▼</span></summary>
      {failed && <p className="hint">The answer key couldn&apos;t load. Refresh to try again.</p>}
      {!prompts && !failed && <p className="hint">Loading answers…</p>}
      {prompts && (
        <>
          <label className="field">
            <span className="sr-only">Search answers</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search all answers" autoComplete="off" />
          </label>
          {prompts.map((p, i) => {
            const shown = q ? p.answers.filter((a) => norm(a.text).includes(q)) : p.answers;
            if (q && shown.length === 0) return null;
            return (
              <details key={i} className="key-q" open={!!q}>
                <summary>
                  <span>Q{i + 1}. {p.text}</span>
                  <span className="hint">{p.yours ? `You: ${p.yours}` : "You: no answer"}</span>
                </summary>
                <ul>
                  {shown.map((a) => (
                    <li key={a.text} className={`${a.golden ? "golden" : ""}${a.text === p.yours ? " yours" : ""}`}>
                      <span>{a.golden && <Sprite name="star" size={16} />}{a.text}</span>
                      <span>{a.tier}, {a.value} cal</span>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
          {q && prompts.every((p) => !p.answers.some((a) => norm(a.text).includes(q))) && <p className="hint">No answer matches &quot;{query}&quot;.</p>}
        </>
      )}
    </details>
  );
}
