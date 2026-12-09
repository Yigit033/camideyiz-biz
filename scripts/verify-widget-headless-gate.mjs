/**
 * Pure runnable Widget Engine 4.0 policy tests (no Android environment).
 * Fail closed on stale source, missing upcoming alarm, wrong city and
 * incomplete published coverage; never trust "persisted" alone.
 */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {
  shouldSkipWidgetHeadlessRefresh,WIDGET_BRAND_ASSET_VERSION,
  HEADLESS_RECHECK_MS,HEADLESS_COVERAGE_MS,HEADLESS_MAX_SOURCE_AGE_MS,
} from '../apps/mobile/src/features/widgets/widgetHealthPolicy.ts';

// Lockstep: if native BRAND_VERSION drifts from the JS policy, every headless
// run would silently load the heavy calendar engine (or skip a needed repaint).
const scheduler=readFileSync(resolve(import.meta.dirname,'..',
  'apps/mobile/plugins/widget-native/WidgetBoundaryScheduler.java'),'utf8');
const nativeVersion=Number(scheduler.match(/BRAND_VERSION=(\d+);/)?.[1]);
assert.equal(nativeVersion,WIDGET_BRAND_ASSET_VERSION,
  'Java BRAND_VERSION and widgetHealthPolicy WIDGET_BRAND_ASSET_VERSION must match');

const now=Date.parse('2026-11-21T08:00:00+03:00');
const good={
  supported:true,persisted:true,hasTimeline:true,lastReady:true,
  nativeCityId:9545,activeCityId:9545,lastError:'',lastTransferError:'',
  brandAssetVersion:WIDGET_BRAND_ASSET_VERSION,nativeRenderPending:false,
  calendarSourceAt:now-10*60_000,lastSyncAt:now-15*60_000,
  calendarEndsAt:now+2*86_400_000,nextAlarmAt:now+2*60_000,
  installedNext:1,installedDay:0,installedCompact:1,installedFocus:0,
  installedStrip:0,installedMiniRing:0,installedPremiumRing:1,installedSlim:0,
  installedSquareRing:0,
};
assert.equal(shouldSkipWidgetHeadlessRefresh(good,now),true);
for(const patch of [
  {supported:false},{persisted:false},{hasTimeline:false},{lastReady:false},
  {brandAssetVersion:WIDGET_BRAND_ASSET_VERSION-1},{nativeRenderPending:true},
  {lastFamilyError:'compact: IllegalStateException: boom'},
  {nativeCityId:9541},{activeCityId:0},{lastError:'disk'},
  {lastTransferError:'district mismatch'},
  {calendarSourceAt:now-HEADLESS_MAX_SOURCE_AGE_MS-1},
  {calendarSourceAt:now+60_001},
  {calendarEndsAt:now+18*86_400_000},
  {lastSyncAt:now-HEADLESS_RECHECK_MS},
  {lastSyncAt:now+60_001},
  {calendarEndsAt:now+HEADLESS_COVERAGE_MS},
  {nextAlarmAt:now},{nextAlarmAt:now+4*86_400_000},
  {installedNext:0,installedCompact:0,installedPremiumRing:0},
  {installedNext:-1},{installedCompact:0.5},
]){
  assert.equal(shouldSkipWidgetHeadlessRefresh({...good,...patch},now),false,
    'Invalid native health must not skip headless refresh: '+JSON.stringify(patch));
}
// Notlar-2 §12 (08.12.2026): a phone whose only widget is one of the newer
// 1×1s is a widget phone too; their counts are validated like the others.
for(const key of ['installedCountdownTile','installedNextTimeTile','installedRingTile']){
  const only={...good,installedNext:0,installedCompact:0,installedPremiumRing:0,[key]:1};
  assert.equal(shouldSkipWidgetHeadlessRefresh(only,now),true,key+' alone counts as a pinned widget');
  assert.equal(shouldSkipWidgetHeadlessRefresh({...good,[key]:-1},now),false,key+' must be a count');
}
assert.equal(shouldSkipWidgetHeadlessRefresh(null,now),false);
assert.equal(shouldSkipWidgetHeadlessRefresh([],now),false);
assert.equal(shouldSkipWidgetHeadlessRefresh({},now),false);
assert.equal(shouldSkipWidgetHeadlessRefresh(good,NaN),false);
assert.equal(shouldSkipWidgetHeadlessRefresh(good,Infinity),false);
const boundary={...good,lastSyncAt:now-HEADLESS_RECHECK_MS+1,
  calendarEndsAt:now+HEADLESS_COVERAGE_MS+1,
  calendarSourceAt:now-15*86_400_000};
assert.equal(shouldSkipWidgetHeadlessRefresh(boundary,now),true);
console.log('Widget Engine 4.0 headless policy: valid native cache bypasses heavy JS; 22 wrong-city, stale, missing-alarm and damaged-cache cases fail closed');
