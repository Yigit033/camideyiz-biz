import test from 'node:test';
import assert from 'node:assert/strict';
import {DEMO_SCHEDULE} from './prayer.ts';
import {indicativeKerahatWindows} from './timeline.ts';
import {DEFAULT_KERAHAT_COUNTDOWN} from './kerahat.ts';
import {
  prayerSectorLabelAngle,prayerSectorVisualLayout,prayerDialBadge,prayerBadgeInk,currentPrayerArc,
  prayerSectorIconRadius,prayerDialBadgeInk,prayerDialBadgeReach,
  DIAL_BADGE_RADIUS,DIAL_INNER_RIM,DIAL_KERAHET_TRACK,
  kerahatRingWindows,KERAHAT_APPROACH_SECONDS,kerahatCountdown,KERAHAT_ACTIVE_LABEL,
  DIAL_BADGE_DIGIT_HEIGHT,DIAL_BADGE_NAME_HEIGHT,DIAL_BADGE_HALO,prayerDialBadgeHalo,
  DIAL_BADGE_AIR,DIAL_BADGE_MAX_HEIGHT,DIAL_PLAIN,
  DIAL_OVAL,DIAL_PLAIN_RING,DIAL_BAND_OVAL,DIAL_BAND_OVAL_GROW,DIAL_LINE_CARD_HEIGHT,dialBandOvalRing,dialRingOf,
  dialRingArc,dialRingBadgeCentre,dialRingBadges,dialRingEvenPoints,dialRingPoint,dialRingRimEdge,prayerDialHeight,
  dialLook,dialShape,dialModeOf,type DialRing,
  PRAYER_CARD,prayerCardLayout,
  prayerBadgeForeground,PRAYER_BADGE_DARK_INK,PRAYER_BADGE_LIGHT_INK,
} from './prayerWheelPresentation.ts';
import {makeVisualDialSectors,clockSecondsToVisualAngle} from './visualDial.ts';

const schedule={...DEMO_SCHEDULE,isDemo:false,dateISO:'2026-11-15',
  times:[
    {key:'imsak' as const,label:'İmsak',time:'06:15'},
    {key:'gunes' as const,label:'Güneş',time:'07:42'},
    {key:'ogle' as const,label:'Öğle',time:'12:52'},
    {key:'ikindi' as const,label:'İkindi',time:'15:28'},
    {key:'aksam' as const,label:'Akşam',time:'17:52'},
    {key:'yatsi' as const,label:'Yatsı',time:'19:15'},
  ],
};
const sec=(hh:number,mm:number)=>hh*3600+mm*60;
const windows=indicativeKerahatWindows(schedule);
/**
 * Icons and badges both stay upright while the dial turns, so as it turns
 * only the direction between them rotates. At every whole degree of
 * rotation, each icon (the 24-unit box's inscribed circle, its ink) keeps
 * clear of every upright rounded badge.
 */
function assertIconsClearBadges(times:readonly {key:string;label:string;time:string}[]){
  const sectors=makeVisualDialSectors(times as typeof schedule.times);
  const narrowest=Math.min(...sectors.map(item=>item.to-item.from));
  const at=(deg:number,r:number)=>({x:r*Math.sin(deg*Math.PI/180),y:-r*Math.cos(deg*Math.PI/180)});
  const layouts=sectors.map(sector=>prayerSectorVisualLayout(sector.from,sector.to,narrowest));
  for(let turn=0;turn<360;turn++){
    for(const [i,icon] of layouts.entries()){
      const c=at(icon.labelAngle+turn,icon.labelRadius);
      for(const badge of layouts){
        const b=at(badge.clockAngle+turn,badge.clockRadius);
        // Distance from the icon centre to the upright rounded rectangle.
        const corner=badge.clockCorner;
        const qx=Math.max(Math.abs(c.x-b.x)-(badge.clockWidth/2-corner),0);
        const qy=Math.max(Math.abs(c.y-b.y)-(badge.clockHeight/2-corner),0);
        const gap=Math.hypot(qx,qy)-corner;
        assert.ok(gap>=icon.iconSize/2,times[i].label+' icon touches a badge at a '+turn+'° turn');
      }
    }
  }
}
test('Prayer icons sit at the angular midpoint of their own sector',()=>{
  const sectors=makeVisualDialSectors(schedule.times);
  assert.equal(sectors.length,6);
  for(const sector of sectors){
    const angle=prayerSectorLabelAngle(sector.from,sector.to);
    const middle=(sector.from+sector.to)/2;
    assert.ok(angle>sector.from,'label must remain inside');
    assert.ok(angle<sector.to,'label must remain inside');
    assert.equal(angle,middle,'icon must be centered between separator angles');
    const span=sector.to-sector.from;
    assert.ok(angle-sector.from>=Math.min(12,span*.38),
      'keep label inside even a short proportional prayer wedge');
  }
  const tiny=prayerSectorLabelAngle(80,86);
  assert.ok(tiny>80&&tiny<84,
    'even a narrow wedge retains a centered icon');
  assert.throws(()=>prayerSectorLabelAngle(36,32));
});
test('P1 kerahet ring has a 20m amber approach and burgundy active band at exact bounds',()=>{
  const sunrise=windows[0];
  const before=kerahatRingWindows(windows,sunrise.startSeconds-20*60-1);
  assert.equal(before[0].state,'inactive');
  assert.equal(kerahatRingWindows(windows,sunrise.startSeconds-20*60)[0].state,'approaching');
  assert.equal(kerahatRingWindows(windows,sunrise.startSeconds-1)[0].state,'approaching');
  assert.equal(kerahatRingWindows(windows,sunrise.startSeconds)[0].state,'active');
  assert.equal(kerahatRingWindows(windows,sunrise.endSeconds-1)[0].state,'active');
  assert.equal(kerahatRingWindows(windows,sunrise.endSeconds)[0].state,'inactive');
  assert.equal(KERAHAT_APPROACH_SECONDS,1200);
});
test('sunrise, zenith and sunset warnings are independent, approximate and date-sensitive',()=>{
  assert.deepEqual(windows.map(w=>w.kind),['sunrise','zenith','sunset']);
  assert.equal(kerahatRingWindows(windows,sec(12,10))[1].state,'approaching');
  assert.equal(kerahatRingWindows(windows,sec(12,22))[1].state,'active');
  assert.equal(kerahatRingWindows(windows,sec(12,44))[1].state,'active');
  assert.equal(kerahatRingWindows(windows,sec(17,10))[2].state,'active');
  assert.ok(kerahatRingWindows(windows,sec(21,0)).every(w=>w.state==='inactive'));
  assert.equal(kerahatRingWindows([],sec(17,10)).length,0,
    'hidden or unavailable kerahet produces NO warning without source data');
  assert.throws(()=>kerahatRingWindows(windows,-1));
  assert.throws(()=>kerahatRingWindows(windows,86400));
  assert.throws(()=>kerahatRingWindows(windows,sec(12,0),-1));
});

