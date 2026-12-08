# Notlar-2 (08.12.2026)

Sahibin 13 maddelik notu ve her maddenin uygulamadaki karşılığı. Kullanıcının bu nota verdiği kararlar:

- Sade'de kartlar tek sırada durur ve halkaya eşit uzaklıktadır.
- Sesli bildirimde tam ezan seçeneği kalır.
- Kur'an metni ve meali Tanzil'den alınır (Diyanet İşleri meali).
- Birkaç yeni 1×1 widget eklenir.

## 1. Görünüm: Açık ve Koyu

"Telefona göre" kaldırıldı. Diğer › Görünüm'de yalnızca **Açık** ve **Koyu** var.

- **Seçim yapmamış olanlar:** İlk açılışta ya da eskiden "Telefona göre" seçmiş olanlarda, uygulama telefonun o an gösterdiği görünümü kişinin kendi seçimi olarak kaydeder. Bu sayede güncellemeyle hiçbir şey değişmez, sonradan da kendiliğinden değişmez.
- **Widget'lar:** Uygulamanın seçili görünümünü izler.

## 2. Çember Ayarları

"Vakit Renkleri"nin adı **Çember Ayarları** oldu. Ekranda artık şekil, renkler, kartlar ve yazılar seçiliyor.

## 3. Merkez: Konum

Merkezde boyanabilen parçalara **Konum** eklendi. Kalan sürenin altındaki ilçe satırı kendi rengini ve yazı tipini alır.

- **Klasik:** Satırın kendi sade serif yazısıdır.
- **Otomatik:** Temanın soluk yazı rengidir.

## 4. Çember: Halka / Çember, Daire / Elips

Çember Ayarları'nda önizlemenin üstünde iki satır var:

- **Görünüm:** Halka (renkli bantlı) veya Çember (sade).
- **Şekil:** Daire veya Elips.

Her seçeneğin içinde, öbür satırdaki seçimle birlikte çemberin nasıl görüneceğini gösteren küçük bir resim var. Böylece dört çember ortaya çıkıyor:

| | Daire | Elips |
|---|---|---|
| **Halka** | Bilinen dönen çember | Yeni: bant ovalin üzerinde |
| **Çember** | Sade | Elips |

Ana sayfadaki düğmede dört minik simge alt alta durur, gösterilen altın renkle yanar. Her dokunuş sıradakine geçer: Halka · Daire → Çember · Daire → Çember · Elips → Halka · Elips.

### Çember'de kartlar halkaya eşit uzaklıkta

- **Uzaklık:** Her kart, hangi açıda olursa olsun, altın halkanın dış kenarından **tam 11 birim** uzakta durur. Bu, kartın halkaya en yakın noktasına kadar ölçülür. Halka kartın altında kıvrıldığı için mesafe, halkanın o noktadaki eğrilik çemberine göre kesin olarak (kapalı formülle) hesaplanır. Daire'de sapma sıfır, Elips'te 0,005 birimin altındadır.
- **Boyut:** Kartlar büyüdü: 33 yerine **37** birim, tam dairede 31,8. Daire ve Elips'te aynı boyuttadır.
- **Yakın vakitler:** İki kart birbirine 4 birimden fazla yaklaşırsa ikisi de çember boyunca yarı yarıya açılır; çizgileri yine kendi vaktinin noktasından çıkar.
- **Test:** Yılın en dar günleri (İstanbul, Kars, Edirne, Van; kış ve yaz) her yarım derecede test edilir. Kartlar birbirine hiç değmez, tuvalden taşmaz, kendi vaktinden 16 birimden fazla uzaklaşmaz ve sıçramaz.
- **Hareket:** Sade daire artık Elips gibi durur: daire dönmez, kartlar ve çizgiler günle birlikte kayar.

### Çember'de kerahet: yalnızca iç iz

Altın halkanın dışındaki iz kaldırıldı. Kerahet halkası açıkken yalnızca halkanın hemen içindeki iz görünür; kerahet sürerken ya da yaklaşırken bu iz hafifçe parlar. Altın halka da uyarı rengini alır.

