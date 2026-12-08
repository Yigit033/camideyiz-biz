import * as Notifications from 'expo-notifications';
import {Platform} from 'react-native';
import {hasAndroidNativeWidgetBridge,isExpoGoRuntime} from '../native/nativeRuntime';
import {clearNativeAdhan,nativeAdhanStatus,scheduleNativeAdhan} from './nativeAdhan';
import {
  alertSoundFor,createPrayerAlertPlan,createVerseAlertPlan,playsFullAdhan,quranRoute,
  reminderVerseFor,reminderVerseMeal,QURAN_SURAS,
  ALERT_MAX_EVENTS,ALERT_MAX_DAYS,ANDROID_ALERT_MAX_EVENTS,ANDROID_ALERT_MAX_DAYS,
  type PrayerAlertEvent,type PrayerAlertSettings,type PrayerSchedule,type VerseAlertEvent,
} from '@camideyiz/core';
import {loadSura} from '../quran/data';

/** Android 12+: exact alarms need the user-granted "Alarms & reminders"
 * access. Without it the OS may deliver prayer reminders minutes late.
 * null = not applicable (iOS / Android 11-) — delivery is already exact. */
export async function getExactAlarmAccess():Promise<boolean|null>{
  if(Platform.OS!=='android')return null;
  try{
    const result=await Notifications.getExactAlarmPermissionsAsync();
    return result.granted;
  }catch{return null;}
}
/** Opens the system "Alarms & reminders" screen; resolves on return. */
export async function requestExactAlarmAccess():Promise<boolean|null>{
  if(Platform.OS!=='android')return null;
  try{
    const result=await Notifications.requestExactAlarmPermissionsAsync();
    return result.granted;
  }catch{return getExactAlarmAccess();}
}

const KIND='camideyiz-prayer-v2'; // Keep v2 to reconcile old installed APK requests.
export const PRAYER_ALERT_PREFERENCES_KEY='@camideyiz/prayer-alert-prefs/v2';
export const ANNOUNCEMENT_KIND='camideyiz-announcement-v1';
export const CHANNEL_AUDIBLE='namaz-hatirlatma-v2';
export const CHANNEL_SILENT='sessiz-namaz-hatirlatma-v2';
/** "Hayye ale's-salâh" from the app's ezan, cut at build time from the
 * bundled recording into res/raw (plugins/withNativeAdhanAlarm.js). */
