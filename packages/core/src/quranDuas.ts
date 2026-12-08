/**
 * Kur'an-ı Kerim'deki Dualar (owner, Notlar-2 §7, 08.12.2026): forty duas
 * of the Qur'an, each shown as the app's own Qur'an has it, Tanzil's
 * Arabic verbatim and the Diyanet İşleri meal of its verses.
 *
 * Many duas are the end of a verse ("Onlardan bazıları da: Rabbimiz! ..."):
 * the Arabic is cut on a word boundary, never inside one, so not a letter
 * of the text changes. `skip` is how many words of the first verse come
 * before the dua, `keep` how many of its words the last verse gives when it
 * ends before the verse does; `starts` is the dua's first word, letters
 * alone, which scripts/verify-quran-data.mjs checks for every dua.
 * The meal is the verses' own, whole; the reading is the dua's.
 */
export type QuranDua={
  id:string;name:string;sura:number;ayahFrom:number;ayahTo:number;
  skip:number;keep?:number;starts:string;reading:string;note?:string;
};

/** The dua's Arabic, verse by verse, from the verses `ayahFrom`…`ayahTo`. */
export function quranDuaVerses(dua:QuranDua,verses:readonly string[]):string[]{
  if(verses.length!==dua.ayahTo-dua.ayahFrom+1)throw new RangeError('Wrong verses for '+dua.id);
  return verses.map((verse,i)=>{
    let words=verse.split(' ');
    if(i===0)words=words.slice(dua.skip);
    if(i===verses.length-1&&dua.keep!==undefined)words=words.slice(0,dua.keep);
    return words.join(' ');
  });
}

