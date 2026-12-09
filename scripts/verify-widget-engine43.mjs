/**
 * Widget Engine 4.3 contracts: on-time prayer switch, launcher-resolved
 * day/night theme, real light ring designs, picker previews and latest-wins
 * render back-pressure. Structural QA only: launcher re-inflation, exact
 * alarm delivery under Doze and colours still require a device APK test.
 */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const read=p=>readFileSync(resolve(import.meta.dirname,'..',p),'utf8');
const p='apps/mobile/plugins/widget-native/';
const sched=read(p+'WidgetBoundaryScheduler.java');
const pipe=read(p+'WidgetRenderPipeline.java');
const ring=read(p+'PrayerRingBitmapRenderer.java');
const receiver=read(p+'WidgetBoundaryReceiver.java');
const coordinator=read(p+'WidgetBoundaryAsyncRefresh.java');
const plugin=read('apps/mobile/plugins/withWidgetBoundaryBridge.js');
const precision=read('apps/mobile/src/features/widgets/WidgetPrecisionCard.tsx');
const home=read('apps/mobile/src/app/(tabs)/index.tsx');
const families=['widget_next_prayer','widget_prayer_day','widget_compact_prayer',
  'widget_prayer_focus','widget_prayer_strip','widget_ring_mini',
  'widget_ring_premium','widget_slim_prayer','widget_ring_square',
  'widget_prayer_row','widget_prayer_column','widget_next_wide',
  // Notlar-2 §12 (08.12.2026): the three newer 1×1s.
  'widget_tile_countdown','widget_tile_time','widget_ring_tile'];
const EXACT='android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED';

