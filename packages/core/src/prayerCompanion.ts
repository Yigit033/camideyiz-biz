import {
  PRAYER_KEYS, timeToMinutes, zonedClock,
  type PrayerKey, type PrayerSchedule,
} from './prayer.ts';
import {assertISODate} from './diyanet.ts';
import {DEFAULT_KERAHAT_COUNTDOWN,getKerahatView,type KerahatSettings} from './kerahat.ts';
import {kerahatCountdown} from './prayerWheelPresentation.ts';
import {fixedOffsetMinutes,isPrayerTimezone} from './worldPlaces.ts';

export const PRAYER_TIMEZONE='Europe/Istanbul' as const;
export const ALERT_MAX_EVENTS=60; // iOS only retains up to 64 pending local notifications.
export const ALERT_MAX_DAYS=7;
// Android has no 64-request ceiling: a longer verified horizon keeps alerts
// (and ezan) on time even if the app is not opened for over a week.
export const ANDROID_ALERT_MAX_EVENTS=120;
export const ANDROID_ALERT_MAX_DAYS=10;
/** The early reminder is set on a 0–60 slider, any whole minute; 0 means
 * none (owner, Notlar-2 §11: "Sağa sola kaydırarak 0-60 arası"). */
export const ALERT_LEAD_MAX=60;
export type AlertLead=number;
export function isAlertLead(value:unknown):value is AlertLead{
  return Number.isInteger(value)&&(value as number)>=0&&(value as number)<=ALERT_LEAD_MAX;
}
/** How a reminder sounds (Notlar-2 §11, "Bildirim nasıl gelsin?"): Sessiz,
 * or Sesli with one of: 'hayya', "Hayye ale's-salâh" from the app's own
 * ezan; 'salavat', a salavat recording; 'default', the phone's notification
 * sound; 'adhan', the full ezan (Android native playback). */
export type AlertSound='default'|'silent'|'adhan'|'hayya'|'salavat';
/** No salavat recording is bundled yet: the choice stays hidden and a saved
 * 'salavat' reads as the phone's sound until one ships and this flips. */
export const SALAVAT_AVAILABLE=false;
/** Where "Hayye ale's-salâh" lies in the bundled ezan, in seconds: the
 * notification sound is cut from here at build time and "Dinle" plays the
 * same range (apps/mobile/plugins/ezanClip.js holds the same numbers). */
export const HAYYA_CLIP_SECONDS={start:90.9,end:105.6} as const;
const SOUNDS:readonly AlertSound[]=['default','silent','adhan','hayya','salavat'];
export type PrayerAlertRule={
  enabled:boolean;
  atTime:boolean;
  minutesBefore:AlertLead; // 0 disables the earlier reminder.
};
/** Ayet-i Kerime (Notlar-2 §11): a random verse some minutes before and/or
 * after a prayer time, each with its own box and 1–60 minute slider. */
export const VERSE_MINUTES_MIN=1;
export const VERSE_MINUTES_MAX=60;
export type VerseRule={
  enabled:boolean;
  before:boolean;beforeMinutes:number;
  after:boolean;afterMinutes:number;
};
export type VerseAlertSettings={enabled:boolean;rules:Record<PrayerKey,VerseRule>};
const verseOff=():VerseRule=>({enabled:false,before:true,beforeMinutes:10,after:false,afterMinutes:10});
export const DEFAULT_VERSE_SETTINGS:Readonly<VerseAlertSettings>={
  enabled:false,
  rules:{imsak:verseOff(),gunes:verseOff(),ogle:verseOff(),ikindi:verseOff(),aksam:verseOff(),yatsi:verseOff()},
};
/** The five ezan times. Güneş doğuşu is never an ezan. */
export const ADHAN_PRAYERS=['imsak','ogle','ikindi','aksam','yatsi'] as const;
export type AdhanPrayer=typeof ADHAN_PRAYERS[number];
/** The bundled recording is an öğle ezanı (Uşşak). The sabah ezanı adds
 * "es-salâtü hayrun mine'n-nevm", so playing this recording at İmsak would be
 * religiously wrong. İmsak stays a notification until a dedicated, licensed
 * sabah ezanı recording is bundled and this flag is flipped. */
