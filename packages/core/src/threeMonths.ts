import {assertISODate} from './diyanet.ts';
import {RELIGIOUS_DAYS,type ReligiousDay,type ReligiousDayKind} from './religiousDays.ts';
import {TURKISH_MONTHS,turkishLongDate} from './religiousDayShare.ts';

/**
 * Üç Aylar (owner, Notlar-2 §8, 08.12.2026: "önce hicri sonra miladi tarih
 * olacak şekilde herkesin paylaşabileceği sadece 3 ayları gösteren bir hazır
 * şablon"): the days of one season of Receb, Şaban and Ramazan, through the
 * three days of the Ramazan Bayramı that close it, taken only from the
 * curated Diyanet rows. A season is shown only when every one of its days is
 * published; nothing is ever computed from a calendar.
 */
export const THREE_MONTHS_PARTS=[
  'Üç Ayların Başlangıcı','Regaip Kandili','Miraç Kandili','Berat Kandili',
  'Ramazan Başlangıcı','Kadir Gecesi','Ramazan Bayramı Arefesi','Ramazan Bayramı',
] as const;
export type ThreeMonthsPart=typeof THREE_MONTHS_PARTS[number];
export type ThreeMonthsRow={
  id:string;title:ThreeMonthsPart;kind:ReligiousDayKind;
  /** "26 Receb 1448", or "1–3 Şevval 1448" for the bayram. */
  hijri:string;
  /** "4 Ocak 2027 Pazartesi", or "9–11 Mart 2027" for the bayram. */
  gregorian:string;
  dateISO:string;endISO:string;
};
export type ThreeMonthsSeason={
  hijriYear:number;startISO:string;endISO:string;
  /** "2026–2027", or a single year when the season fits in one. */
  years:string;
  rows:readonly ThreeMonthsRow[];
};

const SEASON_MONTHS=['Receb','Şaban','Ramazan'];
/** "26 Receb 1448" → {day:26,month:'Receb',year:1448}. */
export function hijriParts(hijri:string):{day:number;month:string;year:number}|null{
  const match=hijri.trim().match(/^(\d{1,2}) (\S+) (\d{4})$/);
  return match?{day:Number(match[1]),month:match[2],year:Number(match[3])}:null;
}

/** "9–11 Mart 2027"; across a month "30 Mart – 1 Nisan 2027"; across a year both years. */
export function gregorianSpan(fromISO:string,toISO:string):string{
  assertISODate(fromISO);assertISODate(toISO);
  const a=new Date(fromISO+'T12:00:00Z'),b=new Date(toISO+'T12:00:00Z');
  const [ad,am,ay]=[a.getUTCDate(),a.getUTCMonth(),a.getUTCFullYear()];
  const [bd,bm,by]=[b.getUTCDate(),b.getUTCMonth(),b.getUTCFullYear()];
  if(ay!==by)return ad+' '+TURKISH_MONTHS[am]+' '+ay+' – '+bd+' '+TURKISH_MONTHS[bm]+' '+by;
  if(am!==bm)return ad+' '+TURKISH_MONTHS[am]+' – '+bd+' '+TURKISH_MONTHS[bm]+' '+by;
  return ad+'–'+bd+' '+TURKISH_MONTHS[am]+' '+ay;
}

function partOf(day:ReligiousDay):ThreeMonthsPart|null{
  const title=day.title.trim();
  if(day.kind==='bayram'&&title.startsWith('Ramazan Bayramı · '))return 'Ramazan Bayramı';
  return (THREE_MONTHS_PARTS as readonly string[]).includes(title)?title as ThreeMonthsPart:null;
}

/** Every complete season in the published rows, oldest first. */
export function threeMonthsSeasons(days:readonly ReligiousDay[]=RELIGIOUS_DAYS):ThreeMonthsSeason[]{
  const byYear=new Map<number,Map<ThreeMonthsPart,ReligiousDay[]>>();
  for(const day of days){
    const part=partOf(day),hijri=hijriParts(day.hijri);
    if(!part||!hijri)continue;
    const inSeason=part==='Ramazan Bayramı'?hijri.month==='Şevval'&&hijri.day<=3
      :SEASON_MONTHS.includes(hijri.month);
    if(!inSeason)continue;
    const parts=byYear.get(hijri.year)??new Map<ThreeMonthsPart,ReligiousDay[]>();
    parts.set(part,[...(parts.get(part)??[]),day]);
    byYear.set(hijri.year,parts);
  }
  const seasons:ThreeMonthsSeason[]=[];
  for(const [hijriYear,parts] of [...byYear].sort((a,b)=>a[0]-b[0])){
    const bayram=parts.get('Ramazan Bayramı')??[];
    const complete=THREE_MONTHS_PARTS.every(p=>p==='Ramazan Bayramı'
      ?bayram.length===3:(parts.get(p)?.length??0)===1);
    if(!complete)continue;
    const rows=THREE_MONTHS_PARTS.map((title):ThreeMonthsRow=>{
      if(title==='Ramazan Bayramı'){
        const sorted=[...bayram].sort((a,b)=>a.dateISO.localeCompare(b.dateISO));
        const first=sorted[0],last=sorted[sorted.length-1];
        const h1=hijriParts(first.hijri)!,h2=hijriParts(last.hijri)!;
        return {id:'ucaylar-'+hijriYear+'-bayram',title,kind:'bayram',
          hijri:h1.day+'–'+h2.day+' '+h1.month+' '+h1.year,
          gregorian:gregorianSpan(first.dateISO,last.dateISO),
          dateISO:first.dateISO,endISO:last.dateISO};
      }
      const day=parts.get(title)![0];
      return {id:day.id,title,kind:day.kind,hijri:day.hijri.trim(),
        gregorian:turkishLongDate(day.dateISO),dateISO:day.dateISO,endISO:day.dateISO};
    });
    const startISO=rows[0].dateISO,endISO=rows[rows.length-1].endISO;
    const [y1,y2]=[startISO.slice(0,4),endISO.slice(0,4)];
    seasons.push({hijriYear,startISO,endISO,years:y1===y2?y1:y1+'–'+y2,rows});
  }
  return seasons;
}

/** The season to show on `dateISO`: the running or next complete one; once
 * every published season is over, the last of them. */
export function threeMonthsSeasonFor(dateISO:string,
  days:readonly ReligiousDay[]=RELIGIOUS_DAYS):ThreeMonthsSeason|null{
  assertISODate(dateISO);
  const seasons=threeMonthsSeasons(days);
  return seasons.find(s=>s.endISO>=dateISO)??seasons[seasons.length-1]??null;
}
