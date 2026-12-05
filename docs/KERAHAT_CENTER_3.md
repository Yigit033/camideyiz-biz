# Çemberin ortası 3.0: kerahet geri sayımları, kavisli tarih (widget), kerahette logo

Sahibin revizesi (04.12.2026, ekran görüntüsü ve notlarla).

## Yerleşim (`centerMedallionLayout.ts`)
- **Kırmızı çizgi:** Madalyonun en geniş yeri olan merkez çizgisinde "…a kalan" ile mavi geri sayım buluşur; geri sayımın üst kenarı tam merkezdedir. Başlık ve geri sayım hiçbir durumda yer değiştirmez.
- **Üstten aşağı sıra:**
  1. **Tarih:** Yalnız widget'larda, altın nokta halkasının bir nefes altında, kavis boyunca: "25 Cemaziyelahir 1448 | 4 Aralık 2026 Cuma". Ana sayfada tarihler eskisi gibi çemberin üstündeki satırda durur (Hicri | Miladi, ortada altın çizgi). Sahibin revizesi, 05.12.2026: "sadece widgetlerde uygulayalım, ana sayfamız eskisi gibi çemberin üstünde".
  2. **Taç:** Ana sayfada altın noktaların bir nefes altından başlar ve kavisin boşalttığı yeri alır; minare widget'takinden biraz daha uzundur. Normalde minare, kerahet süresince camideyiz logosu. İkisi yumuşak bir geçişle yer değiştirir; uygulama açılışında geçiş olmaz.
  3. **Başlık** ve **geri sayım**.
  4. **Geri sayımın altı:** Normalde süs; kerahette bir satır ("Kerahet vakti") ya da iki satır ("Kerahetin çıkmasına" veya "Kerahete kalan", altında geri sayım).
  5. **Konum:** Normalde ve tek satırda yerinden oynamaz, iki satırda bir adım aşağı iner, satırlar gidince geri döner.
- **Tarih kavisinin genişliği (widget):** En fazla 140° yayılır. Uzun tarihlerde yazı küçülür, ama 7,5 pikselin altına inmez.

## Kurallar (core `kerahatCountdown`)

| Durum | Ortada yazan |
|---|---|
| Güneş doğunca, sabah keraheti boyunca | **Kerahetin çıkmasına** / 44:39 |
| Öğle öncesi kerahetten 30 dk önce (ayarlanabilir) | **Kerahete kalan** / 29:59 |
| İkindi (akşam öncesi) kerahetinden 60 dk önce (ayarlanabilir) | **Kerahete kalan** / 59:59 |
| Öğle öncesi ve akşam öncesi keraheti sürerken | **Kerahet vakti** (tek satır) |
| Sabah geri sayımı kapalıyken sabah keraheti | **Kerahet vakti** (tek satır) |
| Kerahet bitince | Satırlar kaybolur, süs ve konum yerine döner |

## Ayarlar (Kerahet Vakitleri sayfası, "Çemberde geri sayım")
- **Sabah:** Kerahetin çıkmasına kalan süre; açık ya da kapalı.
- **Öğle:** Kerahete kalan süre; açık ya da kapalı, 5–90 dk arası, 5'er dakika (varsayılan 30).
- **İkindi:** Kerahete kalan süre; açık ya da kapalı, 5–90 dk arası, 5'er dakika (varsayılan 60).
- **Kayıt:** `KerahatSettings.countdown` içinde. Eski kayıtlar varsayılanlarla açılır. Sürelerin "varsayılana dön" düğmesi geri sayım seçimlerine dokunmaz.

## Cihazda kontrol
1. **Sabah:** Güneş doğduğunda logo geliyor ve "Kerahetin çıkmasına" geri sayımı başlıyor mu? 45 dakika sonra minare ve süs geri dönüyor mu?
2. **Öğle ve ikindi:** 30 ve 60 dakika önce "Kerahete kalan" başlıyor mu? Kerahet girince "Kerahet vakti" ve logo geliyor mu?
3. **Ayar:** Geri sayımlar kapatılınca ve öne alınan dakika değişince çember buna uyuyor mu?
4. **Görünüm:** Ana sayfada tarih satırı çemberin üstünde, ortadaki çizgi ekranın ortasında mı? Çemberin içinde tarih yok, minare altın noktaların hemen altından başlıyor mu? Widget'larda kavisli tarih açık ve koyu temada okunaklı mı?

## Widget çemberi (4×4 ve listeli, 04.12.2026)
- **Ortak yerleşim:** Uygulamadaki yerleşim modelinin 360 birimlik çemberdeki çıktısı. Kontrol betiği XML ağırlıklarını ve Java sabitlerini bu modelden hesaplayıp karşılaştırır.
- **Tarih kavisi:** Yalnız widget'larda. Çember resmine çizilir (`drawTextOnPath`). Yarıçap ve yazı boyutu yerleşim modelinin kavisli (`'arc'`) çıktısından gelir, en fazla 140° yayılır. Widget'taki üst tarih satırları kaldırıldı.
- **Taç:** Kerahet süresince marka işareti, diğer zamanlarda minare. Açık ve koyu tema için `*_auto` eşleştirmeleri eklendi.
- **Geri sayımın altı:** Süs, tek satır ("Kerahet vakti") ya da iki satır (etiket ve kendi geri sayım saati). Konum iki satırda bir adım aşağı iner.
- **Zaman çizelgesi:** Her an için kerahet satırını (`kerahetLine`) ve geri sayımın başladığı anları taşır. Widget bu anlarda kendiliğinden yenilenir; uygulamayı uyandırmaz.

## Vakit kartları (04.12.2026)
- **Üç eşit boşluk:** Rakamların üstü, rakamlarla vakit adı arası, vakit adının taban çizgisinin altı. İki satır da kendi taban çizgisine yerleşir (uygulamada SVG, widget'ta canvas).
- **Kontur:** Yazıların etrafında ince bir kontur. Koyu yazıda beyaza yakın, açık yazıda lacivert.
