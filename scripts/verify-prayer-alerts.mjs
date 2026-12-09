/**
 * Prayer alerts 4.0 contracts: on-time delivery, ezan instead of the
 * notification for the chosen prayers, and no path that leaves the user with
 * neither. Structural QA — real OEM alarm timing still needs a device test.
 */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const read=p=>readFileSync(resolve(import.meta.dirname,'..',p),'utf8');
const n='apps/mobile/plugins/adhan-native/';
const service=read('apps/mobile/src/features/companion/notificationService.ts');
const bridge=read('apps/mobile/src/features/companion/nativeAdhan.ts');
const provider=read('apps/mobile/src/features/companion/CompanionProvider.tsx');
const screen=read('apps/mobile/src/app/companion.tsx');
const panel=read('apps/mobile/src/features/companion/AdhanPanel.tsx');
const core=read('packages/core/src/prayerCompanion.ts');
const bridgeJava=read('apps/mobile/plugins/adhan-native/CamideyizAdhanBridge.java');
const scheduler=read(n+'AdhanAlarmScheduler.java');
const receiver=read(n+'AdhanAlarmReceiver.java');
const playback=read(n+'AdhanPlaybackService.java');
const notifier=read(n+'AdhanNotifier.java');
const plugin=read('apps/mobile/plugins/withNativeAdhanAlarm.js');
const app=JSON.parse(read('apps/mobile/app.json')).expo;

// 1. One rule decides ezan vs notification, used by both schedulers.
assert.match(core,/export function playsFullAdhan\(/);
assert.match(core,/settings\.sound==='adhan'&&event\.kind==='atTime'/);
assert.match(core,/export const SABAH_EZANI_AVAILABLE=false;/,
  'the bundled öğle ezanı must never play at İmsak until a sabah ezanı ships');
assert.match(core,/if\(!SABAH_EZANI_AVAILABLE\)adhanFor\.imsak=false;/);
assert.match(service,/const voiced=desired\.filter\(event=>playsFullAdhan\(event,settings\)\)/);
assert.match(service,/scheduleNativeAdhan\(voiced,settings\.precise,settings\.adhanInSilent\)/);
assert.match(service,/const notifications=nativeReady\s*\?desired\.filter\(event=>!playsFullAdhan\(event,settings\)\)\s*:desired;/,
  'notifications are suppressed ONLY when the native ezan alarm is armed');
assert.match(bridge,/time:e\.localTime/);
assert.match(bridge,/place:e\.locationName\.slice\(0,80\)/);
assert.doesNotMatch(bridge,/e\.kind==='atTime'&&e\.prayer!=='gunes'/,
  'ezan eligibility lives in core playsFullAdhan only');

// 2. On-time delivery.
assert.match(service,/android\?ANDROID_ALERT_MAX_EVENTS:ALERT_MAX_EVENTS/);
assert.match(service,/android\?ANDROID_ALERT_MAX_DAYS:ALERT_MAX_DAYS/);
assert.match(service,/android&&settings\.precise&&exactAlarms!==false\s*\?'alarmClock':'bestEffort'/);
assert.match(service,/const armedAs:ArmedDelivery=exactAlarms===false\?'inexact':delivery;/,
  'granting exact access later must re-arm inexact reminders');
assert.match(service,/\(old\.content\.data\?\.delivery\?\?'bestEffort'\)===armedAs/);
assert.match(service,/getExactAlarmPermissionsAsync\(\)/);
assert.match(service,/requestExactAlarmPermissionsAsync\(\)/);
assert.match(provider,/previousExact\.current===false&&exactAlarms===true\)setSequence/);
assert.match(scheduler,/mgr\.setAlarmClock\(new AlarmManager\.AlarmClockInfo\(at,show\),fire\)/);
// The ezan is ALWAYS an alarm clock: a deferred setExactAndAllowWhileIdle
// alarm misses the 3-minute play window on ColorOS and becomes a notification.
assert.match(scheduler,/PendingIntent show=AdhanNotifier\.openApp\(context,748034\);\s*int armed=0;/);
assert.doesNotMatch(scheduler,/precise\?AdhanNotifier\.openApp|precise&&show!=null/,
  'the notification precision switch must not downgrade the ezan alarm');
