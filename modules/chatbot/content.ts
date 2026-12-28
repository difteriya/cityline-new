import knowledge from "./knowledge.json";
export const settingsType = "cityline.chat-settings";
export const answerType = "cityline.chat-answer";
export interface ChatAnswer {
  id: string;
  question: string;
  shortLabel: string;
  variants: string[];
  answer: string;
  callback: string;
  needsAddress: boolean;
  linkPath: string;
  linkLabel: string;
  related: string[];
}
export interface ChatSettings {
  name: string;
  subtitle: string;
  greeting: string;
  buttonLabel: string;
  callbackEnabled: boolean;
  callbackSuccess: string;
  leftSide: boolean;
  headerColor: string;
  buttonColor: string;
  botBubbleColor: string;
  userBubbleColor: string;
  startAnswers: string[];
}
const colorKeys = ["headerColor", "buttonColor", "botBubbleColor", "userBubbleColor"] as const;
const defaultSettings = {
  enabled: true,
  name: "Cityline köməkçisi",
  subtitle: "Avtomatik cavab verən bot",
  greeting: "Salam! Mən Cityline-ın virtual köməkçisiyəm. Sualınızı yazın və ya mövzu seçin.",
  buttonLabel: "Kömək lazımdır?",
  startAnswers: "Tariflər\nQoşulmaq istəyirəm\nİnternet işləmir\nÖdəniş\nKampaniyalar\nGeri zəng",
  callbackEnabled: true,
  callbackSuccess: "Sorğunuz qeydə alındı. Çağrı mərkəzimizin əməkdaşı sizinlə əlaqə saxlayacaq.",
  headerColor: "#0B6B3A",
  buttonColor: "#8CC63F",
  botBubbleColor: "#F1EDEC",
  userBubbleColor: "#E3F3CF",
  leftSide: false,
};
/** Values an editor may place in an answer; filled from published CMS tariffs. */
export const placeholders = [
  "internet_tarifleri",
  "tv_tarifleri",
  "en_ucuz_suret",
  "en_ucuz_qiymet",
  "en_ucuz_25_faiz_endirimle",
] as const;
const lines = (value: unknown) =>
  String(value ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
function check(p: Record<string, unknown>, limits: Record<string, number>, required: string[]) {
  for (const [key, max] of Object.entries(limits)) {
    const value = p[key];
    if (value === undefined || value === null) {
      if (required.includes(key)) throw new Error(`${key} required`);
      continue;
    }
    if (typeof value !== "string" || value.length > max)
      throw new Error(`${key} must be text up to ${max} characters`);
    if (required.includes(key) && !value.trim()) throw new Error(`${key} required`);
  }
}
function checkFlags(p: Record<string, unknown>, keys: string[]) {
  for (const key of keys)
    if (p[key] !== undefined && p[key] !== null && typeof p[key] !== "boolean")
      throw new Error(`${key} must be a checkbox`);
}
export function validateSettings(payload: unknown) {
  const p = (payload ?? {}) as Record<string, unknown>;
  check(
    p,
    { name: 60, subtitle: 80, greeting: 500, buttonLabel: 40, startAnswers: 1000, callbackSuccess: 300 },
    ["name", "greeting", "buttonLabel", "callbackSuccess"],
  );
  checkFlags(p, ["enabled", "callbackEnabled", "leftSide"]);
  for (const key of colorKeys)
    if (!/^#[0-9a-f]{6}$/i.test(text(p[key]))) throw new Error(`${key} must look like #8CC63F`);
}
export function validateAnswer(payload: unknown) {
  const p = (payload ?? {}) as Record<string, unknown>;
  check(
    p,
    { shortLabel: 60, variants: 8000, answer: 3000, callback: 1000, linkPath: 300, linkLabel: 60, related: 1000 },
    [],
  );
  checkFlags(p, ["needsAddress"]);
  if (!text(p.answer) && !text(p.callback)) throw new Error("answer required");
  if (text(p.linkPath) && !/^\/(?![/\\])[^\s\\]*$/.test(text(p.linkPath)))
    throw new Error("linkPath must be a site path such as /tarifler");
  for (const [, name] of text(p.answer).matchAll(/\{([^}]*)\}/g))
    if (!(placeholders as readonly string[]).includes(name))
      throw new Error(`Unknown placeholder ${name}`);
}
const field = (key: string, label: string, kind: "text" | "textarea" | "boolean", required = false) => ({
  key,
  label,
  kind,
  required,
});
export const chatDefinitions = [
  {
    typeKey: settingsType,
    label: "Chatbot parametrləri",
    builder: false,
    defaultPayload: { ...defaultSettings },
    validate: validateSettings,
    fields: [
      field("enabled", "Chatbot saytda görünsün", "boolean"),
      field("name", "Pəncərənin başlığı (maks. 60 simvol)", "text", true),
      field("subtitle", "Başlığın altındakı yazı", "text"),
      field("buttonLabel", "Açan düymənin yazısı (maks. 40 simvol)", "text", true),
      field("greeting", "Salamlama mesajı", "textarea", true),
      field("startAnswers", "İlk düymələr: hər sətirdə bir cavabın qısa adı və ya sualı", "textarea"),
      field("headerColor", "Başlıq və keçid rəngi (məs. #0B6B3A)", "text", true),
      field("buttonColor", "Düymə rəngi (məs. #8CC63F)", "text", true),
      field("botBubbleColor", "Bot mesajının fonu (məs. #F1EDEC)", "text", true),
      field("userBubbleColor", "Müştəri mesajının fonu (məs. #E3F3CF)", "text", true),
      field("leftSide", "Ekranın sol tərəfində göstər", "boolean"),
      field("callbackEnabled", "Geri zəng forması göstərilsin", "boolean"),
      field("callbackSuccess", "Geri zəng sorğusu göndəriləndən sonrakı mesaj", "textarea", true),
    ],
  },
  {
    typeKey: answerType,
    label: "Chatbot cavabları",
    builder: false,
    defaultPayload: {
      shortLabel: "",
      variants: "",
      answer: "",
      callback: "",
      needsAddress: false,
      linkPath: "",
      linkLabel: "",
      related: "",
    },
    validate: validateAnswer,
    fields: [
      field("shortLabel", "Düymədə qısa ad (boşdursa sual göstərilir)", "text"),
      field("variants", "Müştəri başqa necə yazır: hər sətirdə bir variant", "textarea"),
      field(
        "answer",
        `Cavab. Tarif qiymətini rəqəmlə yazmayın, bunları istifadə edin: ${placeholders.map((p) => `{${p}}`).join(", ")}`,
        "textarea",
      ),
      field("callback", "Geri zəng təklifi (boşdursa forma göstərilmir)", "textarea"),
      field("needsAddress", "Formada ünvan da soruşulsun", "boolean"),
      field("linkPath", "Saytdakı səhifə (məs. /tarifler)", "text"),
      field("linkLabel", "Keçidin yazısı", "text"),
      field("related", "Cavabdan sonrakı düymələr: hər sətirdə bir cavabın qısa adı və ya sualı", "textarea"),
    ],
  },
];
/** First content only. Later edits belong to the CMS and are never overwritten from here. */
export function chatSeed(stableId: (key: string) => string) {
  const localeApprovals = { az: true, ru: false, en: false } as const;
  return [
    {
      id: stableId("chat-settings"),
      typeKey: settingsType,
      slug: "chatbot-parametrleri",
      title: { az: "Chatbot parametrləri" },
      payload: { ...defaultSettings } as Record<string, unknown>,
      localeApprovals,
    },
    ...knowledge.map((k) => ({
      id: stableId(`chat-answer:${k.id}`),
      typeKey: answerType,
      slug: `chatbot-${k.id.toLowerCase().replace("_", "-")}`,
      title: { az: k.question },
      payload: {
        shortLabel: k.shortLabel,
        variants: k.variants.join("\n"),
        answer: k.answer,
        callback: k.callback,
        needsAddress: k.needsAddress,
        linkPath: k.linkPath,
        linkLabel: k.linkLabel,
        related: k.related.join("\n"),
      } as Record<string, unknown>,
      localeApprovals,
    })),
  ];
}
interface PublishedEntry {
  id: string;
  typeKey: string;
  slug: string;
  title: { az: string };
  payload: Record<string, unknown>;
}
/** null when the bot is switched off or its settings are not published. */
export function chatSettings(entries: readonly PublishedEntry[]): ChatSettings | null {
  const p = entries.find((e) => e.typeKey === settingsType)?.payload;
  if (!p || p.enabled === false) return null;
  const color = (key: (typeof colorKeys)[number]) =>
    /^#[0-9a-f]{6}$/i.test(text(p[key])) ? text(p[key]) : defaultSettings[key];
  return {
    name: text(p.name) || defaultSettings.name,
    subtitle: text(p.subtitle),
    greeting: text(p.greeting) || defaultSettings.greeting,
    buttonLabel: text(p.buttonLabel) || defaultSettings.buttonLabel,
    callbackEnabled: p.callbackEnabled !== false,
    callbackSuccess: text(p.callbackSuccess) || defaultSettings.callbackSuccess,
    leftSide: p.leftSide === true,
    headerColor: color("headerColor"),
    buttonColor: color("buttonColor"),
    botBubbleColor: color("botBubbleColor"),
    userBubbleColor: color("userBubbleColor"),
    startAnswers: lines(p.startAnswers),
  };
}
export function chatAnswers(entries: readonly PublishedEntry[]): ChatAnswer[] {
  return entries
    .filter((e) => e.typeKey === answerType)
    .map((e) => ({
      // Seeded answers keep the code from the source file; new ones use their entry ID.
      id: /^chatbot-cl-\w+$/.test(e.slug) ? e.slug.slice(8).toUpperCase().replace("-", "_") : e.id,
      question: e.title.az,
      shortLabel: text(e.payload.shortLabel),
      variants: lines(e.payload.variants),
      answer: text(e.payload.answer),
      callback: text(e.payload.callback),
      needsAddress: e.payload.needsAddress === true,
      linkPath: text(e.payload.linkPath),
      linkLabel: text(e.payload.linkLabel),
      related: lines(e.payload.related),
    }));
}