export const CHANNEL_HAYYA='namaz-hayya-salah-v1';
export const HAYYA_SOUND='hayya_salah.mp3';
export const VERSE_KIND='camideyiz-verse-v1';
export const CHANNEL_VERSE='ayet-i-kerime-v1';
/** The clip is a native resource: Android builds only, never Expo Go. */
export function hayyaSoundAvailable():boolean{
  return Platform.OS==='android'&&!(isExpoGoRuntime()&&!hasAndroidNativeWidgetBridge());
}
type Sound='default'|'silent'|'hayya';
const channelFor=(sound:Sound)=>sound==='silent'?CHANNEL_SILENT:sound==='hayya'?CHANNEL_HAYYA:CHANNEL_AUDIBLE;
export type NotificationSyncReport={
  permission:'granted'|'denied'|'unknown';
  scheduled:number;nextAt:number|null;
  error:string|null;
  /** Android only: whether reminders are armed as exact alarms right now. */
  exactAlarms?:boolean|null;
  /** Ayet-i Kerime reminders waiting. */
  verses?:number;
  /** Count of prayers voiced by the full ezan instead of a notification. */
  adhanScheduled?:number;
  /** Why the chosen ezan could not be armed (its at-time notification is
   * kept instead). Shown inside the ezan panel, next to the fix. */
  adhanError?:string|null;
};
export type NativePrayerEvent={
  id:string;eventKey:string;title:string;body:string;receivedAt:number;
  cityId:number|null;
  /** Where a tap in Bildirim geçmişi leads (a verse opens in the Qur'an). */
  route?:string;
};
export async function setPrayerChannels():Promise<void>{
  // Expo Go does not contain our native notification channel configuration;
  // its platform fallback is used for best-effort local notification tests.
  if(Platform.OS!=='android'||(isExpoGoRuntime()&&!hasAndroidNativeWidgetBridge()))return;
  await Notifications.setNotificationChannelAsync(CHANNEL_AUDIBLE,{
    name:'Namaz vakti hatırlatmaları',
    description:'Namaz vaktinde veya seçtiğiniz süre öncesinde sistem sesli bildirim',
    importance:Notifications.AndroidImportance.HIGH,
    sound:'default',
    vibrationPattern:[0,180,100,180],
    lightColor:'#D8BE81',
  });
  await Notifications.setNotificationChannelAsync(CHANNEL_HAYYA,{
    name:'Namaz vakti · Hayye ale\'s-salâh',
    description:'Vakit girince ezandan "Hayye ale\'s-salâh"',
    importance:Notifications.AndroidImportance.HIGH,
    sound:HAYYA_SOUND,
    vibrationPattern:[0,180,100,180],
    lightColor:'#D8BE81',
  });
  await Notifications.setNotificationChannelAsync(CHANNEL_VERSE,{
    name:'Ayet-i Kerime',
    description:'Vakitlerden önce ya da sonra bir ayet ve meali',
    importance:Notifications.AndroidImportance.DEFAULT,
    sound:'default',
  });
  await Notifications.setNotificationChannelAsync(CHANNEL_SILENT,{
    name:'Sessiz namaz vakti bildirimleri',
    description:'Ses çıkarmadan namaz vakti bildirimi',
    importance:Notifications.AndroidImportance.DEFAULT,
    sound:null,
    enableVibrate:false,
  });
}
export function permissionAllowed(p:Notifications.NotificationPermissionsStatus):boolean{
  return p.granted||p.ios?.status===Notifications.IosAuthorizationStatus.PROVISIONAL;
}
export async function getPrayerPermission():Promise<'granted'|'denied'|'unknown'>{
  try{
    const p=await Notifications.getPermissionsAsync();
    if(permissionAllowed(p))return 'granted';
    return p.status==='undetermined'?'unknown':'denied';
  }catch{return 'unknown';}
}
export async function requestPrayerPermission():Promise<boolean>{
  await setPrayerChannels();
  const current=await Notifications.getPermissionsAsync();
  if(permissionAllowed(current))return true;
  const next=await Notifications.requestPermissionsAsync({
    ios:{allowAlert:true,allowBadge:true,allowSound:true},
  });
  return permissionAllowed(next);
}
export type AlertDelivery='bestEffort'|'alarmClock';
export type ArmedDelivery=AlertDelivery|'inexact';
/** `ezanMissing`: the user chose the ezan for this prayer but it could not be
 * armed on this phone, so the notification says how to fix it. */
export function alertContent(event:PrayerAlertEvent,cityId:number,sound:Sound,
  armedAs:ArmedDelivery='bestEffort',ezanMissing=false){
  const early=event.kind==='before';
  const sunrise=event.prayer==='gunes';
  const title=early
    ?(sunrise?'Güneşin doğmasına ':event.label+' vaktine ')+event.leadMinutes+' dakika'
    :sunrise?'Güneş doğdu':event.label+' vakti girdi';
  const body=early
    ?event.locationName+' · '+event.localTime+(sunrise?' · Sabah namazı için son vakit':' için hatırlatma')
    :event.locationName+' · '+event.localTime+
      (event.prayer==='gunes'?' · Güneş doğuşu'
        :ezanMissing?' · Ezanın okunması için uygulamayı aç'
          :' · Ezan vakti hatırlatması');
  return {
    title:title.trim(),body,
    sound:sound==='silent'?false:sound==='hayya'?HAYYA_SOUND:'default' as const,
    priority:Notifications.AndroidNotificationPriority.HIGH,
    data:{
      kind:KIND,eventKey:event.key,cityId,localTime:event.localTime,
      dateISO:event.dateISO,prayer:event.prayer,soundMode:sound,delivery:armedAs,
    },
    color:'#0C76B4', // brand blue, same as the notification icon accent
  };
}
const owned=(request:Notifications.NotificationRequest):boolean=>{
  const d=request.content.data;
  return d?.kind===KIND&&typeof d.eventKey==='string';
};
const ownedVerse=(request:Notifications.NotificationRequest):boolean=>{
  const d=request.content.data;
  return d?.kind===VERSE_KIND&&typeof d.eventKey==='string';
};