export const SABAH_EZANI_AVAILABLE=false;
export type PrayerAlertSettings={
  enabled:boolean;
  sound:AlertSound;
  /** Android: deliver via AlarmManager.setAlarmClock, which OEM battery
   * savers never defer (shows the system alarm icon). */
  precise:boolean;
  /** With sound 'adhan': which prayers play the full ezan instead of a notification. */
  adhanFor:Record<AdhanPrayer,boolean>;
  /** Android: voice the ezan on the alarm stream even when the phone is on
   * silent/vibrate or Do Not Disturb (like an alarm clock). Off by default:
   * a silenced phone gets the "vakti girdi" notification instead. */
  adhanInSilent:boolean;
  rules:Record<PrayerKey,PrayerAlertRule>;
  /** Independent of `enabled`: verses may come without prayer reminders. */
  verses:VerseAlertSettings;
};
const ordinary=():PrayerAlertRule=>({enabled:true,atTime:true,minutesBefore:0});
const DEFAULT_ADHAN_FOR:Readonly<Record<AdhanPrayer,boolean>>={
  imsak:SABAH_EZANI_AVAILABLE,ogle:true,ikindi:true,aksam:true,yatsi:true,
};
export const DEFAULT_ALERT_SETTINGS:Readonly<PrayerAlertSettings>={
  enabled:false,
  sound:'default',
  precise:true,
  adhanFor:{...DEFAULT_ADHAN_FOR},
  adhanInSilent:false,
  rules:{
    imsak:ordinary(),
    gunes:{enabled:false,atTime:true,minutesBefore:0},
    ogle:ordinary(),
    ikindi:ordinary(),
    aksam:ordinary(),
    yatsi:ordinary(),
  },
  verses:DEFAULT_VERSE_SETTINGS,
};

const verseMinutes=(value:unknown)=>Number.isInteger(value)&&
  (value as number)>=VERSE_MINUTES_MIN&&(value as number)<=VERSE_MINUTES_MAX;
function validateVerses(value:unknown):VerseAlertSettings{
  if(value===undefined)return {enabled:false,rules:{...DEFAULT_VERSE_SETTINGS.rules}};
  if(!value||typeof value!=='object'||Array.isArray(value))throw new RangeError('Invalid verse settings');
  const input=value as Partial<VerseAlertSettings>;
  if(typeof input.enabled!=='boolean'||!input.rules||typeof input.rules!=='object')
    throw new RangeError('Invalid verse settings');
  const rules={} as Record<PrayerKey,VerseRule>;
  for(const key of PRAYER_KEYS){
    const rule=input.rules[key] as Partial<VerseRule>|undefined;
    if(!rule||typeof rule.enabled!=='boolean'||typeof rule.before!=='boolean'||
       typeof rule.after!=='boolean'||!verseMinutes(rule.beforeMinutes)||!verseMinutes(rule.afterMinutes))
      throw new RangeError('Invalid verse preference: '+key);
    rules[key]={enabled:rule.enabled,before:rule.before,beforeMinutes:rule.beforeMinutes as number,
      after:rule.after,afterMinutes:rule.afterMinutes as number};
  }
  return {enabled:input.enabled,rules};
}

/** Settings saved by older app versions lack `precise`/`adhanFor`; they get
 * the safe defaults instead of being rejected (which would reset the user). */