export const QURAN_DUAS:readonly QuranDua[]=[
  {id:'rabbena-tekabbel',name:'Rabbenâ Tekabbel Minnâ',sura:2,ayahFrom:127,ayahTo:128,skip:7,starts:'ربنا',
    reading:'Rabbenâ tekabbel minnâ, inneke ente’s-semî‘u’l-‘alîm. Rabbenâ vec‘alnâ müslimeyni leke ve min zürriyyetinâ ümmeten müslimeten lek, ve erinâ menâsikenâ ve tüb ‘aleynâ, inneke ente’t-tevvâbü’r-rahîm.',
    note:'Hz. İbrâhîm ile Hz. İsmâil’in Kâbe’yi inşa ederken yaptığı dua'},
  {id:'rabbena-atina',name:'Rabbenâ Âtinâ',sura:2,ayahFrom:201,ayahTo:201,skip:3,starts:'ربنا',
    reading:'Rabbenâ âtinâ fi’d-dünyâ haseneten ve fi’l-âhirati haseneten ve kınâ ‘azâbe’n-nâr.'},
  {id:'rabbena-efrig-sabran-sebbit',name:'Rabbenâ Efriğ ‘Aleynâ Sabran',sura:2,ayahFrom:250,ayahTo:250,skip:5,starts:'ربنا',
    reading:'Rabbenâ efriğ ‘aleynâ sabran ve sebbit akdâmenâ vensurnâ ‘ale’l-kavmi’l-kâfirîn.',
    note:'Tâlût ve ordusunun Câlût’a karşı duası'},
  {id:'rabbena-la-tuahizna',name:'Rabbenâ Lâ Tüâhiznâ',sura:2,ayahFrom:286,ayahTo:286,skip:14,starts:'ربنا',
    reading:'Rabbenâ lâ tüâhiznâ in nesînâ ev ahta’nâ. Rabbenâ ve lâ tahmil ‘aleynâ ısran kemâ hameltehû ‘ale’llezîne min kablinâ. Rabbenâ ve lâ tühammilnâ mâ lâ tâkate lenâ bih. Va‘fü ‘annâ, vağfir lenâ, verhamnâ, ente mevlânâ fensurnâ ‘ale’l-kavmi’l-kâfirîn.'},
  {id:'rabbena-la-tuzig',name:'Rabbenâ Lâ Tüziğ Kulûbenâ',sura:3,ayahFrom:8,ayahTo:9,skip:0,starts:'ربنا',
    reading:'Rabbenâ lâ tüziğ kulûbenâ ba‘de iz hedeytenâ ve heb lenâ min ledünke rahmeh, inneke ente’l-vehhâb. Rabbenâ inneke câmi‘u’n-nâsi li-yevmin lâ raybe fîh, inna’llâhe lâ yuhlifü’l-mî‘âd.',
    note:'İlimde derinleşmiş olanların duası'},
  {id:'rabbena-innena-amenna',name:'Rabbenâ İnnenâ Âmennâ',sura:3,ayahFrom:16,ayahTo:16,skip:2,starts:'ربنا',
    reading:'Rabbenâ innenâ âmennâ fağfir lenâ zünûbenâ ve kınâ ‘azâbe’n-nâr.'},
  {id:'kulillahumme',name:'Kuli’llâhümme Mâlike’l-Mülk',sura:3,ayahFrom:26,ayahTo:27,skip:0,starts:'قل',
    reading:'Kuli’llâhümme mâlike’l-mülki tü’ti’l-mülke men teşâü ve tenzi‘u’l-mülke mimmen teşâ’, ve tu‘izzü men teşâü ve tüzillü men teşâ’, bi-yedike’l-hayr, inneke ‘alâ külli şey’in kadîr. Tûlicü’l-leyle fi’n-nehâri ve tûlicü’n-nehâra fi’l-leyl, ve tuhricü’l-hayye mine’l-meyyiti ve tuhricü’l-meyyite mine’l-hayy, ve terzuku men teşâü bi-ğayri hısâb.'},
  {id:'rabbi-heb-li-zurriyyeten',name:'Rabbi Heb Lî Zürriyyeten Tayyibeh',sura:3,ayahFrom:38,ayahTo:38,skip:6,starts:'رب',
    reading:'Rabbi heb lî min ledünke zürriyyeten tayyibeh, inneke semî‘u’d-du‘â.',
    note:'Hz. Zekeriyyâ’nın duası'},
  {id:'rabbena-amenna-bima-enzelte',name:'Rabbenâ Âmennâ Bimâ Enzelte',sura:3,ayahFrom:53,ayahTo:53,skip:0,starts:'ربنا',
    reading:'Rabbenâ âmennâ bimâ enzelte vetteba‘na’r-rasûle fektübnâ ma‘a’ş-şâhidîn.',
    note:'Havârîlerin duası'},
  {id:'rabbenagfir-lena-ve-israfena',name:'Rabbenağfir Lenâ Zünûbenâ ve İsrâfenâ',sura:3,ayahFrom:147,ayahTo:147,skip:6,starts:'ربنا',
    reading:'Rabbenağfir lenâ zünûbenâ ve isrâfenâ fî emrinâ ve sebbit akdâmenâ vensurnâ ‘ale’l-kavmi’l-kâfirîn.',
    note:'Peygamberlerle birlikte savaşan müminlerin duası'},
  {id:'rabbena-ma-halakte',name:'Rabbenâ Mâ Halakte Hâzâ Bâtılâ',sura:3,ayahFrom:191,ayahTo:194,skip:12,starts:'ربنا',
    reading:'Rabbenâ mâ halakte hâzâ bâtılâ, sübhâneke fekınâ ‘azâbe’n-nâr. Rabbenâ inneke men tüdhili’n-nâra fekad ahzeyteh, ve mâ li’z-zâlimîne min ensâr. Rabbenâ innenâ semi‘nâ münâdiyen yünâdî li’l-îmâni en âminû bi-Rabbiküm fe-âmennâ. Rabbenâ fağfir lenâ zünûbenâ ve keffir ‘annâ seyyiâtinâ ve teveffenâ ma‘a’l-ebrâr. Rabbenâ ve âtinâ mâ va‘adtenâ ‘alâ rusülike ve lâ tuhzinâ yevme’l-kıyâmeh, inneke lâ tuhlifü’l-mî‘âd.',
    note:'Akıl sahiplerinin (ulü’l-elbâb) duası'},
  {id:'rabbena-zalemna',name:'Rabbenâ Zalemnâ Enfüsenâ',sura:7,ayahFrom:23,ayahTo:23,skip:1,starts:'ربنا',
    reading:'Rabbenâ zalemnâ enfüsenâ ve in lem tağfir lenâ ve terhamnâ le-nekûnenne mine’l-hâsirîn.',
    note:'Hz. Âdem ile Hz. Havvâ’nın duası'},
  {id:'rabbena-efrig-sabran-teveffena',name:'Rabbenâ Efriğ ‘Aleynâ Sabran ve Teveffenâ',sura:7,ayahFrom:126,ayahTo:126,skip:11,starts:'ربنا',
    reading:'Rabbenâ efriğ ‘aleynâ sabran ve teveffenâ müslimîn.',
    note:'Firavun’un iman eden sihirbazlarının duası'},
  {id:'rabbena-la-tecalna-fitneten-zalimin',name:'Rabbenâ Lâ Tec‘alnâ Fitneten',sura:10,ayahFrom:85,ayahTo:86,skip:4,starts:'ربنا',
    reading:'Rabbenâ lâ tec‘alnâ fitneten li’l-kavmi’z-zâlimîn. Ve neccinâ bi-rahmetike mine’l-kavmi’l-kâfirîn.',
    note:'Hz. Mûsâ’ya iman edenlerin duası'},
  {id:'rabbi-inni-euzu-bike-en-eseleke',name:'Rabbi İnnî E‘ûzü Bike',sura:11,ayahFrom:47,ayahTo:47,skip:1,starts:'رب',
    reading:'Rabbi innî e‘ûzü bike en es’eleke mâ leyse lî bihî ‘ilm, ve illâ tağfir lî ve terhamnî ekün mine’l-hâsirîn.',
    note:'Hz. Nûh’un duası'},
  {id:'fatiras-semavati',name:'Fâtıra’s-Semâvâti ve’l-Ard',sura:12,ayahFrom:101,ayahTo:101,skip:11,starts:'فاطر',
    reading:'Fâtıra’s-semâvâti ve’l-ard, ente veliyyî fi’d-dünyâ ve’l-âhirah, teveffenî müslimen ve elhıknî bi’s-sâlihîn.',
    note:'Hz. Yûsuf’un duası'},
  {id:'rabbicalni-mukimes-salati',name:'Rabbi’c‘alnî Mukîme’s-Salâti',sura:14,ayahFrom:40,ayahTo:41,skip:0,starts:'رب',
    reading:'Rabbi’c‘alnî mukîme’s-salâti ve min zürriyyetî, Rabbenâ ve tekabbel du‘â. Rabbenağfir lî ve li-vâlideyye ve li’l-mü’minîne yevme yekûmü’l-hısâb.',
    note:'Hz. İbrâhîm’in duası'},
  {id:'rabbirhamhuma',name:'Rabbi’rhamhümâ',sura:17,ayahFrom:24,ayahTo:24,skip:7,starts:'رب',
    reading:'Rabbi’rhamhümâ kemâ rabbeyânî sağîrâ.',
    note:'Anne baba için dua'},
  {id:'rabbi-edhilni',name:'Rabbi Edhılnî Müdhale Sıdkın',sura:17,ayahFrom:80,ayahTo:80,skip:1,starts:'رب',
    reading:'Rabbi edhılnî müdhale sıdkın ve ahricnî muhrace sıdkın vec‘al lî min ledünke sultânen nasîrâ.'},
  {id:'rabbena-atina-min-ledunke',name:'Rabbenâ Âtinâ Min Ledünke Rahmeh',sura:18,ayahFrom:10,ayahTo:10,skip:6,starts:'ربنا',
    reading:'Rabbenâ âtinâ min ledünke rahmeten ve heyyi’ lenâ min emrinâ reşedâ.',
    note:'Ashâb-ı Kehf’in duası'},
  {id:'rabbisrah-li-sadri',name:'Rabbi’şrah Lî Sadrî',sura:20,ayahFrom:25,ayahTo:28,skip:1,starts:'رب',
    reading:'Rabbi’şrah lî sadrî. Ve yessir lî emrî. Vahlül ‘ukdeten min lisânî. Yefkahû kavlî.',
    note:'Hz. Mûsâ’nın duası'},
  {id:'rabbi-zidni-ilma',name:'Rabbi Zidnî ‘İlmâ',sura:20,ayahFrom:114,ayahTo:114,skip:16,starts:'رب',
    reading:'Rabbi zidnî ‘ilmâ.'},
  {id:'eyyub-duasi',name:'Ennî Messeniye’d-Durru',sura:21,ayahFrom:83,ayahTo:83,skip:5,starts:'أني',
    reading:'Ennî messeniye’d-durru ve ente erhamü’r-râhimîn.',
    note:'Hz. Eyyûb’un duası'},
  {id:'yunus-duasi',name:'Lâ İlâhe İllâ Ente Sübhâneke',sura:21,ayahFrom:87,ayahTo:87,skip:14,starts:'لا',
    reading:'Lâ ilâhe illâ ente sübhâneke innî küntü mine’z-zâlimîn.',
    note:'Hz. Yûnus’un duası'},
  {id:'rabbi-la-tezerni',name:'Rabbi Lâ Tezernî Ferden',sura:21,ayahFrom:89,ayahTo:89,skip:4,starts:'رب',
    reading:'Rabbi lâ tezernî ferden ve ente hayru’l-vârisîn.',
    note:'Hz. Zekeriyyâ’nın duası'},
  {id:'hemezatis-seyatin',name:'Rabbi E‘ûzü Bike Min Hemezâti’ş-Şeyâtîn',sura:23,ayahFrom:97,ayahTo:98,skip:1,starts:'رب',
    reading:'Rabbi e‘ûzü bike min hemezâti’ş-şeyâtîn. Ve e‘ûzü bike Rabbi en yahdurûn.'},
  {id:'rabbena-amenna-fagfir-lena',name:'Rabbenâ Âmennâ Fağfir Lenâ',sura:23,ayahFrom:109,ayahTo:109,skip:6,starts:'ربنا',
    reading:'Rabbenâ âmennâ fağfir lenâ verhamnâ ve ente hayru’r-râhimîn.'},
  {id:'rabbigfir-verham',name:'Rabbiğfir Verham',sura:23,ayahFrom:118,ayahTo:118,skip:1,starts:'رب',
    reading:'Rabbiğfir verham ve ente hayru’r-râhimîn.'},
  {id:'rabbenasrif',name:'Rabbenasrif ‘Annâ ‘Azâbe Cehennem',sura:25,ayahFrom:65,ayahTo:66,skip:2,starts:'ربنا',
    reading:'Rabbenasrif ‘annâ ‘azâbe cehenneme inne ‘azâbehâ kâne ğarâmâ. İnnehâ sâet müstekarran ve mukâmâ.',
    note:'Rahmân’ın kullarının duası'},
  {id:'rabbena-heb-lena',name:'Rabbenâ Heb Lenâ Min Ezvâcinâ',sura:25,ayahFrom:74,ayahTo:74,skip:2,starts:'ربنا',
    reading:'Rabbenâ heb lenâ min ezvâcinâ ve zürriyyâtinâ kurrate a‘yünin vec‘alnâ li’l-müttekîne imâmâ.',
    note:'Rahmân’ın kullarının duası'},
  {id:'rabbi-heb-li-hukmen',name:'Rabbi Heb Lî Hukmen',sura:26,ayahFrom:83,ayahTo:85,skip:0,starts:'رب',
    reading:'Rabbi heb lî hukmen ve elhıknî bi’s-sâlihîn. Vec‘al lî lisâne sıdkın fi’l-âhirîn. Vec‘alnî min veraseti cenneti’n-na‘îm.',
    note:'Hz. İbrâhîm’in duası'},
  {id:'rabbi-evzini-suleyman',name:'Rabbi Evzi‘nî',sura:27,ayahFrom:19,ayahTo:19,skip:5,starts:'رب',
    reading:'Rabbi evzi‘nî en eşküra ni‘meteke’lletî en‘amte ‘aleyye ve ‘alâ vâlideyye ve en a‘mele sâlihan terdâhü ve edhılnî bi-rahmetike fî ‘ibâdike’s-sâlihîn.',
    note:'Hz. Süleymân’ın duası'},
  {id:'rabbi-inni-zalemtu-nefsi',name:'Rabbi İnnî Zalemtü Nefsî',sura:28,ayahFrom:16,ayahTo:16,skip:1,keep:6,starts:'رب',
    reading:'Rabbi innî zalemtü nefsî fağfir lî.',
    note:'Hz. Mûsâ’nın duası'},
  {id:'rabbi-inni-lima-enzelte',name:'Rabbi İnnî Limâ Enzelte',sura:28,ayahFrom:24,ayahTo:24,skip:7,starts:'رب',
    reading:'Rabbi innî limâ enzelte ileyye min hayrin fakîr.',
    note:'Hz. Mûsâ’nın duası'},
  {id:'rabbi-evzini-ahkaf',name:'Rabbi Evzi‘nî ve Aslih Lî',sura:46,ayahFrom:15,ayahTo:15,skip:24,starts:'رب',
    reading:'Rabbi evzi‘nî en eşküra ni‘meteke’lletî en‘amte ‘aleyye ve ‘alâ vâlideyye ve en a‘mele sâlihan terdâhü ve aslih lî fî zürriyyetî, innî tübtü ileyke ve innî mine’l-müslimîn.',
    note:'Kırk yaşına ulaşan müminin duası'},
  {id:'rabbenagfir-lena-ve-li-ihvanina',name:'Rabbenağfir Lenâ ve li-İhvâninâ',sura:59,ayahFrom:10,ayahTo:10,skip:5,starts:'ربنا',
    reading:'Rabbenağfir lenâ ve li-ihvâninâ’llezîne sebekûnâ bi’l-îmâni ve lâ tec‘al fî kulûbinâ ğıllen li’llezîne âmenû, Rabbenâ inneke ra’ûfün rahîm.',
    note:'Muhâcir ve ensardan sonra gelen müminlerin duası'},
  {id:'rabbena-aleyke-tevekkelna',name:'Rabbenâ ‘Aleyke Tevekkelnâ',sura:60,ayahFrom:4,ayahTo:5,skip:46,starts:'ربنا',
    reading:'Rabbenâ ‘aleyke tevekkelnâ ve ileyke enebnâ ve ileyke’l-masîr. Rabbenâ lâ tec‘alnâ fitneten li’llezîne keferû vağfir lenâ Rabbenâ, inneke ente’l-‘azîzü’l-hakîm.',
    note:'Hz. İbrâhîm ve beraberindekilerin duası'},
  {id:'rabbena-etmim-lena-nurena',name:'Rabbenâ Etmim Lenâ Nûranâ',sura:66,ayahFrom:8,ayahTo:8,skip:36,starts:'ربنا',
    reading:'Rabbenâ etmim lenâ nûranâ vağfir lenâ, inneke ‘alâ külli şey’in kadîr.',
    note:'Ahirette müminlerin duası'},
  {id:'rabbibni-li-indeke',name:'Rabbi’bni Lî ‘İndeke Beyten',sura:66,ayahFrom:11,ayahTo:11,skip:9,starts:'رب',
    reading:'Rabbi’bni lî ‘indeke beyten fi’l-cenneti ve neccinî min Fir‘avne ve ‘amelihî ve neccinî mine’l-kavmi’z-zâlimîn.',
    note:'Firavun’un hanımının duası'},
  {id:'rabbigfir-li-ve-li-valideyye',name:'Rabbiğfir Lî ve li-Vâlideyye',sura:71,ayahFrom:28,ayahTo:28,skip:0,starts:'رب',
    reading:'Rabbiğfir lî ve li-vâlideyye ve li-men dehale beytiye mü’minen ve li’l-mü’minîne ve’l-mü’minât, ve lâ tezidi’z-zâlimîne illâ tebârâ.',
    note:'Hz. Nûh’un duası'},
];