// 1. On-time prayer switch: exact when permitted, safe inexact fallback,
//    no negative Chronometer at the boundary.
assert.match(sched,/manager\.canScheduleExactAlarms\(\)/);
assert.match(sched,/if\(Build\.VERSION\.SDK_INT>=Build\.VERSION_CODES\.S\)\{\s*return manager\.canScheduleExactAlarms\(\);/,
  'canScheduleExactAlarms must be SDK-guarded (lint NewApi + Android 6–11)');
assert.match(sched,/setExactAndAllowWhileIdle\(AlarmManager\.RTC_WAKEUP,next,intent\)/);
assert.match(sched,/catch\(SecurityException revoked\)/);
// Owner (08.12.2026: a 1×1 showed "Kalan −13:44" after Akşam): without
// exact access the boundary alarm opens a bounded window AT the boundary
// (not the heuristic one, up to an hour late), with an idle-safe twin; both
// are cancelled on every re-arm.
assert.match(sched,/if\(!scheduledExact\)\{\s*manager\.setWindow\(AlarmManager\.RTC_WAKEUP,next,INEXACT_WINDOW_MS,intent\);\s*manager\.setAndAllowWhileIdle\(AlarmManager\.RTC_WAKEUP,next,idle\);/);
assert.match(sched,/static final long INEXACT_WINDOW_MS=60_000L;/);
assert.match(sched,/manager\.cancel\(intent\);\s*manager\.cancel\(idle\);/,'both boundary alarms re-armed together');
assert.match(sched,/PendingIntent\.getBroadcast\(context,41047,intent,/,'the idle twin has its own request code');
assert.doesNotMatch(sched,/setAndAllowWhileIdle\(AlarmManager\.RTC_WAKEUP,next,intent\)/,'no heuristic-window boundary alarm');
assert.doesNotMatch(sched,/next\+1200/,'alarm must fire at the published minute');
assert.match(sched,/BOUNDARY_LEAD_MS=1500/);
assert.match(sched,/if\(at<=now\+BOUNDARY_LEAD_MS\)selection=/);
assert.match(sched,/local\.getBoolean\("nextAlarmExact",false\)==exact/,
  'granting exact-alarm access must re-arm an existing inexact alarm');
assert.match(sched,/result\.put\("nextAlarmExact"/);
assert.ok(receiver.includes(EXACT)&&plugin.includes(EXACT),
  'exact-alarm grant broadcast must reach the widget receiver');
assert.match(coordinator,/SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED/,
  'permission grant must survive broadcast coalescing as an alarm re-arm');

// 2. Day/night: launcher-resolved aliases, guarded setColorInt, no repaint churn.
const day=read(p+'widget_values.xml'),night=read(p+'widget_values_night.xml');
for(const name of families){
  assert.ok(day.includes('<item name="'+name+'_auto" type="layout">@layout/'+name+'_light</item>'),
    'day alias '+name);
  assert.ok(night.includes('<item name="'+name+'_auto" type="layout">@layout/'+name+'</item>'),
    'night alias '+name);
  assert.match(sched,new RegExp('R\\.layout\\.'+name+'_auto'),'scheduler must use '+name+'_auto');
  assert.ok(day.includes('<string name="'+name+'_description">'),'picker description '+name);
  const info=read(p+name+'_info.xml');
  assert.match(info,new RegExp('android:initialLayout="@layout/'+name+'_auto"'));
  assert.match(info,new RegExp('android:previewLayout="@layout/'+name+'_auto"'));
  assert.match(info,new RegExp('android:description="@string/'+name+'_description"'));
}
for(const d of ['widget_active','widget_strip_selected','widget_box','widget_box_kerahet','widget_cell']){
  assert.ok(day.includes('@drawable/'+d+'_light')&&night.includes('@drawable/'+d+'_dark'));
}
assert.doesNotMatch(night,/<string /,'strings belong to the default values file only');
assert.match(plugin,/dir:'values-night'/);
assert.match(plugin,/to:'camideyiz_widget\.xml'/);
assert.match(plugin,/'widget_ring_track\.xml'/);
assert.match(sched,/look\.auto&&Build\.VERSION\.SDK_INT>=Build\.VERSION_CODES\.S\)\{\s*card\.setColorInt\(viewId,"setTextColor"/,
  'RemoteViews.setColorInt is API 31 and must be inline-guarded');
assert.match(sched,/Build\.VERSION\.SDK_INT>=Build\.VERSION_CODES\.S&&\s*"system"\.equals/);
assert.doesNotMatch(sched,/boolean light=lightTheme\(context\);/,
  'render pass must use the Look abstraction');
assert.doesNotMatch(sched,/card\.setTextColor\((labels|clocks|hourLabels|hourClocks)\[i\]/,
  'row colours must go through ink() so they follow day/night');
assert.match(sched,/themeKey\(context\)\+"\|"\+props\.optBoolean/,
  'family signatures must not churn on system day/night switches');

// 3. Real light designs for every ring; theme-neutral ring bitmap.
for(const name of ['widget_ring_mini','widget_ring_premium','widget_ring_square','widget_ring_tile']){
  const dark=read(p+name+'.xml'),light=read(p+name+'_light.xml');
  assert.notEqual(dark,light,name+' light layout must not be a dark copy');
  assert.match(light,/android:background="@drawable\/widget_bg_light"/);
  assert.doesNotMatch(light,/#(F2F7FB|F1F7F8|B2C6D6|AEC7D4)/i,name+' light uses dark inks');
  for(const xml of [dark,light])assert.match(xml,/android:src="@drawable\/widget_ring_track"/);
}
assert.doesNotMatch(sched,/R\.drawable\.widget_strip_selected_dark:R\.drawable\.widget_row_clear/,
  'premium ring must not hard-code the dark highlight');
assert.match(ring,/render\(JSONArray times,long nowMs,TimeZone zone,int size,WidgetPalette palette\)/);
// Notlar-3 §1: no Istanbul clock is baked into the native widgets any more;
// "now" is read on the zone JS publishes with each entry ("zone").
assert.doesNotMatch(ring,/getTimeZone\("Europe\/Istanbul"\)/);
assert.match(sched,/static TimeZone placeZone\(JSONObject props\)\{/);
assert.match(sched,/TimeZone\.getTimeZone\("GMT"\+fixed\.group\(1\)\+fixed\.group\(2\)\+":"\+fixed\.group\(3\)\)/);
assert.match(sched,/isoDate\(nextAt,placeZone\(props\)\)/);
assert.doesNotMatch(ring,/light\?/,'ring bitmap must be theme-neutral');

// 4. Picker previews show prayer NAMES only, never fabricated clocks.
for(const [name,prefix] of [['widget_prayer_day','widget_day_label_'],
    ['widget_prayer_strip','widget_strip_label_'],
    ['widget_ring_premium','widget_ring_premium_label_'],
    ['widget_prayer_row','widget_row_label_'],
    ['widget_prayer_column','widget_col_label_']]){
  for(const suffix of ['','_light']){
    const xml=read(p+name+suffix+'.xml');
    ['İmsak','Güneş','Öğle','İkindi','Akşam','Yatsı'].forEach((label,i)=>{
      const tag=xml.match(new RegExp('<TextView[^>]*android:id="@\\+id/'+prefix+i+'"[^>]*>'))?.[0];
      assert.ok(tag?.includes('android:text="'+label+'"'),name+suffix+' default '+label);
    });
    assert.doesNotMatch(xml,/android:text="\d{2}:\d{2}"/,'no fabricated clocks in '+name+suffix);
  }
}

// 5. Latest-wins back-pressure: never reject new work, always finish evicted goAsync.
assert.match(pipe,/Runnable oldest=executor\.getQueue\(\)\.poll\(\);/);
assert.match(pipe,/if\(oldest instanceof Job\)\(\(Job\)oldest\)\.evict\(\);/);
assert.match(pipe,/void evict\(\)\{\s*evictedStaleJobs\+\+;\s*complete\(completed\);/);
assert.match(pipe,/RENDER\.execute\(new Job\(/);
assert.match(pipe,/DISPATCH\.execute\(new Job\(/);
assert.doesNotMatch(pipe,/AbortPolicy/);
assert.match(pipe,/nativeRenderQueueEvicted/);
assert.match(coordinator,/"engineRevision","4\.3"/);
// 6. Owner (08.12.2026, a 1×1 at "Kalan −13:44"): a pinned widget without
//    exact-alarm access is offered it on the home screen, one tap away.
assert.match(home,/import \{WidgetPrecisionCard\} from '@\/features\/widgets\/WidgetPrecisionCard';/);
assert.match(home,/<WidgetPrecisionCard\/>\s*\{\/\* Owner \(04\.12\.2026\): Günün Seçkisi[\s\S]*?\*\/\}\s*<DailyWisdomSection/,
  'the card sits above Günün Seçkisi');
assert.match(precision,/if\(Platform\.OS!=='android'\)\{setNeeded\(false\);return;\}/);
assert.match(precision,/setNeeded\(exact===false&&widgets>0&&!resting\)/,
  'shown only when access is denied and a widget is pinned');
assert.match(precision,/key\.startsWith\('installed'\)&&typeof value==='number'/);
assert.match(precision,/AppState\.addEventListener\('change',state=>\{if\(state==='active'\)void check\(\);\}\)/,
  're-checked on return from the settings screen');
assert.match(precision,/await requestExactAlarmAccess\(\)\.catch\(\(\)=>null\);\s*await check\(\);/);
assert.match(precision,/>İzin ver</);
assert.match(precision,/LATER_MS=7\*24\*60\*60\*1000/);
assert.match(precision,/dark\?'rgba\(16,48,71,\.94\)'/,'the dark card is midnight blue');
assert.doesNotMatch(precision,/emerald/,'never green on the dark theme');
assert.match(sched,/EXACT_PERMISSION|SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED/);

// 7. Owner (09.12.2026, a 1×1 at "Kalan 0-5:42:3" hours after İmsak): no
//    countdown is ever left running past zero.
//    a) Each family paints on its own: one failing family never leaves the
//       families after it on an old frame; it stays dirty and is retried.
const paintBlocks=[...sched.matchAll(/if\(\w+\.length>0&&dirty\[(\d+)\]&&isCurrentGeneration\(generation\)\)\{\s*try\{/g)];
assert.equal(paintBlocks.length,16,'all sixteen families paint inside their own try');
assert.deepEqual(paintBlocks.map(m=>Number(m[1])).sort((a,b)=>a-b),[...Array(16).keys()]);
for(let i=0;i<16;i++)
  assert.match(sched,new RegExp(String.raw`\}catch\(Exception failure\)\{\s*failures\[${i}\]=failure;`),
    `family ${i} records its own failure`);
assert.match(sched,/static int renderWidgets\(Context context,JSONObject props,int\[\]\[\] widgetIds,\s*boolean\[\] dirty,Bitmap\[\] prepared,long generation,Throwable\[\] failures\)/);
assert.match(sched,/if\(failures\[i\]==null\)\{\s*edit\.putString\("widgetFamilySignature"\+i,familyKeys\[i\]\);/,
  'a failed family keeps its old signature, so it stays dirty');
assert.match(sched,/edit\.putString\("lastFamilyError",familyError\)/);
assert.match(sched,/result\.put\("lastFamilyError",local\.getString\("lastFamilyError",""\)\)/);
assert.match(pipe,/Throwable\[\] failures=new Throwable\[dirty\.length\];[\s\S]*?renderWidgets\(\s*app,snapshot,installed,dirty,frames,generation,failures\);[\s\S]*?renderFinished\(app,generation,\s*familyKeys,signature,dispatched,renderMs,failures\);/);
//    b) A repaint is armed at the very end of each shown countdown (the next
//       prayer and the kerahet line), even past the calendar's last entry.
assert.match(sched,/nextBoundary=countdownGuard\(nextBoundary,now,counted,kerahetUntil\(selection\)\);\s*if\(padCountdown&&counted>0&&nextBoundary>0\)/,
  'the guard runs before the 10 h / 1 h crossings are added');
assert.match(sched,/if\(target>now\+BOUNDARY_LEAD_MS&&\(guarded<=0\|\|target<guarded\)\)guarded=target;/);
//    c) A render that never reports back is written off after 20 s instead
//       of holding every later boundary as "already in flight".
assert.match(sched,/static final long RENDER_STALL_MS=20_000;/);
assert.match(sched,/pendingSignature=inventory\.signature;\s*pendingSince=SystemClock\.elapsedRealtime\(\);/);
assert.match(sched,/\}else if\(renderPending&&\s*SystemClock\.elapsedRealtime\(\)-pendingSince>RENDER_STALL_MS\)\{\s*(?:\/\/[^\n]*\n\s*)*latestGeneration\+\+;\s*renderPending=false;\s*pendingSignature="";\s*renderStalls\+\+;/);

console.log('Widget Engine 4.3: exact on-time switch with safe fallback, launcher day/night theme, real light rings, picker previews and latest-wins render queue verified');
