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
// [frequencies, note length in s, wave]
const SFX = {
  select: [[880], 0.04, "square"],
  good: [[660, 880, 1320], 0.07, "square"],
  golden: [[523, 659, 784, 1047, 784, 1047], 0.08, "square"],
  wrong: [[180, 140], 0.09, "sawtooth"],
  tick: [[1200], 0.03, "square"],
  time: [[440, 330, 220], 0.12, "triangle"],
  kaching: [[1568, 2093, 2637], 0.06, "square"],
  drop: [[392, 330, 262, 196], 0.1, "triangle"],
  coin: [[988, 1319], 0.05, "square"],
  chomp: [[220, 165], 0.05, "square"],
  slurp: [[500, 700, 900, 700, 500], 0.05, "triangle"],
} as const;

export type Sfx = keyof typeof SFX;

export function beep(kind: Sfx) {
  try {
    ctx ??= new AudioContext();
    const [notes, len, wave] = SFX[kind];
    notes.forEach((freq, i) => {
      const osc = ctx!.createOscillator();
      const gain = ctx!.createGain();
      osc.type = wave;
      osc.frequency.value = freq;
      gain.gain.value = 0.05;
      osc.connect(gain).connect(ctx!.destination);
      const t = ctx!.currentTime + i * len * 1.1;
      osc.start(t);
      osc.stop(t + len);
    });
  } catch {} // audio is decoration; never let it break the game
}
