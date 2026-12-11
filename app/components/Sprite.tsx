import { COLORS, SPRITES } from "@/lib/sprites";

export function Sprite({ name, size = 48, label }: { name: string; size?: number; label?: string }) {
  const rows = SPRITES[name] ?? SPRITES.water;
  return (
    <svg
      width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges"
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
    >
      {rows.flatMap((row, y) =>
        [...row].map((c, x) => (c === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={COLORS[c]} />)),
      )}
    </svg>
  );
}
