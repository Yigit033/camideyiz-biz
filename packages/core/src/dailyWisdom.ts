import {assertISODate} from './diyanet.ts';

/**
 * Günün Ayeti and Günün Hadisi from Diyanet İşleri Başkanlığı (owner,
 * 03.12.2026: "artık diyanetten çekelim"): the very verse and hadith
 * diyanet.gov.tr shows in its "Günlük Manevi Rehber" each day, read from
 * the JSON its home page loads. Every item carries a link to read more at
 * the source: the verse in Diyanet's Kur'an portal (with its meal), the
 * hadith in Diyanet's "Hadislerle İslâm" collection (Diyanet publishes no
 * page per daily hadith).
 */
export const DIYANET_DAILY_CONTENT_URL='https://www.diyanet.gov.tr/proxy/home/daily-content?lang=tr-TR';
/** Diyanet's Kur'an portal; /kuran?sure=&ayet=&mode= is its verse address
 * (its own redirect for older verse links leads there). */
export const KURAN_PORTAL_URL='https://kuran.diyanet.gov.tr/kuran';
export const HADISLERLE_ISLAM_URL='https://hadislerleislam.diyanet.gov.tr/';

export type WisdomKind='verse'|'hadith';
export type WisdomItem={
  /** Stable for the same text and reference, so a saved item stays saved. */
  id:string;
  kind:WisdomKind;
  text:string;
  /** As Diyanet cites it, e.g. "Tahrim, 66/6" or "Müslim, “Zühd”, 64". */
  reference:string;
  /** Where to read more: always an https page on diyanet.gov.tr. */
  sourceUrl:string;
};
export type DailyWisdom={dateISO:string;verse:WisdomItem;hadith:WisdomItem};
/** Diyanet's answer: the day's pair and the day of the year it is for. */
export type DiyanetDailyWisdom=DailyWisdom&{dayOfYear:number|null};

/** 1 January = 1 (diyanet.gov.tr answered 337 on 3 December 2026). */
export function dayOfYearISO(dateISO:string):number{
  assertISODate(dateISO);
  const date=Date.parse(dateISO+'T00:00:00Z');
  return Math.round((date-Date.parse(dateISO.slice(0,4)+'-01-01T00:00:00Z'))/86400000)+1;
}
/** True unless Diyanet says the content is for another day (around
 * midnight it may still serve yesterday's): then the app shows it but asks
 * again later instead of keeping it as today's. */
export function isDiyanetContentForDate(content:DiyanetDailyWisdom,dateISO:string):boolean{
  return content.dayOfYear===null||content.dayOfYear===dayOfYearISO(dateISO);
}

const SURAS=114,LONGEST_SURA=286;
const MAX_TEXT=4000,MAX_REFERENCE=200;

/** The Kur'an portal page of one verse, shown with its meal. */
export function kuranVerseUrl(sura:number,verse:number):string{
  if(!Number.isInteger(sura)||sura<1||sura>SURAS||
     !Number.isInteger(verse)||verse<1||verse>LONGEST_SURA)
    throw new RangeError('Invalid sura or verse number');
  return KURAN_PORTAL_URL+'?sure='+sura+'&ayet='+verse+'&mode=kuran-meal';
}
/** "Tahrim, 66/6" or "Bakara, 2/45-46": the first verse's page, or null. */
export function verseUrlFromReference(reference:string):string|null{
  const match=/(\d{1,3})\s*\/\s*(\d{1,3})/.exec(reference);
  if(!match)return null;
  try{return kuranVerseUrl(Number(match[1]),Number(match[2]));}
  catch{return null;}
}
/** True only for an https page on diyanet.gov.tr or one of its sites. */
export function isDiyanetUrl(value:unknown):value is string{
  if(typeof value!=='string'||value.length>500)return false;
  try{
    const url=new URL(value);
    return url.protocol==='https:'&&
      (url.hostname==='diyanet.gov.tr'||url.hostname.endsWith('.diyanet.gov.tr'));
  }catch{return false;}
}