test('boundary clock labels are centered exactly on separators and entirely inside the wheel',()=>{
  const sectors=makeVisualDialSectors(schedule.times);
  for(const s of sectors){
    const layout=prayerSectorVisualLayout(s.from,s.to);
    assert.equal(layout.clockAngle,s.from);
    assert.ok(layout.clockRadius+layout.clockHeight/2<169,
      'clock badges must remain inside outer coloured rim');
    assert.ok(layout.clockRadius-layout.clockHeight/2>108,
      'clock badges must not cross into center medallion');
    assert.ok(layout.labelAngle>s.from&&layout.labelAngle<s.to,
      'icons/names stay within their own angular sector');
  }
  // Owner (29.11.2026): every badge has the same size and font.
  const narrowest=Math.min(...sectors.map(item=>item.to-item.from));
  const fonts=new Set(sectors.map(item=>prayerSectorVisualLayout(item.from,item.to,narrowest).fontSize));
  assert.equal(fonts.size,1,'one name font on the whole dial');
});

test('outer progress tracks active wedge only, including actual next-day İmsak',()=>{
  const sectors=makeVisualDialSectors(schedule.times);
  const p=currentPrayerArc(sec(21,11),schedule.times,sectors,'19:14','06:16')!;
  assert.equal(p.sectorIndex,5);
  assert.equal(p.from,sectors[5].from);
  assert.equal(p.to,360);
  assert.ok(Math.abs(p.progress-116/661)<1e-12);
  assert.ok(p.progressAngle>p.from&&p.progressAngle<p.to);

  const beforeImsak=currentPrayerArc(sec(5,45),schedule.times,sectors,'19:14','06:16')!;
  assert.equal(beforeImsak.sectorIndex,5);
  assert.ok(Math.abs(beforeImsak.progress-631/661)<1e-12);
  assert.ok(beforeImsak.progressAngle<360);

  const atImsak=currentPrayerArc(sec(6,15),schedule.times,sectors,'19:14','06:16')!;
  assert.equal(atImsak.sectorIndex,0);
  assert.equal(atImsak.progress,0);
  const atSunrise=currentPrayerArc(sec(7,42),schedule.times,sectors)!;
  assert.equal(atSunrise.sectorIndex,1);
  assert.equal(atSunrise.progress,0);
  assert.equal(currentPrayerArc(0,[],[]),null);
});

test('kerahet windows retain exact 24-hour proportional dial angles',()=>{
  const sectors=makeVisualDialSectors(schedule.times);

  for(const w of windows){
    const from=clockSecondsToVisualAngle(w.startSeconds,schedule.times,sectors);
    const to=clockSecondsToVisualAngle(w.endSeconds,schedule.times,sectors);
    assert.ok(Math.abs((to-from)-(w.endSeconds-w.startSeconds)/86400*360)<1e-8);
  }
});

test('separator time-name badges and center icons do not overlap on crowded six-prayer day',()=>{
  assertIconsClearBadges(schedule.times);
  // The owner's screenshot (Tuzla, 03.12.2026), İmsak and Akşam at their narrowest.
  assertIconsClearBadges([['imsak','İmsak','06:32'],['gunes','Güneş','08:02'],['ogle','Öğle','12:57'],
    ['ikindi','İkindi','15:21'],['aksam','Akşam','17:42'],['yatsi','Yatsı','19:08']]
    .map(([key,label,time])=>({key,label,time})));
});

