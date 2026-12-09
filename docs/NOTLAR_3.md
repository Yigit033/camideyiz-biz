# Notlar-3 (09.12.2026)

Sahibin Notlar-3'teki maddeleri ve her birinin uygulamadaki karşılığı. Notlar-2'de yapılmış olanlar burada tekrar edilmez.

## 1. Konum tüm dünyada

Namaz vakitleri artık Diyanet'in yayımladığı 202 ülkenin hepsinde çalışır. Vakitler hesaplanmaz; Diyanet'in yayımladığı saatler aynen kullanılır.

- **Konum Seç:** Listenin üstünde ülke satırı vardır (ilk açılışta Türkiye). "Ülkeyi değiştir"e dokununca tüm ülkeler aranabilir bir listede açılır.
  - Türkiye'de adımlar aynıdır: il, sonra ilçe.
  - Yurt dışında adımlar bölge, sonra şehirdir (ör. Almanya › Bayern › München).
- **Otomatik konum:** Türkiye dışında da çalışır. Telefonun bildirdiği ülke, bölge ve şehir, Diyanet listesindeki Türkçe ya da İngilizce adla birebir eşleştirilir ("München" = "MUNCHEN"). Eşleşme kesin değilse tahmin yapılmaz; "listeden seç" denir.
- **Saat:** Yurt dışında her gün, o gün için yayımlanan UTC farkıyla gelir (Berlin +01:00, Adelaide +10:30, Calgary −07:00). Bu fark yaz/kış saati geçişlerini de taşır. Aşağıdakilerin hepsi o yerin saatine göre çalışır:
  - geri sayım,
  - kerahet,
  - bildirimler ve ezan,
  - widgetlar,
  - 30 günlük takvim,
  - üst banttaki SAAT.
- **Kaynak:** Yurt dışında yalnızca her günün UTC farkını yayımlayan eMushaf kullanılır. Diğer aynalar o farkı vermediği için yurt dışında kullanılmaz.
- **Hava durumu:** Yurt dışında şehrin koordinatı, telefonun kendi adres çözümleyicisiyle bir kez bulunur ve saklanır.
- **Türkiye:** Kaydedilmiş Türkiye seçimleri, kaynakları ve saat hesabı birebir aynı kalır.

## 2. Bildirimdeki logo

Android, durum çubuğundaki küçük ikonu her zaman tek renkli bir siluet olarak çizer; bu ikonun orijinal renkte olması mümkün değil. Bu yüzden:

- **Orijinal renkli logo:** Her bildirimin yanında büyük ikon olarak görünür (64dp, küçük ikonun yaklaşık 2,7 katı). Bu, ana sayfadaki logonun kendisidir (`home-logo.png`); renkleri değiştirilmez, yalnızca kareye sığdırılır. Görsel `notification-large-icon.png` dosyasındadır.
- **Kapsam:** Hem hatırlatmalarda hem ezanın yerel "vakti girdi" ve "ezan testi" bildirimlerinde vardır.
- **Küçük ikon:** Android'in 22dp canlı alanını tam dolduracak kadar büyütüldü. Rengi, logonun kendi mavisidir (`#0091D7`).
- **Sayaçlı kalıcı bildirim:** Sahip "sonraya bırakılabilir" dediği için bu sürümde yok.

## 3. Üst bant: SAAT

- "YEREL" yazısı kaldırıldı.
- Saat ikonu ile "SAAT" yazısı yan yana durur ve birlikte ortalanır.
- Halka / Sade / Elips seçicisinin alanı genişledi.
- Seçili şeklin arkasında gri alan yoktur; yalnızca rengi değişir.

## 4 ve 8. Sade'de kartlar

Sade'de altı kartın hepsi (Yatsı dahil) aynı büyüklükte ve iç çembere aynı uzaklıktadır. Bunu bir test korur.

Sahibin ekran görüntüsündeki Yatsı farkı, Notlar-2 öncesindeki sürümden kalmadır.

