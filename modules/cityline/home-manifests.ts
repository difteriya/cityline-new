import type { Control, Manifest } from "@difcms/page-renderer";
const field = (
  key: string,
  label: string,
  kind: Control["kind"] = "text",
  localized = true,
  required = false,
): Control => ({ key, label, kind, localized, required,
  ...(kind === 'url' && /^image\d*$/.test(key) ? {urlPolicy:'image' as const} : {}),
});
const text = (key: string, label: string, required = false) =>
  field(key, label, "text", true, required);
const base = (type: string, label: string, controls: Control[]): Manifest => ({
  type,
  label,
  description: "Cityline ana səhifəsinin orijinal bölməsi",
  supportedVersions: [1],
  rendererRef: type,
  migrations: [],
  controls,
});
export const homeManifests: readonly Manifest[] = [
  base("cityline.slider", "Ana səhifə slayderi", [
    text("title", "Əsas başlıq", true),
    text("eyebrow", "Slaydın üst başlığı"),
    field("body", "Açıqlama", "textarea"),
    {
      key:'slides',label:'Slaydlar',kind:'repeater',localized:false,required:false,minItems:0,maxItems:20,
      itemControls:[
        {key:'image',label:'Şəkil',kind:'url',urlPolicy:'image',localized:false,required:true},
        {key:'alt',label:'Şəkil təsviri',kind:'text',localized:true,required:false},
      ],
    },
    ...[1, 2, 3, 4].flatMap((n) => [
      {...field("image" + n, n + "-ci slayd şəkli", "url", false),hidden:true},
      {...text("alt" + n, n + "-ci slayd alt mətni"),hidden:true},
    ]),
  ]),
  base("cityline.marquee", "Hərəkətli mətn", [text("title", "Mətn", true)]),
  base("cityline.features", "Şəbəkə üstünlükləri", [
    text("title", "Başlıq", true),
    text("eyebrow", "Üst başlıq"),
    field("body", "Açıqlama", "textarea"),
    ...[1, 2, 3].map((n) => text("item" + n, n + "-ci üstünlük")),
    text("priceLabel", "Minimum tarif yazısı"),
    text("linkLabel", "Düymə mətni"),
    field("image", "Şəkil", "url", false),
    text("alt", "Şəkil alt mətni"),
  ]),
  base("cityline.speedtest", "Sürət testi bölməsi", [
    text("title", "Başlıq", true),
    text("eyebrow", "Üst başlıq"),
    field("body", "Açıqlama", "textarea"),
    text("linkLabel", "Düymə mətni"),
    text("testLabel", "Testi açma düyməsi"),
  ]),
  base("cityline.iptv", "IPTV tanıtımı", [
    text("title", "Başlıq", true),
    text("eyebrow", "Üst başlıq"),
    text("subtitle", "Alt başlıq"),
    field("body", "Açıqlama", "textarea"),
    text("item1", "1-ci üstünlük"),
    text("item2", "2-ci üstünlük"),
    text("linkLabel", "Düymə mətni"),
    field("image", "Əsas şəkil", "url", false),
    text("alt", "Şəkil alt mətni"),
  ]),
  base("cityline.flex-payment", "İstifadə etdiyin qədər ödə", [
    text("title", "Başlıq", true),
    text("eyebrow", "Üst başlıq"),
    field("body", "Açıqlama", "textarea"),
    text("subtitle", "Alt başlıq"),
    text("priceLabel", "Qiymət üst yazısı"),
    text("cardTitle", "Kart başlığı"),
    text("linkLabel", "Ətraflı düyməsi"),
    text("allLabel", "Tariflər düyməsi"),
    field("image", "Şəkil", "url", false),
    text("alt", "Şəkil alt mətni"),
  ]),
];
