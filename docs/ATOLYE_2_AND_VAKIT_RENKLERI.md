# Tasarım Atölyesi 2 ve Vakit Renkleri

Sahibin istekleri (04.12.2026):

1. **Ana sayfa sırası:** Günün Seçkisi (ayet ve hadis), altında zikir ve namaz duaları, onun altında kerahet vakitleri, ardından eskisi gibi. Yalnızca sıra değişti.
2. **Galerideki tasarım atölyesi:** Yazı, yazı tipi, renk ve konum ayarlanırken resim gözden kaybolmamalı; düzenleme WhatsApp'ta paylaşırken olduğu gibi resmin yanında yapılmalı.
3. **Vakit renkleri:** Kullanıcı, ana sayfadaki dairede her vaktin rengini ayarlardan istediği gibi seçebilmeli.

## Tasarım Atölyesi 2 (`gallery-editor.tsx`)

- **Görünüm:** Resim koyu bir zeminde ekranın tamamını kaplar ve hiç kaymaz. Atölye, uygulamanın açık ve koyu temasından bağımsız olarak koyudur; fotoğraf düzenleyicileri de böyledir.
- **Araçlar resmin sağında, yuvarlak düğmeler olarak durur:** yazı, yazı tipi, boyut, renk, yer, karartma ve hazır mesajlar. Seçilen aracın seçenekleri resmin hemen altında açılır, böylece her değişiklik anında görülür.
- **Üstte:** Orijinal / 9:16 / 4:5 seçimi.
- **Paylaşılan görsel resmin kendisidir** (sahibin revizesi, 05.12.2026: "resmin kendisini paylaşmak lazım üzerine yazdıklarımız ile beraber"):
  - Fotoğraf, karartması ve yazı. Uygulamanın zemini, bulanık dolgu, çerçeve, koyu bantlar ve yuvarlak köşeler paylaşılmaz.
  - **Orijinal (varsayılan):** Fotoğrafın kendi oranında, 1080 piksel genişlikte; hiçbir yeri kırpılmaz.
  - **9:16 ve 4:5:** Fotoğraf alanı kenardan kenara doldurur.
  - **Eski taslaklar:** "Tamamını göster" ile kaydedilmiş taslaklar Orijinal olarak açılır. Yazı ve diğer seçimler korunur.
  - **Fotoğrafın yerleşimi:** Fotoğrafın tuvaldeki yeri kesin sayılarla verilir (core `galleryCoverRect`). Orijinal'de fotoğraf tuvalin tamamıdır, 9:16 ve 4:5'te ortalanır ve taşan kısım iki yandan eşit kırpılır.
    - Neden: Android, yalnızca `absoluteFill` verilen WebP'yi sol üst köşesinden ve kendi piksel boyutunda çiziyordu. 2,75× yoğunluklu bir telefonda bu, 2,75 kat büyüme demekti; galerideki resim atölyede fazlasıyla büyüyordu (05.12.2026). Galeri kartları aynı sorunu 18.11.2026'da yaşamıştı.
- **Yazma (WhatsApp gibi):**
  - Resim kararır ve yazı son hâliyle (yazı tipi, renk, boyut) yazılır.
  - Renkler sağda, yazı tipleri ve boyutlar klavyenin üstünde durur.
  - Yazıya dokunmak da yazma ekranını açar.
- **Sürükleme:**
  - Yazı, parmakla resmin üzerinde yukarı aşağı taşınır.
  - Yazı, WhatsApp Durum'unun üst ve alt çubuklarının altında kalmaz (%20–80 arası).
  - Üst, orta ve alt noktalara yaklaşınca hafif bir titreşimle oraya oturur.
  - Konum taslaktaki `textY` alanında saklanır; eski taslaklar yine açılır.
- **Dışa aktarma:** Tuval 1080 piksellik gerçek dışa aktarma boyutunda çizilir ve ekranda yalnızca küçültülmüş gösterilir. Dini gün kartları da böyle çalışıyor; bu yüzden paylaşılan PNG her ekranda net çıkar.

## Vakit Renkleri (`prayer-colors.tsx`, Diğer › Görünüm)

- **Önizleme:** Ana sayfadaki gerçek daire. Seçilen vakit tepeye döner; merkezde o vaktin adı ve saati görünür.
- **Hazır temalar:** Okyanus (06.12.2026'dan beri uygulamanın kendi renkleri), Klasik (ilk renkler), Altın Saat, Zümrüt, Pastel. Tek dokunuşla altı vakte birden uygulanır.
- **Palet:** 30 özenle seçilmiş renk.
- **Kendi rengin:** Renk tonu ve koyuluk kaydırıcıları, sabit ve canlı bir doygunlukla.
- **Sıfırlama:** Her vakit için "Varsayılan" düğmesi, ayrıca tümünü sıfırlama.
- **Nereye uygulanır:** Daire, altındaki vakit kartları, 30 günlük takvim ve hava durumundaki vakit işaretleri; değişiklik anında görünür.
- **Okunaklılık:**
  - Uygulamanın kendi renklerinde sahibin kuralı geçerli: koyu yazının okunduğu her kartta koyu yazı, Yatsı dahil. Okyanus'un çok koyu İmsak lacivertinde kendi tonundan açık bir yazı kullanılır.
  - Kullanıcının seçtiği renkte yazı rengi en iyi okunan seçilir. Paletteki 30 rengin hepsi testte en az 4,5:1 kontrast veriyor.
- **Widget'lar:** Kişinin renklerini, kart yazısını ve (06.12.2026'dan beri) daire kartlarını izler. Uygulamanın kendi altı rengi varsayılandır; release kontrolü bunu ana sayfadaki varsayılan renklerle karşılaştırıyor.
- **Daire stili (06.12.2026):** Her vaktin kartı, yazısı, konturu, kenarlığı ve ikonu ile merkezin kalan süresi, kerahet yazısı (renk ve yazı tipi), minaresi, altın halkası ve kerahet halkası da ayrı ayrı boyanabilir. Ayrıntı: `docs/DAIRE_STILI_VE_KERAHET_AYARLARI.md`.
- **Kayıt:** `@camideyiz/prayer-colors/v1`. Yalnızca varsayılandan farklı renkler saklanır.

## Cihazda kontrol

1. Ana sayfada sıra doğru mu: ayet ve hadis → zikir ve dualar → kerahet vakitleri?
2. Atölye:
   - Araçlar resmi kapatmadan çalışıyor mu?
   - Yazı sürüklenince doğru yere oturuyor mu?
   - Yazma ekranında klavye yazı tiplerini örtmüyor mu?
   - Paylaşılan PNG net mi?
3. Vakit renkleri:
   - Daire ve kartlar anında değişiyor mu?
   - Kaydırıcılar akıcı mı?
   - Uygulama kapanıp açılınca renkler korunuyor mu?
