import { homeManifests } from "./home-manifests";
export const citylineManifests = [
  ...[
    ["cityline.tariffs", "Tariflər"],
    ["cityline.services", "Xidmətlər"],
    ["cityline.campaigns", "Kampaniyalar"],
    ["cityline.posts", "Yazılar"],
    ["cityline.technical", "Texniki işlər"],
    ["cityline.contact", "Əlaqə"],
  ].map(([type, label]) => ({
    type,
    label,
    description: `Cityline ${label}`,
    supportedVersions: [1],
    rendererRef: type,
    migrations: [] as string[],
    controls: [
      {
        key: "title",
        label: "Başlıq",
        kind: "text" as const,
        required: true,
        localized: true,
      },
      ...(type === "cityline.services"
        ? [1, 2, 3, 4, 5].map((n) => ({
            key: "summary" + n,
            label: n + "-ci xidmətin qısa mətni",
            kind: "textarea" as const,
            required: false,
            localized: true,
          }))
        : []),
    ],
  })),
  ...homeManifests,
];