test('16 November 2026 wheel keeps icons separated from clock+name badges',()=>{
  const times=[
    {key:'imsak' as const,label:'İmsak',time:'06:16'},
    {key:'gunes' as const,label:'Güneş',time:'07:44'},
    {key:'ogle' as const,label:'Öğle',time:'12:52'},
    {key:'ikindi' as const,label:'İkindi',time:'15:28'},
    {key:'aksam' as const,label:'Akşam',time:'17:51'},
    {key:'yatsi' as const,label:'Yatsı',time:'19:14'},
  ];
  assertIconsClearBadges(times);
  const sectors=makeVisualDialSectors(times);
  for(const key of ['imsak','aksam'] as const){
    const i=times.findIndex(item=>item.key===key);
    const sector=sectors[i];
    const layout=prayerSectorVisualLayout(sector.from,sector.to);
    assert.ok(layout.labelWidth<=48,'narrow names need a compact radial lane');
    assert.ok(layout.labelHeight<=27,'do not clip narrow-sector text with oversized cards');
  }
});

test('clock + prayer name stay on the separator while the icon is centered',()=>{
  for(const sector of makeVisualDialSectors(schedule.times)){
    const layout=prayerSectorVisualLayout(sector.from,sector.to);
    assert.equal(layout.clockAngle,sector.from);
    assert.equal(layout.labelAngle,(sector.from+sector.to)/2);
    assert.ok(layout.clockHeight>=26,'two-line capsule must have enough height for compact labels');
    assert.ok(layout.labelWidth<=24,'inner icon should not cover the clock');
    assert.ok(layout.clockRadius+layout.clockHeight/2<169);
    assert.ok(layout.labelRadius-layout.labelHeight/2>106);
  }
});

test('badges ride the middle of their divider, icons the middle of the band; nothing collides at any rotation',()=>{
  const sectors=makeVisualDialSectors(schedule.times);
  const narrowest=Math.min(...sectors.map(item=>item.to-item.from));
  const middle=106.5+.5*65,threeQuarters=106.5+.75*65;
  for(const sector of sectors){
    const layout=prayerSectorVisualLayout(sector.from,sector.to,narrowest);
    assert.equal(layout.clockRadius,DIAL_BADGE_RADIUS,'clock/name badge in the middle of its divider');
    // Owner (03.12.2026): icons centred; a narrow prayer's icon only as far
    // out as its badges need, never at the old edge position or beyond.
    assert.ok(layout.labelRadius>=middle&&layout.labelRadius<=threeQuarters);
    if(sector.to-sector.from>=30)assert.equal(layout.labelRadius,middle,sector.key+' icon centred');
    assert.equal(layout.clockAngle,sector.from,'time/name belongs to divider');
    assert.equal(layout.labelAngle,(sector.from+sector.to)/2,'icon belongs to wedge centre');
    assert.ok(layout.clockRadius+layout.clockHeight/2<169&&layout.clockRadius-layout.clockHeight/2>108);
    assert.ok(layout.labelRadius+layout.labelHeight/2<=168,'icon stays inside the coloured band');
    // Both baselines inside the badge; owner (06.12.2026): the name on
    // top, the clock under it.
    assert.ok(layout.clockNameBaseline>0&&layout.clockNameBaseline<layout.clockTimeBaseline&&
      layout.clockTimeBaseline<layout.clockHeight);
  }
  // The dial turns through every angle, so the two closest badges must clear
  // each other in the worst direction: chord ≥ the rounded box's diagonal.
  for(const minutes of [70,78,85,100,140]){
    const badge=prayerDialBadge(minutes*.25);
    const chord=2*badge.radius*Math.sin(minutes*.25/2*Math.PI/180);
    const effective=Math.hypot(badge.width,badge.height)-2*(Math.SQRT2-1)*badge.corner;
    assert.ok(effective<=chord||badge.height===22,'badges collide at '+minutes+' min');
  }
  assert.ok(prayerDialBadge(85*.25).timeFont>10.1,'a tick larger than the old 10.1 clock');
});
test('a badge: the name over its clock, three equal spaces round them, a thin halo round both',()=>{
  for(const minutes of [70,85,140]){
    const badge=prayerDialBadge(minutes*.25);
    // Fonts unchanged: the clock .358 of the badge, the name .87 of it.
    assert.ok(Math.abs(badge.timeFont-badge.height*.358)<1e-9);
    assert.ok(Math.abs(badge.nameFont-badge.timeFont*.87)<1e-9);
    const top=badge.nameBaseline-badge.nameFont*DIAL_BADGE_NAME_HEIGHT;
    const between=badge.timeBaseline-badge.timeFont*DIAL_BADGE_DIGIT_HEIGHT-badge.nameBaseline;
    const bottom=badge.height-badge.timeBaseline;
    // Owner (04.12.2026): the three yellow lines of equal height.
    assert.ok(Math.abs(top-between)<1e-9&&Math.abs(between-bottom)<1e-9,'equal: '+[top,between,bottom]);
    assert.ok(Math.abs(top-badge.space)<1e-9);
    // ğ's tail (about .22 em under the baseline) stays clear of the
    // digits under it, and the dots of İ and Ö (up to .93 em) inside the
    // badge's top space.
    assert.ok(badge.nameFont*.22<between,'tail of ğ clear of the digits');
    assert.ok(badge.nameFont*(.93-DIAL_BADGE_NAME_HEIGHT)<top,'dots of İ, Ö inside the badge');
  }
  assert.equal(DIAL_BADGE_HALO,.14);
  assert.equal(prayerDialBadgeHalo('#081A26'),'rgba(255,250,238,0.82)','near-white round a dark ink');
  assert.equal(prayerDialBadgeHalo('#EAF2FB'),'rgba(8,26,38,0.6)','deep round a light ink');
  assert.throws(()=>prayerDialBadgeHalo('black'));
});
test('inner red ring responds exactly to the user-selected noon duration',()=>{
  const sectors=makeVisualDialSectors(schedule.times);
  const defaults=indicativeKerahatWindows(schedule);
  const customized=indicativeKerahatWindows(schedule,{preNoonMinutes:10});
  const a=defaults[1],b=customized[1];
  assert.equal((a.endSeconds-a.startSeconds)/60,30);
  assert.equal((b.endSeconds-b.startSeconds)/60,10);
  const aFrom=clockSecondsToVisualAngle(a.startSeconds,schedule.times,sectors);
  const aTo=clockSecondsToVisualAngle(a.endSeconds,schedule.times,sectors);
  const bFrom=clockSecondsToVisualAngle(b.startSeconds,schedule.times,sectors);
  const bTo=clockSecondsToVisualAngle(b.endSeconds,schedule.times,sectors);
  assert.equal(aTo,bTo,'same exact noon endpoint on the dial');
  assert.ok(Math.abs((aTo-aFrom)-7.5)<1e-9,'30-minute overlay spans 7.5°');
  assert.ok(Math.abs((bTo-bFrom)-2.5)<1e-9,'10-minute overlay spans 2.5°');
  assert.equal(kerahatRingWindows(defaults,sec(12,30))[1].state,'active');
  assert.equal(kerahatRingWindows(customized,sec(12,30))[1].state,'approaching');
  assert.equal(kerahatRingWindows(customized,sec(12,20))[1].state,'inactive');
  assert.equal(kerahatRingWindows(defaults,sec(12,52))[1].state,'inactive');
});

