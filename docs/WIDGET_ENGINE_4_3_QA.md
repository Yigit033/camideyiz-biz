# Camideyiz Biz — Widget Engine 4.3 · Android QA

## Neler değişti

1. **Vakit geçişi tam dakikada.** Widget'ı bir sonraki vakte geçiren tek alarm, "Alarmlar ve hatırlatıcılar" izni varsa artık **kesin alarm** (`setExactAndAllowWhileIdle`) olarak tam yayımlanmış dakikada kurulur. Önceden kesin olmayan alarm Doze altında dakikalarca gecikebiliyor, `Chronometer` bu sürede eksiye düşebiliyordu (`−07:12`).
   - İzin yoksa eski yöntem (kesin olmayan alarm) güvenli yedek olarak kalır. İzin geri alınırsa `SecurityException` yakalanır ve yine yedek kullanılır.
   - Alarm artık `+1200 ms` gecikmeyle değil tam sınırda çalar. Sınıra 1,5 sn içinde düşen bir yenileme yeni vakti gösterir (`BOUNDARY_LEAD_MS`), böylece sayaç `−00:01` göstermez.
   - Kullanıcı izni sonradan verirse `SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED` yayını widget alıcısına da gelir ve alarm hemen kesin olarak yeniden kurulur.
   - Günde yaklaşık 7 alarm kurulur; dokuz widget türü tek alarmı paylaşır. Pil etkisi ihmal edilebilir düzeydedir.
2. **Sistem gece/gündüz modu anında uygulanır (Android 12+).** Uygulama teması "Sistem" iken widget'lar `values` / `values-night` takma adlarıyla (`*_auto` layout ve vurgu drawable'ları) çizilir. Renkler `RemoteViews.setColorInt(gündüz, gece)` ile verilir. Launcher, sistem modu değişince (zamanlanmış gün batımı dahil) widget'ı **uygulamayı uyandırmadan** doğru temayla yeniden çizer.
   - Açık/Koyu tema zorla seçildiyse veya cihaz Android 11 ve altıysa davranış eskisi gibidir.
   - Tema anahtarı `auto` sabit kaldığından gece/gündüz geçişi gereksiz yeniden çizim kuyruğa almaz.
3. **Çember widget'larının gerçek açık teması.** Mini, Premium 4×4 ve Kare 2×2 çemberin açık düzenleri önceden koyunun birebir kopyasıydı. Artık fildişi arka plan, lacivert yazı ve koyu altın sayaçla diğer widget'larla aynı paleti kullanırlar. Premium'un altı vakit satırı da temaya göre renklenir.
   - Çember bitmap'i temadan bağımsızdır (yarı saydam iz renkleri her iki zeminde okunur). Tek önbelleklenmiş bitmap tüm temalara hizmet eder.
4. **Widget seçme ekranında önizleme ve açıklama (Android 12+).** Dokuz widget'ın her birine `previewLayout` ve tek satırlık Türkçe açıklama eklendi. Önizlemeler gerçek layout'tur. Altı satırlı tasarımlarda yalnız **vakit adları** görünür; uydurma saat gösterilmez (`--:--`). Çemberlerde boş delik yerine "takvim bekleniyor" durumuyla aynı nötr iz görünür.
5. **"En yeni kazanır" render kuyruğu.** Bitmap ve RemoteViews kuyrukları doluyken yeni iş reddedilip hata yazılmıyordu; artık kuyruğun başındaki (zaten geçersiz) en eski iş atılıyor ve onun `goAsync` tamamlaması hemen çalışıyor. Atılan işin widget aileleri kalıcı imzalarına göre kirli kaldığından, yeni nesil onları yeniden çizer. Tanı: `nativeRenderQueueEvicted`.
6. **Widget Durumu paneli.** Başlık "Widget Durumu" oldu. Kurulu widget varken geçiş kesin değilse tek dokunuşla "Alarmlar ve hatırlatıcılar" ayarını açan bir uyarı gösterilir. Ayrıntılarda "Vakit geçiş hassasiyeti" ve okunabilir tema adı yer alır.
7. `BRAND_VERSION=4`: yeni APK kurulunca tüm kurulu widget'lar bir kez temiz yeniden çizilir. JS tarafındaki `WIDGET_BRAND_ASSET_VERSION` ile eşitliği artık `verify-widget-headless-gate.mjs` zorunlu kılar. Eşleşmezse arka plan görevi her seferinde ağır takvim motorunu yükler.

