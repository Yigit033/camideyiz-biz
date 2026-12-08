/**
 * Zikir and Namaz Duaları (owner, 04.12.2026): the tesbihat after the
 * prayers and the prayers read inside the salah, shown as the home's
 * ayet/hadis cards are.
 *
 * Every text is quoted from Diyanet İşleri Başkanlığı, never written
 * from memory:
 * - Readings (okunuş) and meanings of the duas and of Âyetü'l-Kürsî:
 *   "Namaz Sûrelerinin Türkçe Terceme ve Tefsiri", A. Hamdi Akseki,
 *   Diyanet İşleri Başkanlığı Yayınları 22 / Cep Kitapları 96, 21st print,
 *   Ankara 2012, "Namazlarda Okunan Dualar", pp. 65–72.
 * - Where each dua is read: the same book, and Diyanet's Namaz İlmihali
 *   ("Namazın Kılınışı", "Vitir Namazı").
 * - The tesbihat's order, the selam duası and the tevhid, Arabic and
 *   meaning: Din İşleri Yüksek Kurulu, "Namazlardan sonra tesbîhât nasıl
 *   yapılır?" (12.07.2017). Readings of the selam duası: Namaz İlmihali.
 * - Arabic of the duas: checked word for word against Diyanet's müftülük
 *   leaflet "Namaz Duaları" (Polatlı Müftülüğü).
 * - Arabic of Âyetü'l-Kürsî (el-Bakara 2/255): Tanzil Quran Text (Simple Plain,
 *   with pause marks),
 *   verbatim, credited with a link in the app's "Uygulama hakkında".
 */
/** Tanzil's terms ask for its name and a link where its text is used. */
export const TANZIL_URL='https://tanzil.net/';

export type DevotionText={
  /** Fully vowelled Arabic. */
  arabic:string;
  /** Turkish reading (okunuş), as Diyanet prints it. */
  reading:string;
  /** Turkish meaning, as Diyanet prints it; paragraphs split by a blank line. */
  meaning:string;
};

export type NamazDuasi=DevotionText&{
  id:string;
  name:string;
  /** Where in the salah it is read. */
  when:string;
  /** A short ruling Diyanet prints beside the dua, if any. */
  note?:string;
};

