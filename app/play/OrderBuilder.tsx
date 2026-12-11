"use client";
import { useState } from "react";
import { MENU, byId, MAX_ITEMS } from "@/lib/menu";
import { COSMETICS, cosmeticById } from "@/lib/cosmetics";
import { Sprite } from "../components/Sprite";
import { setMe, useMe } from "../components/account";

// What the player ended up with, kept locally for the receipt and share card. `ids` are the treats earned plus food bought;
// `items` are their sprite names; `total` is the food spend and `dressed` the cosmetics bought.
export type Placed = { nickname: string; ids: string[]; names: string[]; items: string[]; total: number; change: number; dressed: string[]; weightBefore: number };

const GROUPS = [...new Set(MENU.map((m) => m.group))];

export function OrderBuilder({ day, bank, onPlaced }: { day: string; bank: number; onPlaced: (p: Placed) => void }) {
  const [ids, setIds] = useState<string[]>([]);
  const [dress, setDress] = useState<string[]>([]);
  const { me } = useMe();
  const owned = me?.buddy.owned ?? [];
  const [nickname, setNickname] = useState(() => localStorage.getItem("mcd-nick") ?? me?.username ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const spent = ids.reduce((sum, id) => sum + byId.get(id)!.price, 0) + dress.reduce((sum, id) => sum + cosmeticById.get(id)!.price, 0);
  const left = bank - spent;

  const place = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ day, nickname, items: ids, cosmetics: dress }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 503) return setError("The Wall is busy right now. Your order is still here, so try placing it again.");
      if (!res.ok) return setError(data.message ?? "That order couldn't be placed. Check it and try again.");
      localStorage.setItem("mcd-nick", data.nickname);
      setMe({ username: me?.username ?? "", cash: data.cash, buddy: data.buddy });
      const all: string[] = data.items; // the treats earned plus what was bought
      onPlaced({
        nickname: data.nickname, ids: all, total: data.total, change: data.cash, dressed: dress, weightBefore: data.weightBefore,
        names: all.map((id) => byId.get(id)!.name), items: all.map((id) => byId.get(id)!.sprite),
      });
    } catch {
      setError("No connection. Your order is still here, so try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel screen-in" onSubmit={place}>
      <h2 className="display">Spend your cash</h2>
      <p>You have ${left} of ${bank} left, and whatever you keep is saved for tomorrow. Buy food to feed your Buddy, or something to wear. Your treats are already on the tray.{bank === 0 && " No cash this time, but the treats still count."}</p>

      <div className="tray-items" aria-label="Food you bought">
        {ids.length === 0 ? <Sprite name="water" size={40} label="Cup of water" /> : ids.map((id, i) => (
          <button type="button" key={i} onClick={() => setIds(ids.filter((_, j) => j !== i))} aria-label={`Remove ${byId.get(id)!.name}`}>
            <Sprite name={byId.get(id)!.sprite} size={40} />
          </button>
        ))}
      </div>

      <div className="menu-group">
        <h3>For your Buddy</h3>
        <div className="menu-grid">
          {COSMETICS.map((c) => {
            const have = owned.includes(c.id);
            const picked = dress.includes(c.id);
            return (
              <button
                type="button" key={c.id} className="menu-item" aria-pressed={picked}
                disabled={have || (!picked && c.price > left)}
                onClick={() => setDress(picked ? dress.filter((d) => d !== c.id) : [...dress, c.id])}
                aria-label={have ? `${c.name}, owned` : `${picked ? "Remove" : "Add"} ${c.name}, $${c.price}`}
              >
                <Sprite name={c.kind} size={40} />
                <span>{c.name}</span>
                <span className="price">{have ? "Owned" : picked ? "OK" : `$${c.price}`}</span>
              </button>
            );
          })}
        </div>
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