export function validateAlertSettings(value:unknown):PrayerAlertSettings{
  if(!value||typeof value!=='object'||Array.isArray(value))
    throw new RangeError('Invalid notification settings');
  const input=value as Partial<PrayerAlertSettings>;
  if(typeof input.enabled!=='boolean'||!SOUNDS.includes(input.sound as AlertSound)||
     !input.rules||typeof input.rules!=='object')
    throw new RangeError('Invalid global notification settings');
  if(input.precise!==undefined&&typeof input.precise!=='boolean')
    throw new RangeError('Invalid delivery precision');
  if(input.adhanInSilent!==undefined&&typeof input.adhanInSilent!=='boolean')
    throw new RangeError('Invalid silent-mode ezan preference');
  const rules={} as Record<PrayerKey,PrayerAlertRule>;
  for(const key of PRAYER_KEYS){
    const rule=input.rules[key];
    if(!rule||typeof rule.enabled!=='boolean'||typeof rule.atTime!=='boolean'||
       !isAlertLead(rule.minutesBefore))
      throw new RangeError('Invalid prayer preference: '+key);
    rules[key]={enabled:rule.enabled,atTime:rule.atTime,minutesBefore:rule.minutesBefore};
  }
  const adhanFor={...DEFAULT_ADHAN_FOR};
  if(input.adhanFor!==undefined){
    if(!input.adhanFor||typeof input.adhanFor!=='object'||Array.isArray(input.adhanFor))
      throw new RangeError('Invalid ezan prayer selection');
    for(const key of ADHAN_PRAYERS){
      const chosen=input.adhanFor[key];
      if(chosen===undefined)continue;
      if(typeof chosen!=='boolean')throw new RangeError('Invalid ezan selection: '+key);
      adhanFor[key]=chosen;
    }
  }
  if(!SABAH_EZANI_AVAILABLE)adhanFor.imsak=false;
  const sound=input.sound==='salavat'&&!SALAVAT_AVAILABLE?'default':input.sound as AlertSound;
  return {enabled:input.enabled,sound,precise:input.precise??true,adhanFor,
    adhanInSilent:input.adhanInSilent??false,rules,verses:validateVerses(input.verses)};
}

/** Turning Ayet-i Kerime on with no prayer chosen chooses the five prayer
 * times, a verse ten minutes before each (the owner's example): a switch
 * that is on always leads to a verse. */
export function withVersesEnabled(settings:PrayerAlertSettings,on:boolean):PrayerAlertSettings{
  const verses={enabled:on,rules:{...settings.verses.rules}};
  if(on&&!PRAYER_KEYS.some(key=>verses.rules[key].enabled&&(verses.rules[key].before||verses.rules[key].after)))
    for(const key of ADHAN_PRAYERS)verses.rules[key]={...verses.rules[key],enabled:true,before:true};
  return validateAlertSettings({...settings,verses});
}

/** The sound one notification plays. "Hayye ale's-salâh" calls to the
 * prayer, so like the ezan it sounds only when one of the five prayer times
 * HAS entered: never early (it would call people to pray before the time, or
 * to break the fast before Akşam) and never at Güneş, which is no prayer
 * time. Every other reminder keeps the phone's own sound. */
export function alertSoundFor(event:Pick<PrayerAlertEvent,'kind'|'prayer'>,
  settings:Pick<PrayerAlertSettings,'sound'>):'default'|'silent'|'hayya'{
  if(settings.sound==='silent')return 'silent';
  if(settings.sound==='hayya'&&event.kind==='atTime'&&
     (ADHAN_PRAYERS as readonly string[]).includes(event.prayer))return 'hayya';
  return 'default';
}

/** True when this event is voiced by the native full ezan INSTEAD of a
 * notification. The single source of truth for both schedulers.
 *
 * Only the at-time event ever plays the ezan. An early ("N dakika önce")
 * reminder always stays a notification: the ezan announces that the time
 * HAS entered, so voicing it (or a fragment of it) early would tell everyone
 * in earshot to pray, or break the fast at Akşam, before the time. */
export function playsFullAdhan(event:PrayerAlertEvent,settings:PrayerAlertSettings):boolean{
  return settings.sound==='adhan'&&event.kind==='atTime'&&
    (ADHAN_PRAYERS as readonly string[]).includes(event.prayer)&&
    settings.adhanFor[event.prayer as AdhanPrayer]===true;
}

/** A prayer's ezan toggle as the user sees it: ticked AND its at-time alert
 * is on (the at-time event is what the ezan replaces). A ticked chip whose
 * at-time alert was off used to look on while nothing could ever play. */