export const NAMAZ_DUALARI:readonly NamazDuasi[]=[
  {
    id:'subhaneke',name:'Sübhâneke',
    when:'Namaza başlarken, iftitah tekbirinden sonra okunur.',
    arabic:'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالَى جَدُّكَ وَلَا إِلَهَ غَيْرُكَ',
    reading:'Sübhâneke’llâhümme ve bi hamdik. Ve tebârak’esmük. Ve te’âlâ ceddük. Ve lâ ilâhe ğayrük.',
    meaning:'Allah’ım! Sen eksik sıfatlardan pâk ve uzaksın. Seni dâima böyle takdîs eder ve överim; Senin adın mübarektir, azamet ve celâlin yüksektir. Seni öğmek yücedir ve Senden gayrı İlâh yoktur.',
    note:'“Ve celle senâük” kelimeleri sadece cenaze namazlarında okunur.',
  },
  {
    id:'tahiyyat',name:'Ettehiyyâtü',
    when:'Namazın her oturuşunda okunur.',
    arabic:'التَّحِيَّاتُ لِلَّهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
    reading:'Ettehıyyâtü lillâhi ve’s-salevâtü ve’t-tayyibâtü esselâmü ‘aleyke eyyühennebiyyü ve rahmetüllâhi ve berakâtühû esselâmü ‘aleynâ ve ‘alâ ‘ıbâdi’l-lâhi’s-sâlihîn. Eşhedü en lâ ilâhe illallâhü ve eşhedü enne Muhammeden ‘abdühû ve rasûlüh.',
    meaning:'Dil ile, beden ve mal ile olan ibâdetlerin hepsi yalnız Allahu Teâlâ’yadır. O’ndan başkasına ibâdet olmaz.\n\nEy mertebesi yüce olan Nebî “Muhammed”! Allah’ın rahmeti ve bereketleri ile selâm ve selâmetlik Sana olsun!\n\nSelâm ve selâmetlik bizim üzerimize ve Allah’ın iyi kullarına olsun!\n\nŞahadet ederim ki: Allah’tan başka İlâh yoktur; yine şahadet ederim ki; Muhammed O’nun kulu ve resûlü ‘elçisi’dir.',
  },
  {
    id:'salli',name:'Allâhümme Salli',
    when:'Son oturuşta Ettehiyyâtü’den sonra okunur.',
    arabic:'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
    reading:'Allâhümme salli alâ Muhammedin ve ‘alâ âli Muhammed. Kemâ salleyte ‘alâ İbrahîme ve ‘alâ âli İbrahîm. İnneke hamîdün mecîd.',
    meaning:'Allah’ım! Muhammed’e ve onun evlât ve etbaına (yakınlarına), İbrahim’e ve âline rahmet ettiğin gibi, rahmet et. Muhakkak ki Sen öğülmüş, öğülmeye lâyık ve şanlısın.',
  },
  {
    id:'barik',name:'Allâhümme Bârik',
    when:'Son oturuşta Allâhümme Salli’den sonra okunur.',
    arabic:'اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
    reading:'Allâhümme bârik ‘alâ Muhammedin ve ‘alâ âli Muhammed. Kemâ bârekte ‘alâ İbrahime ve ‘alâ âli İbrahim. İnneke hamîdün mecîd.',
    meaning:'Allah’ım! Muhammed’i ve âlini, İbrahim’i ve etbaını mübarek kıldığın gibi mübarek kıl. Şüphe yok ki, öğülmüş yalnız Sensin, gerçekten şan ve şeref sahibi de Sensin!',
  },
  {
    id:'rabbena-atina',name:'Rabbenâ Âtinâ',
    when:'Son oturuşta salavattan sonra okunur.',
    arabic:'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    reading:'Rabbenâ âtinâ fi’d-dünyâ haseneten ve fi’l âhirati haseneten ve kınâ ‘azâbe’n-nâr.',
    meaning:'Ey bizim Rabbimiz! Bize dünyada da iyilik ve güzellik, âhirette de iyilik, güzellik ver ve bizi, ey merhameti çok bol olan Allah’ım, rahmetinle ateş azabından koru.',
  },
  {
    id:'rabbenagfirli',name:'Rabbenağfirlî',
    when:'Son oturuşta Rabbenâ Âtinâ’dan sonra okunur.',
    arabic:'رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ',
    reading:'Rabbenağfirlî ve li vâlideyye ve lil-mü’minîne yevme yekûmü’l-hısâb.',
    meaning:'Ey bizim Rabbimiz! Herkesin hesabına bakıldığı gün beni, anamı ve babamı ve mü’minleri yarlığa; günahlarımızı affet.',
  },
  {
    id:'kunut-1',name:'Kunut Duası I',
    when:'Vitir namazının son rekâtında âyetten sonra okunur.',
    arabic:'اللَّهُمَّ إِنَّا نَسْتَعِينُكَ وَنَسْتَغْفِرُكَ وَنَسْتَهْدِيكَ وَنُؤْمِنُ بِكَ وَنَتُوبُ إِلَيْكَ وَنَتَوَكَّلُ عَلَيْكَ وَنُثْنِي عَلَيْكَ الْخَيْرَ كُلَّهُ نَشْكُرُكَ وَلَا نَكْفُرُكَ وَنَخْلَعُ وَنَتْرُكُ مَنْ يَفْجُرُكَ',
    reading:'Allahümme innâ neste’înüke ve nesteğfiruke ve nestehdîke ve nü’minü bike ve netûbü ileyke ve netevekkelü aleyke ve nüsnî ‘aleyke’l-hayra küllehû neşküruke ve lâ nekfüruke ve nahle’u ve netrukü men yefcürük.',
    meaning:'Allah’ım! Biz Senden yardım isteriz, günahlarımızı örterek bizi rüsvay etmemeni isteriz; râzı olduğun şeylere bizi hidâyet etmeni isteriz. Allah’ım, Sana îman ederiz, tövbe edip Sana döneriz; işlerimizde Sana dayanır ve Sana güveniriz; Seni överiz, bütün hayırların Sende olduğunu ikrar ederiz; verdiğin bunca nîmetlerden dolayı Sana şükrederiz ve nankörlük yapmayız. Sana karşı nankörlük eden fâcirleri bırakır ve ondan ayrılırız, onunla olan rabıtamızı keseriz.',
  },
  {
    id:'kunut-2',name:'Kunut Duası II',
    when:'Vitir namazının son rekâtında, birinci Kunut duasından sonra okunur.',
    arabic:'اللَّهُمَّ إِيَّاكَ نَعْبُدُ وَلَكَ نُصَلِّي وَنَسْجُدُ وَإِلَيْكَ نَسْعَى وَنَحْفِدُ نَرْجُو رَحْمَتَكَ وَنَخْشَى عَذَابَكَ إِنَّ عَذَابَكَ بِالْكُفَّارِ مُلْحِقٌ',
    reading:'Allâhümme iyyâke na’büdü ve leke nüsallî ve nescüdü ve ileyke nes’â ve nahfidü nercû rahmeteke ve nahşâ ‘azâbeke inne ‘azâbeke bi’l-küffâri mülhık.',
    meaning:'Allah’ım! Biz ancak Sana ibâdet ve kulluk ederiz, ancak Senin için namaz kılarız ve Sana yalvarırız, yalnız Sana secde eder, yalnız Sana koşar ve Sana yaklaştıracak şeyleri kazanmaya çalışırız. İbâdetini sevinçle yaparız, rahmetini ve ihsanının devamını ve çok olmasını dileriz. Yasak ettiklerini yapamaz ve azabından korkarız. Şüphe yok ki, azabın kâfirlere ulaşır.',
  },
];

