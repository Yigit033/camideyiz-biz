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

## 9. Ayarlar sekmesi

Alt menüde "Diğer" yerine **Ayarlar** yazıyor; simgesi de dişli çark oldu.