/** Diyanet's text as it reads: trimmed, its line breaks kept, a stray
 * opening quote with no closing one dropped. */
function cleanText(value:string):string{
  let text=value.replace(/\r\n?/g,'\n').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
  const open=text[0];
  if(open==='"'&&text.indexOf('"',1)<0||open==='“'&&text.indexOf('”')<0)text=text.slice(1).trim();
  return text;
}
/** "(Tahrim, 66/6)" → "Tahrim, 66/6". */
function cleanReference(value:string):string{
  return value.trim().replace(/^\((.*)\)$/s,'$1').trim();
}
/** FNV-1a: a short stable id for the same text and reference. */
function stableId(kind:WisdomKind,text:string,reference:string):string{
  let hash=0x811c9dc5;
  for(const char of text+'\u0000'+reference){
    hash^=char.codePointAt(0)!;
    hash=Math.imul(hash,0x01000193)>>>0;
  }
  return kind+'-'+hash.toString(36);
}

function item(kind:WisdomKind,raw:Record<string,unknown>):WisdomItem{
  if(typeof raw.title!=='string'||typeof raw.source!=='string')
    throw new TypeError('Diyanet '+kind+' without text or source');
  const text=cleanText(raw.title),reference=cleanReference(raw.source);
  if(text.length<5||text.length>MAX_TEXT||reference.length<3||reference.length>MAX_REFERENCE)
    throw new TypeError('Diyanet '+kind+' text or source out of range');
  const sourceUrl=isDiyanetUrl(raw.sourceUrl)?raw.sourceUrl
    :kind==='verse'?verseUrlFromReference(reference)??KURAN_PORTAL_URL
    :HADISLERLE_ISLAM_URL;
  return {id:stableId(kind,text,reference),kind,text,reference,sourceUrl};
}

/**
 * Reads diyanet.gov.tr's daily content (`items` with contentTypeCode
 * "ayet", "hadis" and "dua") into the day's verse and hadith. Anything
 * else, or a malformed answer, throws: the app then keeps what it had.
 */
export function parseDiyanetDailyContent(payload:unknown,dateISO:string):DiyanetDailyWisdom{
  assertISODate(dateISO);
  const items=payload&&typeof payload==='object'&&!Array.isArray(payload)
    ?(payload as {items?:unknown}).items:undefined;
  if(!Array.isArray(items))throw new TypeError('Diyanet daily content without items');
  const find=(code:string)=>{
    const found=items.find(entry=>entry&&typeof entry==='object'&&
      (entry as {contentTypeCode?:unknown}).contentTypeCode===code);
    if(!found)throw new TypeError('Diyanet daily content without '+code);
    return found as Record<string,unknown>;
  };
  const day=(payload as {dayOfYear?:unknown}).dayOfYear;
  return {dateISO,verse:item('verse',find('ayet')),hadith:item('hadith',find('hadis')),
    dayOfYear:Number.isInteger(day)&&(day as number)>=1&&(day as number)<=366?day as number:null};
}

/** A stored item (cache or favourites) is used only if it is still whole. */
export function isWisdomItem(value:unknown):value is WisdomItem{
  if(!value||typeof value!=='object')return false;
  const v=value as Record<string,unknown>;
  return typeof v.id==='string'&&(v.kind==='verse'||v.kind==='hadith')&&
    typeof v.text==='string'&&v.text.length>=5&&v.text.length<=MAX_TEXT&&
    typeof v.reference==='string'&&v.reference.length>=3&&v.reference.length<=MAX_REFERENCE&&
    isDiyanetUrl(v.sourceUrl);
}
export function isDailyWisdom(value:unknown):value is DailyWisdom{
  if(!value||typeof value!=='object')return false;
  const v=value as Record<string,unknown>;
  if(typeof v.dateISO!=='string')return false;
  try{assertISODate(v.dateISO);}catch{return false;}
  return isWisdomItem(v.verse)&&(v.verse as WisdomItem).kind==='verse'&&
    isWisdomItem(v.hadith)&&(v.hadith as WisdomItem).kind==='hadith';
}