test('all six exact prayer-colour clock badges meet WCAG small-caption contrast',()=>{
  const sectorColours={
    imsak:'#4A86D1',gunes:'#E6C478',ogle:'#22B4E8',
    ikindi:'#D8933B',aksam:'#C06A3E',yatsi:'#2F4E96',
  } as const;
  function luminance(hex:string){
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
      .map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));
    return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
  }
  for(const [name,bg] of Object.entries(sectorColours)){
    const ink=prayerBadgeForeground(bg);
    const l1=luminance(bg),l2=luminance(ink);
    const ratio=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);
    assert.ok(ratio>=4.5,name+' has insufficient clock/name contrast: '+ratio);
  }
  // Badge text in each prayer's own colour family, never plain white/black,
  // still at least 4.5:1.
  for(const [name,bg] of Object.entries(sectorColours)){
    const ink=prayerBadgeInk(bg);
    assert.notEqual(ink,PRAYER_BADGE_LIGHT_INK,name+' takes a tint, not white');
    const l1=luminance(bg),l2=luminance(ink);
    assert.ok((Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)>=4.5,name+' tinted ink contrast');
  }
  assert.equal(prayerBadgeForeground(sectorColours.imsak),PRAYER_BADGE_DARK_INK);
  assert.equal(prayerBadgeForeground(sectorColours.yatsi),PRAYER_BADGE_LIGHT_INK);
  assert.throws(()=>prayerBadgeForeground('orange'),RangeError);
});

test('morning: from sunrise, "Kerahetin çıkmasına" counts down to the end of the window',()=>{
  const [sunrise]=windows;
  // No notice before it: "Güneşe kalan" already counts to sunrise.
  assert.equal(kerahatCountdown(windows,sunrise.startSeconds-1),null);
  const length=sunrise.endSeconds-sunrise.startSeconds;
  assert.equal(length,45*60,'45 minutes by default');
  assert.deepEqual(kerahatCountdown(windows,sunrise.startSeconds),
    {state:'active',kind:'sunrise',label:'Kerahetin çıkmasına',clock:'45:00',seconds:length});
  assert.deepEqual(kerahatCountdown(windows,sunrise.endSeconds-(15*60+27)),
    {state:'active',kind:'sunrise',label:'Kerahetin çıkmasına',clock:'15:27',seconds:927});
  assert.equal(kerahatCountdown(windows,sunrise.endSeconds-.4)?.clock,'00:01','seconds round up');
  assert.equal(kerahatCountdown(windows,sunrise.endSeconds),null,'gone when the window ends');
  // Turned off: the window still reads "Kerahet vakti", on one line.
  assert.deepEqual(kerahatCountdown(windows,sunrise.startSeconds+60,{...DEFAULT_KERAHAT_COUNTDOWN,sunrise:false}),
    {state:'active',kind:'sunrise',label:KERAHAT_ACTIVE_LABEL,clock:null,seconds:length-60});
  // An hour or more reads H:MM:SS.
  const long=[{...sunrise,startSeconds:sec(7,0),endSeconds:sec(8,5)}];
  assert.equal(kerahatCountdown(long,sec(7,0))?.clock,'1:05:00');
  assert.equal(kerahatCountdown([],sec(12,40)),null);
});

