import type { Tariff } from "../cityline/content";
import { formatTariffPrice } from "../cityline/tariff-options";
import type { ChatAnswer } from "./content";
import { createMatcher, normalize } from "./matcher";
import { findPhone, type Chip, type Reply } from "./shared";
export interface BotContext {
  answers: readonly ChatAnswer[];
  startAnswers: readonly string[];
  tariffs: readonly Tariff[];
  phone: string;
  /** true only when a store will really keep the callback request. */
  callbackAvailable: boolean;
}
const list = (items: readonly Tariff[]) =>
  items
    .map((t) => `- ${t.downloadMbps} Mbps — ${formatTariffPrice(t.amountMinor)} AZN`)
    .join("\n");
/** Tariff prices always come from published CMS tariffs; an unknown price is never stated. */
function fillPrices(answer: string, tariffs: readonly Tariff[]): string | null {
  const plans = (category: Tariff["category"]) =>
    tariffs
      .filter((t) => t.category === category)
      .sort((a, b) => a.downloadMbps - b.downloadMbps);
  const internet = plans("internet");
  const tv = plans("tv");
  const cheapest = internet.reduce<Tariff | undefined>(
    (a, b) => (!a || Number(b.amountMinor) < Number(a.amountMinor) ? b : a),
    undefined,
  );
  const values: Record<string, string> = {
    internet_tarifleri: list(internet),
    tv_tarifleri: list(tv),
    en_ucuz_suret: cheapest ? String(cheapest.downloadMbps) : "",
    en_ucuz_qiymet: cheapest ? formatTariffPrice(cheapest.amountMinor) : "",
    en_ucuz_25_faiz_endirimle: cheapest
      ? formatTariffPrice(String(Math.round(Number(cheapest.amountMinor) * 0.75)))
      : "",
  };
  let missing = false;
  const filled = answer.replace(/\{([^}]*)\}/g, (_, name: string) => {
    if (!values[name]) missing = true;
    return values[name] ?? "";
  });
  return missing ? null : filled;
}
const ANSWER = 0.62;
const SUGGEST = 0.38;
export function createBot(context: BotContext) {
  const { answers } = context;
  const match = createMatcher(answers);
  const byId = new Map(answers.map((a) => [a.id, a]));
  const byName = new Map<string, ChatAnswer>();
  for (const a of answers) byName.set(normalize(a.question), a);
  for (const a of answers) if (a.shortLabel) byName.set(normalize(a.shortLabel), a);
  const chip = (a: ChatAnswer): Chip => ({ id: a.id, label: a.shortLabel || a.question });
  // Names of renamed or unpublished answers are skipped instead of showing a dead button.
  const chips = (names: readonly string[]) =>
    names.flatMap((n) => {
      const a = byName.get(normalize(n));
      return a ? [chip(a)] : [];
    });
  const startChips = chips(context.startAnswers);
  const callUs = `Dəqiqləşdirmək üçün çağrı mərkəzimizə zəng edin: ${context.phone}.`;
  function compose(entry: ChatAnswer): Reply {
    const body = fillPrices(entry.answer, context.tariffs) ?? "Qiymətləri hazırda göstərə bilmirəm.";
    const callback = Boolean(entry.callback) && context.callbackAvailable;
    const tail = !entry.callback ? "" : callback ? entry.callback : callUs;
    return {
      id: entry.id,
      text: [body, tail].filter(Boolean).join("\n\n"),
      link: entry.linkPath
        ? { href: entry.linkPath, label: entry.linkLabel || "Ətraflı" }
        : undefined,
      chips: chips(entry.related),
      callback: callback ? { needsAddress: entry.needsAddress } : undefined,
    };
  }
  function reply(message: string): Reply {
    if (/(?:\d[ -]?){15,18}\d/.test(message))
      return {
        id: "CARD",
        text: "Təhlükəsizliyiniz üçün kart məlumatlarını çata yazmayın. Ödənişlə bağlı sualınızı kart nömrəsi olmadan yaza bilərsiniz.",
        chips: startChips,
      };
    if (findPhone(message))
      return context.callbackAvailable
        ? {
            id: "PHONE",
            text: "Geri zəng üçün aşağıdakı formanı yoxlayıb göndərin. Göndərməyincə nömrəniz qeydə alınmır.",
            callback: { needsAddress: false },
          }
        : { id: "PHONE", text: callUs, chips: startChips };
    const [best, ...rest] = match(message);
    if (best && best.score >= ANSWER) return compose(best.entry);
    const near = best ? [best, ...rest].filter((m) => m.score >= SUGGEST).slice(0, 3) : [];
    if (near.length) {
      const operator = byId.get("CL_073");
      return {
        id: "SUGGEST",
        text: "Sualınızı dəqiq başa düşmədim. Bunlardan birini nəzərdə tutursunuz?",
        chips: [
          ...near.map((m) => ({ id: m.entry.id, label: m.entry.question })),
          ...(operator && !near.some((m) => m.entry === operator)
            ? [{ id: operator.id, label: "Heç biri, geri zəng" }]
            : []),
        ],
      };
    }
    const unknown = byId.get("CL_080");
    return unknown
      ? { ...compose(unknown), chips: startChips }
      : { id: "UNKNOWN", text: `Bu suala cavabım yoxdur. ${callUs}`, chips: startChips };
  }
  return {
    startChips,
    reply,
    replyById(id: string): Reply | null {
      const entry = byId.get(id);
      return entry ? compose(entry) : null;
    },
  };
}