### Elips: yazılar ve kartlar dairedeki boyutta

- **Yazılar:** "İmsağa kalan", kalan süre, kerahet satırı ve konum dairedeki boyutlarıyla durur.
- **Kartlar:** Sade'deki boyuttadır (37 birim).
- **Minare:** Yazılar sığsın diye kısaldı (360 genişlikte yaklaşık 32 birim).
- **Oval:** 117 × 82 (önceden 126 × 76).
- **Ortanın yeri:** Kalan sürenin üstü merkez çizgisinin 13 birim üstündedir. Böylece konum satırının ovalin içindeki genişliği dairedekine eşit kalır (131 ve 133 birim).

### Halka · Elips (yeni)

Tam dairenin bandı ovalin üzerinde. Oval dönmez; vakit dilimleri, ayraçlar, ikonlar, kartlar, saat çizgileri ve kerahet izleri günle birlikte kayar. Tam dairenin her parçası burada da var:

- sıradaki vaktin parıltısı;
- seçili vaktin geniş bandı ve krem kenarı;
- bandın dış kenarındaki kerahet uyarı izi ve halkanın içindeki aralık izi;
- uyarıda renk değiştiren dış halkalar.

Ek olarak:

- **Kartlar:** Tam dairenin kartlarıdır (aynı boyut ve renkler). Bandın üzerinde, tam dairedeki yarıçapta dururlar. Dar günlerde birbirine değmesinler diye bant boyunca açılırlar.
- **İkonlar:** Ovalin uçlarında çok kısa bir vaktin ikonu kartlara yer kalmazsa yumuşakça kaybolur.
- **Ortası:** Yazılar dairedeki boyuttadır, minare kısalır.

Halka'nın iki şekli kartlarını ortak kullanır, Çember'in iki şekli de kendi kartlarını. Widget'lar tam daireyi çizmeye devam eder.

Geometri core'da (`DialRing`, `dialRingBadges`, `dialBandOvalRing`), testleri `prayerWheelPresentation.test.ts` içinde.

## 5. Ayete git: uygulamanın kendi Kur'an'ı

Günün Seçkisi'ndeki ayette **Kur’an-ı Kerim’de oku** artık Diyanet'in sitesini açmıyor. Ayet, uygulamaya yüklü Kur'an'da açılıyor: Arapçası ve altında Diyanet İşleri meali birlikte. Hadis bağlantısı eskisi gibi Hadislerle İslâm'a gider.

- **Metin:** Tanzil Projesi'nin "Simple Plain" metni, durak işaretleri, secde ve hizb işaretleriyle. Tesbihattaki Âyetü'l-Kürsî ile harfi harfine aynıdır.
- **Meal:** Tanzil'deki Diyanet İşleri meali (tr.diyanet).
- **İnternet:** Gerekmez. 114 surenin her biri kendi dosyasında durur ve yalnızca açıldığında yüklenir.
- **Açılış:** Ayetin suresi açılır, ayete kaydırılır ve ayet altın çerçeveyle işaretlenir. "Bakara, 2/45-46" gibi aralıkta iki ayet de işaretlenir.
- **Besmele:** Fâtiha ve Tevbe dışında her surenin başında, mushaftaki gibi bir kez gösterilir.
- **Ortak meal:** Diyanet meali bazı ayetleri tek cümlede çevirir ve aynı metni her birinin altına yazar (Nâs 1-6 gibi). Okuyucu o meali bir kez, ayet aralığıyla (1–6.) bütün Arapçanın altında gösterir.
- **Sure listesi:** Sağ üstteki düğmeyle açılır. Ada ya da numaraya göre aranır; "fatiha", "Fâtiha", "36" hepsi bulur. "2:255" yazınca doğrudan o ayete gidilir.
- **Paylaşma:** Her ayet kartı, Arapçası, meali ve künyesiyle paylaşılabilir.
- **Gezinme:** Sayfanın sonunda önceki ve sonraki sure düğmeleri vardır.
- **Kaynak:** Ayarlar › Uygulama hakkında'da Tanzil'in adı ve bağlantısıyla belirtilir; bu, Tanzil'in kullanım şartıdır.

