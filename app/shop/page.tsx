import type { Metadata } from "next";
import { Shop } from "./Shop";

export const metadata: Metadata = { title: "Shop: Chudillion" };

export default function ShopPage() {
  return <Shop />;
}
