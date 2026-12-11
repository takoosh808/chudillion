// npm run check:content: validates every day file, and warns when fewer than 7 upcoming days exist.
import { readdirSync, readFileSync } from "node:fs";
import { matchAnswer } from "../lib/match.ts";

const dir = new URL("../content/days/", import.meta.url);
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
type A = { text: string; aliases?: string[]; tier?: number };
type P = { text?: string; golden?: string; answers?: A[] };
type C = { text?: string; answers?: A[] };
const errors: string[] = [];
const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();

for (const f of files) {
  const fail = (m: string) => errors.push(`${f}: ${m}`);
  let d: { prompts?: P[]; checkouts?: C[] };
  try { d = JSON.parse(readFileSync(new URL(f, dir), "utf8")); } catch { fail("invalid JSON"); continue; }
  if (d.prompts?.length !== 7) fail("needs exactly 7 prompts");
  if (d.checkouts?.length !== 3) fail("needs exactly 3 checkouts");
  d.prompts?.forEach((p: P, i: number) => {
    if (!p.text) fail(`prompt ${i + 1} has no text`);
    if (!p.answers?.some((a) => a.text === p.golden)) fail(`prompt ${i + 1}: golden "${p.golden}" is not an answer`);
    const seen = new Set<string>();
    for (const a of p.answers ?? []) {
      if (![1, 2, 3, 4, 5].includes(a.tier ?? 0)) fail(`prompt ${i + 1}: "${a.text}" has bad tier ${a.tier}`);
      for (const form of [a.text, ...(a.aliases ?? [])].map(norm)) {
        if (seen.has(form)) fail(`prompt ${i + 1}: "${form}" appears twice`);
        seen.add(form);
      }
      // The forgiving matcher must never read one answer as a different one.
      for (const form of [a.text, ...(a.aliases ?? [])]) {
        const hit = matchAnswer(form, p.answers ?? [], true);
        if (hit !== a) fail(`prompt ${i + 1}: "${form}" is read as "${hit?.text}" (too similar to another answer)`);
      }
    }
  });
  d.checkouts?.forEach((c: C, i: number) => {
    if (!c.text || !c.answers?.length) fail(`checkout ${i + 1} needs text and an answer`);
  });
}

const today = new Date().toISOString().slice(0, 10);
const upcoming = files.filter((f) => f.slice(0, 10) >= today).length;
console.log(`${files.length} day files, ${upcoming} from today on.`);
if (upcoming < 7) console.warn(`Warning: only ${upcoming} upcoming days. Players will see "Kitchen closed" when content runs out.`);
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("Content OK.");
