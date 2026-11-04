import test from "node:test";
import assert from "node:assert/strict";
import { tariffs } from "../../../modules/cityline/content.ts";
import {
  addonsFor,
  tariffQuote,
  validateTariffAddon,
  tariffAddonsFromEntries,
  type TariffAddon,
} from "../../../modules/cityline/tariff-addons.ts";
import { contentDefinitions } from "../../../modules/cityline/cms-seed.ts";

const base = tariffs[0],
  tv = tariffs[3];
const a: TariffAddon = {
  id: "a",
  revision: "r1",
  title: { az: "Router", ru: "Роутер" },
  amountMinor: "250",
  tariffIds: [base.id],
};
const b: TariffAddon = {
  ...a,
  id: "b",
  title: { az: "Statik IP" },
  amountMinor: "125",
  tariffIds: [tv.id],
};
test("additional toggles combine exact qepik amounts with the published TV bundle and deduplicate selections", () => {
  assert.equal(
    tariffQuote(base, base, ["a", "a", "b"], [a, b], "az").tariff?.amountMinor,
    "2750",
  );
  const quote = tariffQuote(base, tv, ["a", "b"], [a, b], "ru");
  assert.equal(quote.tariff?.amountMinor, "3375");
  assert.equal(quote.tariff?.name, tv.name + " + Роутер + Statik IP");
  assert.equal(
    tariffQuote(base, undefined, ["a"], [a], "az").tariff,
    undefined,
  );
});
test("options disappear from price calculations when unpublished or no longer applicable to a card", () => {
  assert.equal(addonsFor(tariffs[1], tariffs[1], [a, b]).length, 0);
  assert.equal(
    tariffQuote(base, base, ["a"], [], "az").tariff?.amountMinor,
    base.amountMinor,
  );
  assert.equal(
    tariffQuote(base, base, ["b"], [b], "az").tariff?.amountMinor,
    base.amountMinor,
  );
  assert.equal(base.amountMinor, "2500");
});
test("CMS option validation rejects invalid money, missing targets and duplicate or malformed references", () => {
  const definition = contentDefinitions.find(
    (d) => d.typeKey === "cityline.tariff-option",
  )!;
  definition.validate({ amountMinor: "0", tariffIds: [base.id] });
  for (const data of [
    { amountMinor: "-100", tariffIds: [base.id] },
    { amountMinor: "250.5", tariffIds: [base.id] },
    { amountMinor: "100000001", tariffIds: [base.id] },
    { amountMinor: "250", tariffIds: [] },
    { amountMinor: "250", tariffIds: [base.id, base.id] },
    { amountMinor: "250", tariffIds: ["bad"] },
  ])
    assert.throws(() => definition.validate(data));
  assert.throws(() =>
    validateTariffAddon({ amountMinor: 250, tariffIds: [base.id] }),
  );
  assert.deepEqual(
    tariffAddonsFromEntries([
      {
        id: "a",
        typeKey: "cityline.tariff-option",
        revisionId: "r1",
        title: a.title,
        payload: { amountMinor: a.amountMinor, tariffIds: a.tariffIds },
      },
    ]),
    [a],
  );
});
