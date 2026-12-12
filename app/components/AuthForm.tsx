"use client";
import { useState } from "react";
import { setMe } from "./account";

// Sign in or create an account. Optional: it saves the wallet and Buddy beyond this browser.
export function AuthForm() {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: mode, username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setError(data.message ?? "Something went wrong. Try again.");
      // The receipt kept in this browser follows the guest into the new account.
      if (mode === "signup") try {
        for (const key of Object.keys(localStorage)) {
          if (!/^fl-(lines|order)-.*-guest$/.test(key)) continue;
          localStorage.setItem(key.replace(/guest$/, data.username), localStorage.getItem(key)!);
          localStorage.removeItem(key);
        }
      } catch {}
      setMe(data);
    } catch {
      setError("No connection. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel screen-in" onSubmit={submit}>
      <h2 className="display">{mode === "login" ? "Sign in" : "New account"}</h2>
      <p>{mode === "login" ? "Loads that account's cash and Buddy, not the guest progress in this browser." : "Your cash and Buddy are saved to your account, so you can pick up on any device."}</p>
      <label className="field">
        <span>Username</span>
        <input value={username} onChange={(e) => setUsername(e.target.value)} maxLength={16} required autoComplete="username" autoCapitalize="none" spellCheck={false} />
      </label>
      <label className="field">
        <span>Password</span>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} maxLength={128} required minLength={mode === "signup" ? 8 : undefined} autoComplete={mode === "login" ? "current-password" : "new-password"} />
      </label>
      {mode === "signup" && <p className="hint">8 or more characters. There is no password reset, so keep it safe.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn big" disabled={busy}>{busy ? "…" : mode === "login" ? "Sign in" : "Create account"}</button>
      <button type="button" className="btn secondary" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); }}>
        {mode === "login" ? "Make an account" : "I have an account"}
      </button>
    </form>
  );
}
