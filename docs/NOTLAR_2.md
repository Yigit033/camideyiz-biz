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
