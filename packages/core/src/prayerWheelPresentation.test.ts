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
  DIAL_BADGE_AIR,DIAL_BADGE_MAX_HEIGHT,DIAL_PLAIN,DIAL_PLAIN_BADGE_RADIUS,prayerPlainDialBadge,
  DIAL_OVAL,DIAL_OVAL_ASPECT,dialOvalArc,dialOvalBadgeCentre,dialOvalBadges,dialOvalEvenPoints,dialOvalPoint,
  dialOvalRimEdge,prayerDialHeight,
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

test('Sade: the badges stand outside the gold rim, tied to it by leaders, the kerahet ring hugging the rim',()=>{
  const sectors=makeVisualDialSectors(schedule.times);
  const narrowest=Math.min(...sectors.map(item=>item.to-item.from));
  for(const sector of sectors){
    const layout=prayerSectorVisualLayout(sector.from,sector.to,narrowest,'plain');
    assert.equal(layout.clockAngle,sector.from,'on its divider, as on the full dial');
    assert.equal(layout.clockRadius,DIAL_PLAIN_BADGE_RADIUS);
    assert.ok(layout.clockNameBaseline<layout.clockTimeBaseline&&layout.clockTimeBaseline<layout.clockHeight);
  }
  const k=DIAL_PLAIN.kerahetWidth;
  // The outer kerahet track sits outside the gold rim (106, 2.2 wide),
  // glow and contour included; the leaders grow out of the rim itself.
  const track=Math.max(k.active+k.contour,k.glow)/2;
  assert.ok(DIAL_PLAIN.kerahetRadius-track>=106+1.1,'off the rim');
  assert.equal(DIAL_PLAIN.leaderFrom,DIAL_INNER_RIM,'leaders start on the rim');
  for(const degrees of [12,15,21.5,30,45,60]){
    const badge=prayerPlainDialBadge(degrees);
    const reach=prayerDialBadgeReach(badge);
    // Inside the dial's square at any rotation; a visible leader at any rotation.
    assert.ok(badge.radius+reach<=DIAL_PLAIN.edge+1e-9,degrees+'°: inside the dial');
    assert.ok(badge.radius-reach-DIAL_PLAIN.leaderFrom>=20,degrees+'°: a leader of at least 20 units');
    assert.ok(badge.radius-reach-(DIAL_PLAIN.kerahetRadius+track)>=8,degrees+'°: a kerahet mark never under a badge');
    // Two neighbours clear each other at any rotation.
    const chord=2*badge.radius*Math.sin(degrees/2*Math.PI/180);
    const effective=Math.hypot(badge.width,badge.height)-2*(Math.SQRT2-1)*badge.corner;
    assert.ok(effective<=chord||badge.height===22,degrees+'°: badges collide');
    assert.ok(Math.abs(badge.space*3+badge.timeFont*DIAL_BADGE_DIGIT_HEIGHT+badge.nameFont*DIAL_BADGE_NAME_HEIGHT-badge.height)<1e-9);
  }
  // No icon to clear: as large as the full dial's at least.
  assert.equal(prayerPlainDialBadge(45).height,DIAL_PLAIN.maxHeight);
  for(const degrees of [15,21.5,30,45])
    assert.ok(prayerPlainDialBadge(degrees).height>=prayerDialBadge(degrees).height,degrees+'°');
  assert.throws(()=>prayerPlainDialBadge(0));
});

