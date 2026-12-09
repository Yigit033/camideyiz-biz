# Daire stili, rozetler ve kerahet ayarları

Sahibin revizeleri (06.12.2026): "Böylece herkes kendine göre bir görsel oluşturmuş olur."

## 1. Hava durumu kutusu

Kutu dikey bir çizgiyle ikiye bölünür:

- Derece sol yarının tam ortasında durur.
- Bulut (havanın görünümü) sağ yarının tam ortasında durur.

Kod: `HomeWeatherTile.tsx`, iki eşit `flex:1` yarı.

## 2. Dairede konum ikonu yok

İlçe adı dairenin ortasında tek başına durur. Daire widget'larında (Premium Halka, geniş hali) da aynısı geçerlidir:

- Konum ikonu ve onu dengeleyen görünmez ikiz kaldırıldı.
- İlçe adı iç altın halkanın izin verdiği genişliğin tamamını kullanır.

## 3. Rozetlerde isim üstte, saat altta

Örnek: "Öğle / 12:58".

- Üç eşit boşluk kuralı korunur.
- "ğ" harfinin kuyruğu saatin rakamlarına değmez.
- "İ" ve "Ö" harflerinin noktaları rozetin içinde kalır.

Kod: core `prayerDialBadge`. Widget'lar aynı sırayla çizer.

## 4. Rozetler biraz daha büyük

Rozetler dış halkaya doğru büyür:

- **İç kenar:** İç altın halkadan 2 birim uzakta durur.
- **Dış kenar:** Kerahet halkasından 0,75 birim uzakta durur.
- **Konum:** Rozet merkezi 131,2'den 131,8'e kayar.
- **Büyüme:** Rozet yüksekliği en çok 31,8 olur (eskiden 29; yaklaşık %10 büyük).

Rozet hiçbir zaman ikona değmez. En dar vaktin (çoğunlukla Akşam–Yatsı) ikonu en dış yerinde dururken bile iki rozetle arasında 2 birim boşluk kalır:

- Kısa gecelerde rozet bu kurala göre biraz daha az büyür.
- Hiçbir gün eskisinden küçük olmaz.

Widget'lar aynı formülü kullanır. Kontrol (`verify-widget-java`): JVM'de 461 gün uzunluğunda Java ile core'un rozet yüksekliği karşılaştırılır.

## 5. Vakit Renkleri: daire stili (`prayer-colors.tsx`)

Ekranın üstünde gerçek daire önizleme olarak durur. Altında vakitler ve **Merkez** seçilir, ardından boyanacak parça seçilir. Her parça, kişi bir renk seçene kadar **Otomatik**'tir.

**Her vakit için parçalar:**

| Parça | Otomatik | Kendi seçimin |
|---|---|---|
| Bant | Vakit rengi | Palet, hazır temalar, renk tonu ve koyuluk kaydırıcıları |
| Kart | Vakit rengi | Herhangi bir renk. Yazı Otomatik ise kartın rengine göre okunaklı mürekkep seçilir. |
| Yazı | Kart yazısı (Otomatik / Koyu / Açık) | Herhangi bir renk |
| Kontur | İnce hale | Herhangi bir renk (opak ve biraz kalın) |
| Kenarlık | Tek koyu çizgi | Herhangi bir renk (biraz kalın) |
| İkon | Rozet mürekkebi | Herhangi bir renk |

Bunlara ek olarak:

- **Hazır yazı görünümleri:** "Siyah yazı · beyaz kontur" ve "Beyaz yazı · siyah kontur". İkisi de her kartta okunur.
- **Altı vakte uygula:** Bir vaktin kartını altı vakte birden kopyalar.
- **Varsayılan:** O vaktin bandını, yazısını ve kartını sıfırlar.

**Merkez parçaları:**