/** One dua a day on the home card, in the order of the salah. */
export function namazDuasiOfDay(dateISO:string):NamazDuasi{
  const days=Math.floor(Date.parse(dateISO+'T00:00:00Z')/86400000);
  if(!Number.isFinite(days))throw new RangeError('Invalid date');
  const count=NAMAZ_DUALARI.length;
  return NAMAZ_DUALARI[((days%count)+count)%count];
}

// --------------------------------------------------------------- tesbihat

export type TesbihatStep=DevotionText&{
  id:string;name:string;
  /** How many times; 1 for a text read once. */
  count:number;
};

/** Din İşleri Yüksek Kurulu's order: three times istiğfar, the selam
 * duası, 33 each of tesbih, tahmid and tekbir, and the tevhid to make a
 * hundred. Âyetü'l-Kürsî, which the Prophet advised after every prayer
 * (Diyanet's pocket book, p. 66), sits before the 33s, as tesbihat in
 * Türkiye's mosques has it. */
export const TESBIHAT:readonly TesbihatStep[]=[
  {
    id:'istigfar',name:'İstiğfar',count:3,
    arabic:'أَسْتَغْفِرُ اللَّهَ',
    reading:'Estağfirullah',
    meaning:'Allah’tan bağışlanmak dilerim.',
  },
  {
    id:'selam',name:'Selam Duası',count:1,
    arabic:'اللَّهُمَّ أَنْتَ السَّلاَمُ وَمِنْكَ السَّلاَمُ تَبَارَكْتَ يَا ذَا الجَلاَلِ وَالإِكْرَامِ',
    reading:'Allâhümme ente’s-selâmü ve minke’s-selâm. Tebârekte yâ ze’l-celâli ve’l-ikrâm.',
    meaning:'Allah’ım, selâm sensin; selâmet de ancak sendendir. Mübareksin. Ey Celal ve İkram sahibi!',
  },
  {
    id:'ayetel-kursi',name:'Âyetü’l-Kürsî',count:1,
    arabic:'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    reading:'Allâhü lâ ilâhe illâ hüve’l-hayyü’l-kayyûm. Lâ te’huzühû sinetün ve lâ nevm. Lehû mâ fi’s-semâvâti ve mâ fi’l-ard. Men-ze’l-lezî yeşfe’u ‘indehû illâ bi-iznih. Ya’lemü mâ beyne eydîhim ve mâ halfehüm. Ve lâ yuhîtûne bi-şey’in min ‘ılmihî illâ bimâ şâe, vesi’a kürsiyyühü’s-semâvâti ve’l-arda ve lâ yeûdühû hifzuhumâ ve hüve’l-aliyyü’l-azîm.',
    meaning:'Allah, O Allah’tır. O, yegâne hak mâbuddur ki O’ndan başka İlâh yok, yalnız O; daima yaşayan, duran, tutan, her an bütün hilkat üzerinde hâkim, Hayy ü Kayyum ancak O’dur. Ne gaflet basar O’nu, ne uyku. Göklerde, yerde ne varsa hepsi O’nundur.\n\nKimin haddine ki izni olmaksızın O’nun yanında şefaat edebilsin? Allah, yarattıklarının işlediklerini, işleyenlerini, geçmişlerini, geleceklerini bilir. Onlar ise O’nun bildiklerinden yalnız dilediği kadarını kavrayabilir; başka bir şey bilemezler. O’nun kürsüsü, ilmi bütün gökleri ve yeri kucaklamıştır ve bunların koruyuculuğu, bunları görüp gözetmek kendisine bir ağırlık da vermez.\n\nO, öyle ulu, öyle büyük ve yücedir...',
  },
  {
    id:'subhanallah',name:'Sübhânallah',count:33,
    arabic:'سُبْحَانَ اللَّهِ',
    reading:'Sübhânallah',
    meaning:'Allah’ı her türlü eksiklikten tenzih ederim.',
  },
  {
    id:'elhamdulillah',name:'Elhamdülillâh',count:33,
    arabic:'الْحَمْدُ لِلَّهِ',
    reading:'Elhamdülillâh',
    meaning:'Hamd Allah’a mahsustur.',
  },
  {
    id:'allahu-ekber',name:'Allâhu Ekber',count:33,
    arabic:'اللَّهُ أَكْبَرُ',
    reading:'Allâhu ekber',
    meaning:'Allah en büyüktür.',
  },
  {
    id:'tevhid',name:'Tevhid',count:1,
    arabic:'لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    reading:'Lâ ilâhe illallâhü vahdehû lâ şerîke leh, lehü’l-mülkü ve lehü’l-hamdü ve hüve alâ külli şey’in kadîr.',
    meaning:'Allah’tan başka ilâh yoktur; yalnız Allah vardır. O tektir, ortağı yoktur. Mülk O’nundur, hamd O’na mahsustur. O’nun gücü her şeye yeter.',
  },
];

