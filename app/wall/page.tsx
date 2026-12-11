import type { Metadata } from "next";
import { Wall } from "./Wall";

export const metadata: Metadata = { title: "The Wall: Flipillion" };

export default function WallPage() {
  return <Wall />;
}
