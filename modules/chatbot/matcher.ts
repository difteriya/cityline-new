import type { ChatAnswer } from "./content";
const letters: Record<string, string> = {
  ə: "e", ı: "i", ö: "o", ü: "u", ğ: "g", ş: "s", ç: "c",
};
/** Customers often type without Azerbaijani letters, so both sides are folded to ASCII. */
export function normalize(text: string): string {
  return text
    .toLocaleLowerCase("az")
    .replace(/[əıöüğşç]/g, (c) => letters[c])
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/wi[\s-]?fi|vay ?fay/g, "wifi")
    .replace(/sh/g, "s")
    .replace(/ch/g, "c")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
const canonical: [RegExp, string][] = [
  [/^(net|inet|nete|netim|internet\w*)$/, "internet"],
  [/^(tarif|paket)\w*$/, "tarif"],
  [/^(qiymet\w*|neceye\w*|necedir|necedi|neceyedi\w*)$/, "qiymet"],
  [/^(yoxdu|yoxdur|yoxdi)$/, "yox"],
  [/^(islemir|islemeyir|isdemir|acilmir|acmir)$/, "islemir"],
  [/^(vardi|vardir|varmi|varmidir)$/, "var"],
  [/^(sifre|parol|kod?u?mu?yaddan)\w*$/, "sifre"],
  [/^(qosul|cekdir|qosdur)\w*$/, "qosul"],
  [/^(router|ruter|modem)\w*$/, "modem"],
  [/^(aksiya|kampaniya)\w*$/, "kampaniya"],
  [/^(tv|televizor)\w*$/, "tv"],
  [/^(isteyirem|isdiyirem|isteyirdim|lazimdi|lazimdir|lazim)$/, "isteyirem"],
];
const filler = new Set(
  "salam xahis edirem zehmet olmasa men mene menim biz bize siz size bu o ve de da ki ucun bir nedir nedi hansi hansilardir olar mi".split(" "),
);
export function tokens(text: string): string[] {
  const all = normalize(text)
    .split(" ")
    .filter(Boolean)
    .map((t) => canonical.find(([p]) => p.test(t))?.[1] ?? t);
  const useful = all.filter((t) => !filler.has(t));
  return [...new Set(useful.length ? useful : all)];
}
function withinOneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1);
}
function similarity(a: string, b: string): number {
  if (a === b) return 1;
  if (/\d/.test(a + b)) return 0;
  let prefix = 0;
  while (prefix < a.length && a[prefix] === b[prefix]) prefix++;
  // Azerbaijani suffixes: modem/modemi, odenis/odenisim.
  if (prefix >= 4 && prefix >= Math.min(a.length, b.length) - 1) return 0.9;
  if (prefix >= 5) return 0.75;
  return Math.min(a.length, b.length) >= 5 && withinOneEdit(a, b) ? 0.8 : 0;
}
export interface Match {
  entry: ChatAnswer;
  score: number;
}
export function createMatcher(answers: readonly ChatAnswer[]) {
  const index = answers.map((entry) => ({
    entry,
    phrases: [entry.question, entry.shortLabel, ...entry.variants]
      .filter(Boolean)
      .map((p) => ({ text: normalize(p), tokens: tokens(p) })),
  }));
  const frequency = new Map<string, number>();
  for (const { phrases } of index)
    for (const t of new Set(phrases.flatMap((p) => p.tokens)))
      frequency.set(t, (frequency.get(t) ?? 0) + 1);
  const weight = (t: string) =>
    Math.log(1 + index.length / (frequency.get(t) ?? 1));
  const covered = (from: string[], to: string[]) =>
    from.reduce(
      (s, a) => s + weight(a) * Math.max(0, ...to.map((b) => similarity(a, b))),
      0,
    );
  return (message: string): Match[] => {
    const text = normalize(message);
    const query = tokens(message);
    if (!query.length) return [];
    const queryWeight = query.reduce((s, t) => s + weight(t), 0);
    return index
      .map(({ entry, phrases }) => {
        let score = 0;
        for (const phrase of phrases) {
          if (phrase.text === text) return { entry, score: 1 };
          const total = phrase.tokens.reduce((s, t) => s + weight(t), 0);
          if (!total) continue;
          score = Math.max(
            score,
            0.5 * (covered(query, phrase.tokens) / queryWeight) +
              0.5 * (covered(phrase.tokens, query) / total),
          );
        }
        return { entry, score: Math.min(score, 0.99) };
      })
      .sort((a, b) => b.score - a.score);
  };
}
