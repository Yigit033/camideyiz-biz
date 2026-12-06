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
