/** Notlar-3 §1 (owner, 09.12.2026): "Konum tüm dünya için çalışmalı".
 * Diyanet publishes calendars for 200+ countries under one numbering
 * (country → state/city → district). Türkiye is country 2 and keeps every
 * existing path; elsewhere each published day carries its own UTC offset,
 * kept as a fixed-offset zone ("UTC+01:00") on that day. Nothing is
 * calculated: the hours and the offsets are Diyanet's. */

export const TURKIYE_COUNTRY_ID=2;
export type DiyanetCountry={id:number;name:string;nameEn?:string};

const ID=/^[1-9][0-9]{0,5}$/;
function record(value:unknown):Record<string,unknown>{
  if(!value||typeof value!=='object'||Array.isArray(value))
    throw new Error('Invalid directory row');
  return value as Record<string,unknown>;
}
/** The Turkish name, unless the publisher mangled its letters (one country
 * arrives as "BİRLE�İK KRALLIK"); then the English one. */
export function readablePlaceName(turkish:unknown,english:unknown):string{
  for(const value of [turkish,english]){
    if(typeof value!=='string')continue;
    const name=value.trim();
    if(name.length>=2&&name.length<=100&&!/[�\uD800-\uDFFF]/.test(name))return name;
  }
  throw new Error('Invalid location label');
}
export function directoryId(value:unknown):number{
  if(typeof value!=='string'||!ID.test(value))throw new Error('Invalid directory ID');
  return Number(value);
}

/** /ulkeler: every country Diyanet publishes, Türkiye first. */
export function parseDiyanetCountries(raw:unknown):DiyanetCountry[]{
  if(!Array.isArray(raw)||raw.length<20||raw.length>400)
    throw new Error('Invalid country directory');
  const seen=new Set<number>();
  const out=raw.map(row=>{
    const r=record(row);
    const id=directoryId(r.UlkeID);
    if(seen.has(id))throw new Error('Duplicate country ID');
    seen.add(id);
    const name=readablePlaceName(r.UlkeAdi,r.UlkeAdiEn);
    const en=typeof r.UlkeAdiEn==='string'?r.UlkeAdiEn.trim():'';
    return en.length>=2&&en!==name?{id,name,nameEn:en}:{id,name};
  });
  if(!seen.has(TURKIYE_COUNTRY_ID))throw new Error('Country directory without Türkiye');
  return out.sort((a,b)=>a.id===TURKIYE_COUNTRY_ID?-1:b.id===TURKIYE_COUNTRY_ID?1
    :a.name.localeCompare(b.name,'tr'));
}

/** "UTC+01:00": a published day's own offset, never a guessed zone. */
const FIXED=/^UTC([+-])([01][0-9]):([0-5][0-9])$/;
export function fixedOffsetZone(minutes:number):string{
  if(!Number.isInteger(minutes)||minutes<-12*60||minutes>14*60)
    throw new RangeError('Invalid UTC offset');
  const sign=minutes<0?'-':'+',abs=Math.abs(minutes);
  return 'UTC'+sign+String(Math.floor(abs/60)).padStart(2,'0')+':'+String(abs%60).padStart(2,'0');
}
export function fixedOffsetMinutes(zone:string):number|null{
  const m=FIXED.exec(zone);
  if(!m)return null;
  const minutes=(m[1]==='-'?-1:1)*(Number(m[2])*60+Number(m[3]));
  return minutes>=-12*60&&minutes<=14*60?minutes:null;
}
/** Every zone a prayer day may carry: Türkiye's, or a published offset. */
export function isPrayerTimezone(zone:unknown):zone is string{
  return zone==='Europe/Istanbul'||(typeof zone==='string'&&fixedOffsetMinutes(zone)!==null);
}
/** The offset in a published ISO date: "2026-12-05T00:00:00.0000000+01:00". */
export function publishedOffsetZone(iso:unknown):string{
  const m=typeof iso==='string'
    ?/^[0-9]{4}-[0-9]{2}-[0-9]{2}T00:00:00(?:\.[0-9]+)?([+-])([01][0-9]):([0-5][0-9])$/.exec(iso)
    :null;
  if(!m)throw new Error('Invalid published UTC offset');
  return fixedOffsetZone((m[1]==='-'?-1:1)*(Number(m[2])*60+Number(m[3])));
}

/** Directory label for a place abroad: Turkish casing only where the name
 * itself is Turkish ("BAKÜ" → "Bakü"); "BERLIN" never becomes "Berlın". */
export function prettyWorldPlace(name:string):string{
  const locale=/[İıŞşĞğ]/.test(name)?'tr-TR':'en-US';
  return name.trim().toLocaleLowerCase(locale)
    .replace(/(^|[\s\-(./])([^\s\-(./])/g,(_match,edge:string,letter:string)=>
      edge+letter.toLocaleUpperCase(locale));
}
/** Comparison key across alphabets' accents: "München" = "MUNCHEN",
 * "Zürich" = "ZURICH", "Straße" = "STRASSE". */
export function worldPlaceKey(value:string):string{
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/ß/g,'ss').replace(/ı/g,'i').replace(/İ/g,'I')
    .toLowerCase().replace(/\([^)]*\)/g,' ').replace(/[^a-z0-9]+/g,'');
}
export type WorldDirectoryRow={id:number;name:string;nameEn?:string};
/** Exact match only, on either published spelling; an ambiguous name
 * (two rows) is no match, never a guess. */
export function findWorldPlace<T extends WorldDirectoryRow>(
  candidates:readonly (string|null|undefined)[],entries:readonly T[],
):T|null{
  for(const label of candidates){
    if(typeof label!=='string'||label.trim().length<2)continue;
    const key=worldPlaceKey(label);
    if(!key)continue;
    const matches=entries.filter(entry=>worldPlaceKey(entry.name)===key||
      (entry.nameEn!==undefined&&worldPlaceKey(entry.nameEn)===key));
    if(matches.length===1)return matches[0]!;
  }
  return null;
}

/** What Intl needs to print a place's wall clock. Hermes cannot be trusted
 * with offset zones, so a published offset ("UTC+01:00") prints the instant
 * shifted by it, in UTC; Türkiye's IANA zone passes through unchanged. */
export function wallClockFormat(date:Date,timezone:string):{date:Date;timeZone:string}{
  const offset=fixedOffsetMinutes(timezone);
  return offset===null?{date,timeZone:timezone}
    :{date:new Date(date.getTime()+offset*60_000),timeZone:'UTC'};
}