İş parçacığı modeli değişmedi: ana thread ve React Native modül kuyruğu yalnız iş kuyruğa alır. Koordinatör, bitmap render ve RemoteViews dispatcher ayrı, sınırlı, düşük öncelikli tek thread'lerdir. Yeni JS zamanlayıcı, ağ isteği, bağımlılık veya Supabase/Diyanet değişikliği yoktur.

## Yerel doğrulama (yapıldı)

```powershell
npm test
npm run typecheck
node scripts/verify-widget-engine43.mjs
node scripts/verify-widget-designs.mjs
node scripts/verify-widget-engine4.mjs
node scripts/verify-widget-engine41.mjs
node scripts/verify-widget3-contracts.mjs
node --experimental-strip-types scripts/verify-widget-headless-gate.mjs
node --experimental-strip-types scripts/verify-widget-native-runtime.mjs
node --experimental-strip-types scripts/verify-widget-foreground-gate.mjs
```

Ek olarak widget kaynakları `aapt2` ile derlenip bağlandı (47 kaynak). React köprüsü hariç 15 widget Java dosyası `javac` ile `android-36` SDK'sına karşı derlendi. Gradle Release derlemesi ve cihaz testi bu kontrollerin yerine geçmez.

## APK

```powershell
cd C:\active_projects\camideyiz-biz
git switch feat/widgets-and-prayer-alerts-2
git pull --ff-only origin feat/widgets-and-prayer-alerts-2
powershell -ExecutionPolicy Bypass -File .\scripts\build-android-windows.ps1 -CheckoutPath C:\cb
```

Native Java, XML, `values-night` ve manifest değiştiği için **yeni APK şarttır**; OTA yetmez.

## Cihaz test matrisi

