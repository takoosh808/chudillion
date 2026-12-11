"use client";
import { COSMETICS } from "@/lib/cosmetics";
import { Sprite } from "./Sprite";

// The hats and shirts for sale. Owned items are greyed out; `left` is the cash still free to spend.
export function CosmeticPicker({ owned, picked, left, onChange }: { owned: string[]; picked: string[]; left: number; onChange: (ids: string[]) => void }) {
  return (
    <div className="menu-grid">
      {COSMETICS.map((c) => {
        const have = owned.includes(c.id);
        const on = picked.includes(c.id);
        return (
          <button
            type="button" key={c.id} className="menu-item" aria-pressed={on}
            disabled={have || (!on && c.price > left)}
            onClick={() => onChange(on ? picked.filter((d) => d !== c.id) : [...picked, c.id])}
            aria-label={have ? `${c.name}, owned` : `${on ? "Remove" : "Add"} ${c.name}, $${c.price}`}
          >
            <Sprite name={c.kind} size={40} />
            <span>{c.name}</span>
            <span className="price">{have ? "Owned" : on ? "OK" : `$${c.price}`}</span>
          </button>
        );
      })}
    </div>
  );
}