test('before Öğle and Akşam: "Kerahete kalan" from 30 and 60 minutes before, then "Kerahet vakti"',()=>{
  const zenith=windows.find(window=>window.kind==='zenith')!;
  const sunset=windows.find(window=>window.kind==='sunset')!;
  assert.deepEqual({...DEFAULT_KERAHAT_COUNTDOWN},{sunrise:true,zenith:true,zenithLead:30,sunset:true,sunsetLead:60});
  // Öğle: 30 minutes before, not a second earlier.
  assert.equal(kerahatCountdown(windows,zenith.startSeconds-30*60-1),null);
  assert.deepEqual(kerahatCountdown(windows,zenith.startSeconds-30*60),
    {state:'approaching',kind:'zenith',label:'Kerahete kalan',clock:'30:00',seconds:1800});
  assert.equal(kerahatCountdown(windows,zenith.startSeconds-125)?.clock,'02:05');
  // İkindi (the window before Akşam): 60 minutes before.
  assert.equal(kerahatCountdown(windows,sunset.startSeconds-60*60-1),null);
  assert.deepEqual(kerahatCountdown(windows,sunset.startSeconds-60*60),
    {state:'approaching',kind:'sunset',label:'Kerahete kalan',clock:'1:00:00',seconds:3600});
  assert.equal(kerahatCountdown(windows,sunset.startSeconds-59*60-59)?.clock,'59:59');
  // While they last: one line, no clock (it would repeat the "… kalan" one).
  for(const window of [zenith,sunset]){
    const mid=(window.startSeconds+window.endSeconds)/2;
    assert.deepEqual(kerahatCountdown(windows,mid),{state:'active',kind:window.kind,
      label:KERAHAT_ACTIVE_LABEL,clock:null,seconds:Math.ceil(window.endSeconds-mid)});
    assert.equal(kerahatCountdown(windows,window.endSeconds),null,'gone when it ends');
  }
  assert.equal(KERAHAT_ACTIVE_LABEL,'Kerahet vakti');
  // The person's own leads (20 and 40) and switches.
  const mine={...DEFAULT_KERAHAT_COUNTDOWN,zenithLead:20,sunsetLead:40};
  assert.equal(kerahatCountdown(windows,zenith.startSeconds-21*60,mine),null);
  assert.equal(kerahatCountdown(windows,zenith.startSeconds-20*60,mine)?.clock,'20:00');
  assert.equal(kerahatCountdown(windows,sunset.startSeconds-41*60,mine),null);
  assert.equal(kerahatCountdown(windows,sunset.startSeconds-40*60,mine)?.clock,'40:00');
  const off={...DEFAULT_KERAHAT_COUNTDOWN,zenith:false,sunset:false};
  assert.equal(kerahatCountdown(windows,zenith.startSeconds-60,off),null);
  assert.equal(kerahatCountdown(windows,sunset.startSeconds-60,off),null);
  assert.equal(kerahatCountdown(windows,(zenith.startSeconds+zenith.endSeconds)/2,off)?.label,'Kerahet vakti',
    'the window itself is still named');
  assert.throws(()=>kerahatCountdown(windows,86400));
});