Metin hiçbir şekilde değiştirilmez. `scripts/build-quran-data.mjs` Tanzil'in dosyalarından üretir. `scripts/verify-quran-data.mjs` (APK derlemesinin bir kapısı) her derlemede şunları denetler:

- metnin ve mealin özetini yeniden hesaplar;
- 6236 ayet sayısını;
- Tanzil notunun her dosyada bulunduğunu;
- besmeleyi;
- Âyetü'l-Kürsî'yi.

Yayından önce meal kullanımı için Diyanet İşleri Başkanlığı'ndan teyit alınması önerilir.

## 6. Zikirler

Zikir ekranında **Tesbihat** ve **Zikirmatik** sekmelerinin arasına **Zikirler** sekmesi eklendi. Sekme, sahihhadisler.com'daki "Namazdan Sonra Yapılacak Dualar" sayfasının 21 maddesini aynı sırayla, sayılarıyla ve vakitleriyle gösterir. Maddeler üç bölümde toplanır:

- **Her namazdan sonra:** tekbir, istiğfar, selam duası, Lâ Mâni‘a, Lâ Havle, Allâhümme E‘innî, 33'er tesbih, tahmid ve tekbir, tevhid ve Âyetü'l-Kürsî.
- **Sabah ve akşam namazlarından sonra:** İhlâs, Felak ve Nâs (üçer kere) ile E‘ûzü bi-Kelimâtillâh.
- **Dileyenler için:** İlmen Nâfi‘a, yüz istiğfar, yüz ya da on tevhid, Sübhânallâhi ve Bihamdihî, Adede Halkıhî, Seyyidü'l-İstiğfâr, Yâ Hayyu Yâ Kayyûm, Bike Asbahnâ, Bike Emseynâ ve Allâhümme Âfinî.

Her kartta Arapça metin, okunuş, anlam, kaç kere okunacağı ve gerekiyorsa hangi namazdan sonra okunacağı yer alır. Sure kartlarında **Kur’an-ı Kerim’de aç** düğmesi vardır.

Kaynak sayfa Arapçayı verir; anlamı yalnızca Seyyidü'l-İstiğfâr'da vardır. Notta da belirtildiği gibi okunuş ve anlamlar tamamlandı:

- **Tesbihatta zaten olan metinler:** İstiğfar, selam duası, 33'ler, tevhid ve Âyetü'l-Kürsî, uygulamanın Diyanet'le doğrulanmış metinleridir. Böylece aynı metin her yerde aynı okunur.
- **Sureler:** İhlâs, Felak ve Nâs, uygulamadaki Kur'an'ın Tanzil metni ve Diyanet mealidir. Gate bunları harfi harfine denetler.
- **Sayfadaki yazım hataları düzeltildi:**
  - "لاَ إِلَهِ" yerine "لَا إِلَهَ";
  - elif üzerindeki fetha;
  - "الْمَصِيرَ" yerine "الْمَصِيرُ";
  - son duada iki kez yazılan sığınma cümlesi bir kez yazıldı (hadisteki gibi).

## 7. Ana sayfa: Ezanı Dinle ve Dualar

### Ezanı Dinle

Günün Seçkisi'nin ikinci sırasında, Zikir'in yanında artık **Ezanı Dinle** var; Namaz Duaları kartının yerini aldı. Hadis kâğıdı üzerinde duran kompakt bir oynatıcıdır:

- oynat/duraklat;
- kayıtta ilerleme çubuğu;
- 10 saniye geri ve ileri;
- süre.

Önceden sayfanın altında duran "Ezan ve Dua" bölümü kaldırıldı. Böylece ezan tek yerde kalır. Ezan duaları da Dualar menüsünde toplandı.

### Dualar menüsü

Ezanı Dinle'nin hemen altında, Kerahet Vakitleri'nin üstünde, kerahet panelindeki gibi üçlü bir menü var:

