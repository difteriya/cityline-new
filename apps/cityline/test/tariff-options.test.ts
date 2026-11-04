import test from "node:test";
import assert from "node:assert/strict";
import { tariffs } from "../../../modules/cityline/content.ts";
import {
  selectedTariff,
  tvBundleFor,
  formatTariffPrice,
  tariffCardNote,
} from "../../../modules/cityline/tariff-options.ts";
test("optional card notes follow the selected bundle, fall back to AZ/base, and stay blank by default", () => {
  const base = {...tariffs[0], cardNote: "Əraziyə görə sürət dəyişə bilər", cardNoteRu: "Условия подключения"};
  const tv = {...tariffs[3], cardNote: "TV paketi üçün qeyd", cardNoteEn: "TV package note"};
  assert.equal(tariffCardNote(tariffs[0], undefined, "az"), "");
  assert.equal(tariffCardNote(base, base, "ru"), "Условия подключения");
  assert.equal(tariffCardNote(base, base, "en"), base.cardNote);
  assert.equal(tariffCardNote(base, tv, "en"), "TV package note");
  assert.equal(tariffCardNote(base, tv, "ru"), tv.cardNote);
  assert.equal(tariffCardNote(base, {...tariffs[3],cardNote:"   "}, "az"), base.cardNote);
});
test("each independent TV choice resolves a real published bundle, including edited prices", () => {
  const base = tariffs.filter((t) => t.category === "internet");
  for (const [i, p] of base.entries()) {
    assert.equal(
      selectedTariff(p, false, tariffs)?.amountMinor,
      ["2500", "3000", "4500"][i],
    );
    assert.equal(
      selectedTariff(p, true, tariffs)?.amountMinor,
      ["3000", "3500", "5000"][i],
    );
  }
  const edited = tariffs.map((t) =>
    t.category === "tv" && t.downloadMbps === 200
      ? { ...t, amountMinor: "3275" }
      : t,
  );
  assert.equal(selectedTariff(base[0], true, edited)?.amountMinor, "3275");
  assert.equal(formatTariffPrice("3275"), "32,75");
});
test("missing and ambiguous TV prices never turn into an invented surcharge", () => {
  const p = tariffs[0];
  assert.equal(
    tvBundleFor(
      p,
      tariffs.filter((t) => t.category === "internet"),
    ),
    undefined,
  );
  const tv = tvBundleFor(p, tariffs)!;
  assert.equal(
    tvBundleFor(p, [...tariffs, { ...tv, id: "duplicate" }]),
    undefined,
  );
});
