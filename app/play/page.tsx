import type { Metadata } from "next";
import { Game } from "./Game";

export const metadata: Metadata = { title: "Play: Flippin" };

export default function Play() {
  return <Game />;
}