test('the dial badges keep clear of the inner rim and the kerahet track',()=>{
  for(const narrowest of [15,21.5,30,45]){
    const badge=prayerDialBadge(narrowest);
    const reach=prayerDialBadgeReach(badge);
    assert.ok(DIAL_BADGE_RADIUS-reach>=DIAL_INNER_RIM+DIAL_BADGE_AIR.inner-1e-9,'badge off the inner circle');
    assert.ok(DIAL_BADGE_RADIUS+reach<=DIAL_KERAHET_TRACK-DIAL_BADGE_AIR.outer+1e-9,'badge clear of the kerahet marks');
  }
  // Owner (06.12.2026): a little larger, grown toward the outer ring.
  const tallest=prayerDialBadge(45);
  assert.equal(tallest.height,DIAL_BADGE_MAX_HEIGHT);
  assert.ok(tallest.height>=29*1.09,'about a tenth larger than the old 29');
  assert.ok(DIAL_BADGE_RADIUS>(DIAL_INNER_RIM+DIAL_KERAHET_TRACK)/2,'moved toward the outer ring');
  // The largest badge fills its stretch: no room left for a bigger one.
  const fits=(height:number)=>prayerDialBadgeReach({width:height*1.32,height,corner:height*.3});
  assert.ok(DIAL_BADGE_RADIUS-fits(DIAL_BADGE_MAX_HEIGHT+.2)<DIAL_INNER_RIM+DIAL_BADGE_AIR.inner);
});
test('a narrow prayer moves its icon out just enough to clear both badges',()=>{
  const middle=106.5+.5*65,outermost=106.5+.75*65;
  // Wide prayers: centred.
  for(const w of [35.3,36,73.8,171])assert.equal(prayerSectorIconRadius(w,21.5),middle);
  // The owner's screenshot (Tuzla, 03.12.2026): İmsak 22.5°, Akşam 21.5°.
  for(const w of [21.5,22.5]){
    const r=prayerSectorIconRadius(w,21.5);
    assert.ok(r>middle&&r<=outermost+1e-9,w+'°: off the centre, never past the edge');
    // Exactly as far from either divider's badge as the badge's reach, the
    // icon's half size and 2 units of air.
    const half=w/2*Math.PI/180;
    const toBadge=Math.hypot(r*Math.cos(half)-DIAL_BADGE_RADIUS,r*Math.sin(half));
    assert.ok(Math.abs(toBadge-(prayerDialBadgeReach(prayerDialBadge(21.5))+12+2))<1e-9);
  }
  assert.ok(prayerSectorIconRadius(22.5,21.5)<prayerSectorIconRadius(21.5,21.5),'narrower moves further out');
  assert.equal(prayerSectorIconRadius(5,5),outermost,'never beyond the old edge position');
  assert.throws(()=>prayerSectorIconRadius(0));
});
test('every dial badge reads in a dark ink, Yatsı included',()=>{
  // Owner (03.12.2026): Yatsı's badge text dark like the other five.
  assert.equal(prayerDialBadgeInk('#2F4E96'),'#081A26');
  for(const color of ['#4A86D1','#E9C98A','#5BB7E8','#E3A04F','#D9734A'])
    assert.equal(prayerDialBadgeInk(color),prayerBadgeInk(color),'unchanged where already dark');
});

test('the prayer cards: icon, name and clock with four equal spaces, a size larger',()=>{
  const card=prayerCardLayout(56,'İkindi','15:21');
  assert.equal(PRAYER_CARD.nameFont,13,'was 11.6');
  assert.equal(PRAYER_CARD.timeFont,14,'was 12.2');
  const top=card.iconTop;
  const iconToName=card.nameBaseline-PRAYER_CARD.nameFont*DIAL_BADGE_NAME_HEIGHT-(card.iconTop+PRAYER_CARD.icon);
  const nameToClock=card.timeBaseline-PRAYER_CARD.timeFont*DIAL_BADGE_DIGIT_HEIGHT-card.nameBaseline;
  const bottom=PRAYER_CARD.height-card.timeBaseline;
  for(const gap of [iconToName,nameToClock,bottom])assert.ok(Math.abs(gap-top)<1e-9,'equal: '+[top,iconToName,nameToClock,bottom]);
  assert.ok(top>5,'room to breathe');
  // ğ's tail fits the space under the name; the full sizes fit a 56pt card.
  assert.ok(PRAYER_CARD.nameFont*.22<nameToClock);
  assert.equal(card.nameFont,13);assert.equal(card.timeFont,14);
  // A narrow card shrinks the long line to fit, never below 82%, and the
  // rows stay where they are.
  const narrow=prayerCardLayout(44,'İkindi','15:21');
  assert.ok(narrow.nameFont<13&&narrow.nameFont>=13*.82-1e-9);
  assert.equal(narrow.nameBaseline,card.nameBaseline);
});

const LINE_RINGS:readonly [string,DialRing][]=[['Çember · Daire',DIAL_PLAIN_RING],['Çember · Elips',DIAL_OVAL]];
/** The air between a rounded card centred at `c` and the point `p`. */
function cardGap(b:DialRing['badge'],c:{x:number;y:number},p:{x:number;y:number}){
  return Math.hypot(Math.max(0,Math.abs(p.x-c.x)-b.width/2+b.corner),
    Math.max(0,Math.abs(p.y-c.y)-b.height/2+b.corner))-b.corner;
}

test('the four dials: Halka or Çember, on a Daire or an Elips',()=>{
  assert.deepEqual((['full','plain','oval','bandOval'] as const).map(mode=>[dialLook(mode),dialShape(mode)]),
    [['band','circle'],['line','circle'],['line','oval'],['band','oval']]);
  for(const mode of ['full','plain','oval','bandOval'] as const)
    assert.equal(dialModeOf(dialLook(mode),dialShape(mode)),mode);
  assert.equal(prayerDialHeight(350,'full'),350);
  assert.equal(prayerDialHeight(350,'plain'),350);
  assert.equal(prayerDialHeight(350,'oval'),350*DIAL_OVAL.height/360);
  assert.equal(prayerDialHeight(350,'bandOval'),350*DIAL_BAND_OVAL.height/360);
  assert.equal(dialRingOf('plain'),DIAL_PLAIN_RING);
  assert.equal(dialRingOf('oval'),DIAL_OVAL);
});

