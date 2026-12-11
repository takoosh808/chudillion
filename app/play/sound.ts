"use client";
import { useCallback, useSyncExternalStore } from "react";

// 8-bit square-wave blips. Off by default; the choice is remembered.
const KEY = "mcd-sound";
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => listeners.delete(fn); };

export function useSound(): [boolean, () => void] {
  const on = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY) === "on", () => false);
  const toggle = useCallback(() => {
    localStorage.setItem(KEY, on ? "off" : "on");
    listeners.forEach((fn) => fn());
  }, [on]);
  return [on, toggle];
}

let ctx: AudioContext | null = null;
const NOTES = { good: [660, 880], golden: [523, 659, 784, 1047], bad: [220, 160] };

export function beep(kind: keyof typeof NOTES) {
  ctx ??= new AudioContext();
  NOTES[kind].forEach((freq, i) => {
    const osc = ctx!.createOscillator();
    const gain = ctx!.createGain();
    osc.type = "square";
    osc.frequency.value = freq;
    gain.gain.value = 0.05;
    osc.connect(gain).connect(ctx!.destination);
    const t = ctx!.currentTime + i * 0.09;
    osc.start(t);
    osc.stop(t + 0.08);
  });
}
