import type {RestrictionWindow} from './timeline.ts';
import {timeToMinutes,type PrayerTime} from './prayer.ts';
import {clockSecondsToVisualAngle} from './visualDial.ts';

/** The clock and its prayer name share the exact beginning separator.
 * A separate prayer icon is centered angularly within its own coloured wedge.
 * Geometry is computed on the same 360-unit canvas as the wheel: no drifting
 * labels when the user rotates repeatedly or the date/location changes.
 */
export function prayerSectorLabelAngle(from:number,to:number):number{
  if(!Number.isFinite(from)||!Number.isFinite(to)||
    from<0||to>360||to<=from)throw new RangeError('Invalid dial sector');
  return (from+to)/2;
}

/** The coloured annular band occupies radii 106.5..171.5. */
export const DIAL_BAND={inner:106.5,outer:171.5} as const;
const bandAt=(fraction:number)=>DIAL_BAND.inner+fraction*(DIAL_BAND.outer-DIAL_BAND.inner);

/**
 * One badge size for the whole dial (owner, 29.11.2026). Badges (clock over
 * prayer name) sit a quarter into the band, icons three quarters. The dial
 * turns through every angle in a day, so two neighbouring badges must clear
 * each other at ANY rotation: the rounded box's effective diagonal stays
 * under the chord between the two closest boundaries (the shortest prayer,
 * usually Akşam to Yatsı). All six share that size and one font pair, with
 * equal room above, between and below the two lines.
 */
export function prayerDialBadge(narrowestSectorDegrees:number){
  if(!Number.isFinite(narrowestSectorDegrees)||narrowestSectorDegrees<=0)
    throw new RangeError('Invalid narrowest dial sector');
  const radius=bandAt(.25);
  const chord=2*radius*Math.sin(Math.min(narrowestSectorDegrees,120)/2*Math.PI/180);
  // width = 1.32 height, corner = .3 height: effective diagonal ≈ 1.408 height.
  const height=Math.max(22,Math.min(29,(chord-1)/1.408));
  const width=height*1.32;
  const gap=height*.1;
  const timeFont=height*.358;
  return {radius,width,height,gap,corner:height*.3,timeFont,nameFont:timeFont*.87};
}
/** Icons: three quarters into the band, as large as the band allows. */
export const DIAL_ICON={radius:bandAt(.75),size:24} as const;

export function prayerSectorVisualLayout(from:number,to:number,
  narrowestSectorDegrees:number=to-from){
  const badge=prayerDialBadge(narrowestSectorDegrees);
  return {
    labelAngle:prayerSectorLabelAngle(from,to),
    labelRadius:DIAL_ICON.radius,
    labelWidth:DIAL_ICON.size,
    labelHeight:DIAL_ICON.size,
    iconSize:DIAL_ICON.size,
    fontSize:badge.nameFont,
    timeFontSize:badge.timeFont,
    clockGap:badge.gap,
    clockCorner:badge.corner,
    clockAngle:from,
    clockRadius:badge.radius,
    clockWidth:badge.width,
    clockHeight:badge.height,
  };
}

/** Keep small HH:MM and prayer captions legible on their *exact* sector
 * colour, in both themes. Choose the foreground by WCAG 2.1 contrast rather
 * than by assumed darkness or arbitrary translucent text overlays.
 */
