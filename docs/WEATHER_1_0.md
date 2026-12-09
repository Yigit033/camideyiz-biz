# Hava Durumu 1.0

Sahibin isteği (04.12.2026): ana sayfada solda konum, sağda günün hava durumu ve yerel saat olacak. Hava durumuna dokununca günlük ve saatlik ayrıntılı sayfa açılacak. Kaynak "en premium, en iyi ve en ücretsiz" olmalı.

## Kaynak: MET Norway Locationforecast 2.0

- **Ücretsiz:** Ticari kullanım dahil ücretsiz (reklamlı veya ücretli uygulamalar da). Lisans CC BY 4.0.
- **Bunun yerine Open-Meteo neden seçilmedi:** Open-Meteo'nun ücretsiz sürümü yalnızca ticari olmayan uygulamalara açık; reklam ya da abonelik olursa ücretli plana geçmek gerekir. Günde 10.000 çağrı sınırı da var.
- **Kapsam:**
  - Yaklaşık 60 saat saatlik, ardından 6 saatlik adımlarla 10 güne kadar tahmin.
  - Hissedilen sıcaklık, nem, rüzgâr, basınç, açık gökyüzü UV değeri ve yağış miktarı.
  - Yanıtın `complete` hâli yaklaşık 62 KB, sıkıştırılmış olarak 5 KB.

### MET'in kullanım şartları ve uygulamadaki karşılıkları

| Şart | Uygulamada |
|---|---|
| Uygulamayı tanıtan User-Agent | `Camideyiz/<sürüm> +https://camideyiz.biz` (`metnoUserAgent`) |
| `Expires` zamanından önce tekrar istek yok | `nextWeatherRefresh`: Expires'a uyar, en az 10 dk en çok 3 sa |
| `If-Modified-Since` ve 304 | Saklanan `Last-Modified` gönderilir; 304 gelirse eldeki tahmin kullanılır |
| Koordinatlarda en çok 4 ondalık | 2 ondalık (yaklaşık 1 km) |
| Uygulama kullanılmıyorken istek yok | Uygulama arka plandayken istek atılmaz; yalnızca hava durumunu gösteren ekranlar açıkken istenir |
| Toplam trafik saniyede 20 isteği geçmemeli | İstekler cihazdan gider. Kullanıcı sayısı bu sınıra yaklaşırsa `apps/api` üzerinde önbellekli bir ara sunucu kurulmalı (MET, büyük trafik için bunu istiyor). |
| CC BY 4.0 kaynak gösterme | "Diğer › Uygulama hakkında" bölümünde, lisans bağlantısıyla. Hava durumu ekranında kaynak satırı yok (arayüz metin politikası). |

## Konum

- Hava durumu her zaman **seçili ilçenin merkezi** için istenir. Otomatik konumda da GPS konumu değil, bulunan ilçenin merkezi kullanılır.
- İlçe koordinatları uygulamanın içinde gelir: `packages/core/src/turkeyPlacePoints.ts`, yaklaşık 20 KB.
  - 869 Diyanet ilçesi ve 81 il var.
  - Coğrafi kodlama servisi, konum izni ya da ek bir istek gerekmez.
  - Koordinatlar Wikidata'dan (CC0) alınır.
- Tabloyu üreten betik `scripts/build-turkey-place-points.mjs`. Diyanet yeni ilçe eklerse betik tekrar çalıştırılır ve ardından `npm test` koşturulur.
- Tabloda olmayan bir ilçe için ilin merkezi kullanılır.

## Ekranlar

- **Ana sayfa:** Konum sol yarıda. Sağ yarıda hava durumu kutusu (sıcaklık ve simge) ile yerel saat yer alır. Tema ve bildirim düğmeleri buradan kaldırıldı; ikisi de "Diğer" sekmesinde duruyor.
- **Hava Durumu sayfası (`/weather`):**
  - Büyük simge, sıcaklık, hava durumu, hissedilen sıcaklık, günün en yüksek ve en düşük sıcaklığı.
  - **Saatlik tahmin:** 24 saat; o aralıktaki namaz vakitleri kendi renk ve simgeleriyle, o saatin sıcaklığıyla birlikte şeritte yer alır.
  - **10 günlük tahmin:** Her gün için en düşük–en yüksek sıcaklık çubuğu (camgöbeğinden altına); bugünün çubuğunda o anki sıcaklık noktası.
  - **Ayrıntılar:** hissedilen, nem, rüzgâr (yön oku ile), en yüksek UV, yağış, basınç.
  - **Gün ışığı:** Güneş'ten Akşam'a bir yay; güneş o anki konumunda.
  - Aşağı çekerek yenileme. İnternet yoksa son tahmin gösterilir; hiç tahmin yoksa "Tekrar dene" düğmesi çıkar.
- **Simgeler:** Uygulamaya özel SVG. Güneş altın, yağmur camgöbeği, bulutlar iki temaya göre ayrı tonda. Koyu temada yeşil kullanılmaz.

## Cihazda kontrol

1. Ana sayfada konumun sağında sıcaklık ve simge görünüyor mu, yerel saat yerinde mi?
2. Karta dokununca sayfa açılıyor mu? Saatlik şeritte vakitler doğru saatte duruyor mu?
3. Uçak modunda sayfa son tahmini gösteriyor mu? Hiç tahmin yokken "Tekrar dene" çıkıyor mu?
4. İlçe değişince hava durumu da değişiyor mu? Hem otomatik konumda hem elle seçimde denenmeli.
5. Açık ve koyu temada okunaklı mı?
