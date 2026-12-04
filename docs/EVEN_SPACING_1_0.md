# Eşit boşluk ilkesi 1.0

Sahibin revizesi (04.12.2026): "Genel prensip alan içindeki yükseklik yönündeki bütün aralar eşit olacak. Tek satır ise alt ve üst. İki satır ise alt, orta ve üst. Buradaki gibi ikon, metin ve vakit varsa 4 ara da eşit. Bu prensip widgetlarda da geçerli olacak."

## Ölçü
- **Üst sınır:** Harflerin üstü. Rakamlarda rakam yüksekliği, adlarda büyük harf ya da k/l yüksekliği.
- **Alt sınır:** Taban çizgisi.
- **Sayılmayanlar:** İ'nin noktası, Ö'nün ve ğ'nin işaretleri ve ğ/ş'nin alta inen kuyrukları. Yazılar bu yüzden kendi taban çizgilerine oturur ve komşu kutularda aynı hizada durur.

## Uygulama (ana sayfa)
- **Vakit kartları:** İkon, vakit adı ve saat arasında dört eşit boşluk var (core `prayerCardLayout`). Ad ve saat 1–2 punto büyüdü.
- **Yatsı ikonu:** Koyu.
- **İlçe adı:** Görünmeyen bir eşi sayesinde iğneyle birlikte değil, kendi başına ortalanıyor.

## Widget'lar
Çerçeveli her kutuda satırlar eşit ağırlıklı boşlukların arasında durur: boşluk, satır, boşluk, …, boşluk. Her satır yazısı kadar yüksektir. `WidgetEvenStack`:
- Yazının kutusundaki boş payı (harflerin üstü ve taban çizgisinin altı) TextView'ın kullandığı yazı tipi ve boyutla ölçer, aradaki farkı dolgularla kapatır. Böylece her telefonda ve sistem yazı tipinde üst, ara ve alt boşluk aynı olur.
- Kutu dar gelirse kutudaki yazıları birlikte küçültür (en fazla %60'a kadar).

| Widget | Kutular |
|---|---|
| 4×4 çember | Altı vakit hücresi (ad / saat) |
| Çember listeli, 1×4–1×6 sütun | Altı vakit kutusu (ikon+ad / saat) |
| 4×1–6×1 satır | Altı vakit hücresi (ikon / ad / saat), "… kalan" kutusu |
| 1×4 sütun | Geri sayım kutusu: 2 ya da 3 satır. Gizlenen satırın boşluğu da gizlenir. |
| 1×1 | Vakit kutusu (tek satır), "Kalan" kutusu |
| 2×1 | Vakit kutusu, "Kalan" kutusu |
| 2×2, şerit, günlük, mini çember | "KALAN" / geri sayım çipleri |
| 1×2 | Geri sayım çipi (tek satır) |

- **Geri sayımlar:** Kutudaki geri sayımlar artık kendiliğinden boyutlanmıyor. Bir sonraki yenilemeye kadar gösterecekleri en geniş metne ("05:12:09", "5:12:09" ya da "12:09") göre boyutlanıyorlar. Geri sayım hep azaldığı için hiçbir zaman sığmaz hale gelmez.
- **Boyut bilgisi:** 1×1, 2×2 ve 1×2 de artık başlatıcının bildirdiği boyuta göre çiziliyor.
- **Kapsam dışı:** Çember ortaları uygulamadaki madalyonun yerleşimini izlediği için bu ilkenin dışında.

## Kontrol
- **Kontrol betiği:** `scripts/verify-widget-designs.mjs`, "Widget Design 13" bölümü. Açık ve koyu temada 41 kutunun yapısını, satırların ölçülebilir olduğunu (yazı dolgusu yok, kendiliğinden boyut yok, ağırlık yok) ve zamanlayıcının her kutuyu eşitlediğini doğrular.

## Cihazda kontrol
1. **Kutular:** 4×4 çember hücrelerinde, satır widget'ı hücrelerinde ve "Kalan" kutularında üst, ara ve alt boşluklar göze eşit görünüyor mu?
2. **Büyük yazı tipi:** Sistem yazı boyutu büyütüldüğünde yazılar kutudan taşıyor mu?
3. **1×1 ve 2×2:** Farklı başlatıcı boyutlarında geri sayım kutusunu dolduruyor mu?
