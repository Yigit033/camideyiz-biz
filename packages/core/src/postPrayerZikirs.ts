import {TESBIHAT,type DevotionText} from './prayerDevotions.ts';

/**
 * Zikirler (owner, Notlar-2 §6, 08.12.2026): "Namazdan Sonra Yapılacak
 * Dualar" of sahihhadisler.com (Mustafa Kurudirek), its 21 steps in its
 * order and with its counts and times; "Türkçeleri, okunuşları eksik
 * olabilir burada": the page gives the Arabic, and a meaning only for the
 * Seyyidü'l-istiğfâr, so the reading and meaning of the others are added.
 *
 * - A step the tesbihat already has (istiğfar, selam duası, the 33s, the
 *   tevhid, Âyetü'l-Kürsî) is the tesbihat's own text, checked against
 *   Diyanet's, so the app reads the same everywhere.
 * - The page's evident slips are mended to the hadith's wording: "لاَ إِلَهِ"
 *   for لَا إِلَهَ (steps 4, 5), a fatha on an elif (تَباَرَكْتَ, إِياَّهُ,
 *   فاَغْفِرْ), "الْمَصِيرَ" for الْمَصِيرُ, and in step 21 the closing
 *   sığınma written twice (Ebû Dâvûd, Edeb 110, has it once).
 * - The muavvizât (step 10) are Tanzil's Arabic and the Diyanet İşleri
 *   meal from the app's Qur'an, verbatim; scripts/verify-quran-data.mjs
 *   checks them against it.
 */
export type ZikirSection='every'|'morningEvening'|'optional';
export type PostPrayerZikir=DevotionText&{
  id:string;name:string;section:ZikirSection;
  /** How many times, as the page says it: "3 kere", "33 kere". */
  count:string;
  /** After which prayer, when not after every one. */
  when?:string;
  /** A sura the app's Qur'an can open. */
  sura?:number;
};

export const ZIKIR_SECTIONS:readonly {key:ZikirSection;title:string}[]=[
  {key:'every',title:'Her namazdan sonra'},
  {key:'morningEvening',title:'Sabah ve akşam namazlarından sonra'},
  {key:'optional',title:'Dileyenler için'},
];

function tesbihat(id:string):DevotionText&{name:string}{
  const step=TESBIHAT.find(item=>item.id===id);
  if(!step)throw new Error('No tesbihat step '+id);
  const {name,arabic,reading,meaning}=step;
  return {name,arabic,reading,meaning};
}

const TEVHID=tesbihat('tevhid');