/** Real days the oval must carry: the narrowest prayers of the year, east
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

test('Elips: a wide oval, two thirds of the round dial’s height, cards clear of the canvas edge',()=>{
  assert.ok(DIAL_OVAL.rx/DIAL_OVAL.ry>1.6&&DIAL_OVAL.rx/DIAL_OVAL.ry<1.75,'about 1.7 to 1');
  assert.ok(DIAL_OVAL_ASPECT>.6&&DIAL_OVAL_ASPECT<.7,'two thirds of the round dial');
  assert.equal(prayerDialHeight(350,'oval'),350*DIAL_OVAL_ASPECT);
  assert.equal(prayerDialHeight(350,'plain'),350);
  assert.equal(prayerDialHeight(350,'full'),350);
  assert.equal(DIAL_OVAL.cy,DIAL_OVAL.height/2,'the oval in the middle of its canvas');
  const b=DIAL_OVAL.badge;
  assert.equal(b.height,28);
  assert.ok(Math.abs(b.space*3+b.timeFont*DIAL_BADGE_DIGIT_HEIGHT+b.nameFont*DIAL_BADGE_NAME_HEIGHT-b.height)<1e-9,'three equal spaces');
  for(let angle=0;angle<360;angle+=.25){
    const c=dialOvalBadgeCentre(angle);
    assert.ok(c.x-b.width/2>=2-1e-9&&c.x+b.width/2<=DIAL_OVAL.width-2+1e-9,angle+'°: inside, across');
    assert.ok(c.y-b.height/2>=2-1e-9&&c.y+b.height/2<=DIAL_OVAL.height-2+1e-9,angle+'°: inside, down');
    // The card's nearest point keeps its air off the rim's outer edge.
    let nearest=Infinity;
    for(let a=0;a<360;a+=.5){
      const p=dialOvalRimEdge(a);
      // To the rounded card: its inner box less the corner.
      nearest=Math.min(nearest,Math.hypot(Math.max(0,Math.abs(p.x-c.x)-b.width/2+b.corner),
        Math.max(0,Math.abs(p.y-c.y)-b.height/2+b.corner))-b.corner);
    }
    assert.ok(nearest>=DIAL_OVAL.gap-.05,angle+'°: '+nearest.toFixed(2)+' off the rim');
    // The leader leaves the rim's outer edge.
    const edge=dialOvalRimEdge(angle),on=dialOvalPoint(angle,0);
    assert.ok(Math.abs(Math.hypot(edge.x-on.x,edge.y-on.y)-DIAL_OVAL.rim/2)<1e-9);
  }
});

test('Elips: as the day turns the cards glide round the oval, never touching, never over a kerahet mark',()=>{
  const b=DIAL_OVAL.badge;
  const k=DIAL_PLAIN.kerahetWidth;
  const track=Math.max(k.active/2+k.contour/2,k.glow/2);
  for(const [day,clocks] of Object.entries(OVAL_DAYS)){
    const angles=makeVisualDialSectors(ovalTimes(clocks)).map(item=>item.from);
    let previous:{x:number;y:number}[]|null=null;
    for(let rotation=0;rotation<=360;rotation+=.5){
      const cards=dialOvalBadges(angles,rotation);
      cards.forEach((card,i)=>{
        for(let j=i+1;j<cards.length;j++){
          const other=cards[j];
          const air=Math.max(Math.abs(card.x-other.x)-b.width,Math.abs(card.y-other.y)-b.height);
          assert.ok(air>=DIAL_OVAL.air-.05,day+' at '+rotation+'°: cards '+i+' and '+j+' '+air.toFixed(2)+' apart');
        }
        assert.ok(card.x-b.width/2>=2-1e-9&&card.x+b.width/2<=DIAL_OVAL.width-2+1e-9,day+': inside');
        assert.ok(card.y-b.height/2>=2-1e-9&&card.y+b.height/2<=DIAL_OVAL.height-2+1e-9,day+': inside');
        // A card stays by its own time: a short glide, never round the oval.
        const own=dialOvalBadgeCentre(angles[i]+rotation);
        assert.ok(Math.hypot(own.x-card.x,own.y-card.y)<=12,day+': card '+i+' strays');
        // The outer kerahet oval (glow and contour included) stays off every card.
        for(let a=0;a<360;a+=1){
          const p=dialOvalPoint(a,DIAL_OVAL.kerahetOuter);
          const gap=Math.hypot(Math.max(0,Math.abs(p.x-card.x)-b.width/2),Math.max(0,Math.abs(p.y-card.y)-b.height/2));
          assert.ok(gap>=track+.5,day+': a kerahet mark under card '+i);
        }
      });
      // Smoothly: half a degree of turning moves no card more than a few units.
      if(previous)cards.forEach((card,i)=>assert.ok(
        Math.hypot(card.x-previous![i].x,card.y-previous![i].y)<4,day+' at '+rotation+'°: card '+i+' jumps'));
      previous=cards;
    }
  }
  // Same day, same turn: the same places (no state between frames).
  const angles=makeVisualDialSectors(schedule.times).map(item=>item.from);
  const once=dialOvalBadges(angles,123.4),round=dialOvalBadges(angles,123.4+360);
  once.forEach((card,i)=>assert.ok(Math.hypot(card.x-round[i].x,card.y-round[i].y)<1e-9));
});

test('Elips: the kerahet ring, one mark each side of the rim, and the medallion’s rings inside',()=>{
  const k=DIAL_PLAIN.kerahetWidth;
  const outer=Math.max(k.active+k.contour,k.glow)/2;
  assert.ok(DIAL_OVAL.kerahetOuter-outer>=DIAL_OVAL.rim/2,'the outer mark off the rim');
  assert.equal(DIAL_OVAL.kerahetOuter,DIAL_PLAIN.kerahetRadius-106,'as on Sade');
  assert.ok(DIAL_OVAL.kerahetInner<0&&DIAL_OVAL.medallion.dots<DIAL_OVAL.medallion.inner&&
    DIAL_OVAL.medallion.inner<DIAL_OVAL.medallion.outer&&DIAL_OVAL.medallion.outer<0);
  // An arc on the oval: its two ends on the grown oval, the short or long way.
  const short=dialOvalArc(80,120,DIAL_OVAL.kerahetOuter),long=dialOvalArc(10,250,DIAL_OVAL.kerahetInner);
  const end=dialOvalPoint(120,DIAL_OVAL.kerahetOuter);
  assert.match(short,new RegExp(' A '+(DIAL_OVAL.rx+DIAL_OVAL.kerahetOuter)+' '+(DIAL_OVAL.ry+DIAL_OVAL.kerahetOuter)+' 0 0 1 '));
  assert.ok(short.endsWith(end.x.toFixed(2)+' '+end.y.toFixed(2)));
  assert.match(long,/ 0 1 1 /);
  // The gold dots: evenly spaced by length, all on their oval.
  const dots=dialOvalEvenPoints(36,DIAL_OVAL.medallion.dots);
  assert.equal(dots.length,36);
  const steps=dots.map((dot,i)=>{const next=dots[(i+1)%36];return Math.hypot(next.x-dot.x,next.y-dot.y);});
  assert.ok(Math.max(...steps)-Math.min(...steps)<.35,'even');
  for(const dot of dots){
    const x=(dot.x-DIAL_OVAL.cx)/(DIAL_OVAL.rx+DIAL_OVAL.medallion.dots),y=(dot.y-DIAL_OVAL.cy)/(DIAL_OVAL.ry+DIAL_OVAL.medallion.dots);
    assert.ok(Math.abs(x*x+y*y-1)<1e-6);
  }
  assert.throws(()=>dialOvalEvenPoints(0,0));
});