- **Ezan Duaları (3):** resulullah.org'daki "Ezan Duyulduğunda Okunacak Dualar" sayfasının 3., 4. ve 5. hadisleri:
  - vesîle duası (Câbir, Buhârî, Ezân 8);
  - şehadet duası (Sa‘d b. Ebî Vakkâs, Müslim, Salât 13);
  - akşam ezanı duası (Ümmü Seleme, Ebû Dâvûd 530).

  Her biri hadisi ve kaynağıyla birlikte verilir. Sayfadaki yazım hataları düzeltildi.
- **Namaz Duaları (8):** Namazda okunan, Diyanet'in yayımladığı dualar (eskiden ayrı bir ekrandı).
- **Kur’an’daki Dualar (40):** Kur'an-ı Kerim'deki dualar:
  - **Arapça:** Uygulamadaki Kur'an'dan alınır. Dua ayetin bir bölümüyse ("Onlardan bazıları da: Rabbimiz! ..." gibi) metin kelime sınırında kesilir, böylece hiçbir harf değişmez.
  - **Meal:** Ayetlerin Diyanet meali.
  - **Kur’an-ı Kerim’de aç:** Ayet okuyucuda açılır ve işaretlenir.

Dualar ikonu, Hristiyanlıktaki birleşik "amin" elleri değil, duada açılan iki avuçtur. Avuçlar yukarı, başparmaklar dışa dönüktür. İkon uygulamaya özel çizildi. Uygulamadaki tüm "hands-pray" ikonları kaldırıldı.

Ekran: `/dualar?tab=ezan|namaz|kuran`. Üstte üç sekme, altta duaların şeridi yer alır. Her duada şunlar bulunur:

- Arapça (lacivert/yeşil kâğıtta);
- okunuş;
- anlam ya da meal;
- hadis ve kaynak ya da açıklama;
- paylaşma;
- önceki ve sonraki dua.

Kur'an duaları `scripts/verify-quran-data.mjs` ile denetlenir. Her dua kendi suresinde bulunur, kendi ilk kelimesiyle başlar ve ayetin bir parçasıdır.

## 8. Dini Günler ve Geceler

### Gün kartları

Her kart yukarıdan aşağıya şöyle okunur:

1. günün adı (ör. Regaip Kandili);
2. hicri tarihi (ör. 1 Receb 1448);
3. miladi tarihi (ör. 10 Aralık 2026);
4. haftanın günü.

Kartın üstündeki büyük gün numarası kaldırıldı. Açılan ayrıntı panelinde de hicri tarih miladi tarihten önce gelir.

### Üç Aylar sekmesi

Yaklaşan, 2026 ve 2027 sekmelerinin ardından dördüncü sekme **Üç Aylar**dır. Bu sekmede, herkesin paylaşabileceği hazır şablon, paylaşılacağı gibi görünür. Şablon yalnızca üç ayların günlerini gösterir:

- Üç Ayların Başlangıcı;
- Regaip, Miraç ve Berat kandilleri;
- Ramazan Başlangıcı;
- Kadir Gecesi;
- Ramazan Bayramı Arefesi;
- Ramazan Bayramı (üç gün tek satırda, ör. "1–3 Şevval 1448 · 9–11 Mart 2027").

Her satırda önce hicri tarih, altında miladi tarih, yanında günün adı yer alır.

Şablon, dini gün kartlarının altın mihrabı ve camideyiz.biz işaretiyle çizilir. "Paylaşım kartı hazırla" düğmesi her gün kartında kullanılan paylaşım ekranını açar (`/religious-day-share?set=uc-aylar`). Orada şunlar seçilebilir:

- Durum (9:16) ya da Gönderi (4:5);
- Gece ya da Gündüz;
- Kaydet ya da Paylaş.

Dışa aktarma 1080 px'tir ve logo yüklenmeden görsel alınmaz.

Günler yalnızca Diyanet'in yayımladığı satırlardan alınır, hiçbir tarih hesaplanmaz (`packages/core/src/threeMonths.ts`). Bir mevsim ancak bütün günleri yayımlanmışsa gösterilir:

