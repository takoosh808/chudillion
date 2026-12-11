"use client";
import { useState } from "react";
import { RANKS } from "@/lib/buddy";
import { setMe, useMe } from "./account";

// DEV ONLY: shown just to tester accounts (TEST_CASH_USERS). Jump the Buddy to any weight to see every rank.
export function DevTools() {
  const { me } = useMe();
  const [weight, setWeight] = useState("");
  const [error, setError] = useState("");
  if (!me?.tester) return null;

  const set = async (w: number) => {
    setError("");
    const res = await fetch("/api/buddy", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ weight: w }) });
    if (res.ok) setMe({ ...me, buddy: (await res.json()).buddy });
    else setError("Couldn't set that weight (1 to 99999).");
  };

  return (
    <section className="panel dev" aria-label="Dev tools">
      <h2 className="display">Dev: set weight</h2>
      <p className="hint">Only you can see this. Current: {me.buddy.weight} lb.</p>
      <form className="answer-row" onSubmit={(e) => { e.preventDefault(); set(Number(weight)); }}>
        <label htmlFor="dev-weight" className="sr-only">Weight in pounds</label>
        <input id="dev-weight" inputMode="numeric" value={weight} onChange={(e) => setWeight(e.target.value.replace(/\D/g, ""))} placeholder="lb" maxLength={5} />
        <button className="btn" disabled={!weight}>Set</button>
      </form>
      <div className="wardrobe-row">
        {RANKS.map((r) => <button key={r.name} type="button" className="chip" onClick={() => set(r.from)}>{r.name}</button>)}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