| Parça | Otomatik | Kendi seçimin |
|---|---|---|
| Kalan süre ("Öğleye kalan" ve saat) | Uygulamanın mavisi, Klasik yazı tipi | Renk ve yazı tipi (Klasik / Modern / Dar / İnce) |
| Kerahet yazısı | Duruma göre turuncu veya amber, Klasik yazı tipi | Renk ve yazı tipi |
| Minare | Taş rengi | Seçilen renk silindir gibi gölgelenir. Alem ve kurşun külahlar aynı kalır. |
| Altın halka (minarenin etrafı) | Altın | Halkalar, 36 nokta ve süs aynı renge döner |
| Kerahet halkası | Bordo / amber | Seçilen renk üç durumda ayrışır: koyu (kerahet vakti), açık (20 dakikalık uyarı), soluk (diğer zamanlar) |

Yazı tipleri telefonun kendi yazı tipleridir; hiçbir şey indirilmez.

**Kayıt:**

- Daire stili `@camideyiz/dial-style/v1` anahtarında tutulur ve yalnızca Otomatik'ten farklı olanlar saklanır (core `dialStyle`).
- Bozuk bir kayıt parça parça düşürülür, stilin tamamı kaybolmaz.

**Widget'lar:** Daire widget'ları kartları kişinin seçtiği gibi çizer: zemin, yazı, kontur, kenarlık ve ikon. Bunlar widget paletinin `badge` alanında gelir (core `widgetDialBadges`).

- Bütün kartlar Otomatik ise `badge` alanı gönderilmez ve widget'lar eskisi gibi çalışır.
- Bozuk bir `badge` alanı yalnızca kartları uygulamanın kendi görünümüne döndürür.

Merkez parçaları (kalan süre, kerahet yazısı, minare, halkalar) widget'larda uygulamanın kendi görünümünde kalır.

## 6. Görünüm: "Sistem" artık "Telefona göre"

Üçüncü seçenek, telefonun açık/koyu ayarını izler. Telefon açık temadaysa Açık ile aynı görünür; sahibin gördüğü fark da buydu.

- Seçeneğin adı artık "Telefona göre".
- Altında telefonun o anki teması yazar ("Şu an Açık" ya da "Şu an Koyu").
- Telefon koyu temaya geçince uygulama da hemen koyuya geçer.

## 7. Kerahet ayarları ana sayfada

Ayarlar, ana sayfadaki Kerahet Vakitleri panelinde Ağır Kerahet ve Hafif Kerahet'in yanındaki üçüncü başlık **Ayarlar**'dadır.

- Diğer › Namaz Vakti Ayarları kaldırıldı.
- Ayrı `kerahat-settings` ekranı kaldırıldı.
- Rehber ekranında (`kerahat-guide`) üç sekme var; Ayarlar sekmesini `KerahatSettingsPanel` gösterir.

Ayarların sırası:

1. **Çemberde kerahet halkası:** Kendi anahtarı var, geri sayımdan bağımsız. Kapalıyken çemberde kerahet işaretleri ve uyarı çerçevesi çizilmez.
2. **Çemberde geri sayım:** Sabah, öğle ve ikindi için ayrı anahtarlar ve kaç dakika önce başlayacağı.
3. **Kerahet süreleri.**

Halka ve geri sayım birbirinden bağımsızdır: yalnızca halka, yalnızca geri sayım, ikisi birden ya da hiçbiri seçilebilir. Panel üç aralığı her durumda listeler.

**Eski kayıtlar:**

- "Gizli" kaydedilmiş bir tercih aynı görünümle açılır: halka kapalı, geri sayımlar kapalı. Bunlar artık iki ayrı anahtardır, kişi istediğini tek tek açabilir.
- `ring` alanı olmayan kayıtlar halkayı açık olarak okur.

**Widget'lar:** Halka kapalıyken daire widget'ı da kerahet işaretlerini çizmez. Geri sayım satırı kendi ayarlarına göre çalışmaya devam eder.

## 8. Tam daire ve Sade (06.12.2026, ikinci revize)