- Şu an gösterilen: 1448 mevsimi (10 Aralık 2026 – 11 Mart 2027).
- 1447 mevsiminin Aralık 2025 günleri listede yok.
- 1449 mevsiminin 2028 günleri henüz yayımlanmadı. Diyanet yayımlayınca `religiousDays.ts`'e eklenmeleri yeter.

Denetim `scripts/verify-religious-days-share.mjs` içindedir:

- kart sırası;
- dördüncü sekme;
- şablonun hicri-önce düzeni;
- her yazının mihrap içinde ve WhatsApp Durum çerçevesinin dışında kalması.

## 9. Ayarlar sekmesi

Alt menüde "Diğer" yerine **Ayarlar** yazıyor; simgesi de dişli çark oldu.

## 10. Bildirimler ve Widgetlar ayrı başlıklar

Ayarlar'da "Widget ve Bildirimler" ikiye ayrıldı:

- **Bildirimler** → `/companion`: vakit, ezan ve ayet bildirimleri, duyurular.
- **Widgetlar** → `/widgets`: önizleme, ekleme adımları ve bütün widget'lar (bkz. §12).

Widgetlar başlığı Bildirimler'in hemen altındadır. Widget önizlemesi ve widget sağlık paneli bildirim ekranından Widgetlar ekranına taşındı.

## 11. Bildirimler

### Namaz Vakti Hatırlatmaları

Başlığın altında "Vakit girdiğinde ya da öncesindeki hatırlatmalar" yazar.

**Bildirim nasıl gelsin?** İki seçenek var: **Sesli** ve **Sessiz**. Sesli seçildiğinde ses türleri açılır:

- **Hayye ale's-salâh:** Uygulamanın kendi ezan kaydından kesilen yaklaşık 15 saniyelik "حي على الصلاة" bölümü.
  - Yalnızca beş vakitten biri girdiğinde çalar: İmsak, Öğle, İkindi, Akşam ve Yatsı.
  - Erken hatırlatmalarda ve Güneş'te çalmaz; bunlarda telefonun bildirim sesi çalar. Vakit girmeden namaza ya da iftara çağırmamak için kural ezanınkiyle aynıdır (`alertSoundFor`).
  - "Dinle" düğmesi uygulamada aynı bölümü çalar.
- **Salavat:** Kayıt gelene kadar gizlidir (`SALAVAT_AVAILABLE=false`). Kayıtlı bir salavat seçimi telefonun sesine döner.
- **Telefonun bildirim sesi.**
- **Ezan:** Tam ezan seçeneği yerinde kalır.

**Her vakitte:**

- Satırda yalnızca vaktin adı ve anahtarı vardır.
- **Vakit girdiğinde hatırlat** satırı aynı kaldı. Ezan seçiliyse "Vakit girdiğinde ezan okunsun" yazar; Güneş'te "Güneş doğduğunda hatırlat" yazar.
- **Öncesinde hatırlatma:** 0 ile 60 dakika arasında kaydırarak, dakika dakika seçilir. 0 "Yok" demektir. Parmak kalkınca kaydedilir, kaydırırken her dakikada yeniden planlanmaz. TalkBack beşer dakika ilerletir.
- **Güneş** de öteki vakitler gibi hatırlatılır, örneğin "Güneşin doğmasına 10 dakika · Sabah namazı için son vakit". Ezan ya da Hayye ale's-salâh çalmaz.

**Kaldırılanlar:**

- "Beş vakitte bildir";
- izin, planlanan uyarı, konum ve "Sıradaki" bilgi kutucukları;
- "Vakit uyarısı" alt başlığı;
- "Vakitleri eşitle" ve "Test bildirimi" düğmeleri.

Ezan kurulamazsa ezan panelinde "Ezanı yeniden kur" satırı çıkar.

### Ayet-i Kerime

Ayet-i Kerime ayrı bir bölümdür ve tek anahtarla açılıp kapanır.

