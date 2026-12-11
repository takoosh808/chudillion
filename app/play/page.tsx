import type { Metadata } from "next";
import { Game } from "./Game";

export const metadata: Metadata = { title: "Play: Chudillion" };

export default function Play() {
  return <Game />;
}