assert.match(scheduler,/String normalized=\(precise\?"precise:":"exact:"\)\+input\.toString\(\);/);
assert.match(scheduler,/MAX_EVENTS = 60;/);
assert.match(screen,/Dakikası dakikasına \(önerilir\)/);
assert.match(screen,/askExactAlarms\('notifications'\)/,
  'enabling reminders explains and offers exact-alarm access');

// 3. Ezan never leaves the user with nothing.
assert.match(scheduler,/PLAY_WINDOW_MS = 180_000L;/);
assert.match(scheduler,/now > at\+NOTIFY_WINDOW_MS\)return null;/);
assert.match(receiver,/lateMs>AdhanAlarmScheduler\.PLAY_WINDOW_MS\s*\?AdhanNotifier\.Reason\.LATE/);
assert.match(receiver,/if\(!playInSilent\)\{\s*if\(audio\.getRingerMode\(\)!=AudioManager\.RINGER_MODE_NORMAL\)/,
  'silent/vibrate phones never play the ezan aloud unless the user opted in');
assert.match(receiver,/filter==NotificationManager\.INTERRUPTION_FILTER_NONE\)\s*return AdhanNotifier\.Reason\.SILENT;/,
  'total silence always falls back to the notification');
// Alarm stream: a muted MEDIA volume must not silently turn the ezan into a
// notification (the root cause of "ezan açık ama sadece bildirim geldi").
assert.match(receiver,/getStreamVolume\(AudioManager\.STREAM_ALARM\)==0/);
assert.doesNotMatch(receiver+playback,/STREAM_MUSIC|USAGE_MEDIA/);
assert.match(playback,/setUsage\(AudioAttributes\.USAGE_ALARM\)/);
assert.match(playback,/MediaPlayer\.create\(this,R\.raw\.camideyiz_adhan,EZAN_AUDIO,/);
assert.match(playback,/AudioFocusRequest\.Builder\(AudioManager\.AUDIOFOCUS_GAIN_TRANSIENT\)/);
assert.match(receiver,/MODE_IN_CALL/);
assert.match(receiver,/AdhanNotifier\.Reason\.FAILED/,'blocked service start still notifies');
assert.match(receiver,/newWakeLock\(PowerManager\.PARTIAL_WAKE_LOCK,\s*"camideyiz:adhan-start"\);[\s\S]*?acquire\(START_WAKE_MS\)/,
  'the CPU stays awake until the playback service holds its own wake lock');
// The test runs the real prayer's checks: a passing test proves the real path.
assert.match(receiver,/ACTION_TEST\.equals\(action\)\)\{\s*AdhanNotifier\.Reason blocked=audioBlocked\(context,playInSilent\(context\)\);/);
assert.match(receiver,/AdhanNotifier\.testBlocked\(context,blocked\)/);
assert.match(scheduler,/setAlarmClock\(new AlarmManager\.AlarmClockInfo\(at,show\),testAlarm\(context\)\)/);
// Every outcome is recorded for the in-app ezan status card.
assert.match(receiver,/recordOutcome\(context,label,blocked\.name\(\),false\)/);
assert.match(playback,/recordOutcome\(this,label,"STARTED",test\)/);
assert.match(playback,/recordOutcome\(this,label,outcome\.name\(\),test\)/);
assert.match(scheduler,/result\.put\(LAST_OUTCOME,/);
assert.match(scheduler,/at < now - 60_000 \|\| at > now \+ MAX_AHEAD/,
  'an imminent prayer must not reject (and silence) the whole ezan plan');
assert.match(screen,/<AdhanPanel /);
assert.match(service,/ezanMissing\?' · Ezanın okunması için uygulamayı aç'/,
  'a fallback notification says how to restore the ezan');
assert.match(playback,/AUDIOFOCUS_LOSS_TRANSIENT[\s\S]*?player\.pause\(\);pausedByFocus=true;/);
assert.match(playback,/AUDIOFOCUS_GAIN&&pausedByFocus[\s\S]*?player\.start\(\);/);
assert.match(playback,/setOnCompletionListener\(media->finish\(AdhanNotifier\.Reason\.COMPLETED\)\)/);
assert.match(playback,/if\(!acquireFocus\(\)&&audioManager!=null&&AdhanAlarmReceiver\.inCall\(audioManager\)\)\{\s*finish\(AdhanNotifier\.Reason\.BUSY\)/,
  'refused focus blocks the ezan only during a call');
assert.match(playback,/private void finish\(AdhanNotifier\.Reason outcome\)\{\s*if\(finished\)return;/,
  'exactly one record/fallback per prayer');
assert.match(playback,/public void onDestroy\(\)\{[\s\S]*?finish\(AdhanNotifier\.Reason\.STOPPED\)/);
for(const reason of ['LATE','SILENT','MUTED','BUSY','FAILED','COMPLETED','STOPPED'])
  assert.match(notifier,new RegExp('\\b'+reason+'\\("'));
// Native fallbacks use the very channels expo-notifications reminders use.
const audible=service.match(/CHANNEL_AUDIBLE='([^']+)'/)[1];
const silent=service.match(/CHANNEL_SILENT='([^']+)'/)[1];
assert.match(notifier,new RegExp('CHANNEL_AUDIBLE="'+audible+'"'));
assert.match(notifier,new RegExp('CHANNEL_QUIET="'+silent+'"'));
assert.match(notifier,/getIdentifier\("notification_icon","drawable"/);
assert.match(plugin,/'AdhanNotifier\.java'/);

// 4. Branded monochrome notification icon, and (Notlar-3 §2) the original
// logo in its own colours as the large icon, on every notification we post.
const expoNotifications=app.plugins.find(p=>Array.isArray(p)&&p[0]==='expo-notifications');
assert.equal(expoNotifications?.[1]?.icon,'./assets/notification-icon.png');
assert.equal(expoNotifications?.[1]?.largeIcon,'./assets/notification-large-icon.png');
assert.equal(expoNotifications?.[1]?.color,'#0091D7','the logo blue');
assert.match(notifier,/BRAND_COLOR=Color\.parseColor\("#0091D7"\)/);
assert.match(notifier,/getIdentifier\("notification_large_icon","drawable"/);
assert.equal((notifier.match(/\.setLargeIcon\(largeIcon\(context\)\)/g)??[]).length,2,
  'both native notifications carry the original logo');
assert.match(panel,/Ezan okunacak vakitler/);

// 5. "Ezan seçtim ama hiçbir şey olmadı" (4.2): choosing the ezan always
// leads to an armed ezan, or to a one-tap fix for what blocks it.
// 5a. Choosing the ezan turns reminders on (with the OS permission prompt).
assert.match(provider,/const chooseAdhan=useCallback\(async\(\)=>\{[\s\S]*?requestPrayerPermission\(\)[\s\S]*?withAdhanSound\(\{\.\.\.old,enabled:true\}\)/);
assert.match(screen,/if\(!await companion\.chooseAdhan\(\)\)/);
assert.match(screen,/if\(native\?\.supported&&!native\.exactPermission\)askExactAlarms\('adhan'\)/,
  'the one permission the ezan cannot work without is asked for right away');
// 5b. A ticked chip always means an ezan: it turns on the at-time alert.
assert.match(core,/export function withAdhanPrayer\(/);
assert.match(core,/if\(on\)rules\[key\]=\{\.\.\.rules\[key\],enabled:true,atTime:true\};/);
assert.match(core,/export function withAdhanSound\(/);
assert.match(provider,/setSettings\(old=>withAdhanPrayer\(old,key,next\)\)/);
assert.match(panel,/const on=adhanPrayerOn\(settings,key\);/);
// 5c. Every blocker has a row with a one-tap fix.
assert.match(core,/export function adhanBlockers\(/);
for(const blocker of ['alerts-off','notifications','no-prayer','exact-alarm','total-silence',
  'silent-mode','alarm-muted','battery','background']){
  assert.match(core,new RegExp("'"+blocker+"'"));
  assert.match(panel,new RegExp("'"+blocker+"':\\{icon:"),'no row for blocker '+blocker);
}
assert.match(bridge,/export async function openAdhanSettings\(target:AdhanSettingsTarget\)/);
assert.match(bridgeJava,/@ReactMethod public void openSettings\(String kind,Promise promise\)/);
for(const kind of ['exact','notifications','background','sound','dnd'])
  assert.match(scheduler,new RegExp('"'+kind+'"\\.equals\\(kind\\)'));
assert.match(scheduler,/if\(!opened\)openAppSettings\(context\);/,'every fix falls back to App info');
assert.match(scheduler,/setStreamVolume\(AudioManager\.STREAM_ALARM,target,AudioManager\.FLAG_SHOW_UI\)/);
// 5d. Live device state is the receiver's own checks, read ahead of time.
for(const field of ['ringer','alarmVolume','interruption','backgroundManaged','playing','nextLabel'])
  assert.match(scheduler,new RegExp('result\\.put\\("'+field+'"'));
// 5e. An ezan the OS dropped while the phone was running is named (ColorOS).
assert.match(scheduler,/static final long MISSED_AFTER_MS = 10L \* 60L \* 1000L;/);
assert.match(scheduler,/long bootedAt=now-SystemClock\.elapsedRealtime\(\);/);
assert.match(scheduler,/if\(at<=bootedAt\+60_000L\|\|at>now-MISSED_AFTER_MS/,
  'a prayer that passed while the phone was off is not the app\'s fault');
assert.match(scheduler,/Context app = context\.getApplicationContext\(\);\s*\/\/[^\n]*\n\s*detectMissed\(app\);/,
  'missed ezans are detected before a new plan overwrites the old one');
assert.match(bridge,/'MISSED'/);
assert.match(panel,/MISSED:'/);
// 5f. Listen in-app, try the real path, stop from the app.
assert.match(panel,/useAdhanPlayback\(\)/);
assert.match(panel,/onPress=\{\(\)=>void preview\.toggle\(\)\}/);
assert.match(panel,/await testNativeAdhan\(\);/);
assert.match(panel,/Vakitteki gibi dene/);
assert.match(bridgeJava,/@ReactMethod public void stopEzan\(Promise promise\)/);
// 5g. An offline / GPS-resolving reload of the SAME district keeps the ezan.
assert.match(provider,/settings\.sound==='adhan'&&cityId>0&&\s*adhanCity\.current!==null&&adhanCity\.current!==cityId/);
// 5h. Android 8-16 service + boot plumbing; no Play-restricted permissions.
assert.match(plugin,/'android\.permission\.FOREGROUND_SERVICE_MEDIA_PLAYBACK'/);
assert.match(plugin,/'android:foregroundServiceType':'mediaPlayback'/);
assert.match(playback,/startForeground\(NOTIFICATION_ID,notification,\s*ServiceInfo\.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK\)/);
assert.match(plugin,/'android\.intent\.action\.QUICKBOOT_POWERON'/);
assert.match(receiver,/"android\.intent\.action\.QUICKBOOT_POWERON"\.equals\(action\)/);
assert.doesNotMatch(plugin,/'android\.permission\.(USE_EXACT_ALARM|REQUEST_IGNORE_BATTERY_OPTIMIZATIONS)'/);
assert.match(scheduler,/catch\(SecurityException error\)\{[\s\S]*?return -1;/,
  'a revoked exact permission never crashes the boot receiver');
// 5i. Early reminders never play the ezan (religious correctness).
assert.match(core,/Only the at-time event ever plays the ezan/);
// 6. Notlar-2 §11 (owner, 08.12.2026): the Bildirimler screen.
{
  // Removed: Beş vakitte bildir, the info pills, the Vakit uyarısı subtitle,
  // Vakitleri eşitle and Test bildirimi.
  assert.doesNotMatch(screen,/Beş vakitte|InfoPill|Vakit uyarısı|Vakitleri eşitle|Test bildirimi|test bildirimi|planlanan uyarı|İzin verildi/);
  assert.doesNotMatch(screen,/WidgetPreview|Widget3Diagnostics/,'widgets have their own screen');
  assert.match(screen,/Namaz Vakti Hatırlatmaları/);
  assert.match(screen,/Vakit girdiğinde ya da öncesindeki hatırlatmalar/);
  assert.match(screen,/Bildirim nasıl gelsin\?/);
  assert.match(screen,/\['audible','Sesli','volume-2'\],\['silent','Sessiz','volume-x'\]/);
  assert.match(screen,/'Vakit girdiğinde hatırlat'/);
  assert.match(screen,/'Güneş doğduğunda hatırlat'/,'Güneş has its reminders too');
  assert.match(screen,/Öncesinde hatırlatma/);
  assert.match(screen,/<MinuteSlider /,'minutes on a slider');
  assert.match(screen,/Ayet-i Kerime/);
  assert.match(screen,/Cami Buluşmaları, Duyurular, Programlar/);
  assert.match(screen,/Camideyiz Biz’in yazdığı mesajlar/);
  assert.match(screen,/preview\.playClip\(HAYYA_CLIP_SECONDS\.start,HAYYA_CLIP_SECONDS\.end\)/);
  // 0 = Yok, up to 60, every minute.
  assert.match(core,/export const ALERT_LEAD_MAX=60;/);
  assert.match(core,/export const VERSE_MINUTES_MIN=1;/);
  assert.match(core,/export const VERSE_MINUTES_MAX=60;/);
  // Hayye ale's-salâh only when one of the five prayers comes in: never for
  // an early reminder, never at sunrise.
  assert.match(core,/settings\.sound==='hayya'&&event\.kind==='atTime'&&\s*\(ADHAN_PRAYERS as readonly string\[\]\)\.includes\(event\.prayer\)\)return 'hayya';/);
  assert.match(service,/const effectiveSound=/);
  assert.match(service,/HAYYA_SOUND='hayya_salah\.mp3'/);
  // The clip is cut where the core says, and only from the approved ezan.
  const {createRequire}=await import('node:module');
  const clipModule=createRequire(import.meta.url)('../apps/mobile/plugins/ezanClip.js');
  const {HAYYA_CLIP_SECONDS}=await import('../packages/core/src/prayerCompanion.ts');
  assert.equal(clipModule.HAYYA_CLIP.startSec,HAYYA_CLIP_SECONDS.start);
  assert.equal(clipModule.HAYYA_CLIP.endSec,HAYYA_CLIP_SECONDS.end);
  assert.match(plugin,/digest!==HAYYA_CLIP_SHA256/);
  assert.match(plugin,/tools:keep="@raw\/camideyiz_adhan,@raw\/hayya_salah"/);
  const {existsSync}=await import('node:fs');
  const mp3=resolve(import.meta.dirname,'..','apps/mobile/assets/audio/camideyiz-biz-ezan.mp3');
  if(existsSync(mp3)){
    const {createHash}=await import('node:crypto');
    const clip=clipModule.hayyaClip(readFileSync(mp3)).clip;
    assert.equal(createHash('sha256').update(clip).digest('hex'),clipModule.HAYYA_CLIP_SHA256,
      'the Hayye ale\'s-salâh cut is the verified one');
  }
  // Bildirim geçmişi keeps verses and announcements, never prayer alerts.
  assert.match(provider,/\/\^\(announcement\|ayet\):\//);
  assert.match(service,/if\(data\?\.kind===VERSE_KIND&&typeof data\.eventKey==='string'\)/);
  assert.match(service,/delivery:'bestEffort'/,'a verse is a gentle reminder');
}
console.log('Notlar-2 §11: Sesli/Sessiz with Hayye ale\'s-salâh only at the five prayers, 0-60 minute sliders, Güneş reminders, Ayet-i Kerime before/after, history of verses and announcements verified');
console.log('Prayer alerts 4.2: choosing the ezan turns reminders on, chips mean an ezan, every blocker has a one-tap fix, missed ezans are named, listen/test/stop in-app, always alarm-clock ezan, 10-day horizon and a guaranteed "vakti girdi" fallback verified');