Sahibin notu: "Hafta sonu kampında sade sevdiğini söyleyenler oldu. Şuraya bastığında dolu daire bir daha bastığında sade hali gelse olur mu? Sade seçildiğinde default olarak okyanustaki güneş renginde olsun hepsi. Tam daire de default olarak okyanus gelsin." Ek olarak: "Sade halinde de ayarlar aynı şekilde yapılabilmeli. Sade halinde kerahet çemberinin dışta kalan kısmı nasıl olur bakmak lazım."

### Anahtar

Ana sayfadaki satırın en sağında, Yerel Saat'in yanında küçük bir kutu var. İçinde iki minik daire üst üste durur: dolu daire ve Sade. Gösterilen daire altın renkle yanar.

- Kutuya her dokunuş bir daireden ötekine geçer ve hafif bir titreşim verir.
- Seçim daire stiliyle birlikte saklanır (`mode`), uygulama yeniden açılınca aynı daire gelir.
- İlk açılışta Tam daire gelir.
- Satır kuralı korunur: konum kutusu satırın tam yarısıdır. Hava, saat ve anahtar öbür yarıyı paylaşır.
- 360 dp'lik bir telefonda hava kutusu 57 dp genişlikte kalır. Derece gerekirse küçülerek yarısına sığar ("-12°" dahil).

### Sade daire

- **Gidenler:** Renkli bant, vakit ikonları, saat çizgileri ve dış halkalar.
- **Kalanlar:** Ortadaki madalyon (minare, kalan süre, kerahet yazısı, ilçe) ve altın halka.
- **Rozetler:** Altın halkanın dışında, her biri kendi vaktinin başladığı açıda durur. Halkaya kısa bir bağlantı çizgisiyle bağlıdır.
  - Çizgi kartın renginde çizilir; kişi kendi kenarlık rengini seçtiyse o renkte.
  - Açık temada çizgi bir ton koyulaşır, fildişi zeminde de görünür.
  - Seçili vaktin çizgisi biraz daha kalındır, tam dairede bandın genişlemesi gibi.
- **Boyut:** İkon olmadığı için rozetler biraz daha büyüktür (en çok 33, tam dairede 31,8). Tam dairedeki kural burada da geçerli: daire dönerken iki komşu rozet hiçbir açıda birbirine değmez. En dış köşe de dairenin içinde kalır.
- **Renk:** Varsayılan olarak altı kartın hepsi Okyanus'un Güneş rengindedir (`#9CC9EE`), üstünde okunan koyu yazıyla (kontrast 6,45:1).

### Sade'de kerahet halkası

Tam dairede kerahet halkasının iki izi var: bandın dış kenarındaki uyarı izi ve altın halkanın hemen içindeki aralık izi. Sade'de bant olmadığı için dış iz havada kalırdı.

Çözüm: dış iz, altın halkayı dışarıdan saran ince bir ize dönüşür (yarıçap 112,5). İç iz tam dairedeki gibi halkanın hemen içinde kalır. Böylece altın halka aynı kerahet vaktinin iki izi arasında kalır ve madalyonun çevresinde tek bir kerahet halkası gibi okunur.

- **Kalınlık:** İç izle aynı (kerahet vakti 5, 20 dakikalık uyarı 4,2, diğer zamanlar 3,2). Altında koyu bir kontur, kerahet vakti ve uyarıda hafif bir parıltı vardır.
- **Renk:** Durumlar ve renkler tam dairedekilerle aynıdır. Vakit Renkleri'nde seçilen kerahet halkası rengi Sade'de de geçerlidir.
- **Uyarı çerçevesi:** Kerahet vakti ya da uyarı sürerken altın halka o rengi alır. Tam dairedeki dış uyarı çerçevesinin yerini bu tutar.
- **Bağlantı çizgileri:** Halkadan çıkar. Kerahet izi çizgilerin dibinin üstünden geçer ve hiçbir zaman bir rozetin altına girmez; aradaki boşluk en az 8 birimdir.
- **Kapalıyken:** "Çemberde kerahet halkası" kapalıysa Sade'de de hiçbir iz çizilmez.

