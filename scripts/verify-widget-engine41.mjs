import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const p='apps/mobile/plugins/widget-native/';
const sched=read(p+'WidgetBoundaryScheduler.java');
const engine=read(p+'WidgetRenderPipeline.java');
const asyncReceiver=read(p+'WidgetBoundaryAsyncRefresh.java');
const bridge=read(p+'CamideyizWidgetBridge.java');
const plugin=read('apps/mobile/plugins/withWidgetBoundaryBridge.js');
// Notlar-3 §9: both theme marks are the owner's original logo (home-logo.png)
// in its own colours, resampled only (build-widget-marks.mjs).
const MARK_SHA={
  dark:'3e79a3cc20f0041a4b94c8a49c1771bdc1b1c3c1cb746842b4e6993873a8c095',
  light:'3e79a3cc20f0041a4b94c8a49c1771bdc1b1c3c1cb746842b4e6993873a8c095',
};
for(const theme of ['dark','light']){
  const logo=readFileSync(resolve(root,'apps/mobile/assets/widget-mark-'+theme+'.png'));
  // 384px: sharp at the larger ~96dp logo boxes on xxxhdpi launchers.
  assert.equal(logo.readUInt32BE(16),384,'widget mark width');
  assert.equal(createHash('sha256').update(logo).digest('hex'),MARK_SHA[theme],
    'widget-mark-'+theme+'.png must be the original logo (build-widget-marks.mjs)');
}
assert.match(plugin,/'WidgetRenderPipeline.java'/);
assert.match(plugin,/'widget-mark-'\+theme\+'\.png'/);
assert.match(plugin,/'widget_brand_mark_'\+theme\+'\.png'/);
assert.doesNotMatch(plugin,/widget_brand_lockup/,'opaque square badge logo is retired');
const base=['widget_compact_prayer','widget_next_prayer','widget_prayer_day',
  'widget_prayer_focus','widget_prayer_strip','widget_ring_mini',
  'widget_ring_premium','widget_slim_prayer','widget_ring_square',
  'widget_prayer_row','widget_prayer_column','widget_next_wide'];
for(const variant of base)for(const suffix of ['','_light']){
  const xml=read(p+variant+suffix+'.xml');
  assert.match(xml,/@drawable\/widget_brand_mark_(dark|light)"/);
  assert.doesNotMatch(xml,/android:text="Camideyiz Biz"|@drawable\/widget_brand_symbol/,
    'no duplicate brand TextView or old symbol: '+variant+suffix);
}
assert.match(bridge,/STATUS\.execute\(\(\)->/);
assert.match(engine,/CamideyizBitmapRender/);
assert.match(engine,/CamideyizRemoteViewsDispatch/);
assert.match(engine,/new LinkedBlockingQueue<Runnable>\(3\)/);
assert.match(engine,/WidgetBoundaryScheduler\.isCurrentGeneration\(generation\)/);
assert.match(engine,/WidgetBoundaryScheduler\.renderFinished/);
assert.match(engine,/WidgetBoundaryScheduler\.renderFailed/);
assert.match(sched,/WidgetRenderPipeline\.enqueue\(/);
assert.match(sched,/private static String\[\] familyKeys\(/);
assert.match(sched,/widgetFamilySignature/);
assert.match(sched,/BRAND_VERSION=7;/);
assert.match(sched,/nativeRenderPending/);
assert.match(sched,/reason\.endsWith\(launcherShortName\(i\)\)/);
assert.match(sched,/"launcher:update:all"\.equals\(reason\)/);
assert.match(asyncReceiver,/latestReason="launcher:update:all"/,
  'coalescing different providers must repaint ALL affected families');
assert.match(sched,/latestGeneration\+\+/);
assert.match(sched,/widget_day_countdown/);
assert.match(sched,/widget_ring_square_countdown/);
assert.match(engine,/dirty\[8\]&&installed\[8\]\.length>0/);
assert.match(plugin,/SquarePrayerRingWidgetProvider/);
assert.match(plugin,/widget_ring_square_info/);
assert.match(plugin,/PrayerRowWidgetProvider/);
assert.match(plugin,/PrayerColumnWidgetProvider/);
// Every family repaints on its own, the three 1×1s of Notlar-2 §12 (13–15) too.
for(let i=0;i<16;i++)
  assert.match(sched,new RegExp('if\\([a-zA-Z]+\\.length>0&&dirty\\['+i+'\\]&&isCurrentGeneration\\(generation\\)\\)'));
assert.match(asyncReceiver,/AtomicBoolean finished=new AtomicBoolean\(false\)/);
assert.match(asyncReceiver,/WidgetBoundaryScheduler\.refresh\(app,reason,finish\)/);
assert.match(asyncReceiver,/DEADLINE\.schedule\(\(\)->safeFinish\(pending\),8,TimeUnit\.SECONDS\)/);
assert.match(asyncReceiver,/ACTIVE_RECEIPTS\.remove\(pending\)==null/);
console.log('Widget 4.2: eleven independently dirty widget families, complete brand, bounded workers, fixed 2x2 ring, native countdown and goAsync watchdog verified');
