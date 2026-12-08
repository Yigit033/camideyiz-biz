/**
 * Regression for the real device report (18 Nov 2026):
 * the app is a compiled Android APK with CamideyizWidgetBridge loaded,
 * while Expo's appOwnership/expoGoConfig can incorrectly imply Expo Go.
 * Capability detection must not consult those inaccurate labels.
 */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {widgetBridgeAvailable} from '../apps/mobile/src/features/native/widgetBridgeAvailability.ts';

const noop=async()=>'{ "supported": true }';
const native={getStatus:noop,publishCalendar:noop,selectDistrict:noop,refreshNow:noop};
assert.equal(widgetBridgeAvailable('android',native),true,
  'compiled Android APK with the bridge must sync regardless of Expo appOwnership');
assert.equal(widgetBridgeAvailable('ios',native),false);
assert.equal(widgetBridgeAvailable('web',native),false);
assert.equal(widgetBridgeAvailable('android',null),false,
  'Expo Go without the compiled bridge must not enable native widget calls');
assert.equal(widgetBridgeAvailable('android',{getStatus:noop,publishCalendar:noop}),false,
  'old APK with no district selection cannot safely publish new data');
assert.equal(widgetBridgeAvailable('android',{
  ...native,selectDistrict:'not a function',
}),false);

// Windows checkouts (core.autocrlf) carry CRLF: every contract reads LF text.
const read=p=>readFileSync(resolve(import.meta.dirname,'..',p),'utf8').replace(/\r\n/g,'\n');
const wrapper=read('apps/mobile/src/features/native/nativeRuntime.ts');
const publisher=read('apps/mobile/src/features/widgets/widgetSync.android.ts');
const background=read('apps/mobile/src/features/widgets/widgetBackground.ts');
assert.match(wrapper,/widgetBridgeAvailable\(Platform\.OS,NativeModules\.CamideyizWidgetBridge\)/);
assert.match(publisher,/if\(!hasAndroidNativeWidgetBridge\(\)\)/);
assert.doesNotMatch(publisher,/isExpoGoRuntime/,
  'do not block compiled native bridge with Expo Go heuristics');
assert.match(background,/const enabled=\(\)=>Platform\.OS==='android'&&hasAndroidNativeWidgetBridge\(\)/);
assert.doesNotMatch(background,/isExpoGoRuntime/,
  'background TaskManager registration must use the same native capability');
assert.match(publisher,/await selectAndroidWidgetDistrict\(cityId\)/);
const adhan=read('apps/mobile/src/features/companion/nativeAdhan.ts');
const notification=read('apps/mobile/src/features/companion/notificationService.ts');
assert.match(adhan,/NativeModules\.CamideyizAdhanBridge/);
assert.doesNotMatch(adhan,/isExpoGoRuntime/,
  'a native APK must not lose exact ezan alarms due to false Expo Go markers');
assert.match(notification,/isExpoGoRuntime\(\)\&\&!hasAndroidNativeWidgetBridge\(\)/,
  'compiled native APK must keep Android notification channel options');

