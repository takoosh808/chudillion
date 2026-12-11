import { Sprite } from "./Sprite";

// A run mark (see lib/summary.ts calMark) drawn as a pixel sprite.
const SPRITE: Record<string, string> = { G: "star", "5": "burger", "4": "fries", "3": "cookie", "2": "salad", "0": "miss", $: "coin", x: "miss" };

export function Marks({ codes, size = 24 }: { codes: string[]; size?: number }) {
  return (
    <span className="marks" role="img" aria-label={`${codes.filter((c) => c !== "0" && c !== "x").length} of ${codes.length} answered`}>
      {codes.map((c, i) => <Sprite key={i} name={SPRITE[c] ?? "miss"} size={size} />)}
    </span>
  );
}
