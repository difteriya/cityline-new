import type { Control, Manifest } from "./model.js";
const text = (
  key: string,
  label: string,
  required = true,
  kind: Control["kind"] = "text",
): Control => ({ key, label, required, kind, localized: true });
const prop = (
  key: string,
  label: string,
  defaultValue = "",
  kind: Control["kind"] = "text",
): Control => ({
  key,
  label,
  required: false,
  kind,
  localized: false,
  defaultValue,
});
const widget = (
  type: string,
  label: string,
  description: string,
  controls: Control[],
): Manifest => ({
  type,
  label,
  description,
  supportedVersions: [1],
  rendererRef: "core/" + type,
  migrations: [],
  controls,
});
const card = [text("title", "Başlıq"), text("body", "Mətn", false, "textarea")];
export const widgetManifests: readonly Manifest[] = [
  widget("heading", "Mətn başlığı", "Ayrıca H2 başlığı", [
    text("title", "Başlıq"),
  ]),
  widget("image", "Şəkil", "Şəkil və əlçatan alt mətn", [
    prop("src", "Şəkil ünvanı", "", "url"),
    text("alt", "Alt mətn"),
    text("caption", "Şəkilaltı yazı", false),
  ]),
  widget("video", "Video", "İdarə olunan HTML5 video", [
    prop("src", "Video faylının HTTPS ünvanı", "", "url"),
    text("title", "Video adı"),
  ]),
  widget("button", "Düymə", "Təhlükəsiz keçid düyməsi", [
    text("label", "Düymə mətni"),
    prop("href", "Keçid ünvanı", "/contact", "url"),
  ]),
  widget("divider", "Ayırıcı", "Bölmələr arasında xətt", []),
  widget("spacer", "Boşluq", "Tənzimlənən şaquli məsafə", [
    prop("height", "Hündürlük (px)", "40"),
  ]),
  widget("icon", "İkon", "Unicode simvol və izah", [
    prop("icon", "Simvol", "✦"),
    text("label", "İzah"),
  ]),
  widget("image-box", "Şəkilli kart", "Şəkil, başlıq və mətn", [
    prop("src", "Şəkil ünvanı", "", "url"),
    text("alt", "Alt mətn"),
    ...card,
  ]),
  widget("icon-box", "İkonlu kart", "Simvol, başlıq və mətn", [
    prop("icon", "Simvol", "✦"),
    ...card,
  ]),
  widget("icon-list", "İkonlu siyahı", "Üç bəndli siyahı", [
    text("title", "Başlıq"),
    text("item1", "1-ci bənd"),
    text("item2", "2-ci bənd"),
    text("item3", "3-cü bənd"),
  ]),
  widget("counter", "Sayğac", "Təsdiqlənmiş rəqəm göstəricisi", [
    prop("value", "Rəqəm", "0"),
    text("label", "Göstəricinin adı"),
    text("suffix", "Sonluq", false),
  ]),
  widget("progress", "İrəliləyiş", "Faiz göstəricisi", [
    prop("value", "Faiz (0–100)", "50"),
    text("label", "Göstəricinin adı"),
  ]),
  widget("testimonial", "Rəy", "Müəllifi göstərilən real rəy", [
    text("quote", "Rəy mətni", true, "textarea"),
    text("author", "Müəllif"),
    text("role", "Vəzifə / şirkət", false),
  ]),
  widget("tabs", "Tablar", "Klaviatura ilə dəyişən iki tab", [
    text("tab1", "1-ci tab"),
    text("body1", "1-ci mətn", true, "textarea"),
    text("tab2", "2-ci tab"),
    text("body2", "2-ci mətn", true, "textarea"),
  ]),
  widget("accordion", "Akkordeon", "Açılıb bağlanan iki bölmə", [
    text("title", "Başlıq"),
    text("question1", "1-ci başlıq"),
    text("answer1", "1-ci mətn", true, "textarea"),
    text("question2", "2-ci başlıq"),
    text("answer2", "2-ci mətn", true, "textarea"),
  ]),
  widget(
    "social-icons",
    "Sosial keçidlər",
    "Təsdiqlənmiş sosial profil keçidləri",
    [
      text("label1", "1-ci profil adı"),
      prop("href1", "1-ci keçid", "", "url"),
      text("label2", "2-ci profil adı", false),
      prop("href2", "2-ci keçid", "", "url"),
      text("label3", "3-cü profil adı", false),
      prop("href3", "3-cü keçid", "", "url"),
    ],
  ),
  widget("alert", "Bildiriş", "Diqqətə çatdırılan məlumat", [...card]),
  widget("audio", "Audio", "İdarə olunan audio faylı", [
    prop("src", "Audio faylının HTTPS ünvanı", "", "url"),
    text("title", "Audio adı"),
  ]),
  widget("anchor", "Menyu lövbəri", "Səhifədaxili keçid hədəfi", [
    prop("anchor", "Lövbərin adı", "bolme"),
    text("label", "Bölmənin adı"),
  ]),
  widget("gallery", "Qalereya", "Üç şəkilli uyğunlaşan qalereya", [
    text("title", "Başlıq"),
    ...["1", "2", "3"].flatMap((n) => [
      prop("src" + n, n + "-ci şəkil ünvanı", "", "url"),
      text("alt" + n, n + "-ci alt mətn", false),
    ]),
  ]),
];
