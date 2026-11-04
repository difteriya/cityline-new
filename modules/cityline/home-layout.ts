import type { BuilderSection } from "./cms-seed";
import type {Json} from '@difcms/page-renderer';
import {upgradeLegacySlider} from './slider';
type Factory = (
  key: string,
  type: string,
  az: Record<string, string>,
  props?: Record<string, Json>,
) => BuilderSection;
/** Verified visible Cityline home content. Original theme demo reviews/coverage stay excluded. */
export function originalHomeSections(make: Factory): BuilderSection[] {
  return [
    make(
      "home:slider",
      "cityline.slider",
      {
        title: "Sürətli, sərfəli və etibarlı internet xidməti",
        eyebrow: "CITYLINE-a XOŞ GƏLMİSİNİZ",
        body: "Ehtiyac olandan daha artığına sahib ol.",
        alt1: "Cityline fiber-optik internet",
        alt2: "Dost Xətti — paylaşmaq sizdən, bonus bizdən",
        alt3: "Cityline kampaniyası",
        alt4: "Cityline internet təklifi",
      },
      {
        image1: "/original/slide-1.jpeg",
        image2: "/original/slide-2.jpeg",
        image3: "/original/slide-3.jpeg",
        image4: "/original/slide-4.jpeg",
      },
    ),
    make("home:tariffs", "cityline.tariffs", {
      title: "Evin üçün rahat tarifi seç",
    }),
    make("home:services", "cityline.services", {
      title: "İnternet provayderdən daha artıq",
      summary1:
        "Sürətli və limitsiz internet bağlantısı ilə ev və ofis üçün yüksək keyfiyyətli aylıq internet xidmətləri. Fiber-optik texnologiya və 24/7 texniki dəstək.",
      summary2:
        "250+ HD və Full HD kanal, geri sarma və pauzalama funksiyaları ilə interaktiv IPTV təcrübəsi. Ailə üçün zəngin və təhlükəsiz məzmun seçimi.",
      summary3:
        "Yerli və xarici kanalları yüksək görüntü və səs keyfiyyəti ilə izləyin. Analoqdan fərqli olaraq sabit və parlaq yayım təcrübəsi yaşayın.",
      summary4:
        "İnternet üzərindən sabit və sərfəli səsli əlaqə. VoIP texnologiyası, zəng yönləndirmə və IVR dəstəyi ilə fərdi və korporativ həllər.",
      summary5:
        "SSD əsaslı sürətli və etibarlı veb hosting həlləri. Şəxsi bloqlardan biznes saytlarına qədər fərqli paketlər və 7/24 texniki dəstək.",
    }),
    make("home:marquee", "cityline.marquee", {
      title: "Sürətli internet evinizdə",
    }),
    make(
      "home:features",
      "cityline.features",
      {
        eyebrow: "Xüsusiyyətlərimiz",
        title: "Bölgədə ən yüksək internet sürətini təqdim edirik",
        body: "Şəbəkədəki bütün cihazlara eyni dərəcədə yüksək sürət təqdim edirik",
        item1: "Bir şəbəkədə çoxlu cihaz",
        item2: "Gigabitlik xətlərimizlə yüksək sürət",
        item3: "Evinizin hər bir yerində internet sahəsi",
        priceLabel: "Minimal tarif",
        linkLabel: "Digər internet tariflərimiz",
        alt: "Cityline şəbəkəsi ilə sürətli internet",
      },
      { image: "/original/features.webp" },
    ),
    make("home:speedtest", "cityline.speedtest", {
      eyebrow: "İnternet sürətiniz sizə bəs etmir?",
      title: "Cityline ilə {speed} mbps-ə qədər sürət əldə edin",
      body: "Cityline-in yüksək sürətli internet xidməti ilə gündəlik onlayn fəaliyyətlərinizi daha sürətli, fasiləsiz və rahat şəkildə həyata keçirin. Film izləmək, oyun oynamaq, böyük fayllar yükləmək və eyni anda bir neçə cihazı internetə qoşmaq artıq problem deyil. Fiber-optik infrastruktura əsaslanan bu xidmət, sizə yüksək sürət təklif edir — bu isə stabil əlaqə, yüksək performans və minimal gecikmə deməkdir. Cityline ilə sürətli internetin verdiyi rahatlığı hiss edin — işdə, evdə, hər yerdə.",
      linkLabel: "Tariflər",
      testLabel: "İnternet sürətini yoxla",
    }),
    make(
      "home:iptv",
      "cityline.iptv",
      {
        eyebrow: "Bizimlə rahat izləyin",
        title: "Maraqlı filmlər və seriallar bir yerdə - IPTV",
        subtitle:
          "Sevdiyiniz aksiyon, dram və komediya janrlarında ən yeni məzmunlar burada",
        body: "Hər həftə eksklüziv idman kanallarına baxın. Ən yüksək reytinqli TV müştəri xidməti əldə edin. Sevimli xidmətlərinizi birləşdirin.",
        item1: "300 dən artıq qlobal kanallar",
        item2: "Hər növ film və şou verilişlərini bizimlə izləyin",
        linkLabel: "IPTV tarifləri",
        alt: "Cityline IPTV ilə filmlər və seriallar",
      },
      { image: "/original/iptv.webp" },
    ),
    make(
      "home:payment",
      "cityline.flex-payment",
      {
        eyebrow: "Yalnız bizdə",
        title: "İnternetinizin kəsilməməsi üçün istifadə etdiyin qədər ödə",
        body: "Tarifinizdən asılı olaraq hətta 1 manat ödəyərək internetdən istifadə edə bilərsiniz.",
        subtitle: "Cityline-a qoşulun və internetin keyfiyyətindən həzz alın.",
        priceLabel: "Sadəcə",
        cardTitle: "İstifadə etdiyin qədər ödə",
        linkLabel: "Ətraflı",
        allLabel: "Bütün tariflərimiz",
        alt: "Cityline internet və əyləncə",
      },
      { image: "/brand/enjoy.webp" },
    ),
    make("home:technical", "cityline.technical", {
      title: "Planlı Texniki İşlər",
    }),
  ].map(section=>section.type==='cityline.slider'?upgradeLegacySlider(section) as BuilderSection:section);
}
