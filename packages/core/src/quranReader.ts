import {QURAN_SURAS} from './quranSuras.ts';

/**
 * The in-app Qur'an (Notlar-2, 08.12.2026): what the reader needs from the
 * verbatim Tanzil text without changing a letter of it.
 */
export type QuranPlace={sura:number;ayah:number;ayahTo:number};

/** The sura of number `n`, or null. */
export function quranSura(n:number){
  return Number.isInteger(n)&&n>=1&&n<=114?QURAN_SURAS[n-1]:null;
}

/** A verse that exists: sura 1-114 and a verse inside it; `ayahTo` clamped. */
export function quranPlace(sura:number,ayah:number,ayahTo=ayah):QuranPlace|null{
  const found=quranSura(sura);
  if(!found||!Number.isInteger(ayah)||ayah<1||ayah>found.ayahs)return null;
  const to=Number.isInteger(ayahTo)?Math.min(found.ayahs,Math.max(ayah,ayahTo)):ayah;
  return {sura,ayah,ayahTo:to};
}

/** "Tahrim, 66/6" or "Bakara, 2/45-46" (also "2/45–46"): the place, or null. */
export function quranPlaceFromReference(reference:string):QuranPlace|null{
  const match=/(\d{1,3})\s*\/\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?/.exec(reference);
  if(!match)return null;
  return quranPlace(Number(match[1]),Number(match[2]),match[3]?Number(match[3]):undefined);
}

/** The reader's address for a place: /kuran?sure=2&ayet=45&son=46. */
export function quranRoute(place:QuranPlace):string{
  return '/kuran?sure='+place.sura+'&ayet='+place.ayah+
    (place.ayahTo>place.ayah?'&son='+place.ayahTo:'');
}

/**
 * Tanzil's file opens verse 1 of every sura but el-Fâtiha and et-Tevbe
 * with the besmele. The reader shows that besmele once above the sura, as
 * the mushaf does, and the rest of the verse under it; both parts are the
 * text's own letters. The besmele is told by its letters alone (harakat,
 * şedde, sukûn, superscript elif and Qur'anic marks set aside).
 */
/** Arabic letters alone, every mark set aside. */
export const arabicLetters=(text:string)=>Array.from(text).filter(letter=>{
  const code=letter.charCodeAt(0);
  return !(code>=0x064B&&code<=0x065F||code===0x0670||code>=0x06D6&&code<=0x06ED);
}).join('');
export function splitBesmele(sura:number,firstVerse:string):{besmele:string|null;verse:string}{
  const words=firstVerse.split(' ');
  if(sura===1||sura===9||words.length<5||arabicLetters(words.slice(0,4).join(' '))!=='بسم الله الرحمن الرحيم')
    return {besmele:null,verse:firstVerse};
  return {besmele:words.slice(0,4).join(' '),verse:words.slice(4).join(' ')};
}

/**
 * The Diyanet İşleri meal renders some passages as one sentence and repeats
 * it under each of their verses (en-Nâs 1-6 all carry the same text). The
 * reader shows such a meal once, under its last verse, numbered as a range.
 */
export type MealGroup={from:number;to:number;text:string};
export function mealGroups(meal:readonly string[]):MealGroup[]{
  const groups:MealGroup[]=[];
  meal.forEach((text,i)=>{
    const last=groups[groups.length-1];
    if(last&&last.text===text)last.to=i+1;
    else groups.push({from:i+1,to:i+1,text});
  });
  return groups;
}

/** Folds Turkish and the circumflexes away, so "fatiha" finds "Fâtiha". */
const FOLD:Record<string,string>={â:'a',ā:'a',î:'i',ı:'i',û:'u',ū:'u',ş:'s',ç:'c',ğ:'g',ö:'o',ü:'u',é:'e'};
export function foldSuraName(text:string):string{
  return text.toLocaleLowerCase('tr').replace(/[âāîıûūşçğöüé]/g,letter=>FOLD[letter]??letter)
    .replace(/[’‘'`\-\s]/g,'');
}

/** The suras a search shows: by number, or by any part of the name. */
export function searchSuras(query:string){
  const folded=foldSuraName(query.trim());
  if(!folded)return [...QURAN_SURAS];
  if(/^\d{1,3}$/.test(folded))return QURAN_SURAS.filter(sura=>String(sura.n).startsWith(folded));
  return QURAN_SURAS.filter(sura=>foldSuraName(sura.name).includes(folded));
}

/** "2:255", "2/255" or "2 255" typed in the search: that verse, if it exists. */
export function quranPlaceFromQuery(query:string):QuranPlace|null{
  const match=/^\s*(\d{1,3})\s*[:/.\s]\s*(\d{1,3})\s*$/.exec(query);
  return match?quranPlace(Number(match[1]),Number(match[2])):null;
}
