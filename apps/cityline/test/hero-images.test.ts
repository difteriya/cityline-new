import test from "node:test";
import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {initialHeroImage} from "../../../modules/cityline/hero-images.ts";
import {migrationEntries} from "../../../modules/cityline/cms-seed.ts";

test("all inner CMS pages have an existing local hero asset choice; homepage remains excluded",()=>{
  for (const entry of migrationEntries.filter(e=>e.payload.builderPage)) {
    const choice=initialHeroImage(entry);
    if(!entry.slug) { assert.equal(choice,undefined); continue; }
    assert.ok(choice?.alt.trim(),entry.slug);
    assert.ok(choice?.image.startsWith("/"));
    assert.ok(existsSync(new URL("../public"+choice!.image,import.meta.url)),entry.slug);
  }
});
test("campaign hero uses its own existing media instead of an unrelated generic photo",()=>{
  const campaign=migrationEntries.find(e=>e.slug==="tarif/smart-home")!;
  assert.equal(initialHeroImage(campaign)?.image,campaign.payload.image);
  assert.equal(initialHeroImage(migrationEntries.find(e=>e.slug==="xidmetlerimiz/iptv")!)?.image,"/original/iptv.webp");
});
