"use client";
import Link from "next/link";
import { useState } from "react";
import { cosmeticById } from "@/lib/cosmetics";
import { BuddySprite, Look, Wardrobe } from "../components/Buddy";
import { CosmeticPicker } from "../components/CosmeticPicker";
import { refreshMe, setMe, useMe } from "../components/account";
import { LoadingScreen } from "../play/fx";

// Spend the saved wallet on hats and shirts, any time. Picked items show on the Buddy before you buy.
export function Shop() {
  const { me, ready } = useMe();
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!ready) return <LoadingScreen label="Opening the shop" />;
  if (!me) return <p className="panel" role="alert">The shop can&apos;t load right now. <button className="btn" onClick={refreshMe}>Try again</button></p>;

  const owned = me.buddy.owned ?? [];
  const total = picked.reduce((sum, id) => sum + (cosmeticById.get(id)?.price ?? 0), 0);
  const left = me.cash - total;
  // Try-on: the last hat and last shirt picked replace what is worn.
  const tryOn = { ...me.buddy };
  for (const id of picked) { const c = cosmeticById.get(id); if (c) tryOn[c.kind] = id; }

  const buy = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/shop", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cosmetics: picked }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setError(data.message ?? "That purchase didn't go through. Try again.");
      setMe({ ...me, cash: data.cash, buddy: data.buddy });
      setPicked([]);
    } catch {
      setError("No connection. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel screen-in" aria-label="Shop">
      <h2 className="display">Shop</h2>
      <div className="shop-buddy"><BuddySprite weight={me.buddy.weight} size={128} outfit={tryOn} /></div>
      <Look b={me.buddy} />
      <p>You have ${left} to spend{picked.length ? ` (${picked.length} picked)` : ""}. Pick things to try them on.</p>
      <div className="menu-group">
        <h3>For your Buddy</h3>
        <CosmeticPicker owned={owned} picked={picked} left={left} onChange={setPicked} />
      </div>
      <p className="hint">Food is bought at the end of a Run, when your Buddy gets fed.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn big" disabled={busy || picked.length === 0} onClick={buy}>
        {busy ? "Buying…" : picked.length ? `Buy ${picked.length} for $${total}` : "Pick something"}
      </button>
      <Wardrobe b={me.buddy} />
      <nav className="link-row shop-nav"><Link href="/play" className="btn">Play</Link><Link href="/">Home</Link></nav>
    </section>
  );
}
