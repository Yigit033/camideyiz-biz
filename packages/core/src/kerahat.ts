import {type PrayerSchedule} from './prayer.ts';
import {indicativeKerahatWindows,type RestrictionWindow} from './timeline.ts';

export const KERAHAT_SOURCE_URL =
  'https://kurul.diyanet.gov.tr/tr/fetva/mekruh-vakitler-hangileridir-hangi-vakitlerde-kaza-ve-hangi-vakitlerde-nafile-namaz-kilinmaz/0193c42d-52b7-7186-d5b4-f1d3c950ad73';

/** 'standard' and 'hidden' are accepted for persisted legacy preferences
 * only; a 'hidden' one reads as the ring and the countdowns turned off. */
export type KerahatMode = 'standard' | 'custom' | 'hidden';
/**
 * The dial centre's kerahet countdowns (owner, 04.12.2026), each one the
 * person can turn off:
 * - sunrise: from the sun's rising, the time until the morning window ends;
 * - zenith / sunset: the time left until the window before Öğle / before
 *   Akşam begins, from `zenithLead` / `sunsetLead` minutes before it.
 */
export type KerahatCountdownSettings={
  sunrise:boolean;
  zenith:boolean;zenithLead:number;
  sunset:boolean;sunsetLead:number;
};
export const DEFAULT_KERAHAT_COUNTDOWN:Readonly<KerahatCountdownSettings>={
  sunrise:true,zenith:true,zenithLead:30,sunset:true,sunsetLead:60,
};
/** Minutes before a window the "Kerahete kalan" countdown may start. */
export const KERAHAT_LEAD_RANGE={min:5,max:90,step:5} as const;
export type KerahatSettings = {
  mode:KerahatMode;
  /** Owner (06.12.2026): the kerahet ring on the dial, on or off on its own,
   * whatever the countdowns do (only the ring, only the countdown, both). */
  ring:boolean;
  sunriseMinutes:number;
  preNoonMinutes:number;
  preSunsetMinutes:number;
  countdown:KerahatCountdownSettings;
};
export const DEFAULT_KERAHAT_SETTINGS:Readonly<KerahatSettings> = {
  // Turkey-oriented PRODUCT defaults for the adjustable warning overlay.
  // Diyanet's published approximate noon guidance is ~10 min, NOT 30 min.
  // This configurable 30-minute precaution is not an official religious ruling.
  mode:'custom',ring:true,sunriseMinutes:45,preNoonMinutes:30,preSunsetMinutes:45,
  countdown:DEFAULT_KERAHAT_COUNTDOWN,
};
export const KERAHAT_RANGES = {
  sunriseMinutes:{min:40,max:50},
  preNoonMinutes:{min:5,max:45},
  preSunsetMinutes:{min:40,max:50},
} as const;
/** Upgrade a v2 on-device preference without overwriting real custom offsets.
 * The old app saved 45/10/45 even when no control was adjusted. For exactly
 * that legacy factory profile, adopt the owner's new 45/30/45 defaults.
 * A legacy profile with different numbers is intentionally left untouched.
 * Old storage cannot distinguish a manually selected 45/10/45 from factory
 * values; that one identical combination necessarily follows the new default.
 */
export function migrateLegacyKerahatSettings(value:unknown):KerahatSettings{
  const legacy=validateKerahatSettings(value);
  if(legacy.sunriseMinutes===45 && legacy.preNoonMinutes===10 &&
     legacy.preSunsetMinutes===45){
    return {...legacy,preNoonMinutes:DEFAULT_KERAHAT_SETTINGS.preNoonMinutes};
  }
  return legacy;
}

export type KerahatKind=RestrictionWindow['kind'];
export type KerahatView={
  windows:readonly RestrictionWindow[];
  active:RestrictionWindow|null;
  next:RestrictionWindow|null;
  /** This is a locally adjustable visual estimate, never a religious ruling. */
  method:'configurable-approximate';
  isCustom:boolean;
};

