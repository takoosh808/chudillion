"use client";
import { memo, useState } from "react";
import { COSMETICS, type Cosmetic } from "@/lib/cosmetics";
import { PAL, cosmeticCells } from "@/lib/buddy-art";

const Icon = memo(function Icon({ id }: { id: string }) {
  const cells = cosmeticCells(id);
  const xs = cells.map((c) => c.x), ys = cells.map((c) => c.y);
  const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x + 1, h = Math.max(...ys) - y + 1;
  return (
    <svg width={48} height={40} viewBox={`${x} ${y} ${w} ${h}`} shapeRendering="crispEdges" aria-hidden>
      {cells.map((c) => <rect key={`${c.x},${c.y}`} x={c.x} y={c.y} width={1} height={1} fill={PAL[c.c]} />)}
    </svg>
  );
});

// The hats and shirts for sale. Owned items are greyed out; `left` is the cash still free to spend.
export function CosmeticPicker({ owned, picked, left, onChange }: { owned: string[]; picked: string[]; left: number; onChange: (ids: string[]) => void }) {
  const [kind, setKind] = useState<Cosmetic["kind"]>("hat");
  return (
    <>
      <div className="wardrobe-row" role="group" aria-label="What to shop for">
        {(["hat", "shirt"] as const).map((k) => (
          <button type="button" key={k} className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{k === "hat" ? "Hats" : "Shirts"}</button>
        ))}
      </div>
      <div className="menu-grid cosmetic-grid">
      {COSMETICS.filter((c) => c.kind === kind).map((c) => {
        const have = owned.includes(c.id);
        const on = picked.includes(c.id);
        return (
          <button
            type="button" key={c.id} className="menu-item" aria-pressed={on}
            disabled={have || (!on && c.price > left)}
            onClick={() => onChange(on ? picked.filter((d) => d !== c.id) : [...picked, c.id])}
            aria-label={have ? `${c.name}, owned` : `${on ? "Remove" : "Add"} ${c.name}, $${c.price}`}
          >
            <Icon id={c.id} />
            <span>{c.name}</span>
            <span className="price">{have ? "Owned" : on ? "OK" : `$${c.price}`}</span>
          </button>
        );
      })}
      </div>
    </>
  );
}
