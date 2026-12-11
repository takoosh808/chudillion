import type { Metadata, Viewport } from "next";
import { Press_Start_2P, VT323 } from "next/font/google";
import "./globals.css";

const display = Press_Start_2P({ variable: "--font-display", weight: "400", subsets: ["latin"], display: "swap" });
const body = VT323({ variable: "--font-body", weight: "400", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Chudillion: daily chud trivia",
  description: "Seven chud trivia questions a day. Rare answers feed your Buddy bigger treats. Trivia pays cash.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#D82800",
  interactiveWidget: "resizes-content", // keeps the answer box above the mobile keyboard
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <main className="shell">{children}</main>
        <footer className="disclaimer">Unofficial fan trivia. Not affiliated with or endorsed by any restaurant brand.</footer>
      </body>
    </html>
  );
}
