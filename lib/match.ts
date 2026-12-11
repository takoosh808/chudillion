export type Acceptable = { text: string; aliases?: string[] };

const normalize = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// Product words players tack on ("Enchanted Oreo Blizzard"); the prompt already says which kind of item it wants.
// Chain names are stripped too ("DQ Oreo Brownie Earthquake", "Wendy's Baconator"). Only used on the second pass, on both sides.
const FILLER = new RegExp(
  "\\b(blizzard|mcflurry|frosty|flavou?r|slush|shake|sandwich|burger|" +
    "mcdonald s|mcdonalds|burger king|wendy s|wendys|dairy queen|dq|culver s|culvers|five guys|shake shack|" +
    "jack in the box|carl s jr|hardee s|white castle|whataburger|in n out|steak n shake|sonic)\\b",
  "g",
);
const bare = (s: string) => normalize(normalize(s).replace(FILLER, " "));

// Same words however they were spaced, pluralised or ordered: "Wendys" = "Wendy's", "oreos" = "Oreo", "the Fry Scoop" = "Fry Scoop".
const STOP = new Set(["the", "a", "an", "and", "of"]);
const loose = (s: string) =>
  normalize(s).split(" ").filter((w) => w && !STOP.has(w)).map((w) => (w.length > 3 ? w.replace(/s$/, "") : w)).sort().join("").replace(/^$/, "-");
const squash = (s: string) => normalize(s).replace(/ /g, "");

// Words that don't name anything on their own: "burger" or "chicken sandwich" is never a specific answer.
const GENERIC = new Set(["burger", "sandwich", "chicken", "shake", "fries", "chain", "restaurant", "food", "fast", "king", "queen", "original", "classic", "double", "single", "triple", "big", "new", "the"]);
const words = (s: string) => bare(s).split(" ").filter((w) => w && !STOP.has(w)).map((w) => (w.length > 3 ? w.replace(/s$/, "") : w));

// Classic two-row Levenshtein; inputs are short, so O(n*m) is fine.
function distance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

// One typo is forgiven in names of 5+ letters; long names (12+) get two, since a slip is likelier the more you type.
const close = (input: string, accepted: string) =>
  input === accepted || (accepted.length >= 5 && distance(input, accepted) <= (accepted.length >= 12 ? 2 : 1));

// `partial` (guesses only, not trivia): a typed name also counts if it is a run of words from exactly one accepted answer,
// so "Cheese Curds" is read as "Wisconsin Cheese Curds". Ambiguous or generic input ("chicken sandwich") is still wrong.
export function matchAnswer<T extends Acceptable>(typed: string, answers: T[], partial = false): T | null {
  const input = normalize(typed);
  if (!input) return null;
  const strict = find(input, answers) ?? (bare(typed) && bare(typed) !== input ? find(bare(typed), answers, true) : null);
  return strict ?? (partial ? findPartial(typed, answers) : null);
}

function findPartial<T extends Acceptable>(typed: string, answers: T[]): T | null {
  const t = words(typed); // filler like "blizzard" or a chain name never counts as a match on its own
  const letters = t.join("").length;
  if (letters < 4 || t.every((w) => GENERIC.has(w))) return null;
  // Ambiguity first (any answer containing the run), then size: a lone letter-pair inside a long name is too weak.
  const longest = (a: T) => {
    let best = 0;
    for (const form of [a.text, ...(a.aliases ?? [])]) {
      const w = words(form);
      if (w.length > t.length && w.some((_, i) => i + t.length <= w.length && t.every((x, k) => x === w[i + k]))) best = Math.max(best, w.join("").length);
    }
    return best;
  };
  const hits = answers.filter((a) => longest(a) > 0);
  if (hits.length === 1 && letters * 100 < longest(hits[0]) * 35) return null;
  return hits.length === 1 ? hits[0] : null;
}

function find<T extends Acceptable>(input: string, answers: T[], stripForms = false): T | null {
  const norm = stripForms ? bare : normalize;
  const forms = (a: T) => [a.text, ...(a.aliases ?? [])].map(norm);
  // Strictest first, so a loose reading never beats an exact one and "fries" never resolves to a neighbour like "frie".
  return (
    answers.find((a) => forms(a).includes(input)) ??
    answers.find((a) => forms(a).some((f) => squash(f) === squash(input) || loose(f) === loose(input))) ??
    answers.find((a) => forms(a).some((f) => close(input, f))) ??
    null
  );
}
