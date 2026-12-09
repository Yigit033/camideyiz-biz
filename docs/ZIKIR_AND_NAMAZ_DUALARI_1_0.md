# Zikir ve Namaz Duaları 1.0

Sahibin isteği (04.12.2026): ana sayfaya, ayet ve hadis kartları gibi iki kart daha eklenecek. Ayetin altında namazlardan sonra çekilen zikirler, hadisin altında namazda okunan dualar olacak; ikisi de şık ve premium görünecek.

## Ana sayfa

"Günün Seçkisi" bölümü artık iki satır:

| Sol (ayetin kâğıdı) | Sağ (hadisin kâğıdı) |
|---|---|
| Ayet-i Celile | Hadis-i Şerif |
| **Zikir**: o anki tesbihat adımı Arapçasıyla, ilerleme çubuğu, "Bugün 2 kez tamamlandı" | **Namaz Duaları**: her gün sırayla bir dua, Arapçasının başı ve namazdaki yeri |

## Zikir sayfası (`/zikir`)

- **Tesbihat:** Din İşleri Yüksek Kurulu'nun tarif ettiği sıra izlenir:
  - 3 kere istiğfar;
  - selam duası;
  - Âyetü'l-Kürsî;
  - 33'er kere Sübhânallah, Elhamdülillâh ve Allâhu ekber;
  - yüze tamamlamak için tevhid.
- **Her adımda:** Arapça metin, okunuşu ve anlamı gösterilir. Altın halkaya dokunmak sayar; bir kez okunan metinlerde halkada "Okudum" yazar. Geri al, Atla ve Baştan düğmeleri var.
- **Tamamlanınca:** "Tesbihat tamamlandı · Allah kabul etsin." ve o gün kaç kez tamamlandığı gösterilir.
- **Zikirmatik:** Altı zikir arasından seçim yapılır (Sübhânallah, Elhamdülillâh, Allâhu Ekber, Lâ ilâhe illallah, Estağfirullah, Salavat). Hedef 33, 99, 100 ya da sınırsız; turlar ayrıca sayılır.
- **Hissedilir sayım:** Her dokunuşta hafif titreşim, bir adım bitince orta, tesbihat ya da bir tur bitince "başarılı" titreşimi. Sayfa açıkken ekran kararmaz.
- **Kayıt:** İlerleme telefonda saklanır (`@camideyiz/devotion/v1`). Uygulama kapansa da kalınan yerden devam edilir. Yeni gün başlayınca tesbihat ve günlük sayaç sıfırlanır.

## Namaz Duaları sayfası (`/namaz-dualari`)

- Sekiz dua, namazdaki sırasıyla: Sübhâneke, Ettehiyyâtü, Allâhümme Salli, Allâhümme Bârik, Rabbenâ Âtinâ, Rabbenağfirlî, Kunut Duası I ve II.
- Her duada: namazın neresinde okunduğu, ayetin koyu kâğıdında Arapçası, okunuşu ve anlamı. Gerekirse kısa bir not da çıkar ("Ve celle senâük" yalnızca cenaze namazında okunur).
- Önceki ve sonraki dua düğmeleri, paylaşma ve metin seçme var.

## Kaynaklar (hiçbir metin ezberden yazılmadı)

| Metin | Kaynak |
|---|---|
| Duaların okunuşu ve anlamı; Âyetü'l-Kürsî'nin okunuşu ve anlamı | *Namaz Sûrelerinin Türkçe Terceme ve Tefsiri*, A. Hamdi Akseki, Diyanet İşleri Başkanlığı Yayınları 22 / Cep Kitapları 96, 21. baskı, 2012, s. 65–72 |
| Duaların namazdaki yeri | Aynı kitap ve Diyanet *Namaz İlmihali* ("Namazın Kılınışı", "Vitir") |
| Tesbihatın sırası; selam duası ile tevhidin Arapçası ve anlamı | Din İşleri Yüksek Kurulu, "Namazlardan sonra tesbîhât nasıl yapılır?" (12.07.2017) |
| Selam duasının okunuşu | Namaz İlmihali |
| Duaların Arapçası | Polatlı Müftülüğü "Namaz Duaları" broşürüyle kelime kelime karşılaştırıldı |
| Âyetü'l-Kürsî'nin Arapçası (el-Bakara 2/255) | Tanzil Quran Text (Simple), değiştirilmeden. SHA-256 özeti testte sabit tutuluyor. Tanzil'in şartı gereği "Diğer › Uygulama hakkında" bölümünde bağlantısıyla anılıyor. |

## Cihazda kontrol

1. Ana sayfada iki satır var mı: üstte ayet ve hadis, altta zikir ve dualar? Kartlar aynı boyda mı?
2. Tesbihatı baştan sona sayın. Titreşimler ve "Tamamlandı" ekranı doğru mu? Uygulamayı kapatıp açınca kalınan yerden devam ediyor mu?
3. Zikirmatikte hedef değiştirilince sayaç ve turlar doğru mu?
4. Arapça metinler harekeleriyle düzgün ve okunaklı mı? Âyetü'l-Kürsî ekranda rahat okunuyor mu?
5. Açık ve koyu temada görünüm uygun mu?
