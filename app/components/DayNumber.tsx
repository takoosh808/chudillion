"use client";
import { useSyncExternalStore } from "react";
import { dayNumber, localDay } from "@/lib/today";

const noop = () => () => {};

// Rendered on the client only, because "today" depends on the player's timezone.
export function DayNumber() {
  const n = useSyncExternalStore(noop, () => dayNumber(localDay()), () => null);
  return <>{n === null ? "Today's order" : `Order #${n}`}</>;
}
