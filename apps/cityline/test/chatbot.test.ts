import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { tariffs } from "../../../modules/cityline/content.ts";
import { contentDefinitions, migrationEntries } from "../../../modules/cityline/cms-seed.ts";
import { answerType, settingsType, validateAnswer, validateSettings } from "../../../modules/chatbot/content.ts";
import { normalizePhone, textOn, linkOnWhite } from "../../../modules/chatbot/shared.ts";
import { saveCallback, validateCallback } from "../../../modules/chatbot/callback-store.ts";
import { chatFrom } from "../src/lib/chat.ts";
import type { ContentSnapshot, PublicEntry } from "../src/lib/repository.ts";
const snapshot = (change: (e: PublicEntry) => PublicEntry | null = (e) => e, plans = tariffs): ContentSnapshot => ({
  mode: "published-repository",
  entries: (migrationEntries as PublicEntry[]).flatMap((e) => change(e) ?? []),
  tariffs: [...plans],
  technicalWorks: [],
});
const edit = (slug: string, payload: Record<string, unknown>) => (e: PublicEntry) =>
  e.slug === slug ? { ...e, payload: { ...e.payload, ...payload } } : e;
const entries = migrationEntries
  .filter((e) => e.typeKey === answerType)
  .map((e) => ({
    id: e.slug.slice(8).toUpperCase().replace("-", "_"),
    question: e.title.az,
    variants: String(e.payload.variants).split("\n").filter(Boolean),
    answer: String(e.payload.answer) + String(e.payload.callback),
    link: String(e.payload.linkPath),
  }));