- **Açılınca:** Hiçbir vakit seçili değilse beş vakit "önce 10 dakika" ile açılır.
- **Seçimler:** Altı vaktin her birinde **Önce** ve **Sonra** ayrı ayrı işaretlenir. Her birinin dakikası 1 ile 60 arasında kaydırarak seçilir.
- **Bildirim:** Başlığı "Ayet-i Kerime"dir. Gövdesinde ayetin Diyanet meali ve yeri yazar, örneğin "(Bakara, 2/45-46)". Dokununca ayet, uygulamanın Kur'an'ında Arapçasıyla açılır.
- **Ayet havuzu:** Ayet her hatırlatmanın kendi anahtarından seçilir; yeniden planlamada değişmez. Havuz, tek başına anlaşılan 149 ayet ya da ayet grubundan oluşur (`packages/core/src/quranReminderVerses.ts`).
- **Ayetlerin denetimi** (`scripts/verify-quran-data.mjs`):
  - her aralık gerçektir;
  - bir meali ortasından bölmez;
  - 300 karakteri aşmaz;
  - cümle sonuyla biter;
  - bir kez geçer.
- **Teslim:** Ayetler nazik hatırlatmadır, alarm saati simgesi göstermez (`delivery:'bestEffort'`). Android'de kendi kanalları vardır (`ayet-i-kerime-v1`). Arka plan yenilemesi, namaz bildirimleri kapalıyken ayetler açıksa da çalışır.

### Cami Buluşmaları, Duyurular, Programlar

Bu bölüm her zaman görünür. Alt yazısı "Camideyiz Biz’in yazdığı mesajlar"dır. Sunucu hazır olana kadar durum "Yakında" olarak görünür.

### Bildirim geçmişi

Geçmişte yalnızca ayetler ve duyurular kalır; namaz bildirimleri tutulmaz. Bir satıra dokununca ilgili yer açılır: ayet Kur'an'da, duyuru Bildirimler'de.

### Hayye ale's-salâh sesinin üretimi

Ses dosyası depoya konmaz. Ezan kaydından derleme sırasında kesilir (`apps/mobile/plugins/ezanClip.js`):

- **Kesim:** ID3 etiketi atlanır, MPEG-1 Layer III çerçeveleri sayılır. 90,9–105,6 saniye arasındaki 563 tam çerçeve (14,7 s) alınır. ffmpeg kullanılmaz ve sonuç her seferinde aynıdır.
- **Doğrulama:** SHA-256 kayıtlı değerle eşleşmezse derleme durur.
- **Yer:** Kesilen ses `res/raw/hayya_salah.mp3` olarak yazılır ve küçültmede korunur (`keep.xml`).
- **Ses tanıma:** Bölüm sınırları sessizlik analiziyle bulundu. Hem ezanın 7. bölümü hem kesilen ses, Whisper ile "حي على الصلاة" olarak tanındı.
- **Dinleme:** Cihazda bir kez dinlenmesi önerilir.

Denetim `scripts/verify-prayer-alerts.mjs` §6 içindedir: kaldırılan öğeler, Hayye ale's-salâh kuralı, kesim sınırlarının çekirdekle aynı olması, kesimin SHA'sı, geçmiş süzgeci.

## 12. Widgetlar

