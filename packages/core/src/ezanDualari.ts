import type {DevotionText} from './prayerDevotions.ts';

/**
 * Ezan Duaları (owner, Notlar-2 §7, 08.12.2026): hadiths 3, 4 and 5 of
 * resulullah.org's "Ezan Duyulduğunda Okunacak Dualar", with the page's
 * reading, meaning and references. The page's slips are mended: in the
 * Arabic "مَحْمُدًانِ الَّذِى" (مَحْمُودًا الَّذِي), a stray madda over
 * التَّامَّةِ and الْقَائِمَةِ, "وَبَمُحَمَّدٍ" (وَبِمُحَمَّدٍ); in the reading
 * "fağfîr" (fağfir). The vesîle duası keeps "ve'd-derecete'r-refî'a" as the
 * page and Türkiye's common text have it.
 */
export type EzanDuasi=DevotionText&{
  id:string;name:string;
  /** When it is read. */
  when:string;
  /** The hadith, as the page gives it. */
  hadith:string;
  /** Where the hadith is, as the page cites it. */
  source:string;
};

export const EZAN_DUALARI:readonly EzanDuasi[]=[
  {
    id:'vesile',name:'Ezan Duası',when:'Ezan bittikten sonra',
    hadith:'Câbir b. Abdullah’ın rivayetine göre Resûlullah ﷺ buyurdu: “Ezanı duyduğu zaman şöyle diyen kişiye, kıyamet günü şefaatim ulaşır.”',
    source:'Buhârî, Ezân 8',
    arabic:'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ وَالدَّرَجَةَ الرَّفِيعَةَ وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ',
    reading:'Allâhümme rabbe hâzihi’d-da‘veti’t-tâmmeti ve’s-salâti’l-kâimeh, âti Muhammedeni’l-vesîlete ve’l-fadîlete ve’d-derecete’r-refî‘ah, veb‘ashü makâmen mahmûdeni’llezî ve‘adteh.',
    meaning:'Ey Allah’ım, ey bu kusursuz ve mükemmel davetin, kılınacak olan namazın sahibi Rabbim! Peygamberimiz Muhammed ﷺ Efendimize vesîleyi, fazileti ve yüksek dereceyi ver. O’nu, va‘dettiğin Makâm-ı Mahmûd’a yüceltip ulaştır.',
  },
  {
    id:'sehadet',name:'Şehadet Duası',when:'Ezan okunup bitince',
    hadith:'Sa‘d b. Ebî Vakkâs’ın rivayetine göre Resûlullah ﷺ buyurdu: “Ezanı duyduğu zaman şöyle diyenin günahları bağışlanır.”',
    source:'Müslim, Salât 13; Ebû Dâvûd, 525',
    arabic:'وَأَنَا أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ، رَضِيتُ بِاللَّهِ رَبًّا وَبِمُحَمَّدٍ رَسُولًا وَبِالْإِسْلَامِ دِينًا',
    reading:'Ve ene eşhedü en lâ ilâhe illallâhü vahdehû lâ şerîke leh. Ve eşhedü enne Muhammeden ‘abdühû ve rasûlüh. Radîtü billâhi rabben ve bi-Muhammedin rasûlen ve bi’l-İslâmi dînâ.',
    meaning:'Ben de şehadet ederim ki Allah’tan başka hiçbir ilâh yoktur. O tektir, O’nun ortağı ve benzeri yoktur. Yine şehadet ederim ki Muhammed ﷺ Efendimiz O’nun kulu ve rasûlüdür.\n\nBen Rabbim olarak Allah’ı, Peygamber olarak Hazreti Muhammed’i, din olarak İslâm’ı seçip kabul ettim.',
  },
  {
    id:'aksam',name:'Akşam Ezanı Duası',when:'Akşam ezanı okunurken',
    hadith:'Ümmü Seleme validemiz anlatıyor: “Resûlullah ﷺ, akşam ezanı okunduğu zaman şöyle dememi öğretti.”',
    source:'Ebû Dâvûd, 530',
    arabic:'اللَّهُمَّ إِنَّ هَذَا إِقْبَالُ لَيْلِكَ وَإِدْبَارُ نَهَارِكَ وَأَصْوَاتُ دُعَاتِكَ فَاغْفِرْ لِي',
    reading:'Allâhümme inne hâzâ ikbâlü leylike ve idbârü nehârike ve asvâtü du‘âtike fağfir lî.',
    meaning:'Allah’ım! Bu vakit, Senin gecenin yöneldiği, gündüzünün dönüp uzaklaştığı zamandır; bu ses Senin davetçilerinin sesidir. Senin mağfiretini dilerim, beni bağışla.',
  },
];