Geometri core'dadır (`DIAL_PLAIN`, `prayerPlainDialBadge`) ve testlerle sabitlenmiştir.

### Sade'de ayarlar

Vakit Renkleri'nde önizlemenin üstünde "Tam daire | Sade" seçici var. Bu seçici ana sayfadaki anahtarın aynısıdır: hangi daire seçiliyse o boyanır ve ana sayfada o görünür.

- **Kendi kartları:** Sade'nin kartları tam dairenin kartlarından ayrı saklanır (`plain`). Sade'de yapılan bir seçim tam daireyi değiştirmez, tam dairede yapılan da Sade'yi değiştirmez.
- **Parçalar:** Sade'de Kart, Yazı, Kontur ve Kenarlık seçilir. Bant ve İkon Sade'de olmadığı için listede çıkmaz.
- **Hazır yazılar ve kısayollar:** İki hazır yazı görünümü, "Altı vakte uygula" ve "Varsayılan" Sade'de de aynı şekilde çalışır. Sade'de "Varsayılan" yalnızca o vaktin Sade kartını sıfırlar, bant renklerine dokunmaz.
- **Merkez:** Kalan süre, kerahet yazısı, minare, altın halka ve kerahet halkası iki dairede ortaktır, bir kez seçilir.
- **Sıfırla:** Her şeyi Otomatik'e döndürür ama seçilen daireyi değiştirmez.
- **Widget'lar:** Daire widget'ları tam daireyi çizmeye devam eder ve tam dairenin kartlarını kullanır. Sade'nin kartları widget'a gönderilmez.

### Tam dairenin yeni renkleri: Okyanus

Uygulamanın kendi altı rengi artık Okyanus:

| Vakit | Renk |
|---|---|
| İmsak | `#1F2F5C` |
| Güneş | `#9CC9EE` |
| Öğle | `#22B4E8` |
| İkindi | `#1FA7A8` |
| Akşam | `#3D6FD6` |
| Yatsı | `#2F4E96` |

- İlk renkler "Klasik" adıyla hazır temalarda tek dokunuşla duruyor. Okyanus listenin başında.
- Kendi rengini seçmiş olan kişinin seçimi korunur. Rengi hiç değiştirmemiş olan kişi Okyanus'u görür.
- **Yazı kuralı:** Sahibin "koyu yazı" kuralı, koyu yazının okunduğu her renkte geçerlidir: Güneş, Öğle, İkindi, Akşam ve Yatsı. Okyanus'un çok koyu İmsak lacivertinde koyu yazı okunmaz (1,4:1); orada kendi tonundan açık bir yazı kullanılır (8,8:1).
- **Widget'lar:** Uygulama açılmadan önce de Okyanus'la çizilir: halka bitmap renkleri, rozet ve ikon mürekkepleri, dolu ve çerçeveli vakit kutuları, lacivert ve fildişi tonları. Kontroller (`verify-widget-designs`) bunları core'un varsayılan paletiyle karşılaştırır.

## 9. Elips ve şekil seçici (07.12.2026, üçüncü revize)

Sahibin isteği, ekran görüntüsüyle: normal çemberin yanında elips şeklinde bir çember seçeneği de olsun. Kullanıcı şekli ayarlar sayfasında, bugünkü önizlemedeki gibi görüp seçebilsin. Onaylanan kararlar:

- Ana sayfadaki düğme üç şekil arasında sırayla döner.
- Elips, Sade'nin kartlarını kullanır.
- Rozetler ovalin üzerinde kayar; oval dönmez.

### Elips daire

Elips, ovale taşınmış Sade dairedir:

