/**
 * The home-screen widgets a person can add, as the Widgetlar screen lists
 * them (owner, 08.12.2026, Notlar-2 §12). One entry per widget the Android
 * picker shows: plugins/withWidgetBoundaryBridge.js PROVIDERS without
 * hidden:true (scripts/verify-widget-native-runtime.mjs pins the match).
 */
export type WidgetCatalogEntry={
  /** Native provider class, as in PROVIDERS. */
  provider:string;
  /** The name the phone's widget picker shows. */
  title:string;
  /** Cells it takes when added: columns × rows. */
  cols:number;rows:number;
  /** Largest it can be stretched to, when it can be. */
  maxCols?:number;maxRows?:number;
  /** What is on it. */
  shows:string;
  /** When to pick it over the others. */
  pick:string;
};

export const WIDGET_CATALOG:readonly WidgetCatalogEntry[]=[
  // The 1×1s first, side by side on the screen (Notlar-2 §12, 08.12.2026).
  {provider:'CompactPrayerWidgetProvider',title:'Tekli Vakit',cols:1,rows:1,
    shows:'Logo, sıradaki vaktin adı ve saati, altında kalan süre.',
    pick:'Saati ve kalan süreyi tek karede birlikte görmek için.'},
  {provider:'CountdownTileWidgetProvider',title:'Kalan Süre 1×1',cols:1,rows:1,
    shows:'Sıradaki vaktin simgesi ve adı, altında iri kalan süre.',
    pick:'Yalnızca ne kadar kaldığını büyük rakamlarla görmek için.'},
  {provider:'NextTimeTileWidgetProvider',title:'Vakit Saati 1×1',cols:1,rows:1,
    shows:'Sıradaki vaktin simgesi, adı ve iri yazılmış saati.',
    pick:'Geri sayım olmadan, vaktin saatini sade görmek için.'},
  {provider:'RingTileWidgetProvider',title:'Mini Çember 1×1',cols:1,rows:1,
    shows:'Günün vakit çemberi, ortasında sıradaki vakit ve saati.',
    pick:'Ana sayfadaki çemberi tek karede görmek için.'},
  {provider:'NextWidePrayerWidgetProvider',title:'Sıradaki Vakit 2×1',cols:2,rows:1,
    shows:'Sıradaki vakit, büyük kalan süre, ilçe ve iki tarih.',
    pick:'Bir sıra yer ayırıp tarihleri de görmek için.'},
  {provider:'PrayerRowWidgetProvider',title:'Yatay Vakit Şeridi',cols:4,rows:1,maxCols:6,
    shows:'Altı vakit yan yana; ilçe, tarihler ve kalan süre.',
    pick:'Ekranın bir sırasında günün tüm vakitleri için.'},
  {provider:'PrayerColumnWidgetProvider',title:'Dikey Vakit Şeridi',cols:1,rows:4,maxRows:6,
    shows:'Altı vakit alt alta; uzattıkça kalan süre ve tarih eklenir.',
    pick:'Ekranın kenarındaki tek sütun için.'},
  {provider:'PrayerDayWidgetProvider',title:'Günlük Namaz Vakitleri',cols:4,rows:2,
    shows:'İlçe, tarihler, altı vakit ve sıradakine kalan süre.',
    pick:'Günün tamamını okunaklı bir listede görmek için.'},
  {provider:'PrayerStripWidgetProvider',title:'Altı Vakit Şeridi',cols:4,rows:2,
    shows:'Altı vakit tek şeritte, sıradaki vurgulu; altta kalan süre.',
    pick:'Vakitleri büyük kutucuklarda görmek için.'},
  {provider:'PrayerDialListWidgetProvider',title:'Vakit Çemberi Listeli',cols:4,rows:3,
    shows:'Ana sayfadaki vakit çemberi, solunda altı vakit.',
    pick:'Çemberi ve listeyi bir arada görmek için.'},
  {provider:'PremiumPrayerRingWidgetProvider',title:'Vakit Çemberi Premium',cols:4,rows:4,
    shows:'Büyük vakit çemberi, ortasında kalan süre ve altı vakit.',
    pick:'Ana ekranın vitrini olsun diye.'},
];

/** "1×1", "4×1 – 6×1", "1×4 – 1×6". */
export function widgetSizeLabel(entry:WidgetCatalogEntry):string{
  const base=entry.cols+'×'+entry.rows;
  const cols=entry.maxCols??entry.cols,rows=entry.maxRows??entry.rows;
  return cols===entry.cols&&rows===entry.rows?base:base+' – '+cols+'×'+rows;
}