export const PRAYER_BADGE_DARK_INK='#081A26';
export const PRAYER_BADGE_LIGHT_INK='#FFFFFF';
export function prayerBadgeForeground(backgroundHex:string):string{
  if(!/^#[0-9a-f]{6}$/i.test(backgroundHex))
    throw new RangeError('Expected six-digit sector colour');
  const luminance=(hex:string)=>{
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
      .map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  };
  const bg=luminance(backgroundHex);
  const dark=luminance(PRAYER_BADGE_DARK_INK);
  const light=luminance(PRAYER_BADGE_LIGHT_INK);
  const darkContrast=(Math.max(bg,dark)+.05)/(Math.min(bg,dark)+.05);
  const lightContrast=(Math.max(bg,light)+.05)/(Math.min(bg,light)+.05);
  return darkContrast>=lightContrast?PRAYER_BADGE_DARK_INK:PRAYER_BADGE_LIGHT_INK;
}

/**
 * Text on a prayer-colour badge in that prayer's own colour family (owner,
 * 29.11.2026: Yatsı's white text read as a highlight). Light colours take a
 * deep shade of themselves, dark colours a pale tint, each still at least
 * 4.5:1; if a tint cannot reach that, the plain dark/light ink is used.
 */
export function prayerBadgeInk(backgroundHex:string):string{
  const base=prayerBadgeForeground(backgroundHex);
  const mix=(a:string,b:string,t:number)=>'#'+[1,3,5].map(i=>Math.round(
    parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t)
    .toString(16).padStart(2,'0')).join('').toUpperCase();
  const lum=(hex:string)=>{
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
      .map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  };
  const ratio=(a:string,b:string)=>{
    const [x,y]=[lum(a),lum(b)];
    return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
  };
  for(const t of [.8,.84,.88]){
    const tinted=mix(backgroundHex,base,t);
    if(ratio(tinted,backgroundHex)>=4.5)return tinted;
  }
  return base;
}

export type CurrentPrayerArc={
  sectorIndex:number;
  from:number;
  to:number;
  progressAngle:number;
  progress:number;
};

/** The current clock-time progress lives within ONE prayer wedge, rather than
 * an unrelated 0..360° decorative circle. The night wedge uses tomorrow's
 * actual İmsak clock and, after midnight, yesterday's actual Yatsı clock when
 * those verified daily schedules are available.
 *
 * Geometry still uses the existing 24h visual dial wedges; only the marker's
 * fraction of the night wedge is day-aware. Missing neighbouring days use
 * same-day times instead of making up tomorrow's schedule.
 */
export function currentPrayerArc(
  secondsOfDay:number,
  times:readonly PrayerTime[],
  sectors:readonly {from:number;to:number}[],
  previousYatsiTime?:string|null,
  nextImsakTime?:string|null,
):CurrentPrayerArc|null{
  if(times.length===0)return null;
  const angle=clockSecondsToVisualAngle(secondsOfDay,times,sectors);
  const index=sectors.findIndex(s=>angle>=s.from&&angle<s.to);
  if(index<0)throw new RangeError('Current clock has no prayer sector');
  const sector=sectors[index];
  let ratio=(angle-sector.from)/(sector.to-sector.from);
  if(times[index].key==='yatsi'){
    const first=timeToMinutes(times[0].time)*60;
    const last=timeToMinutes(times[index].time)*60;
    const afterYatsi=secondsOfDay>=last;
    const start=afterYatsi?last
      :(previousYatsiTime?timeToMinutes(previousYatsiTime)*60:last);
    const end=afterYatsi
      ?(nextImsakTime?timeToMinutes(nextImsakTime)*60:first)
      :first;
    const total=86400-start+end;
    const elapsed=afterYatsi?secondsOfDay-start:86400-start+secondsOfDay;
    if(total<=0)throw new RangeError('Invalid overnight prayer period');
    ratio=elapsed/total;
  }
  ratio=Math.max(0,Math.min(1,ratio));
  return {sectorIndex:index,from:sector.from,to:sector.to,
    progressAngle:sector.from+(sector.to-sector.from)*ratio,progress:ratio};
}

export type KerahatRingState='inactive'|'approaching'|'active';
export type KerahatRingWindow=RestrictionWindow&{
  state:KerahatRingState;
};
/** A restrained 20-minute notice before an *approximate* kerahet window.
 * Half-open [start,end) boundaries prevent false active highlights.
 */
export const KERAHAT_APPROACH_SECONDS=20*60;
export function kerahatRingWindows(
  windows:readonly RestrictionWindow[],
  secondsOfDay:number,
  approachSeconds=KERAHAT_APPROACH_SECONDS,
):KerahatRingWindow[]{
  if(!Number.isFinite(secondsOfDay)||secondsOfDay<0||secondsOfDay>=86400)
    throw new RangeError('Invalid local time');
  if(!Number.isInteger(approachSeconds)||approachSeconds<0||
    approachSeconds>3600)throw new RangeError('Invalid approach duration');
  return windows.map(window=>{
    const active=secondsOfDay>=window.startSeconds&&secondsOfDay<window.endSeconds;
    const approaching=!active&&secondsOfDay<window.startSeconds&&
      window.startSeconds-secondsOfDay<=approachSeconds;
    return {...window,state:active?'active':approaching?'approaching':'inactive'};
  });
}

/**
 * The dial centre's kerahet line (owner, 03.12.2026): the start and end of
 * every kerahet window are known, so the dial counts down to them. While a
 * window lasts: the time until it ends; within the ring's 20-minute notice
 * before one (KERAHAT_APPROACH_SECONDS): the time until it starts. Seconds
 * round up, so the line never shows 00:00 while the state still holds.
 */
export type KerahatCountdown={
  state:'active'|'approaching';
  /** "Kerahetin çıkmasına" or "Kerahetin girmesine". */
  label:string;
  /** MM:SS, or H:MM:SS from an hour on. */
  clock:string;
  seconds:number;
};
export function kerahatCountdown(
  windows:readonly RestrictionWindow[],
  secondsOfDay:number,
  approachSeconds=KERAHAT_APPROACH_SECONDS,
):KerahatCountdown|null{
  const ring=kerahatRingWindows(windows,secondsOfDay,approachSeconds);
  const active=ring.find(window=>window.state==='active');
  const next=active?null:ring.filter(window=>window.state==='approaching')
    .sort((a,b)=>a.startSeconds-b.startSeconds)[0];
  const window=active??next;
  if(!window)return null;
  const seconds=Math.max(1,Math.ceil((active?window.endSeconds:window.startSeconds)-secondsOfDay));
  return {
    state:active?'active':'approaching',
    label:active?'Kerahetin çıkmasına':'Kerahetin girmesine',
    clock:countdownClock(seconds),seconds,
  };
}
function countdownClock(total:number):string{
  const two=(value:number)=>String(value).padStart(2,'0');
  const hours=Math.floor(total/3600),minutes=Math.floor(total%3600/60),seconds=total%60;
  return hours>0?hours+':'+two(minutes)+':'+two(seconds):two(minutes)+':'+two(seconds);
}