- **Ortak parçalar:** Altın halka, madalyon (minare, kalan süre, kerahet yazısı, ilçe) ve halkaya kısa çizgilerle bağlı altı kart.
- **Kartlar:** Varsayılan olarak hepsi Okyanus'un Güneş rengindedir (`#9CC9EE`).
- **Ölçü:** Oval yaklaşık 1,65'e 1. Dairenin tamamı genişliğinin yaklaşık üçte ikisi kadar yüksektir (`DIAL_OVAL_ASPECT` 0,674). 350 dp genişlikte 236 dp tutar; tam daire 350 dp tutar. Aradaki yaklaşık 114 dp kadar vakit kartları yukarı çıkar.
- **Vaktin oval üzerindeki yeri:** Oval, yuvarlak dairenin yandan görünüşü gibidir. Her vakit yuvarlak dairedeki açısını korur ve ovale yansıtılır (elipsin parametrik açısı). Gün aynı biçimde okunur. Kartların yan yana durduğu üst ve alt kenarlar daha uzun kalır.
- **Hareket:** Oval hiç dönmez, böylece hiçbir zaman yamulmaz. Gün ilerledikçe ya da bir vakit kartına dokunulunca kartlar, çizgileri ve kerahet izleri ovalin üzerinde kayar. Bu, yuvarlak dairedeki dönüşle aynı hareket ve aynı yaylanmadır.
- **Kartlar arası boşluk:**
  - Kartlar ovalin dış kenarından 14 birim, tuvalin kenarından en az 2 birim içeride durur.
  - İki kart 4 birimden fazla yaklaşırsa ikisi de oval boyunca yarı yarıya açılır. Çizgileri yine kendi vaktinin noktasından çıkar.
  - Açılma örtüşmeyle orantılıdır, bu yüzden kartlar zıplamadan, yumuşakça kayar.
  - Yılın en dar günleri (İstanbul, Kars, Edirne, Van; kış ve yaz) her yarım derecede test edilir: kartlar birbirine değmez, kendi vaktinden 12 birimden fazla uzaklaşmaz.
- **Kerahet halkası:** Sade'deki gibi altın ovalin iki yanında ince bir iz vardır: dışta +6,5, içte −3,5. Kalınlıklar, renkler ve üç durum aynıdır, kerahet sürerken halka da o rengi alır. Dış iz hiçbir kartın altına girmez (parıltısıyla birlikte arada en az 0,5 birim kalır). "Çemberde kerahet halkası" kapalıysa iz çizilmez.
- **Madalyon:** Yuvarlak dairedeki halkalar oval olarak çizilir: dış halka, soluk iç halka ve uzunluk boyunca eşit aralıklı 36 altın nokta.
- **Orta alan** (`centerOvalLayout`):
  - Satırlar ovale sığsın diye yüzde 86 boyutundadır.
  - Kalan süre ve başlığı sabit durur. Minare noktaların bir nefes altından başlığa kadar uzanır.
  - Kerahet geri sayımı tek satırdadır, yazı ve süre yan yana ("Kerahete kalan  24:18"). Bu yüzden ilçe satırı hiç yer değiştirmez.
  - Her satır, her dairede (260 ile 366 arası) altın noktaların içinde kalır; bunu `verify-home-visual-contracts` ölçer.
- **Performans:** Kartların yeri UI iş parçacığında, her karede tek bir hesapla bulunur (`dialOvalBadges`, worklet). Canlı takipte gün saniyede bir derecenin 240'ta biri kadar ilerler, piksel altıdır. Bu yüzden Elips bunu saniyede bir sessiz adımla alır. Odaklanma ve geri dönüş yaylanmaları akıcı kalır.
- **Widget'lar:** Tam daireyi çizmeye devam eder.

### Ana sayfa düğmesi

Yerel Saat'in sağındaki kutuda üç minik simge alt alta durur: Tam daire, Sade, Elips. Gösterilen şekil altın renkle yanar.

- Her dokunuş sıradaki şekli getirir (Tam daire → Sade → Elips → Tam daire) ve hafif bir titreşim verir.
- Bir şekilden ötekine yumuşak bir geçişle (320 ms) geçilir. Uygulama ilk açılırken geçiş yapılmaz.
- Ekran okuyucu şeklin adını söyler ("Çember: Elips").