export function adhanPrayerOn(settings:PrayerAlertSettings,key:AdhanPrayer):boolean{
  if(key==='imsak'&&!SABAH_EZANI_AVAILABLE)return false;
  const rule=settings.rules[key];
  return settings.adhanFor[key]===true&&rule.enabled&&rule.atTime;
}
/** The prayers that will really be voiced with the ezan (empty unless the
 * ezan sound is chosen). Mirrors playsFullAdhan for at-time events. */
export function voicedAdhanPrayers(settings:PrayerAlertSettings):AdhanPrayer[]{
  if(settings.sound!=='adhan')return [];
  return ADHAN_PRAYERS.filter(key=>adhanPrayerOn(settings,key));
}
/** Turning a prayer's ezan on also turns on the at-time alert it replaces;
 * turning it off keeps that alert as a normal notification. */
export function withAdhanPrayer(settings:PrayerAlertSettings,key:AdhanPrayer,
  on:boolean):PrayerAlertSettings{
  if(key==='imsak'&&!SABAH_EZANI_AVAILABLE)return validateAlertSettings(settings);
  const rules={...settings.rules};
  if(on)rules[key]={...rules[key],enabled:true,atTime:true};
  return validateAlertSettings({...settings,rules,adhanFor:{...settings.adhanFor,[key]:on}});
}
/** Choosing the ezan must always lead to an ezan: if no prayer would be
 * voiced, the default ezan prayers are switched on with their at-time alert. */
export function withAdhanSound(settings:PrayerAlertSettings):PrayerAlertSettings{
  let next=validateAlertSettings({...settings,sound:'adhan'});
  if(voicedAdhanPrayers(next).length>0)return next;
  for(const key of ADHAN_PRAYERS)
    if(DEFAULT_ADHAN_FOR[key])next=withAdhanPrayer(next,key,true);
  return next;
}

/** What can stop the chosen ezan on this phone, most fundamental first.
 * The app shows one actionable row per blocker. */
export type AdhanBlocker=
  'alerts-off'|'notifications'|'no-prayer'|'exact-alarm'|'total-silence'|
  'silent-mode'|'alarm-muted'|'battery'|'background';
export type AdhanDeviceState={
  notifications:'granted'|'denied'|'unknown';
  /** Android 12+ "Alarms & reminders"; null when unknown / not applicable. */
  exactAlarms:boolean|null;
  ringer:'normal'|'vibrate'|'silent'|null;
  /** Do Not Disturb state; null when unknown. */
  interruption:'all'|'priority'|'alarms'|'none'|null;
  alarmVolume:number|null;
  batteryUnrestricted:boolean|null;
  /** The OEM is known to stop background apps (ColorOS…) or an ezan alarm
   * was already lost while the phone was running. */
  backgroundRisk:boolean;
};
export function adhanBlockers(settings:PrayerAlertSettings,
  device:AdhanDeviceState):AdhanBlocker[]{
  if(settings.sound!=='adhan')return [];
  const result:AdhanBlocker[]=[];
  if(!settings.enabled)result.push('alerts-off');
  else if(device.notifications==='denied')result.push('notifications');
  if(voicedAdhanPrayers(settings).length===0)result.push('no-prayer');
  if(device.exactAlarms===false)result.push('exact-alarm');
  if(device.interruption==='none')result.push('total-silence');
  else if(!settings.adhanInSilent&&(
    (device.ringer!==null&&device.ringer!=='normal')||
    device.interruption==='priority'||device.interruption==='alarms'))
    result.push('silent-mode');
  if(device.alarmVolume===0)result.push('alarm-muted');
  if(device.batteryUnrestricted===false)result.push('battery');
  if(device.backgroundRisk)result.push('background');
  return result;
}
function plusDays(dateISO:string,days:number):string{
  const base=Date.parse(assertISODate(dateISO)+'T12:00:00Z');
  if(!Number.isInteger(days)||!Number.isFinite(base))throw new RangeError('Invalid day offset');
  return new Date(base+days*86400_000).toISOString().slice(0,10);
}

/** Each clock is cross-checked against the IANA zone once per process; the
 * same 16-day calendar is otherwise re-verified thousands of times while the
 * widget, alert and home plans are built. Only verified instants are kept. */
