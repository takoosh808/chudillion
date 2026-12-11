"use client";
import { useState } from "react";
import { MENU, byId, MAX_ITEMS } from "@/lib/menu";
import { Sprite } from "../components/Sprite";

// What the player ordered, kept locally for the receipt and share card. `items` are sprite names.
export type Placed = { nickname: string; ids: string[]; names: string[]; items: string[]; total: number; change: number };

const GROUPS = [...new Set(MENU.map((m) => m.group))];

export function OrderBuilder({ day, bank, onPlaced }: { day: string; bank: number; onPlaced: (p: Placed) => void }) {
  const [ids, setIds] = useState<string[]>([]);
  const [nickname, setNickname] = useState(() => (typeof window === "undefined" ? "" : localStorage.getItem("mcd-nick") ?? ""));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const spent = ids.reduce((sum, id) => sum + byId.get(id)!.price, 0);
  const left = bank - spent;

  const place = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ day, nickname, items: ids }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 503) return setError("The Wall is busy right now. Your order is still here, so try placing it again.");
      if (!res.ok) return setError(data.message ?? "That order couldn't be placed. Check it and try again.");
      localStorage.setItem("mcd-nick", data.nickname);
      onPlaced({
        nickname: data.nickname, ids, total: data.total, change: data.change,
        names: ids.map((id) => byId.get(id)!.name), items: ids.map((id) => byId.get(id)!.sprite),
      });
    } catch {
      setError("No connection. Your order is still here, so try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel screen-in" onSubmit={place}>
      <h2 className="display">Your order</h2>
      <p>You have ${left} of ${bank} left to spend.{bank === 0 && " A cup of water is on the house."}</p>

      <div className="tray-items" aria-label="Items on your tray">
        {ids.length === 0 ? <Sprite name="water" size={40} label="Cup of water" /> : ids.map((id, i) => (
          <button type="button" key={i} onClick={() => setIds(ids.filter((_, j) => j !== i))} aria-label={`Remove ${byId.get(id)!.name}`}>
            <Sprite name={byId.get(id)!.sprite} size={40} />
          </button>
        ))}
      </div>

      {GROUPS.map((g) => (
        <div key={g} className="menu-group">
          <h3>{g}</h3>
          <div className="menu-grid">
            {MENU.filter((m) => m.group === g).map((m) => (
              <button
                type="button" key={m.id} className="menu-item"
                disabled={m.price > left || ids.length >= MAX_ITEMS}
                onClick={() => setIds([...ids, m.id])}
                aria-label={`Add ${m.name}, $${m.price}`}
              >
                <Sprite name={m.sprite} size={40} />
                <span>{m.name}</span>
                <span className="price">${m.price}</span>
              </button>
            ))}
          </div>
        </div>
      ))}

      <label className="field">
        <span>Name on the Wall</span>
        <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={16} required autoComplete="nickname" placeholder="e.g. FryGuy" />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn big" disabled={busy}>{busy ? "Placing…" : "Place order"}</button>
    </form>
  );
}
