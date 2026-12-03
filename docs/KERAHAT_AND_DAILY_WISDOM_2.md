# Kerahet 2.0 + Günün Ayeti ve Hadisi 2.0 — Mimari ve kalite

## 1. Kerahet 2.0: konuma göre yaklaşık zamanlar
Kaynak: Diyanet Din İşleri Yüksek Kurulu, "Mekruh vakitler hangileridir?"
https://kurul.diyanet.gov.tr/tr/fetva/mekruh-vakitler-hangileridir-hangi-vakitlerde-kaza-ve-hangi-vakitlerde-nafile-namaz-kilinmaz/0193c42d-52b7-7186-d5b4-f1d3c950ad73

Diyanet'in *mutedil bölgeler için yaklaşık* açıklamalarından üç aralık türetilir:
- Güneş doğuşu → +45 dakika (yayın açıklaması 40–50 dakika)
- Öğle vaktinden önceki 10 dakika (yaklaşık)
- Akşam namazından önceki 45 dakika (yayın açıklaması 40–50 dakika)

Bunlar **resmî yayımlanmış dakika aralıkları değildir**; namaz vakti sağlayıcısı
sadece altı namaz saatini döndürür. Zaman aralıkları yerel olarak seçilen ilçenin
gerçek **Güneş, Öğle ve Akşam** saatlerine göre yeniden hesaplanır; İstanbul
değerleri başka bir ilçe için sabitlenmez. Namaz saatlerini değiştirmez.

### Görünüm ve ayarlar
- Altın/kehribar üç kerahet bandı doğrudan dönen PrayerWheel üzerinde görünür;
  aktif aralık daha belirgin vurgulanır.
- Ana ekranda üç adet başlangıç–bitiş saatini, mevcut/yaklaşan aralığı gösteren
  açıklanabilir panel vardır; dokunulduğunda ilmihal ve kaynak açıklaması açılır.
- Ayarlar **Otomatik**, **Kişisel görsel aralıklar** ve **Gizle** olarak ayrılır.
- Otomatik değerler: 45/10/45 dk.
- Manuel sınırlamalar: güneş sonrası 40–50, öğle öncesi 5–15,
  akşam öncesi 40–50 dakika. Bunlar **kişisel görsel tercih** olarak etiketlenir.
  İl/ilçe değişince konuma bağlı saatler yeniden hesaplanır;
  kullanıcı tercihleri cihazda saklanır.
- Değişiklik yalnızca görsel işaretlemeyi etkiler, Diyanet/İdamedya takvim saatleri
  ve herhangi bir dinî hüküm etkilenmez.
- Namaz saatleri eski, demo veya yanlış tarihteyse canlı kerahet uyarısı verilmez.
- İmsak sonrası, ikindi namazından sonrası vb. **sadece nafile** namazlara ilişkin
  kısıtlamalar üç kırmızı bandın içine karıştırılmaz; açıklama panelinde ayrı anlatılır.
  Bunlar namazın kılınıp kılınmadığı bilinmeden kesin süreyle belirlenemez.
- Yüksek enlem/gerçek solar altitude konularında *dakikası kesin* iddiası yoktur.
  Diyanet'in mezhepler arası istisnaları, özellikle o günün ikindi farzı açıkça belirtilir.