const VERIFIED_INSTANTS=new Map<string,number>();
const VERIFIED_INSTANT_LIMIT=2048;
/** Türkiye has used permanent UTC+03:00 since 2016.
 * Every result is cross-validated against the IANA timezone so a future
 * regulatory timezone change FAILS CLOSED instead of silently misfiring.
 */
export function prayerInstant(dateISO:string,hhmm:string,
  timezone:string=PRAYER_TIMEZONE):number{
  const key=timezone+' '+dateISO+' '+hhmm;
  const known=VERIFIED_INSTANTS.get(key);
  if(known!==undefined)return known;
  assertISODate(dateISO);
  const minutes=timeToMinutes(hhmm);
  // Notlar-3 §1: outside Türkiye a day carries the UTC offset Diyanet
  // published for it ("UTC+01:00"); the instant follows from it exactly.
  const offset=timezone===PRAYER_TIMEZONE?null:fixedOffsetMinutes(timezone);
  if(timezone!==PRAYER_TIMEZONE){
    if(offset===null)throw new RangeError('Unknown prayer timezone');
    const [y,m,d]=dateISO.split('-').map(Number);
    const at=Date.UTC(y!,m!-1,d!,Math.floor(minutes/60),minutes%60)-offset*60_000;
    if(VERIFIED_INSTANTS.size>=VERIFIED_INSTANT_LIMIT)VERIFIED_INSTANTS.clear();
    VERIFIED_INSTANTS.set(key,at);
    return at;
  }
  const at=Date.parse(dateISO+'T'+hhmm+':00+03:00');
  if(!Number.isFinite(at))throw new RangeError('Invalid instant');
  const local=zonedClock(new Date(at),PRAYER_TIMEZONE);
  if(local.dateISO!==dateISO || Math.floor(local.secondsOfDay/60)!==minutes)
    throw new RangeError('Prayer time zone rule changed; refresh scheduler');
  if(VERIFIED_INSTANTS.size>=VERIFIED_INSTANT_LIMIT)VERIFIED_INSTANTS.clear();
  VERIFIED_INSTANTS.set(key,at);
  return at;
}
export type PrayerAlertEvent={
  key:string;prayer:PrayerKey;label:string;dateISO:string;
  localTime:string;fireAt:number;locationName:string;
  leadMinutes:number;kind:'before'|'atTime';
};
/** The zone a set of published days lives in: Türkiye's, or (abroad) the
 * offset the first published day carries. One place, one calendar. */
export function scheduleTimezone(days:readonly PrayerSchedule[]):string{
  const day=days.find(entry=>!entry.isDemo&&isPrayerTimezone(entry.timezone));
  return day?.timezone??PRAYER_TIMEZONE;
}
/** The verified, consecutive days from today a plan may use: a missing
 * day ends the run, so nothing is ever scheduled on a guessed date. */
function plannableDays(days:readonly PrayerSchedule[],nowMs:number,
  maxEvents:number,maxDays:number):PrayerSchedule[]{
  if(!Number.isFinite(nowMs)||!Number.isInteger(maxEvents)||maxEvents<1||
     maxEvents>ANDROID_ALERT_MAX_EVENTS||!Number.isInteger(maxDays)||maxDays<1||
     maxDays>ANDROID_ALERT_MAX_DAYS)
    throw new RangeError('Invalid notification planning bounds');
  if(!days.length)return [];
  const currentDate=zonedClock(new Date(nowMs),scheduleTimezone(days)).dateISO;
  const latest=plusDays(currentDate,maxDays-1);
  const byDate=new Map<string,PrayerSchedule>();
  for(const day of days){
    if(day.isDemo||!isPrayerTimezone(day.timezone)||day.dateISO<currentDate||
       day.dateISO>latest)continue;
    assertISODate(day.dateISO);
    if(byDate.has(day.dateISO))throw new Error('Duplicate prayer schedule');
    if(day.times.length!==PRAYER_KEYS.length)throw new Error('Incomplete prayer schedule');
    day.times.forEach((x,index)=>{
      if(x.key!==PRAYER_KEYS[index])throw new Error('Prayer order mismatch');
      timeToMinutes(x.time);
      if(index && timeToMinutes(x.time)<=timeToMinutes(day.times[index-1].time))
        throw new Error('Prayer clock not increasing');
    });
    byDate.set(day.dateISO,day);
  }
  if(byDate.size===0)return [];
  // If any intermediate day is absent do not schedule speculative dates beyond it.
  const ordered:PrayerSchedule[]=[];
  for(let index=0;index<maxDays;index++){
    const day=byDate.get(plusDays(currentDate,index));
    if(!day)break;
    ordered.push(day);
  }
  return ordered;
}