// Android app-widget broadcasts must never do JSON/disk/RemoteViews work on
// Android's UI thread. Registration must include the new async source.
const receiver=read('apps/mobile/plugins/widget-native/WidgetBoundaryReceiver.java');
const nextProvider=read('apps/mobile/plugins/widget-native/NextPrayerWidgetProvider.java');
const dayProvider=read('apps/mobile/plugins/widget-native/PrayerDayWidgetProvider.java');
const asyncRefresh=read('apps/mobile/plugins/widget-native/WidgetBoundaryAsyncRefresh.java');
const configPlugin=read('apps/mobile/plugins/withWidgetBoundaryBridge.js');
const nativeScheduler=read('apps/mobile/plugins/widget-native/WidgetBoundaryScheduler.java');
assert.match(configPlugin,/'WidgetBoundaryAsyncRefresh.java'/);
const compactProvider=read('apps/mobile/plugins/widget-native/CompactPrayerWidgetProvider.java');
const focusProvider=read('apps/mobile/plugins/widget-native/PrayerFocusWidgetProvider.java');
const miniRingProvider=read('apps/mobile/plugins/widget-native/MiniPrayerRingWidgetProvider.java');
const premiumRingProvider=read('apps/mobile/plugins/widget-native/PremiumPrayerRingWidgetProvider.java');
const slimProvider=read('apps/mobile/plugins/widget-native/SlimPrayerWidgetProvider.java');
const squareRingProvider=read('apps/mobile/plugins/widget-native/SquarePrayerRingWidgetProvider.java');
const rowProvider=read('apps/mobile/plugins/widget-native/PrayerRowWidgetProvider.java');
const columnProvider=read('apps/mobile/plugins/widget-native/PrayerColumnWidgetProvider.java');
const wideProvider=read('apps/mobile/plugins/widget-native/NextWidePrayerWidgetProvider.java');
const dialListProvider=read('apps/mobile/plugins/widget-native/PrayerDialListWidgetProvider.java');
for(const component of [receiver,nextProvider,dayProvider,compactProvider,focusProvider,
  miniRingProvider,premiumRingProvider,slimProvider,squareRingProvider,rowProvider,columnProvider,
  wideProvider]){
  assert.match(component,/WidgetBoundaryAsyncRefresh\.dispatch\(context,goAsync\(\),/,
    'every native widget broadcast must goAsync before doing calendar IO');
  assert.doesNotMatch(component,/WidgetBoundaryScheduler\.refresh\(/,
    'no synchronous native refresh on Android main thread');
}
assert.match(nextProvider,/void onDisabled\(Context context\)/);
assert.match(dayProvider,/void onDisabled\(Context context\)/);
assert.match(compactProvider,/void onDisabled\(Context context\)/);
assert.match(focusProvider,/void onDisabled\(Context context\)/);
assert.match(miniRingProvider,/void onDisabled\(Context context\)/);
assert.match(premiumRingProvider,/void onDisabled\(Context context\)/);
assert.match(slimProvider,/void onDisabled\(Context context\)/);
assert.match(squareRingProvider,/void onDisabled\(Context context\)/);
for(const resizable of [rowProvider,columnProvider,miniRingProvider,premiumRingProvider,squareRingProvider,
    wideProvider,dialListProvider]){
  assert.match(resizable,/void onDisabled\(Context context\)/);
  // Pre-Android 12 launchers report a resize only through options.
  assert.match(resizable,/void onAppWidgetOptionsChanged\([^)]*\)\{\s*WidgetBoundaryAsyncRefresh\.dispatch\(context,goAsync\(\),/);
}
assert.match(configPlugin,/'PrayerRowWidgetProvider'/);
assert.match(configPlugin,/'PrayerColumnWidgetProvider'/);
assert.match(configPlugin,/'NextWidePrayerWidgetProvider'/);
assert.match(configPlugin,/'PrayerDialListWidgetProvider'/);
assert.match(configPlugin,/'SlimPrayerWidgetProvider'/);
assert.match(configPlugin,/'PrayerRingBitmapRenderer.java'/);
assert.match(configPlugin,/'MiniPrayerRingWidgetProvider'/);
assert.match(configPlugin,/'PremiumPrayerRingWidgetProvider'/);
assert.match(configPlugin,/'SquarePrayerRingWidgetProvider'/);
// The product ships exactly the widgets the owner chose (02.12.2026: seven,
// then the home dial with the prayers listed on its left);
// the others stay in the code but out of the manifest, so no launcher can
// list them.
{
  const entries=[...configPlugin.matchAll(/\{name:'(\w+)',title:'[^']*',\s*info:'\w+'(,hidden:true)?\}/g)];
  assert.equal(entries.length,13,'every widget family is declared once');
  const shipped=entries.filter(e=>!e[2]).map(e=>e[1]).sort();
  assert.deepEqual(shipped,['CompactPrayerWidgetProvider','NextWidePrayerWidgetProvider',
    'PrayerColumnWidgetProvider','PrayerDayWidgetProvider','PrayerDialListWidgetProvider',
    'PrayerRowWidgetProvider','PrayerStripWidgetProvider','PremiumPrayerRingWidgetProvider'],'the seven shipped widgets');
  // Notlar-2 §12: the Widgetlar screen lists exactly the shipped widgets,
  // under the names the picker shows.
  const {WIDGET_CATALOG}=await import('../apps/mobile/src/features/widgets/widgetCatalog.ts');
  assert.deepEqual(WIDGET_CATALOG.map(e=>e.provider).sort(),shipped,'the catalogue is the picker');
  for(const entry of WIDGET_CATALOG){
    const declared=configPlugin.match(new RegExp("\{name:'"+entry.provider+"',title:'([^']*)'"));
    assert.equal(entry.title,declared?.[1],entry.provider+': the picker name');
    assert.ok(entry.cols>=1&&entry.rows>=1&&entry.shows.length>0&&entry.pick.length>0,entry.provider);
    // The size shown is the size the widget is added at.
    const info=configPlugin.match(new RegExp("\\{name:'"+entry.provider+"',title:'[^']*',\\s*info:'(\\w+)'"))[1];
    const xml=readFileSync(resolve(import.meta.dirname,'..','apps/mobile/plugins/widget-native',info+'.xml'),'utf8');
    assert.equal(String(entry.cols),xml.match(/android:targetCellWidth="([0-9]+)"/)[1],entry.provider+': columns');
    assert.equal(String(entry.rows),xml.match(/android:targetCellHeight="([0-9]+)"/)[1],entry.provider+': rows');
  }
  // A hidden family is not declared at all (a disabled receiver still showed
  // as a black picker entry on ColorOS), and an earlier declaration is removed.
  assert.match(configPlugin,/if\(item\.hidden\)\{\n\s*application\.receiver=application\.receiver\.filter\(x=>!declared\(x\)\);\n\s*continue;\n\s*\}/,
    'hidden widgets are never declared in the manifest');
  assert.doesNotMatch(configPlugin,/'android:enabled'/,'no disabled widget receivers');
}
assert.match(asyncRefresh,/ScheduledThreadPoolExecutor\(1,/,
  'native widget coordinator must be a single ordered worker');
assert.match(asyncRefresh,/WORKER\.schedule\(\(\)->performBatch\(app\),DEBOUNCE_MS,TimeUnit\.MILLISECONDS\)/,
  'rapid launcher broadcasts must be coalesced');
assert.match(asyncRefresh,/for\(BroadcastReceiver\.PendingResult item:pending\)safeFinish\(item\)/,
  'every coalesced goAsync result must be finished after the native batch');
assert.match(asyncRefresh,/for\(BroadcastReceiver\.PendingResult item:PENDING\)safeFinish\(item\)/,
  'rejected native broadcast batch must still finish every PendingResult');
assert.match(nativeScheduler,/scheduleNext\(app,installed>0\?nextBoundary:0,now,forceAlarmRearm\(reason\)\)/,
  'no pinned widget must mean no alarm; boot/time changes must rearm');

const bridge=read('apps/mobile/plugins/widget-native/CamideyizWidgetBridge.java');
assert.match(bridge,/WidgetBoundaryAsyncRefresh\.executeBridge\(/,
  'ReactMethods must not do native storage, canvas, or RemoteViews on RN module queue');
for(const name of ['selectDistrict','reportTransfer','publishCalendar','refreshNow',
  'setAppearance']){
  const at=bridge.indexOf('public void '+name+'(');
  assert.ok(at>0,'bridge entrypoint '+name);
  assert.match(bridge.slice(at,at+450),/submit\(promise,/,
    'all native bridge methods must enqueue onto serial coordinator: '+name);
}
assert.match(bridge,/STATUS\.execute\(\(\)->/,
  'status read-only query must not queue behind bitmap and data writes');
assert.match(nativeScheduler,/lastRenderSignature/);
assert.match(nativeScheduler,/nativeSkippedRenders/);
assert.match(nativeScheduler,/alarmRearmRequiredThisProcess/);
console.log('Widget Engine 4.0: bridge queue, coalesced goAsync batches, idempotent rendering, process alarm recovery and zero-widget gating verified');
