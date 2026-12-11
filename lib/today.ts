// Client-side day helpers. The day is the player's local date; the server bounds it.
export const LAUNCH_DAY = "2026-12-11";

export const localDay = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const dayNumber = (day: string) =>
  Math.round((Date.parse(day) - Date.parse(LAUNCH_DAY)) / 86_400_000) + 1;