const bot = chatFrom(snapshot(), true)!.bot;
const reply = (q: string) => bot.reply(q);
test("every approved question and spelling variant reaches its own answer", () => {
  const wrong = entries.flatMap((e) =>
    [e.question, ...e.variants]
      .map((q) => [q, reply(q).id])
      .filter(([, id]) => id !== e.id)
      .map(([q, id]) => `${e.id} "${q}" -> ${id}`),
  );
  assert.deepEqual(wrong, []);
});
test("unseen everyday phrasings reach the right topic", () => {
  const cases: [string, string][] = [
    ["salam internetim işləmir nə edim", "CL_046"],
    ["evde internet yoxdur", "CL_046"],
    ["internet kəsilib", "CL_046"],
    ["tarifleriniz haqqinda melumat verin", "CL_001"],
    ["internet qiymətləri", "CL_001"],
    ["internet ve tv paketi neceyedir", "CL_002"],
    ["qosulmaq isteyirem", "CL_006"],
    ["necə ödəniş edim", "CL_034"],
    ["odenis nece edim", "CL_034"],
    ["sürət çox zəifdir", "CL_049"],
    ["modemde qirmizi isiq yanir", "CL_047"],
    ["wifi sifremi unutdum", "CL_056"],
    ["wifi parolunu deyismek isteyirem", "CL_057"],
    ["telebe endirimi var?", "CL_014"],
    ["ofisiniz haradadır", "CL_075"],
    ["operatorla danışmaq istəyirəm", "CL_073"],
    ["usta göndərin", "CL_061"],
    ["statik ip lazımdır", "CL_063"],
    ["televizor işləmir", "CL_067"],
    ["borcum nə qədərdir", "CL_037"],
    ["müqaviləni ləğv etmək istəyirəm", "CL_044"],
    ["veteranlar üçün endirim", "CL_025"],
    ["smart home haqqında", "CL_029"],
    ["başqa evə köçürəm", "CL_043"],
  ];
  const wrong = cases
    .map(([q, id]) => [q, id, reply(q)] as const)
    .filter(([, id, r]) => r.id !== id && !(r.id === "SUGGEST" && r.chips!.some((c) => c.id === id)))
    .map(([q, id, r]) => `${q}: ${id} -> ${r.id} ${r.chips?.map((c) => c.id) ?? ""}`);
  assert.deepEqual(wrong, []);
});
test("unknown questions never get an unrelated confident answer", () => {
  for (const q of ["dollar kursu neçədir", "Bakıda yaxşı restoran", "asdfgh", "maşın sığortası"])
    assert.ok(["CL_080", "SUGGEST", "CL_079"].includes(reply(q).id), `${q} -> ${reply(q).id}`);
});
test("prices follow published CMS tariffs and are never guessed", () => {
  const edited = tariffs.map((t) => (t.category === "internet" && t.downloadMbps === 200 ? { ...t, amountMinor: "2700" } : t));
  const text = (id: string, plans = tariffs) => chatFrom(snapshot(undefined, plans), true)!.bot.replyById(id)!.text;
  assert.match(text("CL_001", edited), /200 Mbps — 27 AZN/);
  assert.match(text("CL_017", edited), /27 AZN.*20,25 AZN/);
  assert.doesNotMatch(text("CL_001"), /500 Mbps/);
  for (const id of ["CL_001", "CL_002", "CL_003", "CL_017"]) {
    assert.doesNotMatch(text(id), /[{}]/);
    assert.doesNotMatch(text(id, []), /\d AZN|[{}]/);
  }
});
test("without a store or with the form switched off the bot gives the phone number", () => {
  for (const chat of [
    chatFrom(snapshot(), false)!,
    chatFrom(snapshot(edit("chatbot-parametrleri", { callbackEnabled: false })), true)!,
  ])
    for (const e of entries) {
      const r = chat.bot.replyById(e.id)!;
      assert.ok(r.text, e.id);
      assert.equal(r.callback, undefined);
      assert.doesNotMatch(r.text, /nömrənizi yazın|sizinlə əlaqə saxlayacaq/, e.id);
    }
});
test("developer notes stay out of customer answers and every link is a site path", () => {
  for (const e of entries) {
    assert.doesNotMatch(e.answer, /Proqramçı|Backend|API|https?:/);
    if (e.link) assert.match(e.link, /^\/[^/]/);
  }
});
test("card numbers are refused and a typed phone opens the callback form", () => {
  assert.equal(reply("kartim 4169 7388 1234 5678").id, "CARD");
  assert.equal(reply("Elvin 050 123 45 67").id, "PHONE");
  assert.equal(reply("300 almisam 80 gelir").id, "CL_050");
  assert.equal(normalizePhone("+994 (50) 123-45-67"), "+994501234567");
  assert.equal(normalizePhone("12345"), null);
});
test("callback requests are validated and really stored", async () => {
  assert.equal(validateCallback({ name: "", phone: "0501234567" }).ok, false);
  assert.equal(validateCallback({ name: "Test", phone: "1" }).ok, false);
  const valid = validateCallback({ name: " Test  Ad\n", phone: "050 123 45 67", topic: "CL_006", extra: "x" });
  assert.ok(valid.ok);
  const dir = await mkdtemp(path.join(tmpdir(), "cl-chat-"));
  try {
    const file = path.join(dir, "nested", "callbacks.jsonl");
    await saveCallback(file, valid.value);
    await saveCallback(file, valid.value);
    const rows = (await readFile(file, "utf8")).trim().split("\n").map((l) => JSON.parse(l));
    assert.equal(rows.length, 2);
    assert.equal(rows[0].name, "Test Ad");
    assert.equal(rows[0].phone, "+994501234567");
    assert.equal(rows[0].extra, undefined);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
test("every seeded button leads to a published answer", () => {
  const names = new Set(migrationEntries.filter((e) => e.typeKey === answerType).flatMap((e) => [e.title.az, String(e.payload.shortLabel)]));
  const wanted = migrationEntries.flatMap((e) =>
    e.typeKey === answerType ? String(e.payload.related).split("\n") : e.typeKey === settingsType ? String(e.payload.startAnswers).split("\n") : [],
  );
  assert.deepEqual(wanted.filter((n) => n && !names.has(n)), []);
  assert.equal(bot.startChips.length, 6);
});
test("CMS edits, new answers, unpublishing and the off switch change the bot", () => {
  const changed = chatFrom(
    snapshot((e) => (e.slug === "chatbot-cl-006" ? null : edit("chatbot-cl-004", { answer: "Yeni mətn", variants: "trafik bitirmi" })(e))),
    true,
  )!.bot;
  assert.match(changed.reply("trafik bitirmi").text, /^Yeni mətn/);
  assert.equal(changed.replyById("CL_006"), null);
  assert.ok(!changed.startChips.some((c) => c.id === "CL_006"));
  const added = snapshot();
  added.entries.push({ ...added.entries.find((e) => e.slug === "chatbot-cl-004")!, id: "11111111-1111-4111-8111-111111111111", slug: "hediyye-karti", title: { az: "Hədiyyə kartı varmı?" }, payload: { answer: "Bəli" } });
  assert.equal(chatFrom(added, true)!.bot.reply("hediyye karti varmi").id, "11111111-1111-4111-8111-111111111111");
  assert.equal(chatFrom(snapshot(edit("chatbot-parametrleri", { enabled: false })), true), null);
  assert.equal(chatFrom(snapshot((e) => (e.typeKey === settingsType ? null : e)), true), null);
});
test("CMS validation accepts the seed and rejects broken input", () => {
  for (const e of migrationEntries.filter((e) => [answerType, settingsType].includes(e.typeKey)))
    contentDefinitions.find((d) => d.typeKey === e.typeKey)!.validate(e.payload);
  const settings = migrationEntries.find((e) => e.typeKey === settingsType)!.payload;
  for (const bad of [{ headerColor: "red" }, { buttonColor: "#fff" }, { botBubbleColor: "#fff;}" }, { name: " " }, { enabled: "yes" }])
    assert.throws(() => validateSettings({ ...settings, ...bad }), JSON.stringify(bad));
  for (const bad of [{ answer: "" }, { answer: "{qiymet}" }, { answer: "A", linkPath: "//evil.example" }, { answer: "A", linkPath: "javascript:alert(1)" }])
    assert.throws(() => validateAnswer(bad), JSON.stringify(bad));
});
test("text stays readable on any chosen colour", () => {
  assert.equal(textOn("#0B6B3A"), "#ffffff");
  assert.equal(textOn("#8CC63F"), "#111111");
  assert.equal(linkOnWhite("#FFFF00"), "#111111");
  assert.equal(linkOnWhite("#0B6B3A"), "#0B6B3A");
});