/** "Ra‘d, 13/28" or "Bakara, 2/45-46", as Diyanet cites a verse. */
export function verseReference(sura:number,ayah:number,ayahTo:number):string{
  return QURAN_SURAS[sura-1].name+', '+sura+'/'+ayah+(ayahTo>ayah?'-'+ayahTo:'');
}
/** One Ayet-i Kerime reminder: its verse is drawn from the reminder's own
 * key, so rescheduling never changes it; the meal is the app's Diyanet meal. */
export function verseContent(event:VerseAlertEvent,cityId:number,sound:'default'|'silent'){
  const verse=reminderVerseFor(event.key);
  const meal=reminderVerseMeal(verse,loadSura(verse.sura).tr);
  return {
    title:'Ayet-i Kerime',
    body:meal+' ('+verseReference(verse.sura,verse.ayah,verse.ayahTo)+')',
    sound:sound==='silent'?false:'default' as const,
    data:{
      kind:VERSE_KIND,eventKey:event.key,cityId,localTime:event.localTime,dateISO:event.dateISO,
      prayer:event.prayer,soundMode:sound,sura:verse.sura,ayah:verse.ayah,ayahTo:verse.ayahTo,
    },
    color:'#0C76B4',
  };
}
export async function reconcilePrayerNotifications(
  days:readonly PrayerSchedule[],cityId:number,settings:PrayerAlertSettings,
  nowMs=Date.now(),
):Promise<NotificationSyncReport>{
  try{
    const permission=await getPrayerPermission();
    const all=await Notifications.getAllScheduledNotificationsAsync();
    const ours=all.filter(r=>owned(r));
    const enabled=settings.enabled&&permission==='granted';
    const versesOn=settings.verses.enabled&&permission==='granted';
    if(enabled||versesOn)await setPrayerChannels();
    const android=Platform.OS==='android';
    const desired=enabled?createPrayerAlertPlan(days,settings,nowMs,
      android?ANDROID_ALERT_MAX_EVENTS:ALERT_MAX_EVENTS,
      android?ANDROID_ALERT_MAX_DAYS:ALERT_MAX_DAYS):[];
    const exactAlarms=await getExactAlarmAccess();
    // setAlarmClock is never deferred by OEM battery savers (ColorOS, MIUI…);
    // it needs exact-alarm access, otherwise Expo falls back to bestEffort.
    const delivery:AlertDelivery=android&&settings.precise&&exactAlarms!==false
      ?'alarmClock':'bestEffort';
    // Expo picks exact vs inexact AlarmManager APIs when a request is ARMED.
    // Tag requests with how they were armed, so granting "Alarms & reminders"
    // later re-arms every inexact reminder as exact on the next reconcile.
    const armedAs:ArmedDelivery=exactAlarms===false?'inexact':delivery;
    const voiced=desired.filter(event=>playsFullAdhan(event,settings));

    // Full ezan is Android-only native playback, never a notification sound.
    // A standard audible OS alert is retained as a fallback if special alarm
    // permission was not granted or native scheduling failed. Never silently
    // lose the reminder because the user requested an unavailable adhan.
    let nativeReady=false;
    let nativeCount=0;
    let nativeError:string|null=null;
    if(enabled&&voiced.length>0&&android){
      try{
        const status=await nativeAdhanStatus();
        if(!status.supported)throw Error('Ezan için uygulamayı güncelle.');
        if(!status.exactPermission)
          throw Error('Ezan için “Alarmlar ve hatırlatıcılar” iznini aç.');
        const scheduled=await scheduleNativeAdhan(voiced,settings.precise,settings.adhanInSilent);
        nativeReady=true;
        nativeCount=scheduled.scheduled;
      }catch(error){
        nativeError=error instanceof Error&&/^Ezan için/.test(error.message)
          ?error.message:'Ezan kurulamadı.';
        await clearNativeAdhan().catch(()=>undefined);
      }
    }else{
      await clearNativeAdhan().catch(()=>undefined);
    }

    // Ezan REPLACES the at-time notification only when the native alarm is
    // armed; otherwise the user still gets an audible reminder (never lost).
    const notifications=nativeReady
      ?desired.filter(event=>!playsFullAdhan(event,settings))
      :desired;
    // Hayye ale's-salâh only where its clip is bundled; the phone's sound otherwise.
    const hayya=hayyaSoundAvailable();
    const effectiveSound=(event:PrayerAlertEvent):Sound=>{
      const sound=alertSoundFor(event,settings);
      return sound==='hayya'&&!hayya?'default':sound;
    };
    const ezanMissing=(event:PrayerAlertEvent)=>
      !nativeReady&&android&&playsFullAdhan(event,settings);
    const existingByKey=new Map(ours.map(r=>[String(r.content.data?.eventKey),r]));
    const wanted=new Set(notifications.map(e=>e.key));
    // Reconcile ONLY our own pending prayer requests. Announcements untouched.
    for(const old of ours){
      const key=String(old.content.data?.eventKey);
      const next=notifications.find(e=>e.key===key);
      const expected=next
        ?alertContent(next,cityId,effectiveSound(next),armedAs,ezanMissing(next)):null;
      const correct=Boolean(next&&expected&&
        old.content.data?.cityId===cityId &&
        old.content.data?.soundMode===effectiveSound(next!) &&
        // Switching precision re-arms requests with the other AlarmManager API.
        (old.content.data?.delivery??'bestEffort')===armedAs &&
        old.content.data?.localTime===next.localTime &&
        old.content.title===expected.title &&
        old.content.body===expected.body);
      if(!wanted.has(key)||!correct){
        await Notifications.cancelScheduledNotificationAsync(old.identifier);
        existingByKey.delete(key);
      }
    }
    for(const event of notifications){
      if(existingByKey.has(event.key))continue;
      const mode=effectiveSound(event);
      await Notifications.scheduleNotificationAsync({
        content:alertContent(event,cityId,mode,armedAs,ezanMissing(event)),
        trigger:{
          type:Notifications.SchedulableTriggerInputTypes.DATE,
          date:new Date(event.fireAt),
          ...((isExpoGoRuntime()&&!hasAndroidNativeWidgetBridge())?{}:{
            channelId:channelFor(mode),
          }),
          delivery,
        },
      });
    }
    // Ayet-i Kerime: its own requests and channel, after the prayer reminders.
    // iOS keeps 64 pending requests in all, so verses take only what is left.
    const verseBudget=android?ANDROID_ALERT_MAX_EVENTS/2
      :Math.max(0,Math.min(ALERT_MAX_EVENTS,64-notifications.length-2));
    const verses=versesOn&&verseBudget>0?createVerseAlertPlan(days,settings,nowMs,
      verseBudget,android?ANDROID_ALERT_MAX_DAYS:ALERT_MAX_DAYS):[];
    const verseSound:'default'|'silent'=settings.sound==='silent'?'silent':'default';
    const pendingVerses=all.filter(r=>ownedVerse(r));
    const keptVerses=new Set<string>();
    for(const old of pendingVerses){
      const key=String(old.content.data?.eventKey);
      const next=verses.find(e=>e.key===key);
      const expected=next?verseContent(next,cityId,verseSound):null;
      if(next&&expected&&old.content.data?.cityId===cityId&&
         old.content.data?.soundMode===verseSound&&old.content.body===expected.body)keptVerses.add(key);
      else await Notifications.cancelScheduledNotificationAsync(old.identifier);
    }
    for(const event of verses){
      if(keptVerses.has(event.key))continue;
      await Notifications.scheduleNotificationAsync({
        content:verseContent(event,cityId,verseSound),
        trigger:{
          type:Notifications.SchedulableTriggerInputTypes.DATE,
          date:new Date(event.fireAt),
          ...((isExpoGoRuntime()&&!hasAndroidNativeWidgetBridge())?{}:{
            channelId:verseSound==='silent'?CHANNEL_SILENT:CHANNEL_VERSE,
          }),
          // A verse is a gentle reminder: no alarm-clock icon in the status bar.
          delivery:'bestEffort',
        },
      });
    }
    const actual=await Notifications.getAllScheduledNotificationsAsync();
    return {
      permission,scheduled:actual.filter(r=>owned(r)).length+nativeCount,
      verses:actual.filter(r=>ownedVerse(r)).length,
      nextAt:desired.length?desired[0].fireAt:null,error:null,
      exactAlarms,adhanScheduled:nativeReady?nativeCount:0,adhanError:nativeError,
    };
  }catch(error){
    return {permission:'unknown',scheduled:0,nextAt:null,
      error:error instanceof Error?error.message:'Bildirimleri ayarlama başarısız'};
  }
}