Ayarlar › **Widgetlar** (Bildirimler'in altında) bir ekran açar. Ekranda sırasıyla şunlar var:

1. **Önizleme:** Canlı widget önizlemesi.
2. **Nasıl eklenir?** Üç adım: ana ekranda boş bir yere basılı tut, Widget'lar'da Camideyiz Biz'i bul, widget'ı ekrana bırak.
3. **1×1 widgetlar ve farkları:** Dört 1×1 widget yan yana karşılaştırılır. Her birinde neyi gösterdiği ve ne zaman seçileceği yazar.
4. **Diğer widgetlar:** Her widget'ın adı, boyutu (ör. "4×1 – 6×1"), küçük bir ızgarada kapladığı hücreler, gösterdikleri ve ne zaman seçileceği.
5. **Widget sağlık paneli.**

Liste `apps/mobile/src/features/widgets/widgetCatalog.ts`'tedir. `scripts/verify-widget-native-runtime.mjs` şunları denetler:

- listenin, telefonun widget seçicisindeki widget'larla birebir aynı olduğunu;
- adların aynı olduğunu;
- boyutların widget'ın eklendiği hücre sayısıyla aynı olduğunu.

### Yeni 1×1 widgetlar

Telefonların 4×5, 4×6, 5×5, 5×7 ızgaraları için üç yeni 1×1 eklendi. Hepsinin açık ve koyu görünümü var. Yeniden boyutlandırılamazlar ve hücre boyutuna göre yazıları sığdırılır.

| Widget | Üzerinde | Ne zaman |
|---|---|---|
| **Tekli Vakit** (mevcut) | Logo, sıradaki vaktin adı ve saati, altında kalan süre | Saati ve kalan süreyi tek karede birlikte görmek için |
| **Kalan Süre 1×1** | Logo yok; vaktin simgesi ve adı, altında iri kalan süre. Kerahette yalnızca kutunun çerçevesi turuncu olur. | Yalnızca ne kadar kaldığını büyük rakamlarla görmek için |
| **Vakit Saati 1×1** | Vaktin simgesi, adı ve iri saati; geri sayım yok | Vaktin saatini sade görmek için |
| **Mini Çember 1×1** | Günün vakit çemberi, ortasında sıradaki vakit ve saati; çember beş dakikada bir döner | Ana sayfadaki çemberi tek karede görmek için |

Yeni widget'lar şöyle bağlandı:

- **Aileler:** 13, 14 ve 15 numaralı aileler olarak eklendi. Mevcut widget'ların numaraları değişmedi, ekrandaki widget'lar olduğu gibi kalır.
- **Dokunma:** 41032–41034 numaralı istek kodlarıyla uygulamayı açarlar.
- **Durum ve sayım:** Durum raporunda ve widget sayımında yer alırlar. Yalnızca yeni bir 1×1 kurulu olan telefon da "widget var" sayılır.

Denetim `scripts/verify-widget-designs.mjs` içindeki "Design 14" bölümündedir. Ayrıca widget Java kodu android-37'ye karşı derlendi. Cihazda görülmeleri gerekir.

## 13. Galeri: alt bant

Paylaşılan her görselin en altında, ortada camideyiz.biz bandı yer alır. Bant sahibin verdiği üç renktedir: **Gri** (varsayılan), **Mavi** ve **Siyah**.

- **Seçim:** Düzenleyicide yeni **Alt bant** aracından yapılır. Her seçenekte bandın kendisi görünür. Seçim taslakla birlikte saklanır; eski taslaklar gri bantla açılır.
- **Yerleşim** (`galleryBandRect`):
  - alt kenara yaslı, ortada durur;
  - genişliği görselin yarısı kadardır;
  - yüksekliği görselin %9'unu geçmez, böylece yatay fotoğraflarda bant küçülür;
  - oranı hiç bozulmaz.
  9:16'da 1080 px genişlikte bant 540 × 100 px olur.
- **Karartma:** Bant, fotoğraf karartmasının üstündedir; karartılmaz.
- **Dışa aktarma:** Seçilen bant çizilmeden görsel kaydedilmez ve paylaşılmaz.
- **Görseller:** `apps/mobile/assets/gallery-band/` içindedir (1200 × 223 px). Sahibin 4000 × 744 PNG'lerinden kenardaki saydam pay kırpılarak küçültüldü.

Düzenleyicinin araç sütunu sekiz düğmeye çıktı. Küçük ekranlarda sığsın diye düğme boyutu ve aralıkları sahne yüksekliğine göre ayarlanır.

Denetim:

- `scripts/verify-home-visual-contracts.mjs`: tuvalde yalnızca fotoğraf ve bant var; bandın yeri ve görsellerin boyutu doğru.
- `packages/core/src/shareGallery.test.ts`: varsayılanın gri olması, eski taslaklar, yerleşim.