## 5. Sade elipste altın halka

Elips çemberlerin arkasındaki koyu halka, artık halkanın kendi elipsinin biraz büyütülmüş hâlidir. Daha önce arkada hap biçiminde bir alan çiziliyordu ve dört köşegende taşıyordu. O alan artık yalnızca tam çemberde vardır.

## 6. Ana sayfada minare

Çemberin içinde her zaman minare görünür; logo seçeneği kaldırıldı.

## 7. Kıblenin sağa-sola gidip gelmesi

Android'in birleşik yön sensörü, yönünü sürekli pusulaya göre düzeltir. Birçok telefonda bu düzeltme, telefon kıpırdamazken bile ibreyi 15–20° sağa-sola götürüp getirir.

Artık ibre şöyle çalışır:

- **Hareket:** İbreyi yalnızca jiroskop döndürür. Jiroskop sapıtmaz, yalnızca çok yavaş kayar.
- **Kuzey:** Pusula yalnızca kuzeyi belirler. Bunun için son 5 saniyenin ortancası alınır ve ibre ona birkaç saniyede yavaşça yaklaşır.

Bu sayede:

- Pusulanın gidip gelmesi ibreye yansımaz. Simülasyonda ±18°'lik salınım ±2,5°'nin altına iniyor.
- Telefonu gerçekten çevirdiğinizde ibre anında döner.
- Kalibrasyon sonrasında kalıcı bir düzeltme gelirse birkaç saniyede benimsenir.

Jiroskobu olmayan telefonlarda eski yol aynen çalışır.

## 9. Ayarlar ve Açıklamalar

- **Başlık:** "Ayarlar ve Açıklamalar".
- **Alt yazı:** "Görünüm ve bildirim ayarları, widgetlar".
- **Uygulama hakkında:** "Camideyiz Biz · Namaz vakitleri, günlük ayet ve hadis, zikir ve dualar, kerahet açıklamaları, kıble, galeri."
- **Kaynak açıklamaları:** MET Norway ve Kur'an kaynak notları Ayarlar'dan kaldırıldı. Lisansları kaynağın anılmasını istediği için bu notlar ilgili sayfaların en altına taşındı:
  - Hava durumu kaynağı, hava durumu sayfasının en altında.
  - Tanzil kaynağı, Kur'an sure listesinin en altında.
- **Tesbihat:** Açıklama yok. Ayetel Kürsi meali, uygulamadaki Kur'an'ın Bakara 255 için gösterdiği Diyanet İşleri mealinin aynısıdır; ikisinin aynı kaldığını bir kontrol doğrular.
- **Widget logoları:** Tüm widgetlarda ve paylaşım kartlarında, ana sayfadaki orijinal logo kendi renkleriyle görünür. Parlama ya da renk dönüşümü yoktur.

## 10. Widget geri sayımı sıfırda durur

Ekran görüntüsü: 1×1 widget, İmsak'tan saatler sonra hâlâ "İmsak 06:37 · Kalan 0-5:42:3" gösteriyordu. Android'in geri sayımı sıfırda kendiliğinden durmaz; widget yeniden çizilmezse eksiye geçer.

- **Her widget türü kendi başına çizilir.** Bir tür çizilirken hata verirse, ondan sonra gelen türler (1×1'ler en sonda) artık eski görüntüde kalmaz. Hata veren tür bir sonraki vakit geçişinde, çember turunda ya da başlatıcı güncellemesinde yeniden denenir.
- **Her geri sayımın bittiği saniyeye bir yenileme kurulur.** Bu hem sıradaki vakit hem de kerahet satırı için geçerlidir; kayıtlı takvim bitmiş olsa bile kurulur.
- **20 saniyede yanıt vermeyen çizim işi silinir.** Sonraki her geçiş, gelmeyecek bir çizimi beklemek yerine widget'ı yeniden çizer.
- **Güncellemeden sonra tüm widgetlar bir kez baştan çizilir** (marka sürümü 7).