export function validateKerahatSettings(value:unknown):KerahatSettings {
  if(!value||typeof value!=='object'||Array.isArray(value))
    throw new RangeError('Invalid kerahet settings object');
  const o=value as Record<string,unknown>;
  if(o.mode!=='standard'&&o.mode!=='custom'&&o.mode!=='hidden')
    throw new RangeError('Invalid kerahet mode');
  for(const key of ['sunriseMinutes','preNoonMinutes','preSunsetMinutes'] as const){
    const amount=o[key],range=KERAHAT_RANGES[key];
    if(typeof amount!=='number'||!Number.isInteger(amount)||
      amount<range.min||amount>range.max)
      throw new RangeError('Invalid visual kerahet offset: '+key);
  }
  if(o.ring!==undefined&&typeof o.ring!=='boolean')throw new RangeError('Invalid kerahet ring switch');
  // A legacy 'hidden' showed neither the ring nor a countdown: it keeps that
  // look, now as two switches the person can turn back on one by one.
  const hidden=o.mode==='hidden';
  return {
    mode:hidden?'custom':o.mode,
    ring:typeof o.ring==='boolean'?o.ring:!hidden,
    sunriseMinutes:o.sunriseMinutes as number,
    preNoonMinutes:o.preNoonMinutes as number,
    preSunsetMinutes:o.preSunsetMinutes as number,
    countdown:hidden&&o.countdown===undefined
      ?{...DEFAULT_KERAHAT_COUNTDOWN,sunrise:false,zenith:false,sunset:false}
      :validateKerahatCountdown(o.countdown),
  };
}
/** Preferences saved before the countdowns had settings carry none: they
 * get the defaults. A malformed set is never half-trusted. */
export function validateKerahatCountdown(value:unknown):KerahatCountdownSettings{
  if(value===undefined)return {...DEFAULT_KERAHAT_COUNTDOWN};
  if(!value||typeof value!=='object'||Array.isArray(value))
    throw new RangeError('Invalid kerahet countdown settings');
  const o=value as Record<string,unknown>;
  for(const key of ['sunrise','zenith','sunset'] as const)
    if(typeof o[key]!=='boolean')throw new RangeError('Invalid kerahet countdown switch: '+key);
  for(const key of ['zenithLead','sunsetLead'] as const){
    const minutes=o[key];
    if(typeof minutes!=='number'||!Number.isInteger(minutes)||minutes<KERAHAT_LEAD_RANGE.min||
       minutes>KERAHAT_LEAD_RANGE.max||minutes%KERAHAT_LEAD_RANGE.step!==0)
      throw new RangeError('Invalid kerahet countdown lead: '+key);
  }
  return {sunrise:o.sunrise as boolean,zenith:o.zenith as boolean,zenithLead:o.zenithLead as number,
    sunset:o.sunset as boolean,sunsetLead:o.sunsetLead as number};
}
export function getKerahatView(
  schedule:PrayerSchedule,
  localDateISO:string,
  secondsOfDay:number,
  prefs:KerahatSettings=DEFAULT_KERAHAT_SETTINGS,
):KerahatView{
  const settings=validateKerahatSettings(prefs);
  if(!Number.isFinite(secondsOfDay)||secondsOfDay<0||secondsOfDay>=86400)
    throw new RangeError('Invalid seconds of day');
  const empty:KerahatView={
    windows:[],active:null,next:null,method:'configurable-approximate',
    isCustom:settings.mode==='custom',
  };
  // Never paint religious guidance on demo, stale or wrong-date schedules.
  if(schedule.isDemo||schedule.dateISO!==localDateISO)return empty;
  const offsets=settings.mode==='standard'
    ?DEFAULT_KERAHAT_SETTINGS:settings;
  const windows=indicativeKerahatWindows(schedule,{
    sunriseMinutes:offsets.sunriseMinutes,
    preNoonMinutes:offsets.preNoonMinutes,
    preSunsetMinutes:offsets.preSunsetMinutes,
  });
  return {
    windows,
    active:windows.find(w=>secondsOfDay>=w.startSeconds&&secondsOfDay<w.endSeconds)??null,
    next:windows.find(w=>w.startSeconds>secondsOfDay)??null,
    method:'configurable-approximate',
    isCustom:settings.mode==='custom',
  };
}
export function formatWindowClock(seconds:number):string {
  if(!Number.isInteger(seconds)||seconds<0||seconds>=86400)
    throw new RangeError('Invalid window time');
  const h=Math.floor(seconds/3600),m=Math.floor((seconds%3600)/60);
  return [h,m].map(v=>String(v).padStart(2,'0')).join(':');
}
export function kerahatWindowLabel(kind:KerahatKind):string{
  switch(kind){
    case 'sunrise':return 'Güneş doğuşu';
    case 'zenith':return 'Zeval (öğle öncesi)';
    case 'sunset':return 'Gün batımı';
  }
}