export function createPrayerAlertPlan(
  days:readonly PrayerSchedule[], settings:PrayerAlertSettings, nowMs:number,
  maxEvents=ALERT_MAX_EVENTS, maxDays=ALERT_MAX_DAYS,
):PrayerAlertEvent[]{
  const prefs=validateAlertSettings(settings);
  if(!prefs.enabled)return [];
  const ordered=plannableDays(days,nowMs,maxEvents,maxDays);
  const events:PrayerAlertEvent[]=[];
  for(const day of ordered){
    for(const item of day.times){
      const rule=prefs.rules[item.key];
      if(!rule.enabled)continue;
      const base=prayerInstant(day.dateISO,item.time,day.timezone);
      const offsets=[...(rule.minutesBefore>0?[rule.minutesBefore]:[]),...(rule.atTime?[0]:[])];
      for(const leadMinutes of offsets){
        const at=base-leadMinutes*60_000;
        if(at<=nowMs+5000)continue; // Don't fire missed or immediate alarms.
        const kind=leadMinutes===0?'atTime':'before';
        events.push({
          key:[day.dateISO,item.key,kind,leadMinutes].join(':'),
          prayer:item.key,label:item.label,dateISO:day.dateISO,
          localTime:item.time,fireAt:at,leadMinutes,kind,
          locationName:day.locationName,
        });
      }
    }
  }
  return events.sort((a,b)=>a.fireAt-b.fireAt||a.key.localeCompare(b.key))
    .slice(0,maxEvents);
}

export type VerseAlertEvent={
  /** "ayet:2026-12-09:ikindi:after:10": stable, so the verse chosen for it is too. */
  key:string;prayer:PrayerKey;label:string;dateISO:string;
  localTime:string;fireAt:number;locationName:string;
  minutes:number;kind:'before'|'after';
};
/** Ayet-i Kerime reminders on the same verified days as the prayer plan,
 * independent of the prayer reminders being on. */
export function createVerseAlertPlan(
  days:readonly PrayerSchedule[], settings:PrayerAlertSettings, nowMs:number,
  maxEvents=ALERT_MAX_EVENTS, maxDays=ALERT_MAX_DAYS,
):VerseAlertEvent[]{
  const prefs=validateAlertSettings(settings);
  if(!prefs.verses.enabled)return [];
  const events:VerseAlertEvent[]=[];
  for(const day of plannableDays(days,nowMs,maxEvents,maxDays)){
    for(const item of day.times){
      const rule=prefs.verses.rules[item.key];
      if(!rule.enabled)continue;
      const base=prayerInstant(day.dateISO,item.time,day.timezone);
      const offsets:[VerseAlertEvent['kind'],number][]=[
        ...(rule.before?[['before',rule.beforeMinutes] as ['before',number]]:[]),
        ...(rule.after?[['after',rule.afterMinutes] as ['after',number]]:[])];
      for(const [kind,minutes] of offsets){
        const at=base+(kind==='before'?-1:1)*minutes*60_000;
        if(at<=nowMs+5000)continue;
        events.push({
          key:['ayet',day.dateISO,item.key,kind,minutes].join(':'),
          prayer:item.key,label:item.label,dateISO:day.dateISO,
          localTime:item.time,fireAt:at,minutes,kind,locationName:day.locationName,
        });
      }
    }
  }
  return events.sort((a,b)=>a.fireAt-b.fireAt||a.key.localeCompare(b.key))
    .slice(0,maxEvents);
}

