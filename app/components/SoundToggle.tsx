"use client";
import { beep, useSound } from "../play/sound";

export function SoundToggle() {
  const [on, toggle] = useSound();
  return (
    <button className="btn secondary" aria-pressed={on} onClick={() => { if (!on) beep("coin"); toggle(); }}>
      {on ? "♪ Sound on" : "♪ Sound off"}
    </button>
  );
}