/** A location switch must never leave old-city alerts active while the new
 * calendar is loading or unavailable. Preserve only valid same-city rules.
 */
export async function prunePrayerNotifications(
  cityId:number,settings:PrayerAlertSettings,
):Promise<number>{
  const all=await Notifications.getAllScheduledNotificationsAsync();
  let removed=0;
  for(const item of all){
    if(!owned(item))continue;
    const data=item.content.data;
    const key=data?.prayer;
    const rule=typeof key==='string'&&key in settings.rules
      ?settings.rules[key as keyof typeof settings.rules]:null;
    const eventKey=String(data?.eventKey??'');
    const isEarly=eventKey.includes(':before:');
    if(data?.cityId!==cityId||!rule?.enabled||
       (isEarly?rule.minutesBefore!==Number(eventKey.split(':').at(-1)):!rule.atTime)){
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
      removed++;
    }
  }
  return removed;
}

/** Where tapping a notification leads: a verse opens in the app's Qur'an,
 * an announcement in Bildirimler, a prayer reminder on the home screen. */
export function notificationRoute(n:Notifications.Notification):string|null{
  const data=n.request.content.data;
  if(data?.kind===ANNOUNCEMENT_KIND)return '/companion';
  if(data?.kind===VERSE_KIND){
    const [sura,ayah,ayahTo]=[Number(data.sura),Number(data.ayah),Number(data.ayahTo)];
    return Number.isInteger(sura)&&Number.isInteger(ayah)
      ?quranRoute({sura,ayah,ayahTo:Number.isInteger(ayahTo)?ayahTo:ayah}):'/kuran';
  }
  return data?.kind===KIND?'/(tabs)':null;
}

/** Bildirim geçmişi keeps what is not a prayer-time reminder (owner,
 * Notlar-2 §11): Ayet-i Kerime and the Camideyiz Biz announcements. */
export function toInboxEvent(n:Notifications.Notification):NativePrayerEvent|null{
  const data=n.request.content.data;
  if(data?.kind===VERSE_KIND&&typeof data.eventKey==='string'){
    return {
      id:data.eventKey,eventKey:data.eventKey,title:n.request.content.title??'Ayet-i Kerime',
      body:n.request.content.body??'',receivedAt:Date.now(),cityId:null,
      route:notificationRoute(n)??'/kuran',
    };
  }
  if(data?.kind===ANNOUNCEMENT_KIND){
    // Only announced messages that actually reach the native OS are kept
    // in the observed inbox. App restarts do not synthesize delivery.
    const key=typeof data.announcementId==='string'&&
      /^[0-9a-f-]{36}$/i.test(data.announcementId)
      ?'announcement:'+data.announcementId:null;
    if(!key)return null;
    return {
      id:key,eventKey:key,title:n.request.content.title??'Camideyiz Biz duyurusu',
      body:n.request.content.body??'',receivedAt:Date.now(),cityId:null,route:'/companion',
    };
  }
  return null;
}
