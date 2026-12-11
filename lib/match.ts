export type Acceptable = { text: string; aliases?: string[] };

const normalize = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// Product words players tack on ("Enchanted Oreo Blizzard"); the prompt already says which kind of item it wants.
const FILLER = /\b(blizzard|mcflurry|frosty|flavou?r|slush|shake)\b/g;
const bare = (s: string) => normalize(normalize(s).replace(FILLER, " "));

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

const close = (input: string, accepted: string) =>
  input === accepted || (accepted.length >= 5 && distance(input, accepted) <= 1);

export function matchAnswer<T extends Acceptable>(typed: string, answers: T[]): T | null {
  const input = normalize(typed);
  if (!input) return null;
  return find(input, answers) ?? (bare(typed) && bare(typed) !== input ? find(bare(typed), answers, true) : null);
}

function find<T extends Acceptable>(input: string, answers: T[], stripForms = false): T | null {
  const forms = (a: T) => [a.text, ...(a.aliases ?? [])].map(stripForms ? bare : normalize);
  // Exact matches win over typo matches, so "fries" never resolves to a neighbour like "frie".
  return (
    answers.find((a) => forms(a).includes(input)) ??
    answers.find((a) => forms(a).some((f) => close(input, f))) ??
    null
  );
}