export const POST_PRAYER_ZIKIRS:readonly PostPrayerZikir[]=[
  {
    id:'tekbir',section:'every',name:'Tekbir',count:'1 kere',when:'Selam verince ilk önce',
    arabic:'اللَّهُ أَكْبَرُ',
    reading:'Allâhu ekber',
    meaning:'Allah en büyüktür.',
  },
  {...tesbihat('istigfar'),id:'istigfar',section:'every',count:'3 kere'},
  {...tesbihat('selam'),id:'selam',section:'every',count:'1 kere'},
  {
    id:'la-mania',section:'every',name:'Lâ Mâni‘a',count:'1 kere',
    arabic:'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ وَلَا مُعْطِيَ لِمَا مَنَعْتَ وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ',
    reading:'Lâ ilâhe illallâhü vahdehû lâ şerîke leh, lehü’l-mülkü ve lehü’l-hamdü ve hüve alâ külli şey’in kadîr. Allâhümme lâ mâni‘a limâ a‘tayte ve lâ mu‘tiye limâ mena‘te ve lâ yenfe‘u ze’l-ceddi minke’l-cedd.',
    meaning:'Allah’tan başka ilâh yoktur; O tektir, ortağı yoktur. Mülk O’nundur, hamd O’na mahsustur. O’nun gücü her şeye yeter.\n\nAllah’ım! Senin verdiğine engel olacak, engellediğini verecek kimse yoktur. Hiçbir varlık sahibine varlığı, Sana karşı fayda vermez.',
  },
  {
    id:'la-havle',section:'every',name:'Lâ Havle ve Lâ Kuvvete',count:'1 kere',
    arabic:'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَلَا نَعْبُدُ إِلَّا إِيَّاهُ، لَهُ النِّعْمَةُ وَلَهُ الْفَضْلُ وَلَهُ الثَّنَاءُ الْحَسَنُ، لَا إِلَهَ إِلَّا اللَّهُ مُخْلِصِينَ لَهُ الدِّينَ وَلَوْ كَرِهَ الْكَافِرُونَ',
    reading:'Lâ ilâhe illallâhü vahdehû lâ şerîke leh, lehü’l-mülkü ve lehü’l-hamdü ve hüve alâ külli şey’in kadîr. Lâ havle ve lâ kuvvete illâ billâh. Lâ ilâhe illallâhü ve lâ na‘büdü illâ iyyâh. Lehü’n-ni‘metü ve lehü’l-fadlü ve lehü’s-senâü’l-hasen. Lâ ilâhe illallâhü muhlisîne lehü’d-dîne ve lev kerihe’l-kâfirûn.',
    meaning:'Allah’tan başka ilâh yoktur; O tektir, ortağı yoktur. Mülk O’nundur, hamd O’na mahsustur. O’nun gücü her şeye yeter. Güç ve kuvvet ancak Allah’ın yardımıyladır.\n\nAllah’tan başka ilâh yoktur; biz yalnız O’na kulluk ederiz. Nimet O’nundur, lütuf O’nundur, güzel övgü O’na yaraşır. Allah’tan başka ilâh yoktur; kâfirler hoşlanmasa da biz dini yalnız O’na has kılarız.',
  },
  {
    id:'einni',section:'every',name:'Allâhümme E‘innî',count:'1 kere',
    arabic:'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
    reading:'Allâhümme e‘innî alâ zikrike ve şükrike ve husni ‘ibâdetik.',
    meaning:'Allah’ım! Seni anmak, Sana şükretmek ve Sana güzelce kulluk etmek için bana yardım et.',
  },
  {...tesbihat('subhanallah'),id:'subhanallah',section:'every',count:'33 kere'},
  {...tesbihat('elhamdulillah'),id:'elhamdulillah',section:'every',count:'33 kere'},
  {...tesbihat('allahu-ekber'),id:'allahu-ekber',section:'every',count:'33 kere'},
  {...TEVHID,id:'tevhid',section:'every',count:'1 kere'},
  {...tesbihat('ayetel-kursi'),id:'ayetel-kursi',section:'every',count:'1 kere'},
  {
    id:'ihlas',section:'morningEvening',name:'İhlâs Suresi',count:'3 kere',sura:112,
    arabic:'قُلْ هُوَ اللَّهُ أَحَدٌ اللَّهُ الصَّمَدُ لَمْ يَلِدْ وَلَمْ يُولَدْ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ',
    reading:'Kul hüvallâhü ehad. Allâhü’s-samed. Lem yelid ve lem yûled. Ve lem yekün lehû küfüven ehad.',
    meaning:'De ki: O Allah bir tektir. Allah her şeyden müstağni ve her şey O\'na muhtaçtır. O doğurmamış ve doğmamıştır. Hiçbir şey O\'na denk değildir.',
  },
  {
    id:'felak',section:'morningEvening',name:'Felak Suresi',count:'3 kere',sura:113,
    arabic:'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ مِنْ شَرِّ مَا خَلَقَ وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ',
    reading:'Kul e‘ûzü bi-rabbi’l-felak. Min şerri mâ halak. Ve min şerri ğâsikın izâ vekab. Ve min şerri’n-neffâsâti fi’l-‘ukad. Ve min şerri hâsidin izâ hased.',
    meaning:'De ki: "Yaratıkların şerrinden, bastırdığı zaman karanlığın şerrinden, düğümlere nefes eden büyücülerin şerrinden, hased ettiği zaman hasedcilerin şerrinden, tan yerini ağartan Rabbe sığınırım."',
  },
  {
    id:'nas',section:'morningEvening',name:'Nâs Suresi',count:'3 kere',sura:114,
    arabic:'قُلْ أَعُوذُ بِرَبِّ النَّاسِ مَلِكِ النَّاسِ إِلَٰهِ النَّاسِ مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ مِنَ الْجِنَّةِ وَالنَّاسِ',
    reading:'Kul e‘ûzü bi-rabbi’n-nâs. Meliki’n-nâs. İlâhi’n-nâs. Min şerri’l-vesvâsi’l-hannâs. Ellezî yüvesvisü fî sudûri’n-nâs. Mine’l-cinneti ve’n-nâs.',
    meaning:'De ki: "İnsanlardan ve cinlerden ve insanların gönüllerine vesvese veren o sinsi vesvesecinin şerrinden, insanların Tanrısı, insanların Hükümranı ve insanların Rabbi olan Allah\'a sığınırım."',
  },
  {
    id:'kelimatillah',section:'morningEvening',name:'E‘ûzü bi-Kelimâtillâh',count:'3 kere',
    arabic:'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ، بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    reading:'E‘ûzü bi-kelimâtillâhi’t-tâmmâti min şerri mâ halak. Bismillâhillezî lâ yedurru mea’smihî şey’ün fi’l-ardı ve lâ fi’s-semâi ve hüve’s-semî‘u’l-‘alîm.',
    meaning:'Yarattığı şeylerin kötülüğünden Allah’ın eksiksiz kelimelerine sığınırım.\n\nAdı anıldığında yerde ve gökte hiçbir şeyin zarar veremediği Allah’ın adıyla. O, her şeyi işitendir, her şeyi bilendir.',
  },
  {
    id:'ilmen-nafia',section:'optional',name:'İlmen Nâfi‘a',count:'1 kere',when:'Sabah namazından sonra',
    arabic:'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا وَرِزْقًا طَيِّبًا وَعَمَلًا مُتَقَبَّلًا',
    reading:'Allâhümme innî es’elüke ‘ilmen nâfi‘an ve rızkan tayyiben ve ‘amelen mütekabbelâ.',
    meaning:'Allah’ım! Senden faydalı ilim, temiz rızık ve kabul olunmuş amel isterim.',
  },
  {...tesbihat('istigfar'),id:'istigfar-yuz',section:'optional',count:'100 kere'},
  {...TEVHID,id:'tevhid-yuz',section:'optional',count:'100 ya da 10 kere',
    when:'Sabah namazından sonra 100, akşam namazından sonra 10 kere'},
  {
    id:'subhanallahi-ve-bihamdihi',section:'optional',name:'Sübhânallâhi ve Bihamdihî',count:'100 ya da 10 kere',
    when:'Sabah ve akşam namazından sonra',
    arabic:'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    reading:'Sübhânallâhi ve bi-hamdihî',
    meaning:'Allah’ı hamd ile tenzih ederim.',
  },
  {
    id:'adede-halkihi',section:'optional',name:'Sübhânallâhi Adede Halkıhî',count:'3 kere',when:'Sabah namazından sonra',
    arabic:'سُبْحَانَ اللَّهِ عَدَدَ خَلْقِهِ، سُبْحَانَ اللَّهِ رِضَا نَفْسِهِ، سُبْحَانَ اللَّهِ زِنَةَ عَرْشِهِ، سُبْحَانَ اللَّهِ مِدَادَ كَلِمَاتِهِ',
    reading:'Sübhânallâhi adede halkıhî, sübhânallâhi rızâ nefsihî, sübhânallâhi zinete arşihî, sübhânallâhi midâde kelimâtihî.',
    meaning:'Yarattıklarının sayısınca Allah’ı tenzih ederim. Kendisinin razı olacağı kadar Allah’ı tenzih ederim. Arşının ağırlığınca Allah’ı tenzih ederim. Kelimelerinin mürekkebi miktarınca Allah’ı tenzih ederim.',
  },
  {
    id:'seyyidul-istigfar',section:'optional',name:'Seyyidü’l-İstiğfâr',count:'1 kere',when:'Sabah ve akşam namazından sonra',
    arabic:'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    reading:'Allâhümme ente rabbî lâ ilâhe illâ ente, halaktenî ve ene ‘abdük, ve ene alâ ‘ahdike ve va‘dike mestata‘tü. E‘ûzü bike min şerri mâ sana‘tü. Ebûü leke bi-ni‘metike aleyye ve ebûü bi-zenbî, fağfir lî, fe-innehû lâ yağfiru’z-zünûbe illâ ent.',
    meaning:'Ey Allah’ım! Sen benim Rabbimsin. Senden başka hiçbir ilah yoktur. Beni sen yarattın ve ben senin kulunum. Gücümün yettiği şeylerde sana verdiğim ahd ve va’d üzereyim. Yaptığım şeylerin şerrinden sana sığınırım.\n\nSenin benim üzerindeki nimetini itiraf ediyorum ve günahlarımı da itiraf ediyorum. Beni bağışla. Kuşkusuz ki, günahları ancak sen bağışlarsın.',
  },
  {
    id:'ya-hayyu',section:'optional',name:'Yâ Hayyu Yâ Kayyûm',count:'1 kere',when:'Sabah ve akşam namazından sonra',
    arabic:'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ',
    reading:'Yâ Hayyu yâ Kayyûm, bi-rahmetike esteğîs. Aslih lî şe’nî küllehû ve lâ tekilnî ilâ nefsî tarfete ‘ayn.',
    meaning:'Ey diri olan, her şeyi ayakta tutan Allah! Rahmetinle yardım dilerim. Bütün işlerimi düzelt; beni göz açıp kapayıncaya kadar bile nefsimle baş başa bırakma.',
  },
  {
    id:'bike-asbahna',section:'optional',name:'Bike Asbahnâ',count:'1 kere',when:'Sabah namazından sonra',
    arabic:'اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ',
    reading:'Allâhümme bike asbahnâ ve bike emseynâ ve bike nahyâ ve bike nemûtü ve ileyke’l-masîr.',
    meaning:'Allah’ım! Seninle sabaha erdik, Seninle akşama erdik. Seninle yaşar, Seninle ölürüz. Dönüş de Sanadır.',
  },
  {
    id:'bike-emseyna',section:'optional',name:'Bike Emseynâ',count:'1 kere',when:'Akşam namazından sonra',
    arabic:'اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ',
    reading:'Allâhümme bike emseynâ ve bike asbahnâ ve bike nahyâ ve bike nemûtü ve ileyke’n-nüşûr.',
    meaning:'Allah’ım! Seninle akşama erdik, Seninle sabaha erdik. Seninle yaşar, Seninle ölürüz. Diriliş de Sanadır.',
  },
  {
    id:'afini',section:'optional',name:'Allâhümme Âfinî',count:'3 kere',when:'Sabah ve akşam namazından sonra',
    arabic:'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَهَ إِلَّا أَنْتَ',
    reading:'Allâhümme ‘âfinî fî bedenî, Allâhümme ‘âfinî fî sem‘î, Allâhümme ‘âfinî fî basarî, lâ ilâhe illâ ent. Allâhümme innî e‘ûzü bike mine’l-küfri ve’l-fakr, ve e‘ûzü bike min ‘azâbi’l-kabr, lâ ilâhe illâ ent.',
    meaning:'Allah’ım! Bedenime afiyet ver. Allah’ım! Kulağıma afiyet ver. Allah’ım! Gözüme afiyet ver. Senden başka ilâh yoktur.\n\nAllah’ım! Küfürden ve fakirlikten Sana sığınırım; kabir azabından Sana sığınırım. Senden başka ilâh yoktur.',
  },
];
