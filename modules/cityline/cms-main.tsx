import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider, createBrowserRouter } from "react-router-dom";
import { App } from "@difcms/cms-admin";
import { createCitylineExtensions, type PreviewEntry } from "./cms-preview";
import type { Tariff, TechnicalWork } from "./content";
import "@difcms/cms-admin/style.css";
import './original.css';
import {readPreviewEntries} from './published-preview';
function CitylineCms() {
  const [data, setData] = useState<{
    tariffs: Tariff[];
    technicalWorks: TechnicalWork[];
    entries: PreviewEntry[];
  }>({ tariffs: [], technicalWorks: [], entries: [] });
  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const all = await readPreviewEntries();
        if (active)
          setData({
            entries: all,
            tariffs: all.filter(e=>e.typeKey==='cityline.tariff').map(
              (t) =>
                ({
                  ...t.payload,
                  id: t.id,
                  name: t.title.az,
                  revision: t.revisionId,
                }) as unknown as Tariff,
            ),
            technicalWorks: all.filter(e=>e.typeKey==='cityline.technical-work').map(
              (w) =>
                ({
                  ...w.payload,
                  id: w.id,
                  title: w.title.az,
                }) as unknown as TechnicalWork,
            ),
          });
      } catch {
        if (active) setData({ tariffs: [], technicalWorks: [], entries: [] });
      }
    }
    void refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("difcms:published", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("difcms:published", refresh);
    };
  }, []);
  return <App builderExtensions={createCitylineExtensions(data)} />;
}
const router = createBrowserRouter([{ path: "*", element: <CitylineCms /> }]);
createRoot(document.getElementById("root")!).render(
  <RouterProvider router={router} />,
);
