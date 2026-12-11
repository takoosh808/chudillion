import type { Metadata } from "next";
import { Wall } from "./Wall";

export const metadata: Metadata = { title: "The Wall: MC Daily" };

export default function WallPage() {
  return <Wall />;
}