### Kod
- \`packages/core/src/kerahat.ts\`: saf, testli aralık hesabı ve ayar doğrulaması.
- \`apps/mobile/src/features/prayer/useKerahatSettings.ts\`: yerel AsyncStorage
  (anahtar \`@camideyiz/kerahat-preferences/v2\`).
- \`apps/mobile/src/features/prayer/KerahatPanel.tsx\`: kaynaklı UI, ayarlar, erişilebilir kontroller.
- Mevcut \`indicativeKerahatWindows\` hesabı yeniden kullanılır.
- Herhangi bir ilave sunucu, ödeme, API anahtarı veya Supabase tablo migration'ı yoktur.

## 2. Günün Ayeti / Günün Hadisi 3.0: her gün Diyanet'ten (03.12.2026)
Ürün sahibinin isteğiyle yerel 30 günlük seçki kaldırıldı. Ayet ve hadis her
gün diyanet.gov.tr'nin ana sayfasındaki "Günlük Manevi Rehber"den gelir.

- **Kaynak:** `https://www.diyanet.gov.tr/proxy/home/daily-content?lang=tr-TR`
  (ana sayfanın kendi yüklediği JSON; giriş/anahtar yok). `items` içinde
  `contentTypeCode` "ayet", "hadis", "dua"; her birinde `title` (metin),
  `source` (ör. "(Tahrim, 66/6)") ve çoğu zaman boş `sourceUrl`; ayrıca
  `dayOfYear` (3 Aralık 2026 = 337). Bu, Diyanet'in yayımlanmış bir API'si
  değil, sitesinin iç adresidir: değişirse uygulama son kaydettiğini gösterir.
  Resmî alternatif Awqat Salah API'sinin `/api/DailyContent` ucudur (Diyanet'ten
  kullanıcı adı/şifre gerekir, uygulamaya gömülemez; ancak kendi sunucumuz olursa).
- **Okuma:** `packages/core/src/dailyWisdom.ts` → `parseDiyanetDailyContent`
  (doğrulama, metin temizliği, kararlı kimlik) ve `dailyWisdom.test.ts`
  (3 Aralık 2026'nın gerçek yanıtıyla).
- **Kaynak bağlantısı:** Diyanet bir `sourceUrl` gönderirse (yalnızca https ve
  diyanet.gov.tr) o kullanılır. Yoksa ayet için Kur'an portalında ayetin meal
  sayfası (`https://kuran.diyanet.gov.tr/kuran?sure=66&ayet=6&mode=kuran-meal`;
  portalın eski bağlantıları yönlendirdiği adres), hadis için Diyanet'in
  "Hadislerle İslâm" sitesi (Diyanet günlük hadis için sayfa yayımlamıyor).
  Detay sayfasının en altında "Kur'an-ı Kerim'de oku" / "Hadislerle İslâm'da oku".
- **Uygulama:** `useDailyWisdom` günde bir kez (İstanbul tarihi) sorar ve
  saklar (`@camideyiz/daily-wisdom/v1`): kartlar anında açılır, internetsiz
  çalışır; bugününki gelene kadar son gün gösterilir. Gece yarısından hemen sonra
  Diyanet hâlâ dünkünü veriyorsa (`dayOfYear` tutmazsa) gösterilir ama bugününki
  sayılmaz; uygulama öne geldiğinde yeniden sorulur. Hiç kayıt yoksa ve internet
  yoksa kart "tekrar dene" olur.
- **Favoriler:** tam içerikle saklanır (`@camideyiz/wisdom-favorites/v4`),
  internetsiz açılır; eski katalog kimlikleri (v3) silinir.
- **Yayın öncesi:** Diyanet içeriğinin uygulamada gösterimi ve sitenin iç
  adresinin kullanımı için Diyanet'ten izin/teyit alınmalı.

## Testler ve güvenlik
- \`kerahat.test.ts\`: 3 aralık ve gerçek İstanbul takvim saati, ilçe kaydırma, manuel
  aralık sınırları, yanlış tarihte gösterim yasağı, kesin boundary saniyeleri.
- \`dailyWisdom.test.ts\`: Diyanet yanıtının okunması, kaynak bağlantıları (yalnızca
  https diyanet.gov.tr), metin temizliği, bozuk yanıtların reddi, gün kontrolü.
- Native e2e, gerçek cihaz ve dinî uzman onayı **otomatik testlerle kanıtlanamaz**.
- Resmî Diyanet Awqat Salah sunucusu hâlen ayrı; seçilmiş İdamedya üçüncü taraf takvimi devam eder.
- **Değişiklikler feature branch üzerindedir; main merge/deploy/migration yok.**