/** Where a tesbihat stands: the step, how many of it are said, done or not. */
export type TesbihatProgress={step:number;count:number;done:boolean};
export const TESBIHAT_START:TesbihatProgress={step:0,count:0,done:false};

function stepAt(index:number):TesbihatStep{
  const step=TESBIHAT[index];
  if(!step)throw new RangeError('Invalid tesbihat step');
  return step;
}
/** One more: the step's count grows; its last one moves to the next step;
 * the last step's last one completes the tesbihat. */
export function tesbihatTap(progress:TesbihatProgress):TesbihatProgress{
  if(progress.done)return progress;
  const step=stepAt(progress.step);
  const count=progress.count+1;
  if(count<step.count)return {...progress,count};
  return progress.step+1<TESBIHAT.length
    ?{step:progress.step+1,count:0,done:false}
    :{step:progress.step,count:step.count,done:true};
}
/** One back, across a step's start too; never before the beginning. */
export function tesbihatUndo(progress:TesbihatProgress):TesbihatProgress{
  if(progress.done)return {step:progress.step,count:stepAt(progress.step).count-1,done:false};
  if(progress.count>0)return {...progress,count:progress.count-1};
  if(progress.step===0)return progress;
  const previous=progress.step-1;
  return {step:previous,count:stepAt(previous).count-1,done:false};
}
/** Straight to the next step (a text the person read elsewhere). */
export function tesbihatSkip(progress:TesbihatProgress):TesbihatProgress{
  if(progress.done)return progress;
  return progress.step+1<TESBIHAT.length
    ?{step:progress.step+1,count:0,done:false}
    :{step:progress.step,count:stepAt(progress.step).count,done:true};
}
/** 0 … 1 over the whole tesbihat, counting each said word. */
export function tesbihatFraction(progress:TesbihatProgress):number{
  const total=TESBIHAT.reduce((sum,step)=>sum+step.count,0);
  if(progress.done)return 1;
  const before=TESBIHAT.slice(0,progress.step).reduce((sum,step)=>sum+step.count,0);
  return (before+progress.count)/total;
}
export function isTesbihatProgress(value:unknown):value is TesbihatProgress{
  if(!value||typeof value!=='object')return false;
  const v=value as Record<string,unknown>;
  if(!Number.isInteger(v.step)||!Number.isInteger(v.count)||typeof v.done!=='boolean')return false;
  const step=TESBIHAT[v.step as number];
  return !!step&&(v.count as number)>=0&&(v.count as number)<=step.count&&
    (v.done||(v.count as number)<step.count);
}

// -------------------------------------------------------------- zikirmatik

export type Zikir=DevotionText&{id:string;name:string};
/** The free counter's words: the tesbihat's own and the salavat, its
 * Arabic and meaning those of the Allâhümme Salli above. */
export const ZIKIRLER:readonly Zikir[]=[
  {...pick('subhanallah'),id:'subhanallah'},
  {...pick('elhamdulillah'),id:'elhamdulillah'},
  {...pick('allahu-ekber'),id:'allahu-ekber'},
  {id:'tevhid',name:'Lâ ilâhe illallah',arabic:'لَا إِلَهَ إِلَّا اللَّهُ',reading:'Lâ ilâhe illallah',
    meaning:'Allah’tan başka ilâh yoktur.'},
  {...pick('istigfar'),id:'istigfar',name:'Estağfirullah'},
  {id:'salavat',name:'Salavat',arabic:'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',reading:'Allâhümme salli alâ Muhammed',
    meaning:'Allah’ım! Muhammed’e rahmet et.'},
];
function pick(id:string){
  const {name,arabic,reading,meaning}=TESBIHAT.find(step=>step.id===id)!;
  return {name,arabic,reading,meaning};
}
/** The free counter's goals; 0 counts on without a goal. */
export const ZIKIR_TARGETS=[33,99,100,0] as const;
export type ZikirTarget=(typeof ZIKIR_TARGETS)[number];