1. **Tam dakikada geçiş:** "Widget ve Bildirimler" ekranında "Vakit geçiş hassasiyeti" değerini kontrol et. İzin yoksa uyarıya dokun, izni aç, geri dön; değer "Tam dakika" olmalı. Bir vakit girişini ekran açıkken izle: sayaç 00:00'da yeni vakte geçmeli ve hiç `−` göstermemeli. Ekran kapalı 10+ dakika bekleyip (Doze) bir vakit sınırından sonra aç; widget doğru vakitte olmalı.
2. **İzin yokken:** İzni kapat; widget yine çalışmalı, panel "Yaklaşık" göstermeli. Geçiş en geç ~30 dk içinde (launcher yenilemesi) düzelmeli.
3. **Gece/gündüz (Android 12+):** Uygulama teması "Sistem". Hızlı ayarlardan karanlık modu aç/kapat; dokuz widget'ın hepsi **uygulamayı açmadan** anında tema değiştirmeli. Seçili vakit vurgusu (günlük, şerit, premium) her iki temada doğru renkte olmalı.
4. **Zorla tema:** Uygulamada Açık sonra Koyu seç; sistem modundan bağımsız uygulanmalı.
5. **Çember açık tema:** Mini, Premium 4×4 ve Kare 2×2 açık temada fildişi zemin; yazılar ve altın sayaç okunaklı; çember izi görünür ama baskın değil.
6. **Widget seçme ekranı:** Dokuz widget farklı önizleme ve açıklamayla görünmeli; önizlemede uydurma saat yok. (Bazı OEM launcher'lar `previewLayout` desteklemeyip uygulama simgesini gösterebilir.)
7. **Regresyon:** İlçe değişimi, reboot, saat dilimi değişimi, uçak modu, hızlı ekle/kaldır, gece yarısı. Eski ilçe saatleri geri gelmemeli; `nativeRenderQueueRejected` 0 kalmalı.
8. **Performans:** Widget'lar kuruluyken 5 soğuk açılış, ön plana dönüş ve kaydırma; Engine raporundaki kuyruk bekleme süreleri 4.2 ile karşılaştırılmalı.

## Widget Tasarım 8.0: alanı dolduran düzen

İlk cihaz testinde (ColorOS, açık tema) içerik, launcher'ın verdiği hücreden bağımsız sabit sp boyutlarında kaldı. 4×2 odak ve 2×2 widget'larda büyük boş bantlar oluştu, 1×2 dikeyde "KALAN SÜ…" ve "7:58:…" kesildi.

- **Otomatik yazı boyutu:** Geri sayımlar ve ana metinler `autoSizeTextType="uniform"` ile, ağırlıklı (kesin boyutlu) kutularına sığacak kadar büyür veya küçülür. Kesilme (`…`) yerine küçülme uygulanır. Android 8+ gerekir; Android 7'de varsayılan sp boyutları kullanılır.
- **Taban + büyüme:** Sayaç şeritleri sabit yükseklik yerine "en az X dp + ağırlık" kullanır. Küçük launcher'da hiçbir şey ezilmez, büyük hücrede sayaç büyür. Örneğin günlük şerit 38dp + 0,25, altı vakit şeridi 40dp + 0,25, mini çember 30dp + 0,12, premium alt şerit 46dp + 0,06.
- **Çember içi yazılar:** Çember içindeki yazılar, çember çerçevesinin sabit bir **oranı** olan bir kutuda (ağırlıklı boşluklarla) ölçeklenir. Çember büyüdükçe yazı da büyür ve çemberin iç halkasında kalır.
- **Daha büyük çember:** Bitmap içindeki saydam kenar azaltıldı. Çember yarıçapı 224px'te 0,376 → 0,43, 432px'te 0,346 → 0,44 oldu; dış halka ve aktif hale bitmap içinde kalır.
- **Hiyerarşi her boyutta korunur:** Hiçbir ikincil yazının üst boyut sınırı geri sayımınkini geçemez (`verify-widget-designs.mjs`).
- **Tek kaynaklı tema:** Açık layout'lar artık `scripts/sync-widget-light-layouts.mjs` ile koyu layout'tan, tek renk token tablosuyla **üretilir**. CI, Windows APK betiği ve Android iş akışı `--check` ile farkı reddeder. Yeni bir renk eklenirse açık karşılığı tabloya tanımlanmadıkça betik hata verir.
- **Logo:** Sahibinin verdiği widget logosu (SHA kilitli) koyu, opak bir kare görseldir. Açık temada koyu bir rozet gibi görünür. Daha zarif bir açık tema için aynı logonun şeffaf arka planlı sürümü sağlanmalıdır; görsel izinsiz değiştirilmedi.

Cihazda bakılacaklar: 1×1, 1×2, 2×2 ve 4×2 widget'ları launcher'da en küçük ve büyütülmüş hâlleriyle dene. Hiçbir metin `…` ile kesilmemeli. Geri sayım her boyutta en baskın öğe olmalı. Çember içi yazı halkaya değmemeli. Büyük hücrede üst/alt boş bant kalmamalı.

## Widget Tasarım 8.1: kesilmeyen sayaç ve temaya özel logo

- **Kök neden:** 8.0 cihaz testinde geri sayımlar "7:29:…" olarak kesildi. Chronometer'larda `singleLine="true"` vardı. `singleLine`, TextView'i yatay kaydırılabilir yapar; Android'in otomatik boyutlandırması da bu durumda genişliği sınırsız sayıp boyutu yalnız yüksekliğe göre seçer. `maxLines="1"` kullanan normal yazılar bu yüzden doğru ölçekleniyordu.
- **Düzeltme:** Tüm Chronometer'lar `maxLines="1"` kullanır. `verify-widget-designs.mjs` widget layout'larında `singleLine` kullanımını tamamen reddeder.
- **Temaya özel logo:** Opak, koyu kare rozet kaldırıldı (`widget-brand-lockup.png`). Her tema için şeffaf amblem + wordmark eklendi:
  - **Koyu:** Splash'teki parlak cyan amblem. Widget zemini splash'ten açık olduğu için zayıf zemin pikselleri ayıklandı; kutu izi oluşmaz.
  - **Açık:** Aynı siluet, keskin kenarlarla ve gölgelendirmeyi koruyan koyu mavi (azure) ton eşlemesiyle; fildişi kartta okunur.
- Amblemler `scripts/build-widget-marks.mjs` ile onaylı ikondan türetilmiş `splash-mark.png`'den piksel işlemleriyle üretilir; yeniden çizim yoktur. CI ve Windows APK betiği `--check` ile birebir eşleşmeyi doğrular. Açık layout'lar eşleme tablosu sayesinde açık amblemi otomatik kullanır.
- `BRAND_VERSION=5`, JS tarafındaki `WIDGET_BRAND_ASSET_VERSION` ile birlikte artırıldı; kurulu widget'lar yeni APK'da temiz yeniden çizilir.

## Eksi geri sayım düzeltmesi (08.12.2026)

Sahibinden gelen geri bildirim: 1×1 widget Akşam 17:55'ten sonra "Kalan −13:44" gösterdi.

- **Kök neden:** Geri sayımı launcher'daki Chronometer yürütür. Vakit geçişinde widget yeniden çizilmezse sayaç sıfırı geçip eksiye iner; RemoteViews'te sayacı sıfırda durdurmanın yolu yoktur. Kesin alarm izni yoksa geçiş alarmı `setAndAllowWhileIdle` ile kuruluyordu. Bu çağrı sistemin sezgisel penceresine düşer ve alarm **bir saate kadar** gecikebilir.
- **Düzeltme 1, sınırlı pencere:** İzin yoksa geçiş artık `setWindow(RTC_WAKEUP, vakit, 60 sn)` ile kurulur. Android 12+ bu pencereyi en fazla 10 dakikaya genişletir; saatlik gecikme ortadan kalkar. Doze'da `setWindow` ekran açılınca teslim edilir. Ayrı bir istek koduyla (41047) kurulan `setAndAllowWhileIdle` ikizi, cihaz tamamen uykudayken de geçişin gelmesini sağlar. İlk gelen alarm widget'ı yeniden çizer ve sonraki geçişi kurarken iki alarmı da iptal eder.
- **Düzeltme 2, ana sayfa kartı:** Ana sayfaya bir widget eklenmiş ve "Alarmlar ve hatırlatıcılar" izni kapalıysa, ana sayfada Günün Seçkisi'nin üstünde "Widget vakti tam dakikasında değiştirsin" kartı ve **İzin ver** düğmesi görünür. İzin verilince kart kaybolur ve widget'lar `SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED` ile kesin alarma geçer. "×" kartı 7 gün gizler. Kart, uygulamaya her dönüşte yeniden kontrol edilir.
- **Kapı:** `verify-widget-engine43.mjs` iki alarmı, pencere süresini, eski sezgisel çağrının geri gelmemesini ve kartın koşullarını doğrular.

Cihazda bakılacaklar:

1. İzin kapalıyken 1×1 widget ekle. Uygulamayı açınca kart görünmeli.
2. **İzin ver**'e dokun, izni aç, geri dön. Kart kaybolmalı.
3. Bir vakit geçişinde widget tam dakikasında bir sonraki vakte geçmeli; "Kalan" hiçbir zaman eksiye inmemeli.

## Bilinen sınırlar

- Kesin alarm Android 12+ cihazda kullanıcının verdiği "Alarmlar ve hatırlatıcılar" iznine bağlıdır. İzin yoksa geçiş en fazla sistemin 10 dakikalık penceresi kadar gecikebilir. Bazı üreticilerin (MIUI, ColorOS) agresif pil yönetimi alarmları yine geciktirebilir.
- Gece/gündüz anlık değişimi launcher'ın RemoteViews'i yeniden şişirmesine dayanır (AOSP/Pixel/One UI). Gerçek cihazda doğrulanmalıdır.
- Android 11 ve altında sistem teması değişimi bir sonraki vakit geçişinde veya uygulama açılışında uygulanır.
