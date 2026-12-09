/**
 * Widget Design 7.0–11.0 — native launcher first, countdown-first, one
 * system typeface, exactly centred box text, one fitted size per text group.
 * Structural QA only: physical launcher scaling and UI jank require APK tests.
 */
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
// Windows checkouts (core.autocrlf) carry CRLF: every contract reads LF text.
const read=p=>readFileSync(resolve(import.meta.dirname,'..',p),'utf8').replace(/\r\n/g,'\n');
const p='apps/mobile/plugins/widget-native/';
const plugin=read('apps/mobile/plugins/withWidgetBoundaryBridge.js');
const scheduler=read(p+'WidgetBoundaryScheduler.java');
const pipe=read(p+'WidgetRenderPipeline.java');
const variants=[
  'widget_compact_prayer','widget_next_prayer','widget_prayer_day',
  'widget_prayer_focus','widget_prayer_strip','widget_ring_mini',
  'widget_ring_premium','widget_slim_prayer','widget_ring_square',
  'widget_prayer_row','widget_prayer_column','widget_next_wide',
];
const clocks={
  widget_compact_prayer:'widget_compact_countdown',
  widget_next_prayer:'widget_next_countdown',
  widget_prayer_day:'widget_day_countdown',
  widget_prayer_focus:'widget_focus_countdown',
  widget_prayer_strip:'widget_strip_countdown',
  widget_ring_mini:'widget_ring_mini_countdown',
  widget_ring_premium:'widget_ring_premium_countdown',
  widget_slim_prayer:'widget_slim_countdown',
  widget_ring_square:'widget_ring_square_countdown',
  widget_prayer_row:'widget_row_countdown',
  widget_prayer_column:'widget_col_countdown',
  widget_next_wide:'widget_wide_countdown',
};
const secondary={
 widget_compact_prayer:'widget_compact_name',
 widget_next_prayer:'widget_next_name',
 widget_prayer_focus:'widget_focus_current',
 widget_prayer_strip:'widget_strip_time_0',
 widget_ring_mini:'widget_ring_mini_time',
 widget_ring_premium:'widget_ring_premium_next',
 widget_slim_prayer:'widget_slim_time',
 widget_ring_square:'widget_ring_square_next',
 widget_prayer_day:'widget_day_time_0',
 widget_prayer_row:'widget_row_time_0',
 widget_prayer_column:'widget_col_time_0',
 widget_next_wide:'widget_wide_name',
};
function element(xml,id){
  const tags=[...xml.matchAll(/<(TextView|Chronometer|LinearLayout|ImageView)\b[^<>]*\/?>/g)].map(x=>x[0]);
  const tag=tags.find(t=>t.includes('android:id="@+id/'+id+'"'));
  assert.ok(tag,'Missing ID '+id);
  return tag;
}
function font(xml,id){
  const tag=element(xml,id),m=tag.match(/android:textSize="(\d+)sp"/);
  assert.ok(m,'Missing text size '+id);
  return Number(m[1]);
}
// Minimal layout tree (parents, siblings, attributes) for structural rules.
function tree(xml){
  const top={tag:'#document',attrs:'',children:[]},stack=[top];
  for(const [,close,tag,attrs,self] of xml.replace(/<!--[\s\S]*?-->/g,'')
      .matchAll(/<(\/?)([A-Za-z]+)\b([^<>]*?)(\/?)>/g)){
    if(close){stack.pop();continue;}
    const node={tag,attrs,children:[],parent:stack.at(-1)};
    stack.at(-1).children.push(node);
    if(!self)stack.push(node);
  }
  return top.children[0];
}
const attr=(node,name)=>node.attrs.match(new RegExp('android:'+name+'="([^"]*)"'))?.[1];
function* walk(node){yield node;for(const child of node.children)yield* walk(child);}
const dp=(node,name)=>{const v=attr(node,name);return v===undefined?0:Number(v.replace(/dp$/,''));};
const pad=(node,side)=>{
  const v=attr(node,'padding'+side)??attr(node,'padding');
  return v===undefined?0:Number(v.replace(/dp$/,''));
};
for(const kind of variants){
  const info=read(p+kind+'_info.xml');
  assert.match(info,/android:updatePeriodMillis="1800000"/);
  assert.match(info,/android:widgetCategory="home_screen\|keyguard"/);
  assert.ok(plugin.includes("'"+kind+"_info.xml'"),'CNG missing '+kind+'_info.xml');
  for(const suffix of ['', '_light']){
    const file=kind+suffix+'.xml',xml=read(p+file);
    assert.ok(plugin.includes("'"+file+"'"),'CNG missing '+file);
    assert.match(xml,/xmlns:android=/);
    assert.match(xml,/@drawable\/widget_bg/);
    // Theme-matched transparent mark: glowing cyan on navy, deep azure on ivory.
    assert.match(xml,suffix?/@drawable\/widget_brand_mark_light"/:/@drawable\/widget_brand_mark_dark"/);
    assert.doesNotMatch(xml,suffix?/widget_brand_mark_dark/:/widget_brand_mark_light/);
    assert.doesNotMatch(xml,/widget_brand_lockup/,'the opaque square badge logo is retired');
    // singleLine makes TextView autosize treat the width as unbounded
    // (horizontal scrolling), which ellipsized countdowns as "7:29:…".
    assert.doesNotMatch(xml,/android:singleLine=/,'use maxLines="1": '+file);
    assert.doesNotMatch(xml,/<View\b|android:text="Camideyiz Biz"|@drawable\/widget_brand_symbol/,
      'Native RemoteViews must use supported tags and a SINGLE supplied logo: '+file);
    assert.doesNotMatch(xml,/Pendik|Tuzla|12:54|28:40/,
      'Initial widget layouts must not ship fabricated clocks/locations');
    assert.match(element(xml,clocks[kind]),/^<Chronometer\b/);
    assert.match(element(xml,clocks[kind]),/android:maxLines="1"/);
    const hero=font(xml,clocks[kind]),comparison=font(xml,secondary[kind]);
    assert.ok(hero>comparison,kind+suffix+' countdown must dominate its next clock/name ('+
      hero+' vs '+comparison+')');
  }
}
const comp=read(p+'widget_compact_prayer.xml');
assert.ok(font(comp,clocks.widget_compact_prayer)>=15);
// "İmsak 06:24" is ONE autosized view: two views split the ~70dp cell and
// clipped the clock ("06:2") on ColorOS.
assert.doesNotMatch(comp,/widget_compact_time/);
// Owner (29.11.2026): one space and slim insets, so the line fills its box;
// "Kalan" larger than before.
assert.match(scheduler,/R\.id\.widget_compact_name,ready\?next\+" "\+time/);
{
  const find=(root,id)=>[...walk(root)].find(n=>attr(n,'id')==='@+id/'+id);
  const c=tree(comp),nameRow=find(c,'widget_compact_next_row');
  assert.ok(pad(nameRow,'Start')<=4,'1×1 name box keeps slim insets');
  // "Kalan" over its countdown: an even stack (Widget Design 13 below).
  find(c,'widget_compact_remaining_label');
}
// Countdowns read HH:MM:SS from one hour, MM:SS below ("09:14:33", "10:35"),
// repainted at the 10 h and 1 h crossings, only under exact alarms.
assert.match(scheduler,/PAD_FORMATS=\{null,"0%s",null\}/);
assert.match(scheduler,/PAD_FORMATS\[padBand\(nextAt,now\)\],true\)/);
assert.match(scheduler,/padCountdown=alarms!=null&&exactAlarmAllowed\(alarms\);/);
assert.match(scheduler,/for\(long crossing:new long\[\]\{counted-10\*HOUR_MS,counted-HOUR_MS\}\)/);
assert.match(scheduler,/"\|p"\+\s*padBand\(props\.optLong\("nextAt",0\),System\.currentTimeMillis\(\)\)/);
// 2×2 likewise: "Akşam  17:45" is ONE centred line. Two half-width views
// autosized the name and the clock to different sizes and sat off-centre.
for(const suffix of ['','_light']){
  const next=read(p+'widget_next_prayer'+suffix+'.xml');
  assert.doesNotMatch(next,/widget_next_time/);
  assert.match(element(next,'widget_next_name'),/android:layout_width="match_parent"[^>]*android:gravity="center"/);
}
assert.doesNotMatch(scheduler,/R\.id\.widget_next_time/);
assert.match(scheduler,/R\.id\.widget_next_name,ready\?next\+"  "\+time/);
assert.match(read(p+'widget_compact_prayer_info.xml'),/targetCellWidth="1"/);
assert.match(read(p+'widget_compact_prayer_info.xml'),/targetCellHeight="1"/);
assert.match(read(p+'widget_slim_prayer_info.xml'),/targetCellWidth="1"/);
assert.match(read(p+'widget_slim_prayer_info.xml'),/targetCellHeight="2"/);
const square=read(p+'widget_ring_square_info.xml');
assert.match(square,/targetCellWidth="2"/);
assert.match(square,/targetCellHeight="2"/);
assert.match(square,/resizeMode="none"/);
assert.match(read(p+'widget_ring_mini_info.xml'),/targetCellWidth="2"/);
assert.match(read(p+'widget_ring_premium_info.xml'),/targetCellWidth="4"/);
assert.match(read(p+'widget_ring_premium_info.xml'),/targetCellHeight="4"/);
assert.match(read(p+'widget_prayer_strip_info.xml'),/targetCellWidth="4"/);
assert.match(read(p+'widget_prayer_strip_info.xml'),/targetCellHeight="2"/);
for(const suffix of ['', '_light']){
  const mini=read(p+'widget_ring_mini'+suffix+'.xml');
  const premium=read(p+'widget_ring_premium'+suffix+'.xml');
  const squared=read(p+'widget_ring_square'+suffix+'.xml');
  assert.match(mini,/widget_ring_mini_art/);
  assert.match(premium,/widget_ring_premium_art/);
  assert.match(squared,/widget_ring_square_art/);
  assert.match(squared,/android:background="@drawable\/widget_bg(_light)?"/);
  assert.match(premium,/widget_ring_premium_cell_0/);
  assert.match(premium,/widget_ring_premium_cell_5/);
  const strip=read(p+'widget_prayer_strip'+suffix+'.xml');
  for(let i=0;i<6;i++){
    element(strip,'widget_strip_cell_'+i);
    element(strip,'widget_strip_label_'+i);
    element(strip,'widget_strip_time_'+i);
    element(premium,'widget_ring_premium_clock_'+i);
  }
  // Footer = 40dp floor + a small weighted growth (owner, 26.11.2026: compact,
  // large text): the countdown stays large, the cells get the rest.
  assert.match(element(strip,'widget_strip_remaining_row'),
    /android:layout_height="40dp" android:layout_weight="0\.2"/);
  const day=read(p+'widget_prayer_day'+suffix+'.xml');
  for(let i=0;i<6;i++){
    element(day,'widget_day_row_'+i);
    element(day,'widget_day_label_'+i);
    element(day,'widget_day_time_'+i);
  }
  assert.match(day,/android:layout_height="40dp" android:layout_weight="0\.2"/);
  const slim=read(p+'widget_slim_prayer'+suffix+'.xml');
  assert.match(slim,/KALAN SÜRE/);
  assert.doesNotMatch(slim,/android:textSize="24sp"/,
    '1×2 width cannot safely render an oversized HH:MM:SS chronometer');
}
assert.match(scheduler,/setChronometerCountDown\(viewId,true\)/);
assert.match(scheduler,/SystemClock\.elapsedRealtime\(\)\+remaining/);
for(const [name,id] of Object.entries(clocks)){
  assert.match(scheduler,new RegExp('R\\.id\\.'+id),
    'Native scheduler must drive '+name+' countdown');
}
for(const token of ['widget_ring_square_root','widget_ring_square_art',
    'installedSquareRing','widget_day_footer','widget_day_countdown'])
  assert.match(scheduler,new RegExp(token));
