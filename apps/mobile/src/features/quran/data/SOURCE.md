# Kur'an metni ve meali

Uygulamadaki Kur'an, Tanzil Projesi'nin dosyalarından **değiştirilmeden** üretilir (`scripts/build-quran-data.mjs`).

| Dosya | İçerik | SHA-256 (ayet satırları) |
|---|---|---|
| quran-simple-plain.txt | Tanzil Quran Text (Simple Plain, Version 1.1; durak işaretleri, secde ve hizb işaretleriyle), CC BY 3.0 | `47c46fdc6f8cafeb97472a063961bba0fd202df9c74e333eeafae5a3acaf8ec9` |
| tr.diyanet.txt | Diyanet İşleri meali (tr.diyanet), Tanzil.net | `86c1676bf1e655a87d57d1f04d3068513bbdd099eef84c437d7e4a63e5d4f6e3` |

Ayet satırları `sure|ayet|metin` biçiminde, satır sonu `\n` ile birleştirilip özetlenir; `scripts/verify-quran-data.mjs` aynı özeti üretilmiş dosyalardan yeniden hesaplar.

Tanzil'in şartları: metin değiştirilmez, kaynağı (Tanzil Projesi) açıkça belirtilir ve tanzil.net'e bağlantı verilir; telif notu türetilen her dosyada yer alır. Uygulamada kaynak, Ayarlar › Uygulama hakkında bölümünde belirtilir.
Yayından önce meal kullanımı için Diyanet İşleri Başkanlığı'ndan teyit alınması önerilir.