test('Çember (Notlar-2): every card the same air off the rim at every turn, as large on the oval as on the circle',()=>{
  // "Alanlar eşit büyüklükte olsun ve çembere mesafesi aynı olsun"; on the
  // oval "kart büyüklükleri aynı kalacak".
  assert.equal(DIAL_PLAIN_RING.badge.height,DIAL_LINE_CARD_HEIGHT);
  assert.equal(DIAL_OVAL.badge,DIAL_PLAIN_RING.badge);
  assert.ok(DIAL_LINE_CARD_HEIGHT>DIAL_BADGE_MAX_HEIGHT,'larger than the full dial’s');
  assert.equal(DIAL_PLAIN_RING.rx,106);assert.equal(DIAL_PLAIN_RING.ry,106);
  assert.ok(DIAL_OVAL.rx/DIAL_OVAL.ry>1.35,'a true oval');
  assert.equal(DIAL_OVAL.cy,DIAL_OVAL.height/2,'the oval in the middle of its canvas');
  for(const [name,g] of LINE_RINGS){
    const b=g.badge;
    assert.ok(Math.abs(b.space*3+b.timeFont*DIAL_BADGE_DIGIT_HEIGHT+b.nameFont*DIAL_BADGE_NAME_HEIGHT-b.height)<1e-9,'three equal spaces');
    for(let angle=0;angle<360;angle+=1){
      const c=dialRingBadgeCentre(g,angle);
      assert.ok(c.x-b.width/2>=2-1e-9&&c.x+b.width/2<=g.width-2+1e-9,name+' '+angle+'°: inside, across');
      assert.ok(c.y-b.height/2>=2-1e-9&&c.y+b.height/2<=g.height-2+1e-9,name+' '+angle+'°: inside, down');
      let nearest=Infinity;
      for(let a=0;a<360;a+=.1)nearest=Math.min(nearest,cardGap(b,c,dialRingRimEdge(g,a)));
      assert.ok(Math.abs(nearest-g.gap)<.02,name+' '+angle+'°: '+nearest.toFixed(2)+' off the rim, not '+g.gap);
      const edge=dialRingRimEdge(g,angle),on=dialRingPoint(g,angle,0);
      assert.ok(Math.abs(Math.hypot(edge.x-on.x,edge.y-on.y)-g.rim/2)<1e-9,'the leader leaves the rim');
    }
  }
});

/** Real days the dials must carry: the narrowest prayers of the year, east
 * and west, winter and summer. */
const OVAL_DAYS:Record<string,readonly string[]>={
  'İstanbul, December':['06:36','08:07','13:00','15:22','17:43','19:09'],
  'İstanbul, June':['03:21','05:28','13:10','17:12','20:39','22:31'],
  'Kars, June':['02:41','04:42','12:20','16:20','19:52','21:47'],
  'Edirne, June':['03:23','05:36','13:22','17:27','21:00','22:58'],
  'Van, December':['05:40','07:08','11:58','14:23','16:43','18:05'],
  'the demo day':schedule.times.map(item=>item.time),
};
const ovalTimes=(clocks:readonly string[])=>schedule.times.map((item,i)=>({...item,time:clocks[i]}));

/** Every dial that stands still, on every hard day, at every half degree of
 * the day's turn: no two cards closer than `air`, all inside the canvas, a
 * short glide from their own time, never a jump. */
function glideRound(name:string,g:DialRing,clocks:readonly string[],stray:number){
  const b=g.badge;
  const angles=makeVisualDialSectors(ovalTimes(clocks)).map(item=>item.from);
  let previous:{x:number;y:number}[]|null=null;
  for(let rotation=0;rotation<=360;rotation+=.5){
    const cards=dialRingBadges(g,angles,rotation);
    cards.forEach((card,i)=>{
      for(let j=i+1;j<cards.length;j++){
        const other=cards[j];
        const air=Math.max(Math.abs(card.x-other.x)-b.width,Math.abs(card.y-other.y)-b.height);
        assert.ok(air>=g.air-.05,name+' at '+rotation+'°: cards '+i+' and '+j+' '+air.toFixed(2)+' apart');
      }
      assert.ok(card.x-b.width/2>=2-1e-9&&card.x+b.width/2<=g.width-2+1e-9,name+': inside');
      assert.ok(card.y-b.height/2>=2-1e-9&&card.y+b.height/2<=g.height-2+1e-9,name+': inside');
      const own=dialRingBadgeCentre(g,angles[i]+rotation);
      assert.ok(Math.hypot(own.x-card.x,own.y-card.y)<=stray,name+': card '+i+' strays '+
        Math.hypot(own.x-card.x,own.y-card.y).toFixed(1));
    });
    if(previous)cards.forEach((card,i)=>assert.ok(
      Math.hypot(card.x-previous![i].x,card.y-previous![i].y)<4,name+' at '+rotation+'°: card '+i+' jumps'));
    previous=cards;
  }
}

test('Çember: as the day turns the cards glide round the rim, never touching',()=>{
  for(const [day,clocks] of Object.entries(OVAL_DAYS))
    for(const [name,g] of LINE_RINGS)glideRound(name+', '+day,g,clocks,16);
  // Same day, same turn: the same places (no state between frames).
  const angles=makeVisualDialSectors(schedule.times).map(item=>item.from);
  const once=dialRingBadges(DIAL_OVAL,angles,123.4),round=dialRingBadges(DIAL_OVAL,angles,123.4+360);
  once.forEach((card,i)=>assert.ok(Math.hypot(card.x-round[i].x,card.y-round[i].y)<1e-9));
});