export type PrayerWidgetSnapshot={
  status:'ready'|'no-data';
  city:string;dateISO:string;
  /** The place's zone (Notlar-3 §1): 'Europe/Istanbul' or "UTC±hh:mm". */
  zone:string;
  nextName:string;nextTime:string;nextAt:number;
  remainingMinutes:number;updatedAt:number;
  times:{key:PrayerKey;label:string;time:string}[];
  /** Inside a kerahet window, by the same rule as the home screen. */
  kerahat:boolean;
  /** The day's kerahet windows as [start, end) seconds of the local day, as
   * the home dial marks them; empty when kerahet is hidden or unknown. */
  kerahatWindows:[number,number][];
  /** Published Hijri date of the current day, '' when the source has none. */
  hijriDate:string;
  /** The dial centre's kerahet line, as on the home dial (owner,
   * 04.12.2026): a label over a countdown to `until` (epoch ms), or the
   * one-line "Kerahet vakti" (`until` null); null without one. */
  kerahetLine:{label:string;until:number|null}|null;
};
/** Published prayers of a calendar, computed once and reused for every
 * snapshot of a timeline (previously each of ~160 snapshots re-verified all
 * ~96 clocks of the calendar on the JS thread). */
type WidgetPlan={
  days:readonly PrayerSchedule[];
  /** First published six-prayer day for each date, as days.find() picked it. */
  current:ReadonlyMap<string,PrayerSchedule>;
  /** Every published prayer instant, ascending (stable for equal instants). */
  upcoming:readonly {instant:number;name:string;time:string}[];
  kerahat?:KerahatSettings;
  zone:string;
};
function widgetPlan(days:readonly PrayerSchedule[],kerahat?:KerahatSettings):WidgetPlan{
  const current=new Map<string,PrayerSchedule>();
  const upcoming:{instant:number;name:string;time:string}[]=[];
  // Only non-demo published days, never a local astronomical approximation.
  for(const day of days){
    if(day.isDemo||!isPrayerTimezone(day.timezone))continue;
    if(day.times.length===6&&!current.has(day.dateISO))current.set(day.dateISO,day);
    for(const item of day.times)
      upcoming.push({instant:prayerInstant(day.dateISO,item.time,day.timezone),name:item.label,time:item.time});
  }
  upcoming.sort((a,b)=>a.instant-b.instant);
  return {days,current,upcoming,kerahat,zone:scheduleTimezone(days)};
}
function widgetSnapshot(plan:WidgetPlan,nowMs:number):PrayerWidgetSnapshot{
  let clock=zonedClock(new Date(nowMs),plan.zone);
  let zone=plan.zone;
  // A clock change abroad: the day itself says which offset it keeps.
  const own=plan.current.get(clock.dateISO)?.timezone;
  if(own&&own!==zone){
    const shifted=zonedClock(new Date(nowMs),own);
    if(plan.current.get(shifted.dateISO)?.timezone===own){clock=shifted;zone=own;}
  }
  const fallback:PrayerWidgetSnapshot={
    status:'no-data',city:'Konum seçilmedi',dateISO:clock.dateISO,zone,
    nextName:'Takvimi aç',nextTime:'',nextAt:0,remainingMinutes:0,
    updatedAt:nowMs,times:[],kerahat:false,kerahatWindows:[],hijriDate:'',kerahetLine:null,
  };
  if(!plan.days.length)return fallback;
  const current=plan.current.get(clock.dateISO);
  // First published prayer strictly after now (binary search).
  let low=0,high=plan.upcoming.length;
  while(low<high){
    const mid=(low+high)>>>1;
    if(plan.upcoming[mid].instant>nowMs)high=mid;else low=mid+1;
  }
  const next=plan.upcoming[low];
  if(!current||!next)return {...fallback,city:current?.locationName??plan.days[0]?.locationName??fallback.city};
  const kerahat=plan.kerahat===undefined?null
    :getKerahatView(current,clock.dateISO,clock.secondsOfDay,plan.kerahat);
  return {
    status:'ready',city:current.locationName,dateISO:clock.dateISO,zone,
    nextName:next.name,nextTime:next.time,nextAt:next.instant,
    remainingMinutes:Math.ceil((next.instant-nowMs)/60_000),
    updatedAt:nowMs,
    times:current.times.map(t=>({...t})),
    kerahat:kerahat!==null&&kerahat.active!==null,
    // The dial's marks follow the ring switch (owner, 06.12.2026).
    kerahatWindows:kerahat&&plan.kerahat?.ring!==false?kerahat.windows.map(w=>[w.startSeconds,w.endSeconds]):[],
    hijriDate:typeof current.hijriDate==='string'?current.hijriDate.trim():'',
    kerahetLine:kerahat?widgetKerahetLine(kerahat.windows,clock.dateISO,clock.secondsOfDay,plan.kerahat,zone):null,
  };
}
/** The home dial's kerahet line, with the instant its countdown runs to. */
function widgetKerahetLine(windows:ReturnType<typeof getKerahatView>['windows'],dateISO:string,
  secondsOfDay:number,settings:KerahatSettings|undefined,
  zone:string):PrayerWidgetSnapshot['kerahetLine']{
  const line=kerahatCountdown(windows,secondsOfDay,settings?.countdown??DEFAULT_KERAHAT_COUNTDOWN);
  if(!line)return null;
  const window=windows.find(entry=>entry.kind===line.kind);
  if(!line.clock||!window)return {label:line.label,until:null};
  const seconds=line.state==='active'?window.endSeconds:window.startSeconds;
  return {label:line.label,until:prayerInstant(dateISO,'00:00',zone)+seconds*1000};
}
export function buildPrayerWidgetSnapshot(
  days:readonly PrayerSchedule[], nowMs:number,
  kerahat?:KerahatSettings,
):PrayerWidgetSnapshot{
  return widgetSnapshot(widgetPlan(days,kerahat),nowMs);
}
/** iOS WidgetKit precomputed boundary updates. Countdown text is system-driven,
 * rather than scheduling a widget refresh every minute. Android snapshots only
 * update on app wake, and must not label a static number "live".
 * With kerahet settings, each kerahet window start/end is a boundary too, so
 * a widget enters and leaves the kerahet look on time without waking the app;
 * so is the start of each "Kerahete kalan" countdown.
 */