assert.match(scheduler,/updateSized\(manager,squareRing,/);
assert.match(scheduler,/nextInCurrentDay\?label\.equals\(next\):i==5/,
  'After Yatsı do not highlight today’s expired İmsak');
assert.match(scheduler,/BRAND_VERSION=7;/);
assert.match(pipe,/dirty\[8\]&&installed\[8\]\.length>0/);
// Notlar-3 §1: both bitmaps read "now" on the place's own zone.
assert.match(pipe,/PrayerRingBitmapRenderer\.render\(times,now,\s*WidgetBoundaryScheduler\.placeZone\(snapshot\),PrayerRingBitmapRenderer\.SMALL,\s*WidgetBoundaryScheduler\.palette\(app\)\)/);
assert.match(pipe,/\(dirty\[6\]&&installed\[6\]\.length>0\)\|\|\(dirty\[12\]&&installed\[12\]\.length>0\)/,
  'the 4×4 and the listed dial share one dial bitmap');
assert.match(pipe,/PrayerRingBitmapRenderer\.renderDial\(app,times,\s*snapshot\.optJSONArray\("kerahatWindows"\),now,\s*WidgetBoundaryScheduler\.placeZone\(snapshot\),PrayerRingBitmapRenderer\.LARGE,\s*WidgetBoundaryScheduler\.darkDial\(app\),WidgetBoundaryScheduler\.palette\(app\),\s*WidgetBoundaryScheduler\.dialDateLine\(snapshot\)\)/,
  'the dial is drawn with the day\'s kerahet windows and dates in the card\'s theme');
const ring=read(p+'PrayerRingBitmapRenderer.java');
// Widget Design 12 — owner (29.11.2026): the 4×4 is the home dial. Its art
// keeps core's dial geometry (band 106.5…171.5, badges and icons where
// prayerWheelPresentation puts them) and its inks: the icons take
// prayerBadgeInk (the filled widget cells' inks), the badge text
// prayerDialBadgeInk.
{
  const core=read('packages/core/src/prayerWheelPresentation.ts');
  const band=core.match(/DIAL_BAND=\{inner:([\d.]+),outer:([\d.]+)\}/)??
    core.match(/inner:\s*([\d.]+),\s*outer:\s*([\d.]+)/);
  assert.ok(band,'core DIAL_BAND not found');
  const [inner,outer]=[Number(band[1]),Number(band[2])];
  // Owner (03.12.2026): badges in the middle of their divider's free stretch,
  // icons in the middle of the band (a narrow prayer's just far enough out to
  // clear its badges), every badge text dark, one dark outline: the very
  // numbers core's prayerWheelPresentation gives the home dial.
  const dial=await import('../packages/core/src/prayerWheelPresentation.ts');
  const javaFloat=name=>Number(ring.match(new RegExp('\\b'+name+'=([\\d.]+)f'))[1]);
  assert.equal(javaFloat('DIAL_INNER_RIM'),dial.DIAL_INNER_RIM);
  assert.equal(javaFloat('DIAL_KERAHET_TRACK'),dial.DIAL_KERAHET_TRACK);
  // Owner (06.12.2026): a little larger, toward the outer ring; the badge
  // height itself is run against core on a JVM (verify-widget-java).
  assert.equal(javaFloat('DIAL_BADGE_AIR_INNER'),dial.DIAL_BADGE_AIR.inner);
  assert.equal(javaFloat('DIAL_BADGE_AIR_OUTER'),dial.DIAL_BADGE_AIR.outer);
  assert.equal(javaFloat('DIAL_BADGE_MAX_HEIGHT'),dial.DIAL_BADGE_MAX_HEIGHT);
  assert.match(ring,/DIAL_BADGE_RADIUS=\n\s*\(DIAL_INNER_RIM\+DIAL_BADGE_AIR_INNER\+DIAL_KERAHET_TRACK-DIAL_BADGE_AIR_OUTER\)\/2f;/,'badges on the divider\'s free stretch');
  assert.match(ring,new RegExp('DIAL_ICON_RADIUS='+inner+'f\\+\\.5f\\*'+(outer-inner)+'f,DIAL_ICON_OUTERMOST='+inner+'f\\+\\.75f\\*'+(outer-inner)+'f;'),'icons in the middle of the band');
  assert.equal(dial.DIAL_ICON.radius,inner+.5*(outer-inner));
  assert.equal(dial.DIAL_ICON.outermost,inner+.75*(outer-inner));
  assert.match(ring,/static final float DIAL_ICON=24f,DIAL_ICON_AIR=2f;/);
  assert.match(ring,/float reach=\(float\)Math\.hypot\(bw\/2f-corner,h\/2f-corner\)\+corner;\n\s*double half=Math\.toRadians\(Math\.min\(sector,180f\)\/2f\);\n\s*float clearance=reach\+DIAL_ICON\/2f\+DIAL_ICON_AIR;\n\s*float across=\(float\)\(DIAL_BADGE_RADIUS\*Math\.sin\(half\)\);\n\s*if\(clearance<=across\)return DIAL_ICON_RADIUS;\n\s*float needed=\(float\)\(DIAL_BADGE_RADIUS\*Math\.cos\(half\)\+Math\.sqrt\(clearance\*clearance-across\*across\)\);\n\s*return Math\.min\(DIAL_ICON_OUTERMOST,Math\.max\(DIAL_ICON_RADIUS,needed\)\);/,
    'widget icon radius is core prayerSectorIconRadius');
  assert.match(ring,/float angle=\(from\[i\]\+to\[i\]\)\/2f\+turn,radius=dialIconRadius\(to\[i\]-from\[i\],h\);/);
  assert.match(ring,/float h=dialBadgeHeight\(narrowest\),bw=h\*1\.32f;/,
    'badge size follows core prayerDialBadge');
  // Owner (04.12.2026): the clock and the name touch; the name's taller box
  // keeps the tail of ğ ("Öğle"); the air left over sits as in the app.
  // Owner (04.12.2026): three equal spaces round the clock and the name,
  // both on baselines, a thin halo round both, as in the app.
  assert.equal(javaFloat('BADGE_DIGIT_HEIGHT'),dial.DIAL_BADGE_DIGIT_HEIGHT);
  assert.equal(javaFloat('BADGE_NAME_HEIGHT'),dial.DIAL_BADGE_NAME_HEIGHT);
  assert.equal(javaFloat('BADGE_HALO'),dial.DIAL_BADGE_HALO);
  assert.match(ring,/float space=\(h-timeFont\*BADGE_DIGIT_HEIGHT-nameFont\*BADGE_NAME_HEIGHT\)\/3f;/);
  // Owner (06.12.2026): the name on top, the clock under it.
  assert.match(ring,/float nameBaseline=space\+nameFont\*BADGE_NAME_HEIGHT,timeBaseline=h-space;/);
  assert.match(ring,/text\.setStrokeWidth\(size\*\(outline!=0\?BADGE_OUTLINE:BADGE_HALO\)\);\n\s*text\.setColor\(outline!=0\?outline:badgeHalo\(ink\)\);\n\s*canvas\.drawText\(value,x,baseline,text\);\n\s*text\.setStyle\(Paint\.Style\.FILL\);/,'halo stroke first');
  assert.match(ring,/return luma<128f\?Color\.argb\(209,255,250,238\):Color\.argb\(153,8,26,38\);/,'core prayerDialBadgeHalo');
  assert.doesNotMatch(ring,/gap=h\*\.1f/);
  const hexes=name=>[...ring.match(new RegExp(name+'=\\{([^}]*)\\}'))[1].matchAll(/0xFF([0-9A-F]{6})/g)].map(m=>'#'+m[1]);
  // Filled cells take the same inks as the dial icons: the app's own are
  // BADGE_INK (WidgetPalette.DEFAULT), a chosen palette brings core's.
  assert.deepEqual(hexes('BADGE_INK'),hexes('COLORS').map(dial.prayerBadgeInk),'dial icons and filled cells share the badge inks');
  assert.doesNotMatch(scheduler,/PRAYER_FILL_INK/,'one ink table, not two');
  assert.match(scheduler,/int onInk=tints\.inks\[i\];/);
  const colorsCore=await import('../packages/core/src/prayerColors.ts');
  const prayerKeys=['imsak','gunes','ogle','ikindi','aksam','yatsi'];
  assert.deepEqual(hexes('COLORS'),prayerKeys.map(key=>colorsCore.DEFAULT_PRAYER_PALETTE[key]),
    'the ring’s own colours are core DEFAULT_PRAYER_PALETTE (Okyanus)');
  assert.deepEqual(hexes('BADGE_TEXT_INK'),hexes('COLORS').map((hex,i)=>colorsCore.prayerDialBadgeInkFor(prayerKeys[i],hex)),
    'badge text is core prayerDialBadgeInkFor: dark wherever it reads');
  assert.match(ring,/fill\.setStrokeWidth\(\(border!=0\?BADGE_BORDER_CHOSEN:BADGE_BORDER\)\*u\);\n\s*fill\.setColor\(border!=0\?border:0x8F081A26\);/,
    'one dark outline on every badge, unless the person chose a border');
  assert.doesNotMatch(ring,/i==next\?0xFFFFFFFF/,'no white frame on the next prayer');
  assert.match(ring,/context\.getDrawable\(ICONS\[i\]\)/,'dial icons are the widget prayer icons');
}
// Home-dial look: prayer colours, gold rim + hour ticks, "now" pointer at 12.
const geo=name=>Number(ring.match(new RegExp('static final float '+name+'=([.0-9]+)f'))[1]);
const [R,B,M]=[geo('RADIUS'),geo('BAND'),geo('MARKER')];
assert.ok(R+B/2+.010+.024<.5,'hour ticks leave the bitmap');
assert.ok(R+B/2+.006+M<.5,'now pointer leaves the bitmap');
assert.ok(R-B/2-.010>=.36,'centre text needs the gold inner rim at ≥ .36 of the side');
// Owner (06.12.2026): Okyanus is the app's own palette.
assert.match(ring,/0xFF1F2F5C,0xFF9CC9EE,0xFF22B4E8,0xFF1FA7A8,0xFF3D6FD6,0xFF2F4E96/);
// One palette everywhere (owner, 26.11.2026): the app's PRAYER_COLORS, the
// ring bitmap and the highlighted widget cells are the same six colours.
{
  const wheelSrc=read('apps/mobile/src/features/prayer/PrayerWheel.tsx');
  const app=['imsak','gunes','ogle','ikindi','aksam','yatsi'].map(key=>
    wheelSrc.match(new RegExp('\\n  '+key+":'(#[0-9A-F]{6})'"))?.[1]);
  assert.ok(app.every(Boolean),'PRAYER_COLORS not found');
  const bitmap=[...ring.match(/COLORS=\{([^}]*)\}/)[1].matchAll(/0xFF([0-9A-F]{6})/g)].map(m=>'#'+m[1]);
  assert.deepEqual(bitmap,app,'ring widget colours follow the app');
  ['imsak','gunes','ogle','ikindi','aksam','yatsi'].forEach((key,i)=>{
    const cell=read(p+'widget_cell_on_'+key+'.xml');
    assert.equal((cell.match(new RegExp(app[i],'gi'))??[]).length,2,'widget_cell_on_'+key+' follows the app');
  });
  assert.doesNotMatch(app.join(),/#10B981|#7162BB/,'no green or violet prayer colour');
}
// Turns with the clock: current time at the top, re-rendered every 5 minutes
// by a NON-wakeup alarm (no battery cost while the phone sleeps).
assert.match(ring,/return -90f\+\(minute-now\)\*\.25f;/);
assert.match(ring,/"\|"\+minuteNow\+"\|"/,'cache must not serve a stale turn');
assert.match(scheduler,/manager\.set\(AlarmManager\.RTC,\(now\/RING_TICK_MS\+1\)\*RING_TICK_MS,tick\)/);
assert.doesNotMatch(scheduler,/RTC_WAKEUP,[^;]*RING_TICK/);
assert.match(scheduler,/scheduleRingTick\(app,ringHosts>0,now\)/);
assert.match(scheduler,/date\+"\|"\+next\+"\|"\+day\+turn,city/);
assert.match(read(p+'WidgetBoundaryReceiver.java'),/action\.equals\(WidgetBoundaryScheduler\.RING_TICK\)/);
// Drawn near display size (2×2 ≈ 150dp, 4×4 ≈ 240dp at 3×): no 2-3× upscaling blur.
assert.match(ring,/SMALL=448,LARGE=720/);
// Ring + outer rim (r+.043) and active halo must stay inside the bitmap.

// Widget Design 8.0 — adaptive space: content scales with the launcher cell.
// Countdowns in outlined boxes and chips are fitted by the scheduler (an even
// stack, Widget Design 13); the ring centres' and the focus card's autosize.
const FITTED_COUNTDOWNS=new Set(['widget_compact_countdown','widget_next_countdown','widget_day_countdown',
  'widget_strip_countdown','widget_ring_mini_countdown','widget_slim_countdown','widget_row_countdown',
  'widget_col_countdown','widget_wide_countdown']);
for(const kind of variants){
  for(const suffix of ['','_light']){
    const xml=read(p+kind+suffix+'.xml');
    // Every countdown autosizes into a definite box: a wrap_content
    // Chronometer was what ellipsized "7:58:…" in the 1×2 widget.
    const hero=element(xml,clocks[kind]);
    assert.match(hero,/android:layout_width="(match_parent|0dp)"/,kind+suffix+' countdown needs a definite width');
    if(FITTED_COUNTDOWNS.has(clocks[kind])){
      // In an evenly spaced box (Widget Design 13) the scheduler fits the
      // countdown to the box and to the text it shows until its next repaint.
      assert.doesNotMatch(hero,/autoSizeTextType/,kind+suffix+' countdown takes the fitted size');
      assert.match(hero,/android:layout_height="wrap_content"/,kind+suffix+' countdown is a line of its stack');
      continue;
    }
    assert.match(hero,/android:autoSizeTextType="uniform"/,kind+suffix+' countdown must autosize');
    assert.match(hero,/android:layout_height="(match_parent|0dp)"/,kind+suffix+' countdown needs a definite height');
    const max=Number(hero.match(/autoSizeMaxTextSize="(\d+)sp"/)[1]);
    assert.ok(max>font(xml,clocks[kind]),kind+suffix+' countdown must be able to grow');
    // Countdown-first must hold at EVERY size, not only at default sp.
    const secondMax=Number(element(xml,secondary[kind])
      .match(/autoSizeMaxTextSize="(\d+)sp"/)?.[1]??font(xml,secondary[kind]));
    assert.ok(max>secondMax,kind+suffix+' secondary text may outgrow the countdown ('+
      secondMax+' vs '+max+')');
    // Every autosized view has a definite box and a single line.
    for(const tag of xml.match(/<(TextView|Chronometer)\b[^<>]*autoSizeTextType[^<>]*>/g)??[]){
      assert.doesNotMatch(tag,/android:layout_(width|height)="wrap_content"/,
        'autosize needs fixed/weighted bounds: '+kind+suffix);
      assert.match(tag,/android:maxLines="1"/);
      assert.doesNotMatch(tag,/android:ellipsize=/,'autosized text must shrink, not ellipsize');
    }
  }
}
// 1×2: "KALAN SÜRE" and HH:MM:SS shrink to the narrow column instead of "…".
const slimXml=read(p+'widget_slim_prayer.xml');
assert.match(slimXml,/android:text="KALAN SÜRE"[^>]*autoSizeTextType="uniform"/);
// Ring centre text sits in a box proportional to the ring (weighted spacers),
// so it scales with the ring instead of floating at a fixed sp size.
// The 1×1 Mini Çember (Notlar-2 §12, 08.12.2026) centres its text in the ring too.
for(const name of ['widget_ring_mini','widget_ring_square','widget_ring_premium','widget_ring_tile']){
  const xml=read(p+name+'.xml');
  // The weighted stage centres an exact-square frame (Android 12+ sizes), so
  // the centre text box is the ring itself on tall ColorOS cells.
  const short=name.replace('widget_ring_','');
  assert.match(element(xml,'widget_ring_'+short+'_stage'),/android:layout_weight="1"/);
  assert.ok(xml.includes('<FrameLayout android:id="@+id/widget_ring_'+short+'_frame"'),name+' frame');
  assert.ok(scheduler.includes('squareRingFrame(card,R.id.widget_ring_'+short+'_frame'),name+' sizing');
  // Weights are fractions of the frame, or units of the 360-unit dial (premium).
  assert.ok((xml.match(/android:layout_weight="\d*\.?\d+" android:text=""\/>/g)??[]).length>=4,
    name+' needs proportional horizontal and vertical spacers around the centre text');
}
assert.match(ring,/sector\(canvas,pen,ring,0,boundaries\[0\],palette\.colors\[5\]/);
assert.doesNotMatch(ring,/fetch\(|HttpURLConnection|WebView/);
// Widget Design 9.0 — owner-approved: large mark, outlined 1×1, kerahet outline,
// resizable six-prayer row and column.
for(const suffix of ['','_light']){
  const compact=read(p+'widget_compact_prayer'+suffix+'.xml');
  const mark=element(compact,'widget_compact_next_row');
  assert.match(mark,/android:background="@drawable\/widget_box_(dark|light)"/);
  assert.match(element(compact,'widget_compact_remaining_row'),
    /android:background="@drawable\/widget_box_(dark|light)"/);
  assert.match(compact,/<ImageView[^>]*android:layout_weight="0\.32"[^>]*widget_brand_mark_/,
    '1×1 brand mark keeps about a third of the cell; the countdown box gets the most');
  // Glyphs must clear the 11dp rounded outline of the boxes.
  assert.match(element(compact,'widget_compact_remaining_row'),/android:paddingStart="8dp" android:paddingEnd="8dp"/);
  // Owner feedback: "Kalan" a little lower and blue like the countdown;
  // kerahet never adds text to the 1×1 (outline only).
  const label=element(compact,'widget_compact_remaining_label');
  const blue=suffix?'#0C76B4':'#3CC8F5';
  assert.ok(label.includes('android:textColor="'+blue+'"'),'1×1 "Kalan" is blue');
  assert.ok(element(compact,'widget_compact_countdown').includes('android:textColor="'+blue+'"'));
  // The optical centring is measured now (WidgetEvenStack): symmetric insets.
  assert.match(element(compact,'widget_compact_remaining_row'),
    /android:paddingTop="2dp" android:paddingBottom="2dp"/,'1×1 "Kalan" box insets');
  assert.doesNotMatch(compact,/android:text="[^"]*(?:[Kk]erahet|KERAHET)/);
  for(const name of ['widget_prayer_row','widget_prayer_column']){
    const xml=read(p+name+suffix+'.xml');
    const short=name==='widget_prayer_row'?'row':'col';
    // The row shows its countdown box at every width (owner, 29.11.2026);
    // the column's box and dates wait for their size bucket.
    const hidden=short==='row'?['kerahet']:['dates','remaining'];
    for(const id of ['logo','remaining',...hidden])element(xml,'widget_'+short+'_'+id);
    for(const id of hidden)
      assert.match(element(xml,'widget_'+short+'_'+id),/android:visibility="gone"/);
    for(let i=0;i<6;i++)element(xml,'widget_'+short+'_icon_'+i);
  }
}
assert.match(read(p+'widget_prayer_row_info.xml'),/targetCellWidth="4"[^>]*targetCellHeight="1"/);
assert.match(read(p+'widget_prayer_row_info.xml'),/resizeMode="horizontal"/);
assert.match(read(p+'widget_prayer_column_info.xml'),/targetCellWidth="1"[^>]*targetCellHeight="4"/);
assert.match(read(p+'widget_prayer_column_info.xml'),/resizeMode="vertical"/);
// Kerahet: ONLY the 1×1 "Kalan" outline changes; it follows the app's rule.
{
  const start=scheduler.indexOf('int[] compact=widgetIds[2];');
  const block=scheduler.slice(start,scheduler.indexOf('int[] focus=widgetIds[3];',start));
  assert.ok(start>0&&block.length>0);
  const literals=block.replace(/\/\/[^\n]*/g,'').match(/"(?:[^"\\\n]|\\.)*"/g)??[];
  assert.ok(literals.length>0&&!literals.some(text=>/kerahet/i.test(text)),
    'the 1×1 never writes kerahet text');
  assert.doesNotMatch(block,/setTextViewText\(R\.id\.widget_compact_remaining_label/,'the "Kalan" label never changes at runtime');
}
assert.match(scheduler,/setInt\(R\.id\.widget_compact_remaining_row,"setBackgroundResource",kerahat/);
assert.match(scheduler,/boolean kerahat=ready&&props\.optBoolean\("kerahat",false\)/);
assert.match(scheduler,/next\+"\|"\+kerahat/,'1×1 repaints when kerahet starts or ends');
// Responsive: Android 12+ gets one card per launcher-reported size (text
// fitted to that size), the bucket map when no size is reported, and the
// options size below Android 12.
assert.match(scheduler,/for\(SizeF size:reported\)views\.put\(size,rowCard\(context,look,data,size\)\)/);
assert.match(scheduler,/for\(SizeF size:reported\)views\.put\(size,columnCard\(context,look,data,\s*bucketFor\(\(int\)size\.getHeight\(\),COLUMN_HEIGHTS\),size\)\)/);
assert.match(scheduler,/views\.put\(new SizeF\(ROW_WIDTHS\[bucket\],40f\),rowCard\(/);
assert.match(scheduler,/views\.put\(new SizeF\(40f,COLUMN_HEIGHTS\[bucket\]\),columnCard\(/);
assert.match(scheduler,/new RemoteViews\(views\)/);
assert.match(scheduler,/OPTION_APPWIDGET_MIN_WIDTH/);
assert.match(scheduler,/OPTION_APPWIDGET_MAX_HEIGHT/);
// The row/column highlight the CURRENT period, like the home screen.
assert.match(scheduler,/current=!ready\?-1:!nextInCurrentDay\?5:nextIndex<0\?-1:\(nextIndex\+5\)%6/);
// Widget Design 10.0 — owner: "all fonts the same", "text inside the boxes
// exactly centred".
// ONE typeface: every widget text follows the system font (OPPO Sans on
// ColorOS). sans-serif-condensed/-medium countdowns fell back to Roboto there,
// so one widget drew in two typefaces. Bold still marks numbers and names.
// Boxes = outlined/filled chips, boxes and cells, plus the strip and premium
// hour cells (highlighted at runtime). The daily rows are table rows (name
// left, clock right), not boxes.
/** An even stack's spacer: an empty weighted line (Widget Design 13). */
const isStackSpacer=node=>node.tag==='TextView'&&attr(node,'text')===''&&attr(node,'layout_height')==='0dp'&&
  attr(node,'layout_weight')==='1'&&!attr(node,'textSize');
const isBox=node=>/@drawable\/widget_(chip|box|cell)_(dark|light)"/.test(node.attrs)||
  /android:id="@\+id\/widget_(strip|ring_premium)_cell_\d"/.test(node.attrs);
const centresX=gravity=>gravity==='center'||(gravity??'').split('|').includes('center_horizontal');
let boxes=0;
for(const kind of variants){
  for(const suffix of ['','_light']){
    const file=kind+suffix,xml=read(p+file+'.xml');
    assert.doesNotMatch(xml,/android:(fontFamily|typeface|textFontWeight|textAppearance)=/,
      'widget text must use the system font: '+file);
    for(const box of walk(tree(xml))){
      if(!isBox(box))continue;
      boxes++;
      assert.equal(pad(box,'Start'),pad(box,'End'),'box insets must be symmetric (start/end): '+file);
      assert.equal(pad(box,'Top'),pad(box,'Bottom'),'box insets must be symmetric (top/bottom): '+file);
      // Owner (29.11.2026): the column's prayer boxes start icon and clock
      // on one line (checked in Widget Design 11 below), not centred.
      if(/^@\+id\/widget_col_cell_\d$/.test(attr(box,'id')??''))continue;
      for(const text of walk(box)){
        if(!/^(TextView|Chronometer)$/.test(text.tag))continue;
        if(isStackSpacer(text))continue;
        const label=file+' '+(attr(text,'id')??attr(text,'text'));
        const row=text.parent,siblings=row.children;
        if(attr(row,'orientation')==='horizontal'&&siblings.length>1){
          // Side by side only as a content-sized group that a full-width row
          // centres. A weighted neighbour centres the value in the LEFTOVER
          // space ("KALAN" + countdown sat right of centre).
          assert.ok(attr(row,'layout_width')==='match_parent'&&centresX(attr(row,'gravity')),
            'side-by-side texts must form a centred group: '+label);
          for(const member of siblings)
            assert.ok(attr(member,'layout_weight')===undefined&&
              /^(wrap_content|\d+dp)$/.test(attr(member,'layout_width')),
              'a label and a value share a box stacked, or as a content-sized centred group: '+label);
          continue;
        }
        assert.equal(attr(text,'layout_width'),'match_parent','box text must span its box: '+label);
        // Exactly centred, or a label/clock pair hugging their shared edge
        // (label bottom → clock top), which centres the pair as one group.
        const gravity=attr(text,'gravity'),at=siblings.indexOf(text);
        const hug=gravity==='center_horizontal|bottom'&&
            attr(siblings[at+1]??text,'gravity')==='center_horizontal|top'||
          gravity==='center_horizontal|top'&&
            attr(siblings[at-1]??text,'gravity')==='center_horizontal|bottom';
        assert.ok(gravity==='center'||hug,'box text must be centred: '+label+' ('+gravity+')');
      }
    }
  }
}
// 33 boxes per theme: 1×1 2, 2×2 chip 1, daily footer 1, strip 6+1, mini
// chip 1, premium 6 (outlined prayer cells, no tray), slim chip 1, row 6+1,
// column 6+1.
assert.ok(boxes>=66,'box audit lost coverage ('+boxes+' boxes)');
// Ring frames: the scheduler sizes each square from the chrome around the
// stage, so these constants must follow the layouts (a taller chip with a
// stale constant pushes the ring stroke under the chip).
for(const [name,key] of [['widget_ring_mini','MINI'],['widget_ring_square','SQUARE'],
    ['widget_ring_premium','PREMIUM'],['widget_ring_tile','TILE']]){
  const root=tree(read(p+name+'.xml'));
  const x=pad(root,'Start')+pad(root,'End');
  let y=pad(root,'Top')+pad(root,'Bottom');
  for(const child of root.children)
    y+=dp(child,'layout_marginTop')+dp(child,'layout_height')+dp(child,'layout_marginBottom');
  const java=scheduler.match(new RegExp(key+'_CHROME_X=([\\d.]+)f,'+key+'_CHROME_Y=([\\d.]+)f'));
  assert.ok(java,'Missing '+key+'_CHROME constants');
  assert.equal(Number(java[1]),x,key+'_CHROME_X must equal the layout chrome');
  assert.equal(Number(java[2]),y,key+'_CHROME_Y must equal the layout chrome');
}
// Widget Design 10.1 — owner: "Kalan" and its countdown blue in EVERY
// widget (logo cyan on navy, the light mark's deep azure on ivory), the
// label bold so the small blue text reads at a glance. Nothing repaints
// them at runtime, so the layouts are the whole truth.
let blueCountdowns=0,blueLabels=0;
for(const kind of variants){
  for(const suffix of ['','_light']){
    const file=kind+suffix,xml=read(p+file+'.xml');
    const blue=suffix?'#0C76B4':'#3CC8F5';
    for(const node of walk(tree(xml))){
      const id=attr(node,'id')?.replace('@+id/','')??'';
      // The dial's kerahet line (owner, 04.12.2026) is orange or amber like
      // the app's, its colour set per state: checked with the dial centre.
      if(/kerahet/.test(id))continue;
      if(node.tag==='Chronometer'){
        assert.equal(attr(node,'textColor'),blue,'countdown must be blue: '+file+' '+id);
        assert.doesNotMatch(scheduler,new RegExp('ink\\(card,look,R\\.id\\.'+id+'\\b'),
          'countdown colour is never repainted: '+id);
        blueCountdowns++;
        continue;
      }
      const label=/kalan/i.test(attr(node,'text')??'')||
        ['widget_strip_next','widget_day_footer','widget_row_next','widget_col_next'].includes(id);
      if(!label||node.tag!=='TextView')continue;
      assert.equal(attr(node,'textColor'),blue,'"Kalan" label must be blue: '+file+' '+(id||attr(node,'text')));
      assert.equal(attr(node,'textStyle'),'bold','"Kalan" label must be bold: '+file+' '+(id||attr(node,'text')));
      blueLabels++;
    }
  }
}
assert.equal(blueCountdowns,variants.length*2,'one countdown per widget and theme');
assert.ok(blueLabels>=variants.length*2,'every widget names its countdown');
// Widget Design 11.0 — owner (26.11.2026): "the calendar parts more elegant
// and professional; all fonts the same size". Per-view autosize gave every
// TextView its own size ("Öğle" larger than "İkindi", "1448" larger than
// "17 Cemaziyelahir"). Sibling groups now take ONE size that the scheduler
// fits to the real launcher size (WidgetTypeScale): the widest member is
// measured in the system face and decides for all. The date blocks are
// calendar leaves under a gold rule: gold Hijri, white Gregorian, muted weekday.
const scale=read(p+'WidgetTypeScale.java');
assert.ok(plugin.includes("'WidgetTypeScale.java'"),'CNG missing WidgetTypeScale.java');
// Every Java source of the widgets reaches the APK: copied as a support file
// or as a provider. A source left out (WidgetPalette.java, 04.12.2026) only
// fails in Gradle's javac, minutes into a release build.
{
  const providers=[...plugin.matchAll(/name:'(\w+)'/g)].map(m=>m[1]+'.java');
  const files=[...plugin.match(/const FILES=\[([\s\S]*?)\];/)[1].matchAll(/'([\w.]+\.java)'/g)].map(m=>m[1]);
  for(const source of readdirSync(resolve(import.meta.dirname,'..',p)).filter(f=>f.endsWith('.java')))
    assert.ok(files.includes(source)||providers.includes(source),'CNG never copies '+source+' into the APK');
}
const k=name=>{
  const m=scale.match(new RegExp('\\b'+name+'=(-?[\\d.]+)f?[,;]'));
  assert.ok(m,'Missing WidgetTypeScale.'+name);
  return Number(m[1]);
};
const byId=(root,id)=>{
  const node=[...walk(root)].find(x=>attr(x,'id')==='@+id/'+id);
  assert.ok(node,'Missing '+id);
  return node;
};
const weight=node=>Number(attr(node,'layout_weight')??0);
const near=(a,b,label)=>assert.ok(Math.abs(a-b)<1e-6,label+': layout '+a+' ≠ WidgetTypeScale '+b);
const ruleDp=node=>dp(node,'layout_height')+dp(node,'layout_marginTop')+dp(node,'layout_marginBottom');
/** Siblings render alike: the same attributes apart from id, text and (where
 * the design colours them apart) the ink. */
const alike=(nodes,label,ignore=[])=>{
  const norm=n=>n.attrs.replace(new RegExp('android:('+['id','text',...ignore].join('|')+')="[^"]*"','g'),'')
    .replace(/\s+/g,' ').trim();
  assert.equal(new Set(nodes.map(norm)).size,1,label+': siblings differ');
};
const LIGHT={'#F4D392':'#91652D','#F1F7F8':'#163045','#AFC5D4':'#607481'};
let fittedViews=0;
for(const suffix of ['','_light']){
  const ink=hex=>suffix?LIGHT[hex]:hex;
  const leaf=(nodes,inks,label)=>nodes.forEach((n,i)=>{
    assert.equal(attr(n,'textColor'),ink(inks[i]),label+' ink '+i);
    assert.equal(attr(n,'textStyle'),'bold',label+' must be bold');
    assert.equal(attr(n,'autoSizeTextType'),undefined,label+' takes the fitted size');
    assert.equal(attr(n,'maxLines'),'1');
    fittedViews++;
  });
  // Row, 3×1 to 6×1 (owner's sketch, 29.11.2026): a header over the six
  // prayers. Header: district (grey) and both dates (gold) over a fading
  // gold rule; the mark with orange "Kerahet" under it; the "… Kalan" box.
  const row=tree(read(p+'widget_prayer_row'+suffix+'.xml'));
  const [rowTop,main]=row.children;
  assert.equal(attr(rowTop,'id'),'@+id/widget_row_header');
  assert.equal(attr(main,'id'),'@+id/widget_row_main');
  assert.equal(attr(main,'orientation'),'horizontal');
  assert.deepEqual(rowTop.children.map(n=>attr(n,'id')),
    ['@+id/widget_row_info','@+id/widget_row_brand','@+id/widget_row_remaining'],'row header: info, mark, box');
  const info=byId(row,'widget_row_info');
  assert.deepEqual(info.children.map(n=>attr(n,'id')),['@+id/widget_row_city','@+id/widget_row_hijri',
    '@+id/widget_row_date','@+id/widget_row_rule'],'row info: district, dates, rule');
  assert.equal(attr(info,'gravity'),'start|center_vertical','row info: one block, centred vertically');
  const rule=byId(row,'widget_row_rule');
  assert.equal(attr(rule,'background'),'@drawable/widget_rule_'+(suffix?'light':'dark'),
    'a gold rule that fades at both ends closes the dates');
  const lines=[byId(row,'widget_row_hijri'),byId(row,'widget_row_date')];
  // Owner (29.11.2026): every date in the widgets' gold; the district grey.
  leaf(lines,['#F4D392','#F4D392'],'row date');
  alike(lines,'row dates',['textColor']);
  const district=byId(row,'widget_row_city');
  assert.equal(attr(district,'textColor'),ink('#AFC5D4'),'row district is grey');
  assert.equal(attr(district,'autoSizeTextType'),undefined,'row district takes the fitted size');
  fittedViews++;
  const brand=byId(row,'widget_row_brand'),kerahetMark=byId(row,'widget_row_kerahet');
  assert.equal(kerahetMark.parent,brand,'"Kerahet" sits under the mark');
  assert.equal(attr(kerahetMark,'text'),'Kerahet');
  assert.equal(attr(kerahetMark,'textColor'),suffix?'#A64B0B':'#F2A54A','"Kerahet" is orange');
  // The box spaces its two blocks evenly: spacer, title, spacer, countdown, spacer.
  const box=byId(row,'widget_row_remaining');
  const slots=box.children.map(n=>attr(n,'id')??'spacer');
  assert.deepEqual(slots,['spacer','@+id/widget_row_next','spacer','@+id/widget_row_countdown','spacer']);
  const spacers=box.children.filter(n=>!attr(n,'id')).map(weight);
  assert.ok(spacers.every(v=>v===spacers[0]),'row box: equal gaps above, between and below');
  for(const theme of ['dark','light']){
    const drawable=read(p+'widget_rule_'+theme+'.xml');
    const gold=theme==='dark'?'F4D392':'91652D';
    assert.match(drawable,new RegExp('startColor="#00'+gold+'"[\\s\\S]*centerColor="#D9'+gold+'"[\\s\\S]*endColor="#00'+gold+'"'),
      'rule fades out at both ends: '+theme);
    assert.ok(plugin.includes("'widget_rule_"+theme+".xml'"),'CNG missing widget_rule_'+theme+'.xml');
  }
  const names=[0,1,2,3,4,5].map(i=>byId(row,'widget_row_label_'+i));
  names.forEach(n=>{assert.equal(attr(n,'autoSizeTextType'),undefined,'row names take the fitted size');fittedViews++;});
  alike(names,'row names');
  // Column (owner's sketch, 29.11.2026): mark, fading rule, district (grey);
  // from 1×4 the dates in gold: 18 / Cemaziyelahir / 1448, rule, 27 / Kasım /
  // 2026, rule, Cuma; six boxes; a countdown box as tall as a box.
  const col=tree(read(p+'widget_prayer_column'+suffix+'.xml'));
  const [cmark,crule,ccity,cdates]=col.children;
  assert.equal(attr(cmark,'id'),'@+id/widget_col_logo');
  assert.equal(attr(crule,'background'),'@drawable/widget_rule_'+(suffix?'light':'dark'));
  assert.equal(attr(ccity,'id'),'@+id/widget_col_city');
  assert.equal(attr(ccity,'textColor'),suffix?'#607481':'#AFC5D4','district in grey');
  assert.equal(attr(cdates,'id'),'@+id/widget_col_dates');
  const dateRows=cdates.children.filter(n=>attr(n,'id'));
  assert.deepEqual(dateRows.map(n=>attr(n,'id')),['widget_col_hijri_day','widget_col_hijri_month',
    'widget_col_hijri_year','widget_col_day','widget_col_month','widget_col_year','widget_col_weekday']
    .map(id=>'@+id/'+id));
  leaf(dateRows,Array(7).fill('#F4D392'),'column date');
  alike(dateRows,'column dates');
  assert.equal(cdates.children.filter(n=>attr(n,'background')==='@drawable/widget_rule_'+(suffix?'light':'dark')).length,2,
    'two fading rules part Hijri, Gregorian and weekday');
  // Boxes (owner, 02.12.2026): the icon and name centred as one group over
  // the centred clock, never pushed to a side; three equal spacers make the
  // room above, between and below equal.
  for(let i=0;i<6;i++){
    const box=byId(col,'widget_col_cell_'+i);
    const spacers=box.children.filter(n=>!attr(n,'id')&&n.tag==='TextView');
    assert.equal(spacers.length,3,'three equal spacers in box '+i);
    spacers.forEach(n=>assert.equal(weight(n),1));
    const nameRow=box.children.find(n=>n.tag==='LinearLayout');
    assert.equal(attr(nameRow,'gravity'),'center','icon and name centred as one group');
    assert.equal(attr(nameRow,'layout_width'),'match_parent');
    const clock=byId(col,'widget_col_time_'+i),name=byId(col,'widget_col_label_'+i);
    assert.equal(attr(clock,'gravity'),'center','the clock centred under the name');
    assert.equal(attr(clock,'layout_width'),'match_parent');
    for(const t of [clock,name]){
      assert.equal(attr(t,'layout_height'),'wrap_content');
      assert.equal(attr(t,'autoSizeTextType'),undefined,'fitted by the scheduler');
      fittedViews++;
    }
  }
  const cbox=byId(col,'widget_col_remaining');
  const boxTexts=['widget_col_next','widget_col_kalan','widget_col_kerahet'].map(id=>byId(col,id));
  boxTexts.forEach(n=>{assert.equal(attr(n,'autoSizeTextType'),undefined);fittedViews++;});
  assert.equal(attr(boxTexts[0],'textColor'),suffix?'#0C76B4':'#3CC8F5');
  assert.equal(attr(boxTexts[2],'textColor'),suffix?'#A64B0B':'#F2A54A','"Kerahet" in orange');
  assert.equal(attr(boxTexts[2],'visibility'),'gone');
  assert.ok(weight(cbox)<=1.2,'the countdown box is about as tall as a prayer box');
  // Strip and premium footers: six names, one fitted size.
  const strip=tree(read(p+'widget_prayer_strip'+suffix+'.xml'));
  const stripNames=[0,1,2,3,4,5].map(i=>byId(strip,'widget_strip_label_'+i));
  const ring=tree(read(p+'widget_ring_premium'+suffix+'.xml'));
  const ringNames=[0,1,2,3,4,5].map(i=>byId(ring,'widget_ring_premium_label_'+i));
  for(const [group,label] of [[stripNames,'strip names'],[ringNames,'premium names']]){
    group.forEach(n=>{assert.equal(attr(n,'autoSizeTextType'),undefined,label+' take the fitted size');fittedViews++;});
    alike(group,label);
  }
  if(suffix)continue;
  // The scheduler's geometry is the dark layouts' geometry.
  const cell=byId(row,'widget_row_cell_1'),remaining=byId(row,'widget_row_remaining');
  const rowHeader=byId(row,'widget_row_header'),rowMain=byId(row,'widget_row_main');
  near(pad(row,'Start'),k('ROW_PAD'),'row padding');
  near(weight(rowHeader),k('ROW_HEADER'),'row header weight');
  near(weight(rowMain),1,'row prayers weight');
  near(dp(rowMain,'layout_marginTop'),k('ROW_GAP'),'row header gap');
  near(weight(byId(row,'widget_row_info')),k('ROW_INFO'),'row info weight');
  near(dp(byId(row,'widget_row_info'),'layout_marginStart'),k('ROW_INFO_START'),'row info inset');
  near(weight(byId(row,'widget_row_brand')),k('ROW_LOGO'),'row mark weight');
  near(dp(byId(row,'widget_row_brand'),'layout_marginStart'),k('ROW_GAP'),'row mark gap');
  near(weight(remaining),k('ROW_REMAINING'),'row remaining weight');
  near(dp(remaining,'layout_marginStart'),k('ROW_GAP'),'row remaining gap');
  near(pad(remaining,'Start'),k('ROW_BOX_PAD_X'),'row box inset');
  near(pad(remaining,'Top'),k('ROW_BOX_PAD_Y'),'row box inset (top)');
  near(dp(byId(row,'widget_row_hijri'),'layout_marginTop'),k('ROW_LINE_GAP'),'row date line gap');
  near(dp(byId(row,'widget_row_rule'),'layout_marginTop')+dp(byId(row,'widget_row_rule'),'layout_height'),
    k('ROW_RULE'),'row rule');
  assert.equal(attr(byId(row,'widget_row_cell_0'),'layout_marginStart'),undefined,'the first cell starts the row');
  near(dp(cell,'layout_marginStart'),k('ROW_GAP'),'row cell gap');
  near(pad(cell,'Start'),k('ROW_CELL_PAD'),'row cell padding');
  near(pad(cell,'Top'),k('ROW_CELL_PAD'),'row cell padding (top)');
  near(k('ROW_ICON_SHARE')+k('ROW_LABEL_SHARE')+k('ROW_TIME_SHARE'),1,'row cell shares');
  near(dp(byId(row,'widget_row_icon_0'),'layout_height'),14,'row icon below Android 12');
  const ccell=byId(col,'widget_col_cell_0'),cremaining=byId(col,'widget_col_remaining');
  near(pad(col,'Start'),k('COL_PAD'),'column padding');
  near(weight(cmark),k('COL_LOGO'),'column logo weight');
  near(ruleDp(crule),k('COL_RULE'),'column rule');
  near(weight(ccity),k('COL_CITY'),'column district weight');
  near(weight(cdates),k('COL_DATES'),'column dates weight');
  near(dateRows.length,k('COL_DATE_LINES'),'column date lines');
  cdates.children.filter(n=>!attr(n,'id')).forEach(n=>near(ruleDp(n),k('COL_RULE'),'column date rule'));
  near(weight(ccell),1,'column box weight');
  near(weight(cremaining),k('COL_REMAINING'),'column countdown box weight');
  near(dp(ccell,'layout_marginTop'),k('COL_GAP'),'column box gap');
  near(dp(cremaining,'layout_marginTop'),k('COL_GAP'),'column countdown gap');
  near(pad(ccell,'Start'),k('COL_CELL_PAD'),'column box padding');
  near(dp(byId(col,'widget_col_label_0'),'layout_marginStart'),k('COL_ICON_GAP'),'column icon gap');
  near(pad(cremaining,'Start'),k('COL_BOX_PAD'),'column countdown box padding');
  near(3*k('COL_BOX_LINE')+k('COL_BOX_COUNTDOWN'),1,'column countdown box shares');
  const [header,stripRule,cells]=strip.children;
  const stripCell=byId(strip,'widget_strip_cell_0'),stripTime=byId(strip,'widget_strip_time_0');
  const footer=byId(strip,'widget_strip_remaining_row');
  near(pad(strip,'Start'),k('STRIP_PAD'),'strip padding');
  near(dp(header,'layout_height'),k('STRIP_HEADER'),'strip header');
  near(ruleDp(stripRule),k('STRIP_RULE'),'strip rule');
  near(dp(cells,'layout_marginBottom'),k('STRIP_CELLS_BOTTOM'),'strip cells margin');
  near(weight(cells),1,'strip cells weight');
  near(dp(footer,'layout_height'),k('STRIP_FOOTER'),'strip footer');
  near(weight(footer),k('STRIP_FOOTER_WEIGHT'),'strip footer weight');
  near(pad(stripCell,'Start'),k('STRIP_CELL_PAD_X'),'strip cell padding');
  near(pad(stripCell,'Top'),k('STRIP_CELL_PAD_Y'),'strip cell padding (top)');
  assert.equal(attr(stripTime,'layout_height'),'wrap_content','strip clock: a line of its stack');
  assert.match(scale,/NAME_SHARE=0\.8f\/1\.8f,TIME_SHARE=1f\/1\.8f;/);
  near(dp(footer,'layout_height'),k('STRIP_FOOTER'),'strip footer');
  near(pad(footer,'Start'),k('CHIP_PAD_X'),'strip chip inset');
  near(pad(footer,'Top'),k('CHIP_PAD_Y'),'strip chip inset (top)');
  const ringCell=byId(ring,'widget_ring_premium_cell_0'),chip=ringCell.parent;
  const ringClock=byId(ring,'widget_ring_premium_clock_0');
  near(pad(ring,'Start'),k('PREMIUM_PAD'),'premium padding');
  near(dp(chip,'layout_height'),k('PREMIUM_CHIP'),'premium footer chip');
  near(pad(chip,'Start'),k('PREMIUM_CHIP_PAD'),'premium chip padding');
  near(pad(ringCell,'Start'),k('PREMIUM_CELL_PAD_X'),'premium cell padding');
  near(dp(ringCell,'layout_marginStart'),k('PREMIUM_CELL_GAP'),'premium cell gap (start)');
  near(dp(ringCell,'layout_marginEnd'),k('PREMIUM_CELL_GAP'),'premium cell gap (end)');
  near(pad(ringCell,'Top'),k('PREMIUM_CELL_PAD_Y'),'premium cell padding (top)');
  assert.equal(attr(ringClock,'layout_height'),'wrap_content','premium clock: a line of its stack');
}
// The scheduler applies the fitted size to EVERY member of every group.
for(const pattern of [
  /for\(int label:ROW_LABELS\)\s*card\.setTextViewTextSize\(label,TypedValue\.COMPLEX_UNIT_PX,type\.caption\)/,
  /for\(int line:ROW_INFO_LINES\)\s*card\.setTextViewTextSize\(line,TypedValue\.COMPLEX_UNIT_PX,type\.info\)/,
  /card\.setTextViewTextSize\(R\.id\.widget_row_next,TypedValue\.COMPLEX_UNIT_PX,type\.title\)/,
  /card\.setViewVisibility\(R\.id\.widget_row_kerahet,data\.kerahat\?View\.VISIBLE:View\.GONE\)/,
  /if\(dates\)for\(int line:COL_DATE_LINES\)\s*card\.setTextViewTextSize\(line,TypedValue\.COMPLEX_UNIT_PX,type\.date\)/,
  /for\(int label:COL_LABELS\)card\.setTextViewTextSize\(label,TypedValue\.COMPLEX_UNIT_PX,type\.label\)/,
  /for\(int clock:COL_TIMES\)card\.setTextViewTextSize\(clock,TypedValue\.COMPLEX_UNIT_PX,type\.time\)/,
  /for\(int text:COL_BOX_TEXTS\)card\.setTextViewTextSize\(text,TypedValue\.COMPLEX_UNIT_PX,type\.box\)/,
  /card\.setViewVisibility\(R\.id\.widget_col_kerahet,data\.kerahat\?View\.VISIBLE:View\.GONE\)/,
  /R\.drawable\.widget_box_kerahet_light,R\.drawable\.widget_box_kerahet_dark,\s*R\.drawable\.widget_box_kerahet_auto/,
  /dated\+"\|"\+city\+"\|"\+kerahat,city\+"\|"/,
  /float labelSize=WidgetTypeScale\.strip\(context,size,stripNames\(times\)\);\s*for\(int label:labels\)card\.setTextViewTextSize\(label,TypedValue\.COMPLEX_UNIT_PX,labelSize\)/,
  /float labelSize=WidgetTypeScale\.premium\(context,size,names\);\s*for\(int label:DIAL_LABELS\)card\.setTextViewTextSize\(label,TypedValue\.COMPLEX_UNIT_PX,labelSize\)/,
  /ROW_INFO_LINES=\{R\.id\.widget_row_city,R\.id\.widget_row_hijri,\s*R\.id\.widget_row_date\}/,
  /COL_BOX_TEXTS=\{R\.id\.widget_col_next,R\.id\.widget_col_kalan,\s*R\.id\.widget_col_kerahet\}/,
  /WidgetTypeScale\.row\(context,size,data\.labels,data\.clocks,data\.title,\s*place,data\.hijriFull,data\.civilFull,sample\)/,
  /WidgetTypeScale\.column\(context,size,dates,remaining,gap,\s*data\.city,dateLines,data\.labels,data\.clocks,sample,nextName,"Kalan","Kerahet"\)/,
])assert.match(scheduler,pattern);
// One measured size for the whole group: the widest member decides.
assert.match(scale,/widest=Math\.max\(widest,paint\.measureText\(text\)\)/);
assert.match(scale,/return Math\.max\(min,Math\.min\(max,Math\.min\(byWidth,byHeight\)\)\)/);
// Resizing the strip refits its names (the row, column and rings already repaint).
assert.match(read(p+'PrayerStripWidgetProvider.java'),
  /onAppWidgetOptionsChanged[\s\S]*"launcher:update:strip"/,'a resized strip refits its names');
// Calendar-leaf dates: day and month without years.
assert.match(scheduler,/new SimpleDateFormat\("d",turkish\)/);
assert.match(scheduler,/new SimpleDateFormat\("MMMM",turkish\)/);
assert.match(scheduler,/static String\[\] hijriParts\(String hijri\)/);
// Widget Design 11.2 — owner (26.11.2026): dates in every widget with room,
// compact cards with large text. The 4×2 and 4×4 headers carry the Hijri and
// the Gregorian date (one fitted size) between the mark and the district,
// over a fading gold rule; the daily names take one fitted size too; the
// 2×2 shows a short date line; the row's calendar band shows at every width.
let headerDates=0;
for(const suffix of ['','_light']){
  const ink=hex=>suffix?LIGHT[hex]:hex;
  const leaf=(nodes,inks,label)=>nodes.forEach((n,i)=>{
    assert.equal(attr(n,'textColor'),ink(inks[i]),label+' ink '+i);
    assert.equal(attr(n,'textStyle'),'bold',label+' must be bold');
    assert.equal(attr(n,'autoSizeTextType'),undefined,label+' takes the fitted size');
    assert.equal(attr(n,'maxLines'),'1');
    fittedViews++;
  });
  for(const [file,prefix,cityId] of [['widget_prayer_day','widget_day','widget_day_city'],
      ['widget_prayer_focus','widget_focus','widget_focus_city'],
      ['widget_prayer_strip','widget_strip','widget_strip_city']]){
    const root=tree(read(p+file+suffix+'.xml'));
    const block=byId(root,prefix+'_dates'),city=byId(root,cityId),header=block.parent;
    const [mark]=header.children;
    assert.equal(mark.tag,'ImageView',file+': the mark opens the header');
    assert.deepEqual(header.children.map(n=>attr(n,'id')??n.tag),
      ['ImageView','@+id/'+prefix+'_dates','@+id/'+cityId],file+': mark, dates, district');
    near(weight(block),k('HEADER_DATES'),file+' dates weight');
    near(weight(city),k('HEADER_CITY'),file+' district weight');
    near(dp(block,'layout_marginStart'),k('HEADER_GAP_DATES'),file+' dates gap');
    near(dp(city,'layout_marginStart'),k('HEADER_GAP_CITY'),file+' district gap');
    const lines=block.children;
    assert.deepEqual(lines.map(n=>attr(n,'id')),['@+id/'+prefix+'_hijri','@+id/'+prefix+'_civil']);
    leaf(lines,['#F4D392','#F4D392'],file+' header date');
    alike(lines,file+' header dates',['textColor']);
    lines.forEach(n=>assert.equal(weight(n),1,file+': each date line takes half the header'));
    assert.ok(scheduler.includes('dateHeader(card,context,size,dates,R.id.'+prefix+'_dates,'),
      file+' fills and fits its date header');
    headerDates+=2;
    if(file!=='widget_ring_premium'){
      const rule=[...walk(root)].find(n=>attr(n,'background')==='@drawable/widget_rule_'+(suffix?'light':'dark'));
      assert.ok(rule&&attr(rule,'layout_height')==='1dp','fading gold rule under the header: '+file);
    }
    if(!suffix){
      near(pad(root,'Start'),file==='widget_prayer_focus'||file==='widget_ring_premium'?10:8,file+' padding');
      near(dp(mark,'layout_width'),file==='widget_ring_premium'?48:42,file+' mark width');
      near(dp(header,'layout_height'),file==='widget_ring_premium'?42:36,file+' header height');
    }
  }
  // Daily names: one fitted size (regular face); the geometry is the layout's.
  const day=tree(read(p+'widget_prayer_day'+suffix+'.xml'));
  const dayNames=[0,1,2,3,4,5].map(i=>byId(day,'widget_day_label_'+i));
  dayNames.forEach(n=>{assert.equal(attr(n,'autoSizeTextType'),undefined,'daily names take the fitted size');fittedViews++;});
  alike(dayNames,'daily names');
  if(!suffix){
    const label=dayNames[0],dayRow=label.parent,time=byId(day,'widget_day_time_0');
    const [header,rule,body,footer]=day.children;
    near(pad(day,'Start'),k('DAY_PAD'),'daily padding');
    near(dp(header,'layout_height'),k('DAY_HEADER'),'daily header');
    near(ruleDp(rule),k('DAY_RULE'),'daily rule');
    near(weight(body),1,'daily list weight');
    near(dp(footer,'layout_height'),k('DAY_FOOTER'),'daily footer');
    near(weight(footer),k('DAY_FOOTER_WEIGHT'),'daily footer weight');
    near(dp(footer,'layout_marginTop'),k('DAY_FOOTER_GAP'),'daily footer gap');
    const divider=body.children[1];
    near(dp(divider,'layout_width')+dp(divider,'layout_marginStart'),k('DAY_COLUMN_GAP'),'daily column gap');
    near(pad(dayRow,'Start')+pad(dayRow,'End'),k('DAY_ROW_PAD'),'daily row padding');
    near(dp(byId(day,'widget_day_icon_0'),'layout_width'),k('DAY_BULLET'),'daily bullet');
    near(weight(label)/(weight(label)+weight(time)),1/1.9,'daily name share');
    assert.match(scale,/DAY_NAME_SHARE=1f\/1\.9f;/);
  }
  // 2×2: the short date line in gold replaces "SIRADAKİ VAKİT".
  const next=tree(read(p+'widget_next_prayer'+suffix+'.xml'));
  const dateLine=byId(next,'widget_next_label');
  assert.equal(attr(dateLine,'textColor'),ink('#F4D392'));
  assert.equal(attr(dateLine,'textStyle'),'bold');
}
for(const pattern of [
  /float nameSize=WidgetTypeScale\.dayNames\(context,size,stripNames\(times\)\);\s*for\(int label:labels\)card\.setTextViewTextSize\(label,TypedValue\.COMPLEX_UNIT_PX,nameSize\)/,
  /updateSized\(manager,day,size->/,/updateSized\(manager,focus,size->/,
  /String\[\] dates=dateLines\(props,ready\);/,
  /card\.setTextViewText\(R\.id\.widget_next_label,ready&&!dates\[2\]\.isEmpty\(\)/,
  /card\.setTextViewTextSize\(hijri,TypedValue\.COMPLEX_UNIT_PX,px\);\s*card\.setTextViewTextSize\(civil,TypedValue\.COMPLEX_UNIT_PX,px\);/,
])assert.match(scheduler,pattern);
for(const provider of ['PrayerDayWidgetProvider','PrayerFocusWidgetProvider'])
  assert.match(read(p+provider+'.java'),/onAppWidgetOptionsChanged/,provider+' refits on resize');
assert.match(scale,/return fit\(context,flex\*HEADER_DATES\/\(HEADER_DATES\+HEADER_CITY\),height\/2f,8f,14f,true,dates\);/);
assert.equal(headerDates,12,'three date headers in both themes');
// The 4×4 and listed dials' centre is the home dial's (owner, 04.12.2026:
// "widget çemberini de aynı düzene getir"): the app's centerMedallionLayout
// at the widget's 360 units, weightSum 360. Top to bottom: the crown (the
// minaret, the brand mark while a kerahet window lasts), the fixed title and
// countdown (its top on the centre line), then an ornament, the one-line
// "Kerahet vakti" or a label over its own countdown, then the district.
// The dates run along an arc drawn in the dial art (the widgets' alone: the
// home dial shows them in a row above it, owner 05.12.2026).
{
  const layout=await import('../apps/mobile/src/features/prayer/centerMedallionLayout.ts');
  const L=[0,1,2].map(lines=>layout.centerMedallionLayout(360,lines,'arc'));
  const top=(360-L[0].medallion)/2;
  const crownTop=top+L[0].crown.top,crownBase=top+L[0].crown.base,titleTop=top+L[0].title.top;
  const below=top+L[0].countdown.top+L[0].countdown.height;
  const g=[L[0].ornament.top+top-below,L[1].kerahet.top+top-below,L[2].kerahet.top+top-below];
  const groups=[2*g[0]+L[0].ornament.height,2*g[1]+L[1].kerahet.rows[0],
    2*g[2]+L[2].kerahet.rows[0]+L[2].kerahet.rows[1]];
  const close=(a,b,label)=>assert.ok(Math.abs(a-b)<.002,label+': '+a+' ≠ '+b);
  const javaFloat=name=>Number(ring.match(new RegExp('\\b'+name+'=([\\d.]+)f'))[1]);
  // WidgetTypeScale: the same rows, as offsets from the dial's centre.
  close(k('DIAL_TITLE_TOP'),titleTop-180,'title top');close(k('DIAL_TITLE'),L[0].title.height,'title');
  close(k('DIAL_LINE_TOP'),top+L[1].kerahet.top-180,'one line top');close(k('DIAL_LINE'),L[1].kerahet.rows[0],'one line');
  close(k('DIAL_LABEL_TOP'),top+L[2].kerahet.top-180,'label top');
  close(k('DIAL_LABEL'),L[2].kerahet.rows[0],'label');close(k('DIAL_CLOCK'),L[2].kerahet.rows[1],'clock');
  close(k('DIAL_CITY_TOP'),top+L[0].location.top-180,'district');close(k('DIAL_CITY_TOP_TWO'),top+L[2].location.top-180,'district, two lines');
  close(k('DIAL_CITY'),L[0].location.height,'district row');close(k('DIAL_CROWN'),crownBase-crownTop,'crown');
  close(k('DIAL_LOGO_SHARE'),layout.LOGO_HEIGHT_SHARE,'logo share');
  assert.ok(Math.abs(top+L[0].countdown.top-180)<1e-9,'the countdown\'s top on the centre line');
  // The dates' arc in the art: the same radius and font as the app's.
  close(javaFloat('DATE_RADIUS'),L[0].dateArc.radius,'dates radius');close(javaFloat('DATE_FONT'),L[0].dateArc.fontSize,'dates font');
  close(javaFloat('DATE_MIN_FONT'),layout.DATE_ARC.minFontSize*360/366,'dates min font');
  assert.equal(javaFloat('DATE_SWEEP'),layout.DATE_ARC.maxSweep);
  // Centred by hand on the upper half-circle with LEFT alignment: CENTER
  // would make Android add half the path again (05.12.2026, the line's
  // middle at 3 o'clock). verify-widget-java.mjs runs the arithmetic.
  assert.match(ring,/arc\.addArc\(new RectF\(mid-radius,mid-radius,mid\+radius,mid\+radius\),180f,180f\);/,'the upper half-circle');
  assert.match(ring,/canvas\.drawTextOnPath\(dateLine,arc,\n\s*dateArcOffset\(radius,date\.measureText\(dateLine\)\),0f,date\);/,'the dates centred at the top');
  assert.match(ring,/date\.setTextSize\(dateArcFont\(DATE_FONT\*u,DATE_MIN_FONT\*u,radius,perPx\)\);/,'the dates never cut off');
  const datePaint=ring.slice(ring.indexOf('Paint date=new Paint'),ring.indexOf('canvas.drawTextOnPath(dateLine'));
  assert.doesNotMatch(datePaint,/setTextAlign/,'the dates paint keeps LEFT alignment');
  assert.equal(javaFloat('DATE_SAFE_SWEEP'),170);
  assert.match(ring,/date\.setColor\(dark\?0xFFF4D392:0xFF91652D\);/,'the home dial\'s date gold');
  assert.match(scheduler,/return dates\[0\]\.isEmpty\(\)\?dates\[1\]:dates\[1\]\.isEmpty\(\)\?dates\[0\]:dates\[0\]\+" \| "\+dates\[1\];/);
  const DIAL_LIGHT={...LIGHT,'#3CC8F5':'#0C76B4','#F2A54A':'#A64B0B'};
  for(const file of ['widget_ring_premium','widget_ring_premium_wide'])for(const suffix of ['','_light']){
    const ink=hex=>suffix?DIAL_LIGHT[hex]:hex;
    const theme=suffix?'light':'dark',label=file+suffix;
    const root=tree(read(p+file+suffix+'.xml'));
    const column=byId(root,'widget_ring_premium_centre');
    assert.equal(attr(column,'weightSum'),'360',label+': the centre is the 360-unit dial');
    const slots=column.children.map(n=>attr(n,'id')?attr(n,'id').replace('@+id/widget_ring_premium_',''):'gap');
    assert.deepEqual(slots,['gap','minaret','gap','next','gap','countdown','rest_ornament','rest_line','rest_count',
      'place','gap'],label+': centre order');
    const w=n=>weight(n);
    close(w(column.children[0]),crownTop,label+': crown top');
    close(w(byId(root,'widget_ring_premium_minaret')),crownBase-crownTop,label+': crown');
    close(w(column.children[2]),titleTop-crownBase,label+': crown to title');
    close(w(byId(root,'widget_ring_premium_next')),L[0].title.height,label+': title');
    close(w(column.children[4]),top+L[0].countdown.top-titleTop-L[0].title.height,label+': title to countdown');
    close(w(byId(root,'widget_ring_premium_countdown')),L[0].countdown.height,label+': countdown');
    ['rest_ornament','rest_line','rest_count'].forEach((id,i)=>{
      const group=byId(root,'widget_ring_premium_'+id);
      close(w(group),groups[i],label+': '+id);
      close(Number(attr(group,'weightSum')),groups[i],label+': '+id+' sums its rows');
      assert.equal(attr(group,'visibility'),i?'gone':undefined,label+': '+id+' shown only in its state');
      close(w(group.children[0]),g[i],label+': '+id+' gap');close(w(group.children.at(-1)),g[i],label+': '+id+' gap');
    });
    close(w(byId(root,'widget_ring_premium_place')),L[0].location.height,label+': district');
    close(w(column.children.at(-1)),360-crownBase-(titleTop-crownBase)-L[0].title.height-
      (top+L[0].countdown.top-titleTop-L[0].title.height)-L[0].countdown.height-groups[2]-L[0].location.height,label+': bottom');
    assert.equal(attr(byId(root,'widget_ring_premium_minaret'),'src'),'@drawable/widget_minaret_'+theme);
    // Owner (06.12.2026): the district alone, no location icon, as on the home dial.
    assert.ok(![...walk(root)].some(x=>/widget_ring_premium_pin|widget_pin_/.test(x.attrs)),label+': no location icon');
    assert.deepEqual(byId(root,'widget_ring_premium_place').children.map(child=>attr(child,'id')),
      ['@+id/widget_ring_premium_city'],label+': only the district in its row');
    assert.equal(byId(root,'widget_ring_premium_countdown').tag,'Chronometer');
    assert.equal(byId(root,'widget_ring_premium_kerahet_clock').tag,'Chronometer','the kerahet line counts down on its own');
    for(const [id,hex,bold] of [['next','#3CC8F5',true],['kerahet','#F2A54A',true],['kerahet_label','#F2A54A',true],
        ['kerahet_clock','#F2A54A',true],['city','#AFC5D4',false]]){
      const node=byId(root,'widget_ring_premium_'+id);
      assert.equal(attr(node,'textColor'),ink(hex),label+': ink '+id);
      assert.equal(attr(node,'textStyle'),bold?'bold':undefined,label+': weight '+id);
      assert.equal(attr(node,'autoSizeTextType'),undefined,label+': '+id+' takes the fitted size');
      fittedViews++;
    }
    assert.equal(attr(byId(root,'widget_ring_premium_kerahet'),'text'),'Kerahet vakti');
    assert.doesNotMatch(read(p+file+suffix+'.xml'),/widget_ring_premium_(dates|hijri|civil|gap_)/,label+': no date rows or gap toggles');
    const sides=column.parent.children.map(weight);
    near(sides[0],k('DIAL_SIDE'),label+': centre margin');near(sides[1],k('DIAL_COLUMN'),label+': centre column');
  }
  // Every centre line is sized by row(), which never outgrows its row.
  assert.doesNotMatch(scale.slice(scale.indexOf('static DialType dial('),scale.indexOf('private static float row(')),
    /[^.]fit\(context/,'every dial centre line is sized by row()');
  assert.match(scale,/float tallest=fit\(context,1e6f,heightDp,0f,maxSp,bold,texts\);\n\s*return Math\.min\(fitted,tallest\);/,
    'a centre line never outgrows its row');
  assert.match(scale,/float y=lines==2\?DIAL_CITY_TOP_TWO:DIAL_CITY_TOP;/,'the district steps down for two lines only');
  // The card: the line from the snapshot, the crown by kerahet, one state shown.
  for(const pattern of [
    /JSONObject line=ready\?props\.optJSONObject\("kerahetLine"\):null;/,
    /int lines=lineLabel\.isEmpty\(\)\?0:until>now\?2:1;/,
    /WidgetTypeScale\.DialType type=WidgetTypeScale\.dial\(context,side,lines,title,lineLabel,place\);/,
    /card\.setViewVisibility\(R\.id\.widget_ring_premium_rest_ornament,lines==0\?View\.VISIBLE:View\.GONE\);/,
    /card\.setViewVisibility\(R\.id\.widget_ring_premium_rest_line,lines==1\?View\.VISIBLE:View\.GONE\);/,
    /card\.setViewVisibility\(R\.id\.widget_ring_premium_rest_count,lines==2\?View\.VISIBLE:View\.GONE\);/,
    /setCountdown\(card,R\.id\.widget_ring_premium_kerahet_clock,until,now\);/,
    /\?look\.pick\(R\.drawable\.widget_brand_mark_light,R\.drawable\.widget_brand_mark_dark,R\.drawable\.widget_brand_mark_auto\)/,
    /:look\.pick\(R\.drawable\.widget_minaret_light,R\.drawable\.widget_minaret_dark,R\.drawable\.widget_minaret_auto\)\);/,
    /card\.setViewPadding\(R\.id\.widget_ring_premium_minaret,0,pad,0,pad\);/,
  ])assert.match(scheduler,pattern);
  assert.match(scheduler,/String kerahat=props\.optBoolean\("kerahat",false\)\+\(line==null\?"":"\/"\+line\.optString\("label",""\)\+\n\s*"@"\+line\.optLong\("until",0\)\);/,
    'a new kerahet line repaints the widgets');
  for(const [file,theme] of [['widget_values.xml','light'],['widget_values_night.xml','dark']])
    for(const name of ['widget_minaret','widget_brand_mark'])
      assert.ok(read(p+file).includes('<item name="'+name+'_auto" type="drawable">@drawable/'+name+'_'+theme+'</item>'),
        file+': '+name+'_auto');
}
// The medallion art is generated from the app's own minaret and is current.
{
  const {medallionDrawables}=await import(new URL('./build-widget-medallion.mjs',import.meta.url).href);
  for(const [name,content] of Object.entries(medallionDrawables())){
    // Line endings follow the checkout (core.autocrlf); the art must not.
    assert.equal(read(p+name).replace(/\r\n/g,'\n'),content,name+' is stale: run node scripts/build-widget-medallion.mjs');
    assert.ok(plugin.includes("'"+name+"'"),'CNG copies '+name);
  }
}
// The dial art draws the home dial's layers.
for(const pattern of [
  /canvas\.rotate\(turn,mid,mid\)/,
  /new LinearGradient\(\s*box\.left\+\.12f\*box\.width\(\),box\.top\+\.05f\*box\.height\(\)/,
  /strength=\.12f\+\.5f\*boost/,
  /blend\(palette\.colors\[sector\],0xFFE9D09B,\.54f\)/,
  /dialArc\(canvas,mid,u,a,b,161f,pen\)/,
  /dialArc\(canvas,mid,u,a,b,102\.5f,pen\)/,
  /canvas\.drawCircle\(mid,mid,108f\*k,medallion\)/,
  /for\(int i=0;i<36;i\+\+\)/,
])assert.match(ring,pattern);
assert.match(ring,/KERAHAT_APPROACH_SECONDS=20\*60/);
assert.match(read('packages/core/src/prayerWheelPresentation.ts'),/KERAHAT_APPROACH_SECONDS=20\*60/);
for(const pattern of [
  /String title=ready\?remainingTitle\(next\):"Takvim";/,
  /cellBackground\(card,look,tints,DIAL_CELLS\[i\],i,on\);\s*\}\s*setCountdown\(card,R\.id\.widget_ring_premium_countdown/,
])assert.match(scheduler,pattern);
assert.match(scheduler,/city\+"\|"\+date\+"\|"\+next\+"\|"\+day\+turn\+"\|"\+kerahat,next,/,
  '4×4 repaints when kerahet starts or ends');
assert.match(scheduler,/dated\+"\|"\+city\+"\|"\+kerahat,city\+"\|"\+date\+"\|"\+next\+"\|"\+day\+turn\+"\|"\+kerahat,\n/,
  'the listed dial turns and repaints like the 4×4');
// Widget Design 11.3 — owner (29.11.2026): the listed prayers wear the dial's
// colours (outline and icon in the prayer colour, the current one filled
// with text in its own tint), and kerahet turns the countdown box or chip
// orange with "Kerahet Vakti" in the daily, strip and row widgets.
{
  const keys=['imsak','gunes','ogle','ikindi','aksam','yatsi'];
  const wheelSrc=read('apps/mobile/src/features/prayer/PrayerWheel.tsx');
  const app=keys.map(key=>wheelSrc.match(new RegExp('\\n  '+key+":'(#[0-9A-F]{6})'"))[1]);
  const mix=(hex,t,target)=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-t)+target*t)
    .toString(16).padStart(2,'0')).join('').toUpperCase();
  const darkAccent=app.map(c=>mix(c,.35,255)),lightAccent=app.map(c=>mix(c,.25,0));
  const list=name=>read(p+'WidgetPalette.java').match(new RegExp(name+'=\\{([^}]*)\\}'))[1].match(/#[0-9A-F]{6}/g);
  // Same shade within rounding (±1 per channel).
  const sameShade=(a,b)=>[1,3,5].every(i=>Math.abs(parseInt(a.slice(i,i+2),16)-parseInt(b.slice(i,i+2),16))<=1);
  const javaDark=list('PRAYER_ACCENT_DARK'),javaLight=list('PRAYER_ACCENT_LIGHT');
  javaDark.forEach((c,i)=>assert.ok(sameShade(c,darkAccent[i]),'box accents follow the dial colours (navy) '+keys[i]));
  javaLight.forEach((c,i)=>assert.ok(sameShade(c,lightAccent[i]),'box accents follow the dial colours (ivory) '+keys[i]));
  keys.forEach((key,i)=>{
    for(const [theme,accent] of [['dark',javaDark[i]],['light',javaLight[i]]]){
      const cell=read(p+'widget_cell_line_'+key+'_'+theme+'.xml');
      assert.ok(cell.includes('android:color="'+accent+'"'),'widget_cell_line_'+key+'_'+theme+' outline');
      assert.ok(plugin.includes("'widget_cell_line_"+key+"_"+theme+".xml'"),'CNG copies '+key+' '+theme);
    }
  });
  assert.match(scheduler,/tint\(card,look,icons\[i\],on\?onInk:accentLight,on\?onInk:accentDark\)/);
  assert.match(scheduler,/look\.pick\(CELL_LINES\[i\]\[0\],CELL_LINES\[i\]\[1\],CELL_LINES\[i\]\[2\]\)/);
  for(const call of ['R.id.widget_day_remaining_row,true,','R.id.widget_strip_remaining_row,true,'])
    assert.ok(scheduler.includes('kerahetFooter(card,look,')&&scheduler.includes(call),'kerahet footer: '+call);
  assert.match(scheduler,/card\.setTextViewText\(caption,"Kerahet Vakti"\);/);
  assert.match(scheduler,/city\+"\|"\+date\+"\|"\+next\+"\|"\+day\+"\|"\+kerahat/,'daily/strip repaint on kerahet');
  assert.match(scheduler,/dated\+"\|"\+city\+"\|"\+kerahat,dated\+"\|"\+city\+"\|"\+kerahat/,'row/column repaint on kerahet');
  assert.match(scheduler,/if\(data\.kerahat\)\s*card\.setInt\(R\.id\.widget_row_remaining,"setBackgroundResource",/,'row box turns orange');
}
// Widget Design 12.1 — 2×1 (owner's sketch, 29.11.2026): the mark over the
// next prayer's box, the district over the "Kalan" box, both dates below;
// the layout's geometry is WidgetTypeScale.wide's, every text fitted.
for(const suffix of ['','_light']){
  const ink=hex=>suffix?{'#F4D392':'#91652D','#F1F7F8':'#163045','#AFC5D4':'#607481','#3CC8F5':'#0C76B4'}[hex]:hex;
  const wide=tree(read(p+'widget_next_wide'+suffix+'.xml'));
  const [top,dates]=wide.children;
  assert.deepEqual(top.children.map(n=>attr(n,'id')),['@+id/widget_wide_left','@+id/widget_wide_right']);
  assert.equal(attr(dates,'id'),'@+id/widget_wide_dates');
  const prayerBox=byId(wide,'widget_wide_prayer'),kalanBox=byId(wide,'widget_wide_remaining');
  for(const [box,ids] of [[prayerBox,['widget_wide_name','widget_wide_time']],
      [kalanBox,['widget_wide_kalan','widget_wide_countdown']]]){
    assert.deepEqual(box.children.map(n=>attr(n,'id')??'spacer'),
      ['spacer','@+id/'+ids[0],'spacer','@+id/'+ids[1],'spacer'],'2×1 box spaces its two blocks evenly');
    const gaps=box.children.filter(n=>!attr(n,'id')).map(weight);
    assert.ok(gaps.every(v=>v===gaps[0]),'2×1 box: equal gaps');
  }
  for(const [id,hex,bold] of [['widget_wide_name','#F1F7F8',true],['widget_wide_time','#F1F7F8',true],
      ['widget_wide_city','#AFC5D4',false],['widget_wide_kalan','#3CC8F5',true],
      ['widget_wide_hijri','#F4D392',true],['widget_wide_civil','#F4D392',true]]){
    const node=byId(wide,id);
    assert.equal(attr(node,'textColor'),ink(hex),'2×1 ink '+id);
    assert.equal(attr(node,'textStyle'),bold?'bold':undefined,'2×1 weight '+id);
    assert.equal(attr(node,'autoSizeTextType'),undefined,'2×1 '+id+' takes the fitted size');
    fittedViews++;
  }
  if(suffix)continue;
  near(pad(wide,'Start'),k('WIDE_PAD'),'2×1 padding');
  near(weight(top),1,'2×1 top');near(weight(dates),k('WIDE_DATES'),'2×1 dates');
  near(dp(dates,'layout_marginTop'),k('WIDE_GAP'),'2×1 dates gap');
  near(weight(byId(wide,'widget_wide_left')),k('WIDE_LEFT'),'2×1 left');
  near(weight(byId(wide,'widget_wide_right')),k('WIDE_RIGHT'),'2×1 right');
  near(dp(byId(wide,'widget_wide_right'),'layout_marginStart'),k('WIDE_GAP'),'2×1 column gap');
  near(weight(byId(wide,'widget_wide_logo')),k('WIDE_HEAD'),'2×1 mark');
  near(weight(byId(wide,'widget_wide_city')),k('WIDE_HEAD'),'2×1 district');
  for(const box of [prayerBox,kalanBox]){
    near(weight(box),k('WIDE_BOX'),'2×1 box');
    near(dp(box,'layout_marginTop'),k('WIDE_GAP'),'2×1 box gap');
    near(pad(box,'Top'),k('WIDE_BOX_PAD_Y'),'2×1 box inset');
  }
  near(pad(prayerBox,'Start'),k('WIDE_PRAYER_PAD'),'2×1 prayer inset');
  near(pad(kalanBox,'Start'),k('WIDE_KALAN_PAD'),'2×1 Kalan inset');
}
for(const pattern of [
  /WidgetTypeScale\.WideType type=WidgetTypeScale\.wide\(context,size,name,clock,place,\s*dates\[0\],dates\[1\],sample\);/,
  /for\(int text:WIDE_PRAYER_TEXTS\)\s*card\.setTextViewTextSize\(text,TypedValue\.COMPLEX_UNIT_PX,type\.prayer\)/,
  /for\(int line:WIDE_DATE_LINES\)\s*card\.setTextViewTextSize\(line,TypedValue\.COMPLEX_UNIT_PX,type\.date\)/,
  /card\.setInt\(R\.id\.widget_wide_remaining,"setBackgroundResource",kerahat/,
  /updateSized\(manager,wide,size->/,
])assert.match(scheduler,pattern);
assert.match(scale,/float place=Math\.min\(prayer,/,'2×1 district never outgrows the prayer');
// Widget Design 12.2 — the home dial with the prayers listed on its left
// (owner, 02.12.2026): the "Vakit Çemberi Listeli" widget, and the 4×4 once
// clearly wider than tall. The dial frame is the 4×4's, id for id; the list
// is the mark over six column boxes: icon and name centred over the centred
// clock, as large as the box allows.
for(const suffix of ['','_light']){
  const square=tree(read(p+'widget_ring_premium'+suffix+'.xml'));
  const wideDial=tree(read(p+'widget_ring_premium_wide'+suffix+'.xml'));
  const frameIds=root=>[...walk(byId(root,'widget_ring_premium_frame'))].map(n=>n.tag+(attr(n,'id')??''));
  assert.deepEqual(frameIds(wideDial),frameIds(square),'the listed dial keeps the 4×4 centre');
  for(let i=0;i<6;i++){
    const cell=byId(wideDial,'widget_ring_premium_cell_'+i);
    assert.equal(attr(cell,'orientation'),'vertical');
    const spacers=cell.children.filter(n=>!attr(n,'id')&&n.tag==='TextView');
    assert.equal(spacers.length,3,'three equal spacers in list box '+i);
    spacers.forEach(n=>assert.equal(weight(n),1));
    const nameRow=cell.children.find(n=>n.tag==='LinearLayout');
    assert.equal(attr(nameRow,'gravity'),'center','icon and name centred as one group');
    assert.deepEqual(nameRow.children.map(n=>attr(n,'id')),
      ['@+id/widget_ring_premium_icon_'+i,'@+id/widget_ring_premium_label_'+i]);
    const clock=byId(wideDial,'widget_ring_premium_clock_'+i);
    assert.equal(attr(clock,'gravity'),'center','the clock centred under the name');
    for(const n of [clock,byId(wideDial,'widget_ring_premium_label_'+i)]){
      assert.equal(attr(n,'autoSizeTextType'),undefined,'list texts take the fitted size');
      assert.equal(attr(n,'textColor'),suffix?'#163045':'#F1F7F8');
      fittedViews++;
    }
  }
  if(suffix)continue;
  const [list,stage]=wideDial.children;
  near(pad(wideDial,'Start'),k('LIST_PAD'),'listed padding');
  near(weight(list),k('LIST'),'list weight');
  near(weight(stage),1,'dial stage weight');
  near(dp(stage,'layout_marginStart'),k('LIST_GAP'),'dial stage gap');
  const [mark,...boxes]=list.children;
  near(weight(mark),k('LIST_MARK'),'list mark');
  assert.equal(boxes.length,6);
  boxes.forEach(box=>{near(weight(box),1,'list box');near(dp(box,'layout_marginTop'),k('LIST_CELL_GAP'),'list gap');
    near(pad(box,'Start'),k('COL_CELL_PAD'),'list box padding');});
}
assert.ok(plugin.includes("'widget_ring_premium_wide.xml','widget_ring_premium_wide_light.xml'"),'CNG copies the widened dial');
assert.match(scheduler,/updateSized\(manager,dialList,size->dialCard\(context,look,props,size,true,prepared\[1\],41031\)\)/,
  'the listed dial widget always lists');
assert.ok(plugin.includes("'widget_ring_list_info.xml'"),'CNG copies the listed dial info');
{
  const info=read(p+'widget_ring_list_info.xml');
  assert.match(info,/android:targetCellWidth="4" android:targetCellHeight="3"/);
  assert.match(info,/android:resizeMode="horizontal\|vertical"/);
  assert.match(info,/@layout\/widget_ring_premium_wide_auto/);
}
assert.match(read(p+'widget_ring_premium_info.xml'),/minResizeHeight="180dp"/,'the 4×4 can be widened');
for(const pattern of [
  /size!=null&&size\.getWidth\(\)>=size\.getHeight\(\)\*WidgetTypeScale\.PREMIUM_WIDE_RATIO,/,
  /WidgetTypeScale\.premiumWideSide\(listSize\)-RING_SAFETY_DP/,
  /float\[\] list=WidgetTypeScale\.dialList\(context,listSize,names,clocks\);/,
  /card\.setTextViewTextSize\(DIAL_CLOCKS\[i\],TypedValue\.COMPLEX_UNIT_PX,list\[1\]\);/,
])assert.match(scheduler,pattern);
console.log('Widget Design 11.2: '+fittedViews+' texts in row, column, strip, premium and daily groups take one '+
  'fitted size each; '+headerDates+' header date lines, the row calendar band at every width, column calendar leaf; '+
  'scheduler geometry follows the layouts');
console.log('Widget Design 10.1: '+blueCountdowns+' countdowns and '+blueLabels+
  ' "Kalan" labels blue in both themes');
console.log('Widget Design 10.0: one system typeface in every widget, '+boxes+
  ' boxes with exactly centred text and symmetric insets, ring chrome constants follow the layouts');
// Vakit Renkleri on the widgets (owner, 04.12.2026: "widgetlerde de görünmesi
// gerekmez mi"): the app sends core's widgetPrayerPalette; the ring art
// paints with it on every Android; a chosen colour's boxes are tinted on
// Android 12+; the app's own colours keep their drawn art; a new palette
// changes every render key.
{
  const ringSrc=read(p+'PrayerRingBitmapRenderer.java');
  const paletteSrc=read(p+'WidgetPalette.java');
  const bridge=read(p+'CamideyizWidgetBridge.java');
  const store=read('apps/mobile/src/features/prayer/prayerPaletteStore.ts');
  // Colours and the person's Kart yazısı inks travel together.
  // Owner (06.12.2026): the dial's cards as the person styled them travel
  // with them (core widgetDialBadges; absent while all are Otomatik).
  assert.match(store,/const badge=widgetDialBadges\(state\.palette,state\.inks,dialStyle\);\n\s*bridge\.setPrayerPalette\(JSON\.stringify\(\{\.\.\.widgetPrayerPalette\(state\.palette,state\.inkChoice\),badge\}\)\)/);
  assert.match(read('apps/mobile/src/features/prayer/dialStyleStore.ts'),/setWidgetDialStyle\(state\);/);
  assert.match(paletteSrc,/return Arrays\.equals\(inks,DEFAULT\.inks\)&&Arrays\.equals\(badgeInks,DEFAULT\.badgeInks\)&&\n\s*cards==colors&&texts==badgeInks&&icons==badgeInks;/,
    'an ink choice on the app\'s own colours is kept, not dropped as default');
  assert.match(paletteSrc,/JSONObject badge=root\.optJSONObject\("badge"\);\n\s*if\(badge==null\)return null;/,'no cards: the colours and inks');
  assert.match(paletteSrc,/colours\(badge,"borders",true\),colours\(badge,"outlines",true\)/,'"" is the app\'s own border and outline');
  {
    const style=await import('../packages/core/src/dialStyle.ts');
    const javaFloat=name=>Number(ringSrc.match(new RegExp('\\b'+name+'=([\\d.]+)f'))[1]);
    assert.equal(javaFloat('BADGE_OUTLINE'),style.DIAL_TEXT_OUTLINE);
    assert.equal(javaFloat('BADGE_BORDER'),style.DIAL_BADGE_BORDER.width);
    assert.equal(javaFloat('BADGE_BORDER_CHOSEN'),style.DIAL_BADGE_BORDER.chosenWidth);
    assert.match(ringSrc,/text\.setStrokeWidth\(size\*\(outline!=0\?BADGE_OUTLINE:BADGE_HALO\)\);\n\s*text\.setColor\(outline!=0\?outline:badgeHalo\(ink\)\);/);
    assert.match(ringSrc,/fill\.setColor\(border!=0\?border:0x8F081A26\);/);
  }
  assert.match(bridge,/boolean changed=WidgetBoundaryScheduler\.setPrayerPalette\(context,json\);\n\s*if\(changed\)WidgetBoundaryAsyncRefresh\.dispatchAppEvent\(context,"palette:changed"\);/);
  assert.match(scheduler,/return \(value\.auto\?"auto":\(value\.light\?"light":"dark"\)\)\+"\|"\+palette\(context\)\.key;/,
    'a new palette changes every render key');
  assert.match(paletteSrc,/PrayerRingBitmapRenderer\.COLORS\.clone\(\),PrayerRingBitmapRenderer\.BADGE_INK\.clone\(\),/,
    'the defaults are the colours the widgets always drew');
  assert.match(paletteSrc,/catch\(Exception malformed\)\{\n\s*return null;/,'a bad palette never breaks a widget');
  assert.doesNotMatch(ringSrc,/[^.]COLORS\[|BADGE_INK\[|BADGE_TEXT_INK\[/,'the ring paints only with the palette');
  for(const use of ['palette.colors[i]','icon.setTint(palette.icons[i])','fill.setColor(palette.cards[i])',
    'int ink=palette.texts[i],outline=palette.outlines[i];','int border=palette.borders[i];'])
    assert.ok(ringSrc.includes(use),'ring: '+use);
  assert.match(ringSrc,/\.append\('\|'\)\.append\(palette\.key\)\.append\('\|'\)\.append\(dateLine\);/,
    'dial bitmap cache keyed by palette and the dates on its arc');
  assert.match(ringSrc,/Arrays\.toString\(boundaries\)\+"\|"\+palette\.key;/,'ring bitmap cache keyed by palette');
  // Boxes: a chosen colour tinted (12+), the app's own drawn art, tint cleared.
  assert.match(scheduler,/if\(tintable&&palette\.custom\[i\]\)\{/);
  assert.match(scheduler,/card\.setColorStateList\(viewId,"setBackgroundTintList",ColorStateList\.valueOf\(palette\.colors\[i\]\)\);/);
  assert.match(scheduler,/if\(tintable\)card\.setColorStateList\(viewId,"setBackgroundTintList",\(ColorStateList\)null\);/);
  assert.equal((scheduler.match(/cellBackground\(card,look,tints,/g)??[]).length,2,'every prayer box goes through cellBackground');
  for(const file of ['widget_cell_on_tint.xml','widget_cell_line_tint.xml']){
    assert.ok(plugin.includes("'"+file+"'"),'CNG copies '+file);
    assert.match(read(p+file),/android:color="#FFFFFF"/,file+' is white, tinted at render time');
  }
}
// Widget Design 13 — owner (04.12.2026): "Genel prensip alan içindeki
// yükseklik yönündeki bütün aralar eşit olacak. Tek satır ise alt ve üst. İki
// satır ise alt, orta ve üst. … Bu prensip widgetlarda da geçerli olacak."
// Every outlined box and chip stacks its lines between equal spacers, each
// line as tall as its text (no font padding, no autosize, no weight); the
// scheduler gives them fitted sizes and WidgetEvenStack the paddings that
// even out the room above the letters and under the baselines.
let stacks=0;
{
  const even=read(p+'WidgetEvenStack.java');
  assert.ok(plugin.includes("'WidgetEvenStack.java'"),'CNG missing WidgetEvenStack.java');
  // The shared gap is the largest room any gap already has; the ends go to
  // the box's paddings, each inner gap to the line below (else above).
  assert.match(even,/float gap=Math\.max\(rooms\[0\]\.top,rooms\[n-1\]\.bottom\);\n\s*for\(int i=0;i\+1<n;i\+\+\)gap=Math\.max\(gap,rooms\[i\]\.bottom\+rooms\[i\+1\]\.top\);/);
  assert.match(even,/int extra=Math\.round\(gap-rooms\[i\]\.bottom-rooms\[i\+1\]\.top\);\n\s*if\(lines\[i\+1\]\.padded\)above\[i\+1\]\+=extra;\n\s*else if\(lines\[i\]\.padded\)below\[i\]\+=extra;/);
  assert.match(even,/Math\.round\(pad\[1\]\*density\+gap-rooms\[0\]\.top\)/);
  assert.match(even,/Math\.round\(pad\[3\]\*density\+gap-rooms\[n-1\]\.bottom\)/);
  // Measured in the face the TextView draws with, from ascent to descent
  // (includeFontPadding="false"), letters without accents or i/j dots.
  assert.match(even,/paint\.setTypeface\(line\.bold\?Typeface\.DEFAULT_BOLD:Typeface\.DEFAULT\);/);
  assert.match(even,/Paint\.FontMetricsInt font=paint\.getFontMetricsInt\(\);/);
  assert.match(even,/float top=Math\.max\(0f,-font\.ascent\+bounds\.top\),bottom=font\.descent;/);
  assert.match(even,/\.replaceAll\("\\\\p\{M\}\+",""\)\.replace\('i',DOTLESS_I\)\.replace\('j',DOTLESS_J\)/);
  assert.match(even,/DOTLESS_I=\(char\)0x0131,DOTLESS_J=\(char\)0x0237;/);
  // Countdowns are fitted to the widest text they show until their repaint.
  assert.match(scheduler,/if\(remaining>=10\*HOUR_MS\|\|padBand\(nextAt,now\)==1\)return "00:00:00";\n\s*return remaining>=HOUR_MS\?"0:00:00":"00:00";/);
  assert.match(scale,/return new Pair\(Math\.min\(caption,clock\),clock\);/,'a caption never outgrows its countdown');
  // [file, box, lines]: every stacked box of every widget.
  const STACKS=[
    ['widget_compact_prayer','widget_compact_next_row',['widget_compact_name']],
    ['widget_compact_prayer','widget_compact_remaining_row',['widget_compact_remaining_label','widget_compact_countdown']],
    // Notlar-2 §12 (08.12.2026): Kalan Süre's prayer row and countdown box,
    // and Vakit Saati, which is one stack from edge to edge.
    ['widget_tile_countdown','widget_tile_countdown_head',['row:widget_tile_countdown_name']],
    ['widget_tile_countdown','widget_tile_countdown_box',['widget_tile_countdown_timer']],
    ['widget_tile_time','widget_tile_time_root',['widget_tile_time_icon','widget_tile_time_name','widget_tile_time_clock']],
    ['widget_next_prayer','widget_next_countdown_row',['widget_next_kalan','widget_next_countdown']],
    ['widget_prayer_day','widget_day_remaining_row',['widget_day_footer','widget_day_countdown']],
    ['widget_prayer_strip','widget_strip_remaining_row',['widget_strip_next','widget_strip_countdown']],
    ['widget_ring_mini','widget_ring_mini_chip',['widget_ring_mini_kalan','widget_ring_mini_countdown']],
    ['widget_slim_prayer','widget_slim_chip',['widget_slim_countdown']],
    ['widget_prayer_row','widget_row_remaining',['widget_row_next','widget_row_countdown']],
    ['widget_next_wide','widget_wide_prayer',['widget_wide_name','widget_wide_time']],
    ['widget_next_wide','widget_wide_remaining',['widget_wide_kalan','widget_wide_countdown']],
    ['widget_prayer_column','widget_col_remaining',['widget_col_next','widget_col_kalan','widget_col_countdown','widget_col_kerahet']],
    ...[0,1,2,3,4,5].flatMap(i=>[
      ['widget_ring_premium','widget_ring_premium_cell_'+i,['widget_ring_premium_label_'+i,'widget_ring_premium_clock_'+i]],
      ['widget_prayer_strip','widget_strip_cell_'+i,['widget_strip_label_'+i,'widget_strip_time_'+i]],
      ['widget_prayer_row','widget_row_cell_'+i,['widget_row_icon_'+i,'widget_row_label_'+i,'widget_row_time_'+i]],
      ['widget_prayer_column','widget_col_cell_'+i,['row:widget_col_label_'+i,'widget_col_time_'+i]],
      ['widget_ring_premium_wide','widget_ring_premium_cell_'+i,['row:widget_ring_premium_label_'+i,'widget_ring_premium_clock_'+i]],
    ]),
  ];
  // Lines that come and go have their own spacer, shown and hidden with them:
  // the column box's name ("Akşama") and its "Kerahet".
  const GAPS={widget_col_remaining:{1:'widget_col_gap_next',3:'widget_col_gap_kerahet'},
    widget_tile_time_root:{1:'widget_tile_time_gap_icon'}};
  for(const [file,id,lines] of STACKS){
    for(const suffix of ['','_light']){
      const box=byId(tree(read(p+file+suffix+'.xml')),id);
      const label=file+suffix+' '+id;
      assert.equal(attr(box,'orientation'),'vertical',label+': a vertical stack');
      const kids=box.children;
      assert.equal(kids.length,2*lines.length+1,label+': spacer, line, spacer, …, spacer');
      lines.forEach((line,i)=>{
        const node=kids[2*i+1];
        if(line.startsWith('row:')){
          // An icon and its name as one centred row (no id of its own).
          assert.equal(node.tag,'LinearLayout',label+': the icon and name row');
          assert.ok(node.children.some(n=>attr(n,'id')==='@+id/'+line.slice(4)),label+': '+line);
          assert.equal(attr(node,'layout_height'),'wrap_content');
        }else{
          assert.equal(attr(node,'id'),'@+id/'+line,label+': line '+i);
          if(node.tag==='ImageView')assert.match(attr(node,'layout_height'),/^\d+dp$/,label+': the icon');
          else{
            assert.equal(attr(node,'layout_height'),'wrap_content',label+': '+line+' as tall as its text');
            assert.equal(attr(node,'includeFontPadding'),'false',label+': '+line+' measured without font padding');
            assert.equal(attr(node,'autoSizeTextType'),undefined,label+': '+line+' takes the fitted size');
            assert.equal(attr(node,'gravity'),'center',label+': '+line+' centred');
            assert.equal(attr(node,'paddingTop')??attr(node,'padding'),undefined,label+': its padding is measured');
          }
          assert.equal(attr(node,'layout_weight'),undefined,label+': '+line+' takes no weight');
          assert.equal(attr(node,'layout_marginTop'),undefined,label+': '+line+' keeps no fixed gap');
        }
      });
      for(let i=0;i<=lines.length;i++){
        const node=kids[2*i],gap=GAPS[id]?.[i];
        assert.ok(isStackSpacer(node),label+': spacer '+i);
        assert.equal(attr(node,'id'),gap?'@+id/'+gap:undefined,label+': spacer '+i+' id');
      }
    }
    stacks++;
    // The scheduler evens out every one of them.
    const cells={widget_ring_premium_cell_:'DIAL_CELLS[i]',widget_strip_cell_:'cells[i]',
      widget_row_cell_:'ROW_CELLS[i]',widget_col_cell_:'COL_CELLS[i]'};
    const prefix=Object.keys(cells).find(k=>id.startsWith(k));
    const target=prefix?cells[prefix]:'R.id.'+id;
    const call=prefix==='widget_col_cell_'||file==='widget_ring_premium_wide'
      ?new RegExp('listedCell\\(context,card,'+target.replace(/[[\]]/g,'\\$&'))
      :new RegExp('(WidgetEvenStack\\.apply|countdownStack)\\(context,card,'+target.replace(/[[\]]/g,'\\$&')+',');
    assert.match(scheduler,call,'the scheduler evens out '+file+' '+id);
  }
  assert.match(scheduler,/return WidgetEvenStack\.apply\(context,card,cell,new float\[\]\{x,0f,x,0f\},heightDp,\n\s*WidgetEvenStack\.Line\.row\(label,labelPx,true,iconPx,sized,names\),/);
  // The column box shows two or three lines: their spacers come and go too.
  assert.match(scheduler,/card\.setViewVisibility\(R\.id\.widget_col_gap_next,named\?View\.VISIBLE:View\.GONE\);/);
  assert.match(scheduler,/card\.setViewVisibility\(R\.id\.widget_col_gap_kerahet,data\.kerahat\?View\.VISIBLE:View\.GONE\);/);
  // A box sized to its launcher cell: the families that had none now do.
  for(const family of ['small','compact','slim'])
    assert.match(scheduler,new RegExp('updateSized\\(manager,'+family+',size->'),family+' is built per launcher size');
}
// Widget Design 14 — Notlar-2 §12 (owner, 08.12.2026): three more 1×1s,
// each plainly unlike the Tekli Vakit and each other: Kalan Süre (only the
// countdown, large), Vakit Saati (only the clock, no ticking) and Mini
// Çember (the ring with the next prayer inside). Families 13–15, appended.
const TILES=[
  {provider:'CountdownTileWidgetProvider',file:'widget_tile_countdown',index:13,code:41032,short:'tile:countdown',
    title:'Kalan Süre 1×1',list:'countdownTile',next:'timeTile'},
  {provider:'NextTimeTileWidgetProvider',file:'widget_tile_time',index:14,code:41033,short:'tile:time',
    title:'Vakit Saati 1×1',list:'timeTile',next:'ringTile'},
  {provider:'RingTileWidgetProvider',file:'widget_ring_tile',index:15,code:41034,short:'ring:tile',
    title:'Mini Çember 1×1',list:'ringTile',next:null},
];
{
  const names=[...scheduler.match(/private static final String\[\] NAMES = \{([\s\S]*?)\};/)[1].matchAll(/"(\w+)"/g)]
    .map(m=>m[1]);
  const shorts=[...scheduler.match(/private static String launcherShortName\(int index\)\{\s*return new String\[\]\{([\s\S]*?)\}\[index\];/)[1]
    .matchAll(/"([\w:]+)"/g)].map(m=>m[1]);
  assert.equal(names.length,16,'sixteen widget families');
  assert.equal(shorts.length,names.length,'a launcher short name per family');
  // A launcher reason is matched by its END: no family's reason may end with
  // another family's short name, or one widget's update would repaint another.
  for(const a of shorts)for(const b of shorts)
    if(a!==b)assert.ok(!('launcher:update:'+a).endsWith(b),'"'+a+'" is taken for "'+b+'"');
  assert.match(scheduler,/manager\.getAppWidgetIds\(component\(context,NAMES\[15\]\)\)\n\s*\};/,
    'all sixteen families are inventoried');
  assert.match(scheduler,/result\.put\("installedCountdownTile",counts\[13\]\);\s*result\.put\("installedNextTimeTile",counts\[14\]\);\s*result\.put\("installedRingTile",counts\[15\]\);/);
  // Every tap opens the app with a request code of its own.
  const codes=[...scheduler.matchAll(/launchAction\(context,(\d+)\)|prepared\[1\],(\d+)\)|getBroadcast\(context,(\d+),/g)]
    .map(m=>Number(m[1]??m[2]??m[3]));
  assert.ok(codes.length>=19,'request codes found ('+codes.length+')');
  assert.equal(new Set(codes).size,codes.length,'request codes are unique: '+codes.join(','));
  const day=read(p+'widget_values.xml'),night=read(p+'widget_values_night.xml');
  for(const tile of TILES){
    const label=tile.title;
    assert.equal(names[tile.index]+'Provider',tile.provider,label+': family '+tile.index);
    assert.equal(shorts[tile.index],tile.short,label+': launcher short name');
    // Registered: picker entry, the provider class, layouts in both themes and the 1×1 info.
    assert.ok(plugin.includes("{name:'"+tile.provider+"',title:'"+tile.title+"',\n    info:'"+tile.file+"_info'},"),
      label+': declared in PROVIDERS, shown in the picker');
    for(const file of [tile.file+'.xml',tile.file+'_light.xml',tile.file+'_info.xml'])
      assert.ok(plugin.includes("'"+file+"'"),label+': CNG copies '+file);
    const info=read(p+tile.file+'_info.xml');
    for(const rule of [/android:targetCellWidth="1"/,/android:targetCellHeight="1"/,/android:resizeMode="none"/,
        /android:minWidth="68dp"/,/android:minHeight="68dp"/,/android:updatePeriodMillis="1800000"/,
        /android:widgetCategory="home_screen\|keyguard"/])
      assert.match(info,rule,label+' info');
    assert.ok(day.includes('<item name="'+tile.file+'_auto" type="layout">@layout/'+tile.file+'_light</item>'));
    assert.ok(night.includes('<item name="'+tile.file+'_auto" type="layout">@layout/'+tile.file+'</item>'));
    const description=day.match(new RegExp('<string name="'+tile.file+'_description">([^<]+)</string>'))?.[1];
    assert.ok(description,label+': a picker description');
    assert.doesNotMatch(description,/[Nn]ative|APK|[Ll]auncher|[Ww]idget|Chronometer/,label+': plain words');
    for(const suffix of ['','_light']){
      const file=tile.file+suffix,xml=read(p+file+'.xml');
      assert.ok(xml.includes('android:id="@+id/'+tile.file+'_root"'),file+' root');
      assert.match(xml,suffix?/android:background="@drawable\/widget_bg_light"/:/android:background="@drawable\/widget_bg"/);
      assert.doesNotMatch(xml,/android:singleLine=|<View\b|android:(fontFamily|typeface|textFontWeight|textAppearance)=/,
        file+': supported tags, one system font');
      assert.doesNotMatch(xml,/android:text="(\d{2}:\d{2}|[^"]*(?:[Kk]erahet|KERAHET))/,file+': no made-up clock, no kerahet text');
      // Dark: the mark's cyan, gold and white on midnight blue, never green.
      if(!suffix)for(const [hex] of xml.matchAll(/#[0-9A-Fa-f]{6}\b/g))
        assert.ok(['#F1F7F8','#F4D392','#3CC8F5','#F0C97F'].includes(hex.toUpperCase()),file+': ink '+hex);
    }
    // Rendered on its own: dirty only for this family, per launcher size, tap opens the app.
    const start=scheduler.indexOf('int[] '+tile.list+'=widgetIds['+tile.index+'];');
    assert.ok(start>0,label+': render block');
    const end=tile.next?scheduler.indexOf('int[] '+tile.next+'=',start):scheduler.indexOf('return count;',start);
    const block=scheduler.slice(start,end);
    assert.match(block,new RegExp('if\\('+tile.list+'\\.length>0&&dirty\\['+tile.index+'\\]&&isCurrentGeneration\\(generation\\)\\)'));
    assert.match(block,new RegExp('updateSized\\(manager,'+tile.list+',size->'),label+' is built per launcher size');
    assert.ok(block.includes('R.layout.'+tile.file+'_light,R.layout.'+tile.file+',')&&
      block.includes('R.layout.'+tile.file+'_auto'),label+': light, dark and day/night layouts');
    assert.ok(block.includes('setOnClickPendingIntent(R.id.'+tile.file+'_root,launchAction(context,'+tile.code+'))'),
      label+': the whole card opens the app');
    assert.match(block,new RegExp('count\\+='+tile.list+'\\.length;'));
    tile.block=block;
  }
  const [countdown,time,ringTile]=TILES.map(t=>t.block);
  // Keys: Kalan Süre repaints with the prayer and kerahet, Vakit Saati with
  // the prayer alone (no ticking), Mini Çember also with each ring turn.
  assert.match(scheduler,/kerahat,\n(\s*\/\/[^\n]*\n)*\s*next\+"\|"\+kerahat,next,date\+"\|"\+next\+"\|"\+day\+turn\};/,
    'family keys 13–15');
  // Kalan Süre: no mark, the prayer's icon and name over one blue Chronometer
  // in an outlined box whose outline alone turns orange during kerahet.
  for(const suffix of ['','_light']){
    const xml=read(p+'widget_tile_countdown'+suffix+'.xml');
    assert.doesNotMatch(xml,/widget_brand_mark/,'Kalan Süre has no mark');
    assert.equal((xml.match(/<Chronometer\b/g)??[]).length,1);
    const blue=suffix?'#0C76B4':'#3CC8F5';
    assert.ok(element(xml,'widget_tile_countdown_timer').includes('android:textColor="'+blue+'"'),'the countdown is blue');
    assert.match(element(xml,'widget_tile_countdown_box'),/android:background="@drawable\/widget_box_(dark|light)"/);
    const box=byId(tree(xml),'widget_tile_countdown_box');
    assert.ok(pad(box,'Start')===pad(box,'End')&&pad(box,'Top')===pad(box,'Bottom'),'symmetric box insets');
    assert.equal(pad(box,'Start'),k('TILE_BOX_PAD_X'),'TILE_BOX_PAD_X follows the layout');
    assert.equal(pad(box,'Top'),k('TILE_BOX_PAD_Y'),'TILE_BOX_PAD_Y follows the layout');
    const head=byId(tree(xml),'widget_tile_countdown_head');
    near(weight(head),k('TILE_HEAD'),'Kalan Süre prayer row');
    near(weight(box),k('TILE_BOX'),'Kalan Süre countdown box');
    assert.equal(dp(box,'layout_marginTop'),k('TILE_GAP'),'TILE_GAP follows the layout');
    assert.equal(pad(tree(xml),'Top'),k('TILE_PAD'),'TILE_PAD follows the layout');
    assert.match(element(xml,'widget_tile_countdown_icon'),/android:src="@drawable\/widget_ic_imsak"/);
    // The countdown is the hero: larger than the name at every size.
    assert.ok(font(xml,'widget_tile_countdown_timer')>font(xml,'widget_tile_countdown_name'));
  }
  assert.match(countdown,/setCountdown\(card,R\.id\.widget_tile_countdown_timer,nextAt,now\);/);
  assert.match(countdown,/prayerIcon\(card,look,tints,R\.id\.widget_tile_countdown_icon,prayer,tileName\);/);
  assert.match(countdown,/card\.setInt\(R\.id\.widget_tile_countdown_box,"setBackgroundResource",kerahat\s*\?look\.pick\(R\.drawable\.widget_box_kerahet_light,R\.drawable\.widget_box_kerahet_dark,\s*R\.drawable\.widget_box_kerahet_auto\)\s*:look\.pick\(R\.drawable\.widget_box_light,R\.drawable\.widget_box_dark,\s*R\.drawable\.widget_box_auto\)\);/,
    'Kalan Süre: only the outline turns orange during kerahet');
  assert.ok(!(countdown.replace(/\/\/[^\n]*/g,'').match(/"(?:[^"\\\n]|\\.)*"/g)??[]).some(t=>/kerahet/i.test(t)),
    'Kalan Süre never writes kerahet text');
  assert.match(countdown,/WidgetTypeScale\.fit\(context,box\.width,box\.height,10f,WidgetTypeScale\.TILE_COUNTDOWN_MAX,\s*true,sample\)/,
    'the countdown fills its box, fitted to the widest text it shows until its repaint');
  // Vakit Saati: no countdown anywhere; gold name, white clock, the clock largest.
  for(const suffix of ['','_light']){
    const xml=read(p+'widget_tile_time'+suffix+'.xml');
    assert.doesNotMatch(xml,/<Chronometer\b|widget_brand_mark/,'Vakit Saati is calm: no countdown, no mark');
    assert.ok(element(xml,'widget_tile_time_name').includes('android:textColor="'+(suffix?'#91652D':'#F4D392')+'"'),'gold name');
    assert.ok(element(xml,'widget_tile_time_clock').includes('android:textColor="'+(suffix?'#163045':'#F1F7F8')+'"'),'white clock');
    assert.ok(font(xml,'widget_tile_time_clock')>font(xml,'widget_tile_time_name'),'the clock is the hero');
  }
  assert.doesNotMatch(time,/setCountdown|setChronometer|kerahat/,'Vakit Saati never ticks');
  assert.match(time,/card\.setViewVisibility\(R\.id\.widget_tile_time_gap_icon,prayer>=0\?View\.VISIBLE:View\.GONE\);/,
    'the icon\'s spacer goes with it');
  assert.match(scale,/float namePx=Math\.min\(clockPx,fit\(context,width,lines\*TIME_NAME,/,'the name never outgrows the clock');
  // Mini Çember: the 2×2 rings' SMALL bitmap (rendered for it too), square
  // on tall cells, turned by the ring tick; inside only the prayer and clock.
  assert.match(ringTile,/squareRingFrame\(card,R\.id\.widget_ring_tile_frame,size,TILE_CHROME_X,TILE_CHROME_Y\);/);
  assert.match(ringTile,/card\.setImageViewBitmap\(R\.id\.widget_ring_tile_art,prepared\[0\]\);/);
  assert.doesNotMatch(ringTile,/setCountdown|setChronometer/,'no countdown chip on the Mini Çember');
  assert.match(pipe,/\(dirty\[15\]&&installed\[15\]\.length>0\)\)\s*frames\[0\]=PrayerRingBitmapRenderer\.render\(/,
    'the small ring is drawn when only a Mini Çember needs it');
  assert.match(scheduler,/ringHosts=[^;]*inventory\.ids\[15\]\.length;/,'a pinned Mini Çember keeps the ring tick');
  const radius=Number(ring.match(/static final float RADIUS=([\d.]+)f;/)[1]);
  const band=Number(ring.match(/static final float BAND=([\d.]+)f;/)[1]);
  for(const suffix of ['','_light']){
    const xml=read(p+'widget_ring_tile'+suffix+'.xml');
    assert.doesNotMatch(xml,/<Chronometer\b|widget_brand_mark/,'the ring alone, no chip, no mark');
    assert.match(xml,/android:src="@drawable\/widget_ring_track"/);
    for(const id of ['widget_ring_tile_next','widget_ring_tile_time'])
      assert.match(element(xml,id),/android:autoSizeTextType="uniform"[^>]*android:autoSizeMaxTextSize="\d+sp"/,id+' autosizes');
    // The centre box (weights of the frame) stays inside the band and its glow.
    const root=tree(xml),frame=byId(root,'widget_ring_tile_frame');
    const row=frame.children[1],column=row.children[1];
    const across=weight(column)/row.children.reduce((sum,n)=>sum+weight(n),0);
    const lines=column.children.filter(n=>attr(n,'id')).reduce((sum,n)=>sum+weight(n),0)/
      column.children.reduce((sum,n)=>sum+weight(n),0);
    const corner=Math.hypot(across/2,lines/2);
    assert.ok(corner<radius-band*.71,'Mini Çember text box reaches the ring ('+corner.toFixed(3)+')');
  }
}
console.log('Widget Design 14: Kalan Süre, Vakit Saati and Mini Çember 1×1 as families 13–15, registered, '+
  'themed, fitted per launcher size, each tapping into the app with its own request code');
console.log('Widget Design 13: '+stacks+' boxes stack their lines between equal spacers; the scheduler fits and measures each, so the room above, between and below the letters is one');
console.log('Widget Design 9.0: large brand mark, outlined 1×1 with kerahet outline, resizable six-prayer row and column');
console.log('Widget Design 8.0: 11 variants, countdown-first hierarchy, autosized content that fills the launcher cell, ring-proportional centre text and light/dark parity validated');