### Vakit Renkleri: şekil seçici

Önizlemenin üstünde üç kart yan yana durur, her birinde o şeklin minyatürü var:

- **Minyatürler:**
  - Kişinin kendi bant renkleri ve kartlarıyla, bugünün vakitleriyle çizilir.
  - Büyük önizleme nasıl döndüyse minyatürler de öyle durur.
  - Tam dairede renkli bant görünür, Sade'de çizgili yuvarlak halka, Elips'te oval.
- **Seçim:** Seçili kartın altın çerçevesi vardır. Dokununca büyük önizleme ve ana sayfa o şekle geçer. Bu, ana sayfadaki düğmeyle aynı ayardır.
- **Ortak kartlar:** Elips'te Kart, Yazı, Kontur ve Kenarlık seçilir. Bunlar Sade'nin kartlarıdır, yani birinde boyanan öbüründe de görünür. Tam dairenin kartları ayrı kalır.

## Cihazda kontrol

1. **Hava kutusu:** Derece ve bulut, kendi yarılarının tam ortasında mı?
2. **Daire:**
   - Konum ikonu kalktı mı, ilçe ortada mı?
   - Rozetlerde isim üstte mi?
   - Rozetler büyüdü mü, hiçbir saatte ikona değmiyor mu?
3. **Vakit Renkleri:**
   - Her parça seçilince daire anında değişiyor mu?
   - Otomatik düğmesi parçayı geri alıyor mu?
   - "Altı vakte uygula" çalışıyor mu?
   - Merkez'deki yazı tipleri görünüyor mu?
4. **Widget:**
   - Premium Halka'da konum ikonu kalktı mı?
   - Kartlar uygulamadaki gibi mi?
5. **Telefona göre:** Telefonun teması değişince uygulama da hemen değişiyor mu?
6. **Kerahet → Ayarlar:**
   - Halka kapatılınca çemberden kalkıyor mu?
   - Halka kapalıyken geri sayım çalışıyor mu?
   - Diğer'de kerahet girişi artık yok mu?
7. **Tam daire / Sade:**
   - Yerel Saat'in sağındaki kutuya dokununca daire değişiyor mu? Bir dokunuş daha önceki daireyi getiriyor mu?
   - Uygulama kapatılıp açılınca seçilen daire kalıyor mu?
   - Sade'de altı kart da açık mavi mi, çizgiler halkaya bağlı mı, dönerken rozetler birbirine değmiyor mu?
   - Kerahet vaktinde Sade'de altın halkanın iki yanında iz çıkıyor mu?
   - Vakit Renkleri'nde Sade seçiliyken kart boyanınca ana sayfadaki Sade değişiyor, tam daire aynı kalıyor mu?
8. **Okyanus:** Rengi hiç değiştirilmemiş bir telefonda tam daire ve widget'lar Okyanus renklerinde mi? Hazır temalarda Klasik ilk renkleri geri getiriyor mu?
9. **Elips:**
   - Yerel Saat'in sağındaki kutuya üç kez dokununca Tam daire → Sade → Elips → Tam daire sırası geliyor mu? Her geçiş yumuşak mı?
   - Elips'te oval sabit, kartlar oval üzerinde mi? Bir vakit kartına dokununca kartlar yumuşakça kayıp geri dönüyor mu?
   - Akşam ile Yatsı gibi yakın vakitlerde kartlar birbirine değmeden mi duruyor?
   - Vakit kartları dairenin altında yukarı çıktı mı, altı kart ilk ekranda tam görünüyor mu?
   - Kerahete yakın saatte ovalin iki yanında iz ve tek satırlık "Kerahete kalan" yazısı çıkıyor mu?
   - Vakit Renkleri'nde üç minyatür görünüyor mu? Elips seçilince büyük önizleme ovale dönüyor mu? Elips'te boyanan kart Sade'de de görünüyor mu?
