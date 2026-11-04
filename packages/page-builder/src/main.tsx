import { useState } from "react";
import { createRoot } from "react-dom/client";
import { createSection, type Page } from "@cityline/page-renderer";
import { PageBuilder } from "./Builder";
import "./style.css";
import "@cityline/page-renderer/style.css";
const hero = createSection("hero", "eeb5e270-1bbd-4415-b8bb-cec14520e56d");
hero.localizedProps.az = {
  eyebrow: "SİZİN SƏHİFƏNİZ",
  title: "Yaxşı ideyaya aydın bir başlanğıc.",
  body: "Hazır bölmələrdən istifadə edin. Məzmunu öz dilinizdə yazın, ardıcıllığı istədiyiniz kimi qurun.",
  linkLabel: "Əlaqə saxlayın",
};
hero.props.href = "/contact";
const features = createSection(
  "features",
  "bd7213db-710a-4a8b-bdba-734598aa1668",
);
features.localizedProps.az = {
  title: "Hər detalın öz yeri var.",
  title1: "Aydın quruluş",
  body1: "Hazır bölmələr vahid səhifə strukturu yaradır.",
  title2: "Üç dil, bir səhifə",
  body2: "AZ mənbə mətnini RU və EN tərcümələri ilə tamamlayın.",
  title3: "Nəzarət sizdədir",
  body3: "JSON faylını ixrac edin və sonra işləməyə davam edin.",
};
const initial: Page = {
  builderSchemaVersion: 1,
  pageId: "9bc5ba39-632e-4e62-b05a-14d515a65d0b",
  sections: [hero, features],
};
function Showcase() {
  const [page, setPage] = useState(initial);
  return <PageBuilder value={page} onChange={setPage} />;
}
createRoot(document.getElementById("root")!).render(<Showcase />);