export function buildPrayerWidgetTimeline(
  days:readonly PrayerSchedule[], nowMs:number,
  limit=60,kerahat?:KerahatSettings,
):{date:number;snapshot:PrayerWidgetSnapshot}[]{
  const events=new Set<number>([nowMs]);
  for(const day of days){
    if(day.isDemo||!isPrayerTimezone(day.timezone))continue;
    const nextDay=prayerInstant(plusDays(day.dateISO,1),'00:00',day.timezone);
    if(nextDay>nowMs)events.add(nextDay);
    for(const item of day.times){
      const point=prayerInstant(day.dateISO,item.time,day.timezone);
      if(point>nowMs)events.add(point);
    }
    if(kerahat===undefined)continue;
    const countdown=kerahat.countdown??DEFAULT_KERAHAT_COUNTDOWN;
    for(const window of getKerahatView(day,day.dateISO,0,kerahat).windows){
      // The "Kerahete kalan" countdown starts its lead before the window.
      const lead=window.kind==='zenith'&&countdown.zenith?countdown.zenithLead*60
        :window.kind==='sunset'&&countdown.sunset?countdown.sunsetLead*60:0;
      const starts=lead?[window.startSeconds-lead]:[];
      for(const seconds of [...starts,window.startSeconds,window.endSeconds]){
        const point=prayerInstant(day.dateISO,'00:00',day.timezone)+seconds*1000;
        if(point>nowMs)events.add(point);
      }
    }
  }
  const plan=widgetPlan(days,kerahat);
  return [...events].sort((a,b)=>a-b).slice(0,limit).map(date=>({
    date,snapshot:widgetSnapshot(plan,date),
  }));
}