test('Çember: only the inner kerahet mark, inside the rim, clear of the medallion’s dots',()=>{
  // Notlar-2: "sade halinde kerahet çemberini göster dediğimizde sadece
  // kerahet çemberinin içini göstermeli".
  const k=DIAL_PLAIN.kerahetWidth;
  const half=Math.max(k.active+k.contour,k.glow)/2;
  for(const [,g] of LINE_RINGS){
    assert.ok(g.kerahetInner<0&&g.medallion.dots<g.medallion.inner&&g.medallion.inner<g.medallion.outer&&g.medallion.outer<0);
    assert.ok(g.kerahetInner<-g.rim/2&&g.kerahetInner+k.active/2<=0,'just inside the rim');
    assert.ok(g.kerahetInner-half>g.medallion.dots-1,'the dots stay clear');
    assert.equal(Object.keys(g).includes('kerahetOuter'),false);
  }
  // An arc along the ring: its two ends on the grown oval, the short or long way.
  const g=DIAL_OVAL;
  const short=dialRingArc(g,80,120,g.kerahetInner),long=dialRingArc(g,10,250,g.kerahetInner);
  const end=dialRingPoint(g,120,g.kerahetInner);
  assert.match(short,new RegExp(' A '+(g.rx+g.kerahetInner)+' '+(g.ry+g.kerahetInner)+' 0 0 1 '));
  assert.ok(short.endsWith(end.x.toFixed(2)+' '+end.y.toFixed(2)));
  assert.match(long,/ 0 1 1 /);
  // The gold dots: evenly spaced by length, all on their oval.
  const dots=dialRingEvenPoints(g,36,g.medallion.dots);
  assert.equal(dots.length,36);
  const steps=dots.map((dot,i)=>{const next=dots[(i+1)%36];return Math.hypot(next.x-dot.x,next.y-dot.y);});
  assert.ok(Math.max(...steps)-Math.min(...steps)<.35,'even');
  for(const dot of dots){
    const x=(dot.x-g.cx)/(g.rx+g.medallion.dots),y=(dot.y-g.cy)/(g.ry+g.medallion.dots);
    assert.ok(Math.abs(x*x+y*y-1)<1e-6);
  }
  // On the circle the dots are the round medallion's, ten degrees apart.
  const round=dialRingEvenPoints(DIAL_PLAIN_RING,36,DIAL_PLAIN_RING.medallion.dots);
  round.forEach((dot,i)=>{
    const p=dialRingPoint(DIAL_PLAIN_RING,i*10,DIAL_PLAIN_RING.medallion.dots);
    assert.ok(Math.hypot(dot.x-p.x,dot.y-p.y)<.05);
  });
  assert.throws(()=>dialRingEvenPoints(g,0,0));
});

test('Halka · Elips (Notlar-2): the full dial’s band on an oval, its cards riding the band',()=>{
  const g=DIAL_BAND_OVAL,grow=DIAL_BAND_OVAL_GROW;
  assert.ok(g.rx/g.ry>1.3,'a true oval');
  assert.equal(g.cy,g.height/2);
  assert.equal(g.ride,DIAL_BADGE_RADIUS-106,'the full dial’s card radius');
  // The outer rim inside the canvas.
  assert.ok(g.cx+g.rx+grow.outerRim+1<=g.width-2+1e-9&&g.cy+g.ry+grow.outerRim+1<=g.height-2+1e-9);
  // The band as wide as the full dial’s, between the rim and the kerahet track.
  assert.equal(grow.band,139-106);assert.equal(grow.bandWidth,58);assert.equal(grow.kerahet,161-106);
  // Every hard day, the day's full-dial card: never touching, inside.
  for(const [day,clocks] of Object.entries(OVAL_DAYS)){
    const sectors=makeVisualDialSectors(ovalTimes(clocks));
    const badge=prayerDialBadge(Math.min(...sectors.map(item=>item.to-item.from)));
    const ring=dialBandOvalRing(badge);
    assert.equal(ring.height,g.height,'one canvas whatever the day');
    glideRound('Halka · Elips, '+day,ring,clocks,16);
  }
  // A card never reaches the rim or the kerahet track.
  const b=g.badge;
  for(let angle=0;angle<360;angle+=1){
    const c=dialRingBadgeCentre(g,angle);
    let rim=Infinity,track=Infinity;
    for(let a=0;a<360;a+=.5){
      rim=Math.min(rim,cardGap(b,c,dialRingRimEdge(g,a)));
      track=Math.min(track,cardGap(b,c,dialRingPoint(g,a,DIAL_KERAHET_TRACK-106)));
    }
    assert.ok(rim>=1,angle+'°: off the rim '+rim.toFixed(2));
    assert.ok(track>=.5,angle+'°: off the kerahet track '+track.toFixed(2));
  }
});
