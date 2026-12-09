import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {
  centerMedallionLayout,centerOvalLayout,CENTER_BREATH,CENTER_DESIGN_DIAL,CENTER_GAP,CENTER_ROWS,
  CENTER_STACK_WIDTH,CROWN_TO_TITLE,DATE_ARC,LOGO_ASPECT,LOGO_HEIGHT_SHARE,
  MEDALLION_FRACTION,MEDALLION_RINGS,MEDALLION_VIEWBOX,MINARET_VIEWBOX,
} from '../apps/mobile/src/features/prayer/centerMedallionLayout.ts';
import {DIAL_BAND_OVAL,DIAL_OVAL} from '../packages/core/src/prayerWheelPresentation.ts';
import {
  MINARET_ART_BOTTOM,MINARET_ART_TOP,MINARET_DETAIL,MINARET_FILLS,MINARET_PALETTE,MINARET_SHAPES,
} from '../apps/mobile/src/features/prayer/ottomanMinaret.ts';

// Windows checkouts (core.autocrlf) carry CRLF: every contract reads LF text.
const read=(relative)=>readFileSync(new URL('../'+relative,import.meta.url),'utf8')
  .replace(/\r\n/g,'\n');
const logo=read('apps/mobile/src/components/CamideyizBrandLogo.tsx');
const header=read('apps/mobile/src/features/prayer/HomeBrandHeader.tsx');
const wheel=read('apps/mobile/src/features/prayer/PrayerWheel.tsx');
const medallion=read('apps/mobile/src/features/prayer/centerMedallionLayout.ts');
const minaretArt=read('apps/mobile/src/features/prayer/ottomanMinaret.ts');
const home=read('apps/mobile/src/app/(tabs)/index.tsx');
const panel=read('apps/mobile/src/features/prayer/KerahatPanel.tsx');
const gallery=read('apps/mobile/src/app/(tabs)/gallery.tsx');
const reminders=read('apps/mobile/src/app/companion.tsx');

// Owner (03.12.2026): the home header shows the owner's flat blue logo
// (home-logo.png, checked by verify-brand-symbol.mjs) on both themes, small
// (60pt, 50 compact) so the dial and the prayer cards own the first screen.
assert.match(logo,/const HOME_LOGO=require\('\.\.\/\.\.\/assets\/home-logo\.png'\) as number;/);
assert.doesNotMatch(logo,/splash-mark\.png'\)|widget-mark-/,'the header shows only the owner logo');
assert.match(logo,/<Image source=\{HOME_LOGO\}/);
assert.match(logo,/const LOGO_ASPECT=800\/689;/);
assert.match(logo,/const height=compact\?50:60;/);
assert.match(logo,/style=\{\{height,width:Math\.round\(height\*LOGO_ASPECT\)\}\}/);
assert.match(logo,/resizeMode="contain"/);
assert.match(logo,/accessibilityLabel="camideyiz\.biz"/);
assert.match(header,/<CamideyizBrandLogo compact=\{compact\}\/>/);
assert.doesNotMatch(header,/<CamideyizBrandLogo[^>]*horizontal/);
// The three heads reach the top of the mark's image: their room is explicit
// padding under the status bar, never a centred fixed-height box, and nothing
// clips the mark on any phone (regular ~22pt above the heads, compact ~14).
assert.match(header,/<View style=\{\{alignItems:'center',overflow:'visible',\s*paddingTop:compact\?5:7,paddingBottom:compact\?3:4\}\}>\s*<CamideyizBrandLogo compact=\{compact\}\/>/);
assert.doesNotMatch(header,/height:compact\?78:92|marginTop:-/);
assert.match(header,/return <View style=\{\{gap:compact\?6:7,paddingTop:compact\?0:2,marginBottom:2\}\}>/);
// Owner (04.12.2026, his sketch): one row of tiles of one height and
// corner: the location on the left half; today's weather and the local
// clock on the right half. Theme and alerts live in the "Diğer" tab.
assert.match(header,/const tile=\{height:small\?54:58,borderRadius:16,borderWidth:1\} as const;/);
assert.equal((header.match(/\.\.\.tile,/g)??[]).length,3,'location, clock and dial switch tiles share one size');
assert.match(header,/<HomeWeatherTile place=\{place\} width=\{weatherWidth\} height=\{tile\.height\}\n\s*radius=\{tile\.borderRadius\}/);
assert.ok(header.indexOf('<HomeWeatherTile')<header.indexOf("accessibilityLabel={'Saat '"),'weather before the clock');
assert.doesNotMatch(header,/setMode|Koyu temaya geç|name="bell"|router\.push\('\/companion'\)/,'no theme or alerts button in the header');
{
  const more=read('apps/mobile/src/app/(tabs)/more.tsx');
  assert.match(more,/setMode\(item\.value\)/,'theme stays reachable in Diğer');
  assert.match(more,/router\.push\('\/companion'\)/,'alerts stay reachable in Diğer');
  // Notlar-2 §10: Bildirimler and Widgetlar are two headings, in that order.
  assert.match(more,/router\.push\('\/widgets'\)/,'widgets have their own heading');
  assert.doesNotMatch(more,/Widget ve Bildirimler/);
  assert.ok(more.indexOf('>Bildirimler</Text>')>0&&
    more.indexOf('>Bildirimler</Text>')<more.indexOf('>Widgetlar</Text>'),'Widgetlar after Bildirimler');
  assert.match(read('apps/mobile/src/app/_layout.tsx'),/<Stack\.Screen name="widgets" options=\{\{presentation:'card'\}\}\/>/);
}
assert.doesNotMatch(header,/minHeight:6\d|actionSize|height:actionSize/,'no tile sizes itself');
// Owner (29.11.2026): the gap after the location sits on the screen's middle
// line, all gaps are equal and both outer margins match: the location is
// exactly half the measured row minus half a gap; weather, clock and the
// dial switch (owner, 06.12.2026) share the other half, the weather a
// little wider than the clock.
assert.match(header,/const half=\(row-gap\)\/2;/);
assert.match(header,/\.\.\.tile,width:half,minWidth:0,/);
assert.match(header,/const HEADER_CLOCK_SHARE=\.38;/);
assert.match(header,/const HEADER_MIN_CLOCK=56;/);
// Notlar-3 §3 (owner, 09.12.2026): "SAAT" alone, beside its icon, centred.
assert.doesNotMatch(header,/YEREL|Yerel saat/);
assert.match(header,/<View style=\{\{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:2\}\}>\n\s*<Feather name="clock"[^\n]*\/>\n\s*<Text[^>]*\n[^\n]*\n[^\n]*\n\s*\}\}>SAAT<\/Text>/);
assert.match(header,/const rest=half-2\*gap-switchWidth;\n\s*const timeWidth=Math\.max\(HEADER_MIN_CLOCK,Math\.round\(rest\*HEADER_CLOCK_SHARE\)\);\n\s*const weatherWidth=rest-timeWidth;/);
// Owner (06.12.2026: "Şuraya bastığında dolu daire bir daha bastığında
// sade hali"; 07.12.2026: and Elips): the switch is the row's last tile,
// right of the clock, the three little dials stacked; each tap brings the
// next, with a tick under the finger.
{
  const at=header.indexOf("accessibilityLabel={'Çember: '+shownDial.name}");
  const sw=header.slice(at);
  assert.ok(header.indexOf("accessibilityLabel={'Saat '")<at&&at>0,'switch right of the clock');
  assert.match(sw,/Haptics\.selectionAsync\(\)\.catch\(\(\)=>undefined\);\n\s*dial\.next\(\);/);
  assert.match(sw,/\{DIAL_MODES\.map\(item=>\{\n\s*const on=item\.id===dial\.mode;/,'all four dials in the tile, the one shown lit');
  assert.match(sw,/height:\(tile\.height-8\)\/4,/);
  assert.match(sw,/\.\.\.tile,width:switchWidth,/);
  assert.match(header,/const HEADER_DIAL_SWITCH=\{width:38,small:32\} as const;/);
  // Notlar-3 §3: no plate behind the dial shown, only its colour changes.
  assert.doesNotMatch(sw,/backgroundColor:on\?/);
  assert.match(sw,/color=\{on\?switchOn:switchOff\}/);
  // Even on the narrowest phone the weather keeps room for its two halves
  // ("-12°" shrinks to fit its half, HomeWeatherTile).
  for(const [screen,small] of [[320,true],[360,false],[412,false]]){
    const gap=small?5:7,row=screen-22,half=(row-gap)/2,rest=half-2*gap-(small?32:38);
    const time=Math.max(56,Math.round(rest*.38));
    assert.ok(rest-time>=(screen<340?46:56),screen+'dp: weather '+(rest-time).toFixed(1));
  }
  const store=read('apps/mobile/src/features/prayer/dialStyleStore.ts');
  assert.match(store,/next\(\)\{set\(setDialMode\(state,nextDialMode\(state\.mode\)\)\);\}/);
}
assert.match(header,/<View style=\{\{flexDirection:'row',alignItems:'center',gap\}\}/);
// Place texts in grey; both dates in the widgets' gold, bold.
assert.match(header,/color:placeInk\}\} numberOfLines=\{1\}/);
// Owner (05.12.2026): the dates' arc inside the medallion is the dial
// widgets' alone; on the home screen the two dates sit in their row above
// the dial again, in the widgets' gold.
assert.match(home,/const dateInk=colors\.isDark\?'#F4D392':'#91652D';/);
assert.match(home,/dateText:\{fontFamily:'serif',fontSize:12\.6,fontWeight:'700',/);
assert.match(home,/kerahatCountdownSettings=\{kerahatSettings\.countdown\}/);
assert.doesNotMatch(home,/centerDateLine|dateLine=\{/,'no dates handed to the dial');
assert.doesNotMatch(wheel,/TextPath|centerDateArc|dateLine|dateInk/,'no dates on an arc in the home dial');
// Both home states show the row right under the header, above the dial.
assert.match(home,/onEnableAutoLocation=\{official\.enableAutoLocation\}\/>\n\s*<DateDivider now=\{now\} timezone=\{SCHEDULE\.timezone\} hijriDate=\{official\.days\?\.today\.hijriDate\?\?null\}\/>\n\s*<View style=\{styles\.wheelStage\}>/);
assert.match(home,/onEnableAutoLocation=\{official\.enableAutoLocation\}\/>\n\s*<DateDivider now=\{now\} timezone="Europe\/Istanbul" hijriDate=\{null\}\/>/);
assert.match(home,/contentContainerStyle=\{\[styles\.content,\{paddingTop:compact\?7:11\}\]\}/);
assert.equal((home.match(/<SafeAreaView edges=\{\['top'\]\}/g)??[]).length,2,'both home states sit under the status bar inset');

// Date row: the rule sits at the screen centre with identical gaps; the
// Hijri date hugs it from the left, the Gregorian date from the right.
assert.match(home,/const DATE_RULE_GAP=9;/);
assert.match(home,/dateHijri:\{textAlign:'right'\}/);
assert.match(home,/dateGregorian:\{textAlign:'left'\}/);
assert.match(home,/dateRule:\{width:1,height:18,marginHorizontal:DATE_RULE_GAP,/);
assert.match(home,/styles\.dateText,styles\.dateHijri/);
assert.match(home,/styles\.dateText,hijri\?styles\.dateGregorian:null/);
assert.match(home,/accessible accessibilityLabel=\{hijri\?hijri\+'; '\+date:date\}/);

// No status row between the dial and the prayer cards ("● Akşam vaktine …",
// "KERAHET · …", "Kerahete N dk"): the dial centre carries that information.
assert.doesNotMatch(home,/tinyActions/);
assert.doesNotMatch(home,/'KERAHET · '\+restriction\.title|'Kerahete '\+kerahatMinutes/);

// Owner (26.11.2026): the dial is never turned by hand. It follows the clock
// (and a tapped prayer card); touches pass through it, so scrolling the page
// never turns it.
assert.doesNotMatch(wheel,/GestureDetector|usePanGesture|react-native-gesture-handler|onGestureStart/,
  'the dial has no hand-rotation gesture');
assert.match(wheel,/<View style=\{\{width: size, height: size\}\} pointerEvents="none">\s*<Animated\.View style=\{\[\{width: size, height: size\}, ringStyle\]\}>/,
  'the turning dial lets touches through');
assert.doesNotMatch(home,/onGestureStart|onGestureEnd|Çevirerek/,'no "turn to explore" hint or wiring');
// Owner (04.12.2026): the centre is stationary (outside the turning dial),
// top to bottom: the crown (the minaret, the logo while a kerahet window
// lasts); "<vakit>a kalan" and its countdown, fixed on the centre line; an
// ornament or the kerahet lines; the location (owner, 06.12.2026: the
// district alone, no location icon).
const gestureClosed=wheel.indexOf('</Animated.View>\n    </View>');
assert.doesNotMatch(wheel,/map-marker/,'no location icon in the dial');
const order=['key="crown-minaret"','PRAYER_COUNTDOWN_LABELS[nextKey]',':countdown}','<CenterOrnament unit','{kerahet.label}',
  '{kerahet.clock}',"locationName??'İlçe seçilmedi'"].reduce((positions,token)=>
    [...positions,wheel.indexOf(token,positions.length?positions.at(-1)+1:gestureClosed)],[]);
assert.ok(gestureClosed>=0&&order.every(i=>i>gestureClosed),'centre order: crown, title, countdown, ornament or kerahet, location');
// Notlar-3 §6 (owner, 09.12.2026): the minaret in the dial, always.
assert.doesNotMatch(wheel,/crownLogo|crown-logo|HOME_LOGO/,'never the logo in the minaret\'s place');
assert.match(wheel,/<View key="crown-minaret" style=\{\[styles\.crown,\{left:layout\.minaret\.left,top:layout\.minaret\.top\}\]\}>\n\s*<OttomanMinaret /);
// Notlar-3 §5: Çember's soft disc is the rim's oval grown, never a pill.
assert.match(read('apps/mobile/src/features/prayer/RingDial.tsx'),/<Ellipse \{\.\.\.oval\(DIAL_RING_HALO\)\} fill=\{dark\?'rgba\(32,182,235,\.08\)':'rgba\(203,168,100,\.12\)'\}\/>\n\s*<Ellipse \{\.\.\.oval\(0\)\}/);
assert.match(home,/\{dialMode==='full'\?<View style=\{\[styles\.halo,/);
assert.doesNotMatch(home,/borderRadius:wheelHeight\*\.31/,'no pill behind the oval');
// Owner (06.12.2026): the ring on its own switch; off, no marks and no rim.
assert.match(wheel,/const kerahatArcs=\(kerahatRing\?ringWindows:\[\]\)\.flatMap\(/);
assert.match(wheel,/const kerahatActive=kerahatRing&&ringWindows\.some/);
assert.match(home,/kerahatRing=\{kerahatSettings\.ring\}/);
assert.equal((wheel.match(/<OttomanMinaret /g)??[]).length,1);
assert.match(wheel,/const layout=oval&&ring\?centerOvalLayout\(size,kerahet!==null,ring\)\n\s*:centerMedallionLayout\(size,kerahet\?kerahet\.clock\?2:1:0,'above'\);\n\s*const unit=layout\.unit;/);
for(const row of ['title','countdown'])
  assert.match(wheel,new RegExp('top:layout\\.'+row+'\\.top,height:layout\\.'+row+'\\.height\\}\\]\\}>'),row+' at its fixed row');
assert.match(wheel,/top:layout\.location\.top,height:layout\.location\.height\}\]\}>/);
// The drawn medallion is exactly the measured one below.
assert.match(wheel,/width:layout\.medallion,height:layout\.medallion,/);
assert.match(wheel,/viewBox=\{'0 0 '\+MEDALLION_VIEWBOX\+' '\+MEDALLION_VIEWBOX\}/);
assert.match(wheel,/r=\{MEDALLION_RINGS\.outer\}/);
assert.match(wheel,/r=\{MEDALLION_RINGS\.inner\}[\s\S]{0,80}strokeWidth=\{MEDALLION_RINGS\.innerStroke\}/);
assert.match(wheel,/cy=\{MEDALLION_MID\+MEDALLION_RINGS\.dots\*Math\.sin\(a\)\}\s*r=\{MEDALLION_RINGS\.dotRadius\}/);
assert.match(wheel,/lineHeight:CENTER_ROWS\.title\*unit/);
assert.match(wheel,/lineHeight:CENTER_ROWS\.countdown\*unit/);
assert.match(wheel,/lineHeight:CENTER_ROWS\.kerahetLabel\*unit/);
assert.match(wheel,/lineHeight:CENTER_ROWS\.kerahetClock\*unit/);
assert.match(wheel,/lineHeight:CENTER_ROWS\.kerahetLine\*unit/);
assert.match(wheel,/<Svg width=\{width\} height=\{height\}\s*viewBox=\{'0 0 '\+MINARET_VIEWBOX\.width\+' '\+MINARET_VIEWBOX\.height\}>/);
assert.match(medallion,/const unit=size\/CENTER_DESIGN_DIAL;/);
assert.equal(CENTER_DESIGN_DIAL,366);
assert.equal(MEDALLION_FRACTION,.585);
assert.equal(MEDALLION_VIEWBOX,220);
assert.deepEqual({...MEDALLION_RINGS},{outer:108,inner:104,innerStroke:.8,dots:101,dotRadius:.68});
assert.deepEqual({...MINARET_VIEWBOX},{width:40,height:96,top:3.2,bottom:95.8});
assert.deepEqual({...CENTER_ROWS},{title:21,countdownGap:1,countdown:36,ornament:10,location:16,
  kerahetLine:15,kerahetLabel:13,kerahetClock:15});
assert.deepEqual({...CENTER_GAP},{normal:6.5,oneLine:4,twoLines:3});
assert.equal(CENTER_STACK_WIDTH,180);
assert.equal(CENTER_BREATH,3);
assert.equal(CROWN_TO_TITLE,4);
assert.equal(LOGO_ASPECT,800/689,'home-logo.png is 800×689');

// Owner (03.12.2026): the six prayer cards are whole on the first screen of
// every phone. The dial is as wide as the phone allows (width-10, up to 366)
// but no taller than the measured visible screen leaves after the fold's
// chrome (header, cards, tick bar), never under 260.
assert.match(home,/const DIAL_MAX=366;\nconst DIAL_MIN=260;/);
assert.match(home,/const widthDial=Math\.min\(width-10,DIAL_MAX\);/);
// Elips (owner, 07.12.2026) is lower than it is wide: the room is shared
// by its height (core prayerDialHeight).
assert.match(home,/\?Math\.max\(DIAL_MIN,Math\.min\(widthDial,Math\.floor\(\(viewport-foldChrome-FOLD_BREATH\)\/prayerDialHeight\(1,dialMode\)\)\)\)\n\s*:widthDial;\n\s*const wheelHeight=prayerDialHeight\(wheelSize,dialMode\);/);
assert.match(home,/<ScrollView showsVerticalScrollIndicator=\{false\} overScrollMode="never"\n\s*onLayout=\{event=>\{\n\s*const next=Math\.round\(event\.nativeEvent\.layout\.height\);/,
  'the visible screen is measured');
assert.match(home,/const next=Math\.ceil\(y\+barHeight-wheelHeight\);/,
  'the fold chrome is measured down to the tick bar under the cards');
const close=(actual,expected,message)=>
  assert.ok(Math.abs(actual-expected)<=1e-9*Math.max(1,Math.abs(expected)),
    message+': '+actual+' ≠ '+expected);
// Every vertex of the minaret art (viewBox 40×96): the alem horns are its
// top, the plinth its base, exactly where MINARET_VIEWBOX says the gold is.
const minaretGold=MINARET_SHAPES.flatMap(({d})=>
  [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(([,x,y])=>[+x,+y]));
assert.ok(minaretGold.length>=100,'minaret vertices parsed: '+minaretGold.length);
assert.equal(MINARET_ART_TOP,MINARET_VIEWBOX.top);
assert.equal(MINARET_ART_BOTTOM,MINARET_VIEWBOX.bottom);
assert.equal(Math.min(...minaretGold.map(([,y])=>y)),MINARET_VIEWBOX.top,'alem horns are the top of the gold');
assert.equal(Math.max(...minaretGold.map(([,y])=>y)),MINARET_VIEWBOX.bottom,'plinth is the base of the gold');
assert.ok(minaretGold.every(([x])=>x>0&&x<MINARET_VIEWBOX.width),'minaret inside its viewBox');
// Two centres share this geometry: the home dial's, its dates in the row
// above ('above'), and the dial widgets', its dates on an arc inside the
// medallion ('arc'; verify-widget-designs.mjs pins the widgets to it).
const longestDates='29 Cemaziyelevvel 1448 | 30 Kasım 2026 Pazartesi';
for(const dates of ['above','arc'])
for(const dial of [260,280,300,310,320,340,350,360,366]){
  const reference=[0,1,2].map(lines=>centerMedallionLayout(CENTER_DESIGN_DIAL,lines,dates));
  for(const lines of [0,1,2]){
    const label=dial+'pt dial, dates '+dates+', '+lines+' kerahet line(s)';
    const layout=centerMedallionLayout(dial,lines,dates);
    const unit=dial/CENTER_DESIGN_DIAL,side=dial*MEDALLION_FRACTION,centre=side/2;
    const ring=side/MEDALLION_VIEWBOX;
    const dotRing=(MEDALLION_RINGS.dots-MEDALLION_RINGS.dotRadius)*ring;
    const innerRing=(MEDALLION_RINGS.inner-MEDALLION_RINGS.innerStroke/2)*ring;
    const breath=CENTER_BREATH*unit;
    close(layout.medallion,side,label+': medallion');
    close(layout.centre,centre,label+': centre');
    // Everything scales with the dial: the same layout in 366pt design px.
    for(const key of ['top','height'])for(const row of ['title','countdown','location'])
      close(layout[row][key]/unit,reference[lines][row][key],label+': '+row+'.'+key+' scales');
    for(const key of ['left','top','width','height']){
      close(layout.minaret[key]/unit,reference[lines].minaret[key],label+': minaret scales');
      close(layout.logo[key]/unit,reference[lines].logo[key],label+': logo scales');
    }
    // The red line: the countdown's top on the centre; title and countdown
    // never move, whatever is under them.
    close(layout.countdown.top,centre,label+': countdown on the centre line');
    for(const row of ['title','countdown'])for(const key of ['top','height'])
      close(layout[row][key],centerMedallionLayout(dial,0,dates)[row][key],label+': '+row+' fixed');
    close(layout.title.top+layout.title.height+CENTER_ROWS.countdownGap*unit,layout.countdown.top,label+': title right above');
    // Title and countdown, as wide as the stack, inside the dot ring.
    for(const y of [layout.title.top,layout.countdown.top+layout.countdown.height])
      assert.ok(Math.hypot(CENTER_STACK_WIDTH*unit/2,y-centre)<dotRing,label+': title/countdown inside the ring');
    // The ceiling over the crown: the arc's inner edge in the widgets; at
    // home the gold dot ring itself, with nothing between dots and crown.
    let ceiling=dotRing;
    if(dates==='arc'){
      // The dates: one breath under the dot ring; even the longest pair of
      // dates, shrunk as the widget art shrinks it, sweeps no more than
      // DATE_ARC.maxSweep at DATE_ARC.minFontSize or more, its ends above
      // the title.
      close(layout.dateArc.radius+DATE_ARC.ascent*layout.dateArc.fontSize,dotRing-breath,label+': dates one breath under the dots');
      const chars=Array.from(longestDates).length;
      const fit=layout.dateArc.radius*DATE_ARC.maxSweep*Math.PI/180/(chars*DATE_ARC.charWidth);
      assert.ok(Math.min(layout.dateArc.fontSize,fit)>=DATE_ARC.minFontSize*unit-1e-9,label+': dates readable within their sweep');
      const endY=centre-layout.dateArc.radius*Math.cos(DATE_ARC.maxSweep/2*Math.PI/180);
      assert.ok(endY+DATE_ARC.descent*layout.dateArc.fontSize<layout.title.top,label+': dates\' ends above the title');
      ceiling=layout.dateArc.radius-DATE_ARC.descent*layout.dateArc.fontSize;
    }else{
      assert.equal(layout.dateArc,null,label+': no dates inside the home medallion');
      // The crown takes the arc's room back: it rises by the arc's line
      // and a breath over the widgets' crown, its base where it was.
      const widget=centerMedallionLayout(dial,lines,'arc');
      close((widget.crown.top-layout.crown.top)/unit,DATE_ARC.fontSize+CENTER_BREATH,label+': crown rises into the arc\'s room');
      close(widget.crown.base,layout.crown.base,label+': crown base unchanged');
    }
    // The crown: one breath under its ceiling, CROWN_TO_TITLE above the
    // title. Every minaret vertex and both of the logo's top corners keep a
    // breath from the ceiling.
    const under=dates==='arc'?'the dates':'the dots';
    close(layout.crown.top,centre-ceiling+breath,label+': crown one breath under '+under);
    close(layout.title.top-layout.crown.base,CROWN_TO_TITLE*unit,label+': crown above the title');
    const m=layout.minaret;
    close(m.top+m.height*MINARET_VIEWBOX.top/MINARET_VIEWBOX.height,layout.crown.top,label+': minaret alem on the crown top');
    close(m.top+m.height*MINARET_VIEWBOX.bottom/MINARET_VIEWBOX.height,layout.crown.base,label+': minaret base on the crown base');
    close(m.width/m.height,40/96,label+': minaret proportions');
    close(m.left*2+m.width,side,label+': minaret centred');
    for(const [x,y] of minaretGold){
      const r=Math.hypot(m.left+x/40*m.width-centre,m.top+y/96*m.height-centre);
      if(!(r<=ceiling-.99*breath))assert.fail(label+': minaret gold ('+x+','+y+') keeps a breath from '+under);
    }
    const g=layout.logo;
    close(g.width/g.height,LOGO_ASPECT,label+': logo proportions');
    close(g.height,(layout.crown.base-layout.crown.top)*LOGO_HEIGHT_SHARE,label+': logo height');
    close(g.left*2+g.width,side,label+': logo centred');
    assert.ok(g.top>=layout.crown.top&&g.top+g.height<=layout.crown.base+1e-9,label+': logo within the crown');
    assert.ok(Math.hypot(g.width/2,g.top-centre)<=ceiling-breath,label+': logo corners a breath from '+under);
    // Under the countdown: an ornament, or the kerahet lines.
    const below=layout.countdown.top+layout.countdown.height;
    if(lines===0){
      assert.equal(layout.kerahet,null);
      close(layout.ornament.top,below+CENTER_GAP.normal*unit,label+': ornament under the countdown');
      close(layout.location.top,layout.ornament.top+layout.ornament.height+CENTER_GAP.normal*unit,label+': location');
    }else{
      assert.equal(layout.ornament,null,label+': the kerahet lines take the ornament\'s place');
      const gap=(lines===1?CENTER_GAP.oneLine:CENTER_GAP.twoLines)*unit;
      close(layout.kerahet.top,below+gap,label+': kerahet under the countdown');
      const expectedRows=lines===1?[CENTER_ROWS.kerahetLine]:[CENTER_ROWS.kerahetLabel,CENTER_ROWS.kerahetClock];
      assert.equal(layout.kerahet.rows.length,expectedRows.length);
      layout.kerahet.rows.forEach((row,i)=>close(row/unit,expectedRows[i],label+': kerahet row '+i));
      const bottom=layout.kerahet.top+layout.kerahet.rows.reduce((a,b)=>a+b,0);
      close(layout.location.top,bottom+gap,label+': location under the kerahet');
      assert.ok(Math.hypot(layout.kerahet.maxWidth/2,bottom-centre)<=dotRing-breath+1e-9,label+': kerahet inside the ring');
      // "Kerahetin çıkmasına" (~10em, 10.5px bold) fits at 80% or more.
      assert.ok(layout.kerahet.maxWidth>=10*10.5*unit*.8,label+': room for the kerahet label');
    }
    // The location stays put for none or one line, steps down for two only.
    const home0=centerMedallionLayout(dial,0,dates).location.top;
    if(lines<2)close(layout.location.top,home0,label+': location in its place');
    else assert.ok(layout.location.top>home0,label+': location steps down for two lines');
    const bottom=layout.location.top+layout.location.height;
    assert.ok(bottom-centre<=dotRing-breath,label+': location above the ring');
    assert.ok(Math.hypot(layout.location.maxWidth/2,bottom-centre)<=innerRing+1e-9,label+': location corners inside the inner ring');
    assert.ok(layout.location.maxWidth>=100*unit,label+': location keeps its room');
  }
}
// Süleymaniye-type minaret, top to bottom: gilded alem (crescent, horns up,
// over two bulbs), lead pencil külah, windowed petek, three şerefe (pierced
// railing, slab, muqarnas cells) and a fluted, coursed stone shaft on a base.
assert.deepEqual(MINARET_SHAPES[0],
  {fill:'gilt',d:'M17.7 3.2a2.3 2.3 0 0 0 4.6 0a2.7 2.7 0 0 1 -4.6 0Z'},'alem crescent');
assert.equal(MINARET_SHAPES.filter(shape=>shape.fill==='lead').length,1,'one lead külah');
assert.deepEqual([...MINARET_FILLS],['lead','stone','gilt']);
assert.equal((minaretArt.match(/^const below\d=serefe\(SEREFE\[\d\]\);$/gm)??[]).length,3,'three şerefe');
for(const [key,min] of [['cut',45],['niches',70],['courses',30],['glints',4],['drops',3]])
  assert.ok((MINARET_DETAIL[key].match(/M/g)??[]).length>=min,'minaret detail: '+key);
// Pieces are shaded as cylinders; openings are cut in the medallion colour;
// the art redraws only on a theme or size change.
assert.match(wheel,/const OttomanMinaret=memo\(function OttomanMinaret\(/);
assert.match(wheel,/id=\{'minaret-'\+fill\}\s*x1="0" y1="0" x2="1" y2="0"/);
assert.match(wheel,/fill=\{'url\(#minaret-'\+shape\.fill\+'\)'\}/);
assert.match(wheel,/<Path d=\{MINARET_DETAIL\.cut\} fill=\{cutout\}\/>/);
assert.match(wheel,/cutout=\{colors\.isDark\?'#08253C':'#FEF7EA'\}/);
// Dark theme: gold, warm ivory and slate on midnight blue, never green.
const hue=hex=>{
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const max=Math.max(r,g,b),d=max-Math.min(r,g,b);
  if(!d)return null;
  const h=(max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4)*60;
  return h<0?h+360:h;
};
const darkMinaret=Object.values(MINARET_PALETTE.dark).flat().filter(c=>typeof c==='string');
assert.ok(darkMinaret.length>=16);
for(const color of darkMinaret){
  const h=hue(color);
  assert.ok(h===null||h<85||h>175,'dark minaret colour '+color+' must not be green');
}
// One ornament, under the countdown (the crown takes the top).
assert.equal((wheel.match(/<CenterOrnament unit=\{unit\}/g)??[]).length,1);
assert.doesNotMatch(wheel,/name="mosque"/);
assert.doesNotMatch(wheel,/SIRADAKİ VAKİT|'KERAHET VAKTİ'|KERAHET YAKLAŞIYOR/);
assert.doesNotMatch(wheel,/styles\.kicker/);
// Texts are sized with the dial (not system font scale) so the stack stays
// inside the medallion; the location row narrows as it sits lower.
assert.ok((wheel.match(/allowFontScaling=\{false\}/g)??[]).length>=6);

// Status ribbon/card with title 'Bugünün aralıkları' must not return.
// Keep individual approximate ranges and both heavy/light guides.
assert.doesNotMatch(panel,/styles\.statusRow|statusText=|\{statusText\}/);
assert.match(panel,/styles\.cards/);
assert.match(panel,/Ağır Kerahet/);
assert.match(panel,/Hafif Kerahet/);

// Never silently substitute a pre-cropped thumbnail for the full photograph.
// Tiles show the 600 px preview of the same shape (verify-gallery-assets
// checks width and ratio): 48 full decodes at once would hold ~340 MB.
// A fixed portrait frame with explicit Android Image width/height prevents
// unexpected source zooming; aligned rows are now the product requirement.
assert.match(gallery,/const photo=galleryPhoto\(item\.id\)/);
assert.match(gallery,/<Image source=\{galleryThumbnail\(item\.id\)\?\?photo\}/);
assert.doesNotMatch(gallery,/previewAspectRatio\(/);
assert.doesNotMatch(gallery,/StyleSheet\.absoluteFill/);
assert.doesNotMatch(gallery,/resizeMethod="resize"/);
assert.match(gallery,/resizeMode="contain"/);
assert.match(gallery,/const TILE_PHOTO_RATIO=2\/3/);
assert.match(gallery,/style=\{\{width:width-2,height:imageHeight\}\}/);
assert.match(gallery,/flexWrap:'wrap'/);
assert.match(gallery,/tiles\.map\(slot=>/);
assert.match(gallery,/maxWidth:tileWidth\*2\+TILE_SPACING/);

// Keep ring calculation unchanged; kerahet stands out at a glance.
assert.match(wheel,/const kerahatArcs=\(kerahatRing\?ringWindows:\[\]\)\.flatMap/);
// Owner (26.11.2026): the band is one clean ring. No faint concentric
// strokes inside it (mid-band sheen, inner hairline, a full kerahet track, a
// second inner rim) and no halo outside the selected prayer.
assert.doesNotMatch(wheel,/arc\(item\.from\+2,item\.to-2,(114|149)\)/,'no hairline or sheen inside the band');
assert.doesNotMatch(wheel,/r="101"|<Circle cx="180" cy="180" r="112"/,'no second inner rim or full kerahet track');
assert.doesNotMatch(wheel,/strokeOpacity="\.37" strokeWidth="71"/,'no halo outside the selected prayer');
assert.match(wheel,/strokeWidth=\{kerahatActive\?3\.5:kerahatApproaching\?2\.6:\.8\}/);
assert.match(wheel,/window\.state==='active'\?14/);
// Owner (29.11.2026): the inner kerahet marks left the band (the Akşam badge
// covered them) for just inside the inner gold rim, on a layer that turns
// with the dial above the stationary medallion.
assert.doesNotMatch(wheel,/arc\(window\.from,window\.to,112\)/,'no kerahet mark under the badges');
assert.match(wheel,/const INNER_KERAHET_RADIUS=102\.5;/);
assert.match(wheel,/style=\{\[StyleSheet\.absoluteFill,innerMarksStyle\]\}/);
// Owner (03.12.2026): badges in the middle of their divider's free stretch
// and icons in the middle of the band (core prayerSectorVisualLayout, which
// moves a narrow prayer's icon out just enough to clear its badges), one
// size and font for all six (prayerDialBadge in core). Every badge reads in
// a dark ink (Yatsı's too) inside one dark outline; none is singled out.
assert.match(wheel,/prayerSectorVisualLayout\(sector\.from,sector\.to,narrowest\)/);
// Owner (04.12.2026): the clock and the name touch and the name's line is
// tall enough for the tail of ğ ("Öğle"); all from core prayerDialBadge.
// Owner (04.12.2026): three equal spaces round the clock and the name, both
// on their baselines (SVG text), a thin halo round the letters.
// Owner (06.12.2026): the name on top, the clock under it. One card face
// (DialBadgeText) on the round dials and on Elips.
{
  const face=read('apps/mobile/src/features/prayer/DialBadgeText.tsx');
  assert.match(wheel,/<DialBadgeText badge=\{badge\} name=\{sector\.label\} time=\{sector\.time\}\n\s*width=\{width\} height=\{height\} border=\{border\}\n\s*nameBaseline=\{layout\.clockNameBaseline\*scale\} timeBaseline=\{layout\.clockTimeBaseline\*scale\}\n\s*nameFont=\{layout\.fontSize\*scale\} timeFont=\{layout\.timeFontSize\*scale\}\/>/);
  assert.match(face,/\{line\(name,nameBaseline,nameFont,'serif','700'\)\}\n\s*\{line\(time,timeBaseline,timeFont,'sans-serif','900'\)\}/);
  assert.match(face,/\(\['halo','ink'\] as const\)\.map/,'the halo under the ink');
  assert.match(face,/strokeWidth=\{pass==='ink'\?0:font\*badge\.outlineWidth\}/);
  assert.match(face,/fill=\{pass==='ink'\?badge\.text:badge\.outline\}/);
}
assert.doesNotMatch(wheel,/clockGap|fontSize\*1\.05\*scale|clockPadTop/);
// Owner (04.12.2026): "Akşama kalan", not "Akşama Kalan".
for(const label of ['İmsağa kalan','Güneşe kalan','Öğleye kalan','İkindiye kalan','Akşama kalan','Yatsıya kalan'])
  assert.ok(wheel.includes("'"+label+"'"),label);
assert.doesNotMatch(wheel,/'[^']+(a|e) Kalan'/);
{
  const scheduler=read('apps/mobile/plugins/widget-native/WidgetBoundaryScheduler.java');
  for(const label of ['İmsağa kalan','Güneşe kalan','Öğleye kalan','İkindiye kalan','Akşama kalan','Yatsıya kalan'])
    assert.ok(scheduler.includes('return "'+label+'"'),'widget '+label);
  assert.match(scheduler,/String nextName=data\.title\.endsWith\(" kalan"\)/);
}
// The app's own colours keep the dark ink (core prayerDialBadgeInkFor); a
// colour the person chose takes the ink that reads best on it.
// Each piece of the card a colour of one's own (core resolveDialBadge, 06.12.2026).
assert.match(wheel,/const badgeColor=badge\.card;\n\s*const badgeBorder=badge\.border;/);
assert.match(wheel,/resolveDialBadge\(item\.key,palette,inks,style\)/);
// Kart yazısı (owner, 04.12.2026): Otomatik, Koyu or Açık per prayer, only
// what reads on the colour; every text on a prayer colour follows it.
// Owner (04.12.2026): the dial's icons follow the badges' rule (Yatsı's moon dark).
assert.match(wheel,/const contrastInk=badge\.icon;/);
// The cards: four equal spaces round icon, name and clock, a size larger,
// on baselines from the card's outer edge (the border taken off).
assert.match(home,/const card=prayerCardLayout\(width,title,clock\);/);
assert.match(home,/y=\{card\.nameBaseline-CHIP_BORDER\}/);
assert.match(home,/y=\{card\.timeBaseline-CHIP_BORDER\}/);
assert.match(home,/<View style=\{\[styles\.chipIcon,\{top:card\.iconTop-CHIP_BORDER\}\]\}>/);
assert.match(wheel,/const border=badge\.borderWidth\*scale;/);
assert.match(read('apps/mobile/src/features/prayer/DialBadgeText.tsx'),/const inner=width-2\*border;[\s\S]*x=\{inner\/2\} y=\{y-border\}/,'badge text centred inside its border');
assert.match(home,/const finalInk=fillInk;/);
assert.equal((home.match(/fillInk=\{prayerInks\[item\.key\]\.icon\}/g)??[]).length,2,'both prayer-card rows');
assert.match(read('apps/mobile/src/app/calendar30.tsx'),/color=\{prayerInks\[t\.key\]\.icon\}/);
{
  const screen=read('apps/mobile/src/app/prayer-colors.tsx');
  assert.match(screen,/\(\['auto','dark','light'\] as const\)\.map\(mode=>/);
  assert.match(screen,/const readable=mode==='auto'\|\|inkOptions\[mode\]\.readable;/);
  assert.match(screen,/accessibilityRole="radio" disabled=\{!readable\}/,'what would not read cannot be chosen');
  assert.match(screen,/onPress=\{\(\)=>\{tick\(\);if\(!plain\)resetPrayer\(selected\);dial\.resetBadge\(selected\);\}\}/,
    'Varsayılan resets colour, text and card (Sade: its card alone, the bands are the full dial\'s)');
  const store=read('apps/mobile/src/features/prayer/prayerPaletteStore.ts');
  assert.match(store,/JSON\.stringify\(\{\.\.\.state\.choice,inks:state\.inkChoice\}\)/,'saved colours keep reading as before');
}
// Vakit Renkleri (owner, 04.12.2026): the person's palette paints the dial
// and every prayer colour in the app; the app's own six stay the defaults
// (and the widgets').
{
  const core=await import('../packages/core/src/prayerColors.ts');
  const own=Object.fromEntries(['imsak','gunes','ogle','ikindi','aksam','yatsi'].map(key=>
    [key,wheel.match(new RegExp('\\n  '+key+":'(#[0-9A-F]{6})'"))?.[1]]));
  assert.deepEqual(own,{...core.DEFAULT_PRAYER_PALETTE},'core defaults are the dial\'s own colours');
  assert.match(wheel,/const palette=usePrayerPalette\(\);/);
  assert.doesNotMatch(wheel.slice(wheel.indexOf('export function PrayerWheel')),/PRAYER_COLORS\[/,'the dial paints with the palette');
  for(const file of ['apps/mobile/src/app/(tabs)/index.tsx','apps/mobile/src/app/calendar30.tsx','apps/mobile/src/app/weather.tsx']){
    const src=read(file);
    assert.doesNotMatch(src,/PRAYER_COLORS\[/,file+' uses the palette');
    assert.match(src,/usePrayerPalette\(\)/,file+' reads the palette');
  }
  const screen=read('apps/mobile/src/app/prayer-colors.tsx');
  for(const part of ['<PrayerWheel times={times}','PRAYER_PALETTE_PRESETS.map',
    "badgeTarget==='band'?PRAYER_COLOR_SWATCHES:DIAL_STYLE_SWATCHES",'swatches.map',
    '<Slider label="Renk tonu"','<Slider label="Koyuluk"','resetPrayer(selected)'])
    assert.ok(screen.includes(part),'prayer colours screen: '+part);
  // Owner (06.12.2026: "herkes kendine göre bir görsel oluşturmuş olur"):
  // per prayer the band and each piece of its card; for the centre the
  // countdown and the kerahet lines (colour and font), the minaret, the gold
  // ring and the kerahet ring; each Otomatik until chosen.
  for(const label of ["label:'Bant'","label:'Kart'","label:'Yazı'","label:'Kontur'","label:'Kenarlık'","label:'İkon'",
    "label:'Kalan süre'","label:'Kerahet yazısı'","label:'Konum'","label:'Minare'","label:'Altın halka'","label:'Kerahet halkası'"])
    assert.ok(screen.includes(label),'Vakit Renkleri piece: '+label);
  for(const part of ['DIAL_TEXT_PRESETS.map','DIAL_FONTS.map','dial.copyToAll(selected)','onPress={toAuto}','kerahetSample='])
    assert.ok(screen.includes(part),'Vakit Renkleri: '+part);
  assert.match(read('apps/mobile/src/features/prayer/dialStyleStore.ts'),/const KEY='@camideyiz\/dial-style\/v1';/);
  // The dial paints every piece from the style.
  for(const part of ['kerahetRingColors(style.colors.kerahetRing)','minaretTone(style.colors.minaret)',
    'const medallionRim=style.colors.ring??rim;','const countdownInk=style.colors.countdown??colors.emerald;',
    "DIAL_FONT_FACES[style.fonts.kerahet??'classic']","DIAL_FONT_FACES[style.fonts.countdown??'classic']"])
    assert.ok(wheel.includes(part),'dial style: '+part);
  assert.match(read('apps/mobile/src/app/(tabs)/more.tsx'),/router\.push\('\/prayer-colors'\)/);
  assert.match(read('apps/mobile/src/app/_layout.tsx'),/<Stack\.Screen name="prayer-colors"/);
  assert.match(read('apps/mobile/src/features/prayer/prayerPaletteStore.ts'),/const KEY='@camideyiz\/prayer-colors\/v1';/);
}
assert.match(wheel,/borderWidth:border,\n\s*backgroundColor:badgeColor,borderColor:badgeBorder,/);
assert.doesNotMatch(wheel,/next=\{!preview&&item\.key===nextKey\}|badgeBorder=next/,'no white frame on the next prayer');
// "… Kalan" takes the countdown's blue (or the countdown's own colour).
assert.match(wheel,/color:preview\|\|isManualSelection\?colors\.text:countdownInk/);
// Owner (04.12.2026): under the countdown, from core's kerahatCountdown with
// the person's countdown settings: two lines ("Kerahetin çıkmasına" /
// "Kerahete kalan" over a tabular countdown) or one ("Kerahet vakti").
assert.match(wheel,/const KERAHET_LABEL_COLOR=\{\n\s*active:\{dark:'#F2A54A',light:'#A64B0B'\},\n\s*approaching:\{dark:'#E9C27A',light:'#8A5A12'\},\n\} as const;/);
assert.match(wheel,/const kerahet=kerahetSample\?\?\(preview\|\|isManualSelection\?null\n\s*:kerahatCountdown\(indicativeWindows,nowSeconds,kerahatCountdownSettings\)\);/);
assert.match(wheel,/:kerahet\.clock\?<>/,'two lines with a countdown, one without');
// Elips: the label and its countdown side by side, on one line.
assert.match(wheel,/\{layout\.kerahet\.inline\?<Text allowFontScaling=\{false\} numberOfLines=\{1\} adjustsFontSizeToFit minimumFontScale=\{\.8\}/);
assert.match(wheel,/\{kerahet\.label\}\{kerahet\.clock\?<Text style=\{styles\.kerahetClock\}>\{'  '\+kerahet\.clock\}<\/Text>:null\}/);
assert.match(wheel,/style=\{\[styles\.kerahet,styles\.kerahetClock,\{color:kerahetInk,\.\.\.kerahetFace,fontSize:13\*unit,/);
assert.match(wheel,/kerahetClock:\{fontVariant:\['tabular-nums'\]\}/);
{
  const core=read('packages/core/src/prayerWheelPresentation.ts');
  for(const label of ["KERAHAT_ACTIVE_LABEL='Kerahet vakti'","KERAHAT_ENDS_LABEL='Kerahetin çıkmasına'","KERAHAT_STARTS_LABEL='Kerahete kalan'"])
    assert.ok(core.includes(label),label);
  const screen=read('apps/mobile/src/features/prayer/KerahatSettingsPanel.tsx');
  for(const part of ["{key:'sunrise',title:'Sabah: kerahetin çıkmasına kalan süre'",
    "{key:'zenith',lead:'zenithLead',title:'Öğle: kerahete kalan süre'",
    "{key:'sunset',lead:'sunsetLead',title:'İkindi: kerahete kalan süre'",'KERAHAT_LEAD_RANGE.step'])
    assert.ok(screen.includes(part),'kerahet settings: '+part);
  assert.doesNotMatch(screen,/update\(\{\.\.\.DEFAULT_KERAHAT_SETTINGS,mode:'custom'\}\)/,
    'resetting the durations keeps the countdown choices');
  // Owner (06.12.2026): the settings are the home Kerahet Vakitleri's third
  // tab, Ayarlar, beside Ağır and Hafif Kerahet, no longer under Diğer. In
  // order: the ring (its own switch), the countdowns, then the durations;
  // none of them hidden behind the ring.
  const ring=screen.indexOf('Çemberde kerahet halkası'),countdown=screen.indexOf('Çemberde geri sayım'),
    durations=screen.indexOf('Kerahet süreleri');
  assert.ok(ring>0&&ring<countdown&&countdown<durations,'halka, geri sayım, süreler');
  assert.match(screen,/onValueChange=\{value=>update\(\{\.\.\.settings,ring:value\}\)\}/);
  assert.doesNotMatch(screen,/mode:value\?'custom':'hidden'|\{enabled\?<Panel>/,'no switch hides the others');
  const guide=read('apps/mobile/src/app/kerahat-guide.tsx');
  assert.match(guide,/\{key:'settings',label:'Ayarlar',tint:'#8A6526'\}/);
  assert.match(guide,/<KerahatSettingsPanel\/>/);
  assert.match(panel,/\{tab:'settings',label:'Ayarlar'/);
  assert.match(panel,/onPress=\{\(\)=>openGuide\(item\.tab\)\}/);
  assert.ok(!existsSync(new URL('../apps/mobile/src/app/kerahat-settings.tsx',import.meta.url)),'no separate kerahet settings screen');
  const more=read('apps/mobile/src/app/(tabs)/more.tsx');
  assert.doesNotMatch(more,/kerahat-settings|Kerahet Vakitleri|Namaz Takvimi Ayarları/,'not under Diğer');
  assert.doesNotMatch(read('apps/mobile/src/app/_layout.tsx'),/kerahat-settings/);
  // Notlar-2 (08.12.2026): Görünüm is Açık or Koyu, no "Telefona göre";
  // one who had not chosen keeps the phone's look of that moment, saved.
  assert.match(more,/\{value:'light',title:'Açık',icon:'sun'\},\s*\{value:'dark',title:'Koyu',icon:'moon'\},\s*\];/);
  assert.doesNotMatch(more,/Telefona göre|'system'/);
  const tokens=read('apps/mobile/src/theme/tokens.ts');
  assert.match(tokens,/export type ThemeMode = 'light' \| 'dark';/);
  const theme=read('apps/mobile/src/theme/ThemeProvider.tsx');
  assert.match(theme,/if\(stored==='light'\|\|stored==='dark'\)\{updateMode\(stored\);return;\}\s*updateMode\(phone\);\s*AsyncStorage\.setItem\(KEY,phone\)/,
    'a first launch or the former "Telefona göre" keeps the look the phone shows, saved');
  // Notlar-2 §2 and §9: "Çember Ayarları", and the tab reads "Ayarlar".
  assert.match(more,/>Çember Ayarları<\/Text>/);
  assert.match(read('apps/mobile/src/app/prayer-colors.tsx'),/>Çember Ayarları<\/Text>/);
  assert.doesNotMatch(more+read('apps/mobile/src/app/prayer-colors.tsx'),/>Vakit Renkleri</);
  const tabs=read('apps/mobile/src/app/(tabs)/_layout.tsx');
  assert.match(tabs,/<Tabs\.Screen name="more" options=\{\{[\s\S]*?title:'Ayarlar',[\s\S]*?<Feather name="settings"/);
  assert.doesNotMatch(tabs,/title:'Diğer'/);
}
// Owner (06.12.2026): the weather tile split down its middle, the degree
// centred in the left half, the sky's look in the right.
{
  const tile=read('apps/mobile/src/features/weather/HomeWeatherTile.tsx');
  assert.equal((tile.match(/<View style=\{\{flex:1,minWidth:0,alignItems:'center',justifyContent:'center'/g)??[]).length,2,
    'two equal halves, each centred');
  assert.ok(tile.indexOf('{temperature}</Text>')<tile.indexOf('<WeatherGlyph'),'degree left, look right');
}

// Reminders screen: each section title shares its row with a switch or a
// button. The title takes only the width left beside it (9pt gap) and
// shrinks to fit on one line instead of running under the control; the
// long "Cami Buluşmaları, Duyurular, Programlar" wraps to two lines instead.
assert.match(reminders,/const SECTION_TITLE_FIT=\{numberOfLines:1,adjustsFontSizeToFit:true,minimumFontScale:\.65\} as const;/);
assert.match(reminders,/sectionHeader:\{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:9\}/);
assert.match(reminders,/sectionLead:\{flex:1,flexDirection:'row',gap:8,alignItems:'center'\}/);
assert.match(reminders,/sectionTitle:\{flexShrink:1,/);
const sectionHeaders=(reminders.match(/<View style=\{styles\.sectionHeader\}>/g)??[]).length;
const fittedTitles=(reminders.match(
  /<View style=\{styles\.sectionHeader\}>\s*<View style=\{styles\.sectionLead\}>\s*<[A-Za-z]+ name="[\w-]+" size=\{\d+\} color=\{colors\.gold\}\/>\s*<Text (?:\{\.\.\.SECTION_TITLE_FIT\}|numberOfLines=\{2\}) style=\{\[styles\.sectionTitle,/g)??[]).length;
assert.equal((reminders.match(/<Text numberOfLines=\{2\} style=\{\[styles\.sectionTitle,/g)??[]).length,1,
  'only the announcements title wraps');
assert.ok(sectionHeaders>=4&&fittedTitles===sectionHeaders,
  'every reminders section title fits beside its switch or button ('+fittedTitles+'/'+sectionHeaders+')');
assert.match(reminders,/<Text \{\.\.\.SECTION_TITLE_FIT\}[^>]*>\s*Namaz Vakti Hatırlatmaları\s*<\/Text>/);

// Owner (03.12.2026): the kerahet posters have no zoom. The whole poster at
// the screen's width; a touch on it does nothing.
{
  const guide=read('apps/mobile/src/app/kerahat-guide.tsx');
  assert.doesNotMatch(guide,/setZoomed|zoomed|'maximize-2'|'zoom-in'|horizontal nestedScrollEnabled|büyüt|Yakından okumak/,
    'no zoom on the kerahet posters');
  assert.doesNotMatch(guide,/<Pressable[^>]*>\s*\{?\s*<Image/,'the poster is not a button');
  assert.match(guide,/const posterWidth=Math\.max\(1,Math\.min\(560,width-28\)\);/);
}
// Owner (03.12.2026): Günün Ayeti and Günün Hadisi come from Diyanet each
// day (core parseDiyanetDailyContent); the 30-day local catalog is gone. A
// card opens the full text with the source link at the bottom.
{
  const section=read('apps/mobile/src/features/wisdom/DailyWisdomSection.tsx');
  const hook=read('apps/mobile/src/features/wisdom/useDailyWisdom.ts');
  const favourites=read('apps/mobile/src/features/wisdom/useWisdomFavorites.ts');
  assert.doesNotMatch(section+hook+favourites,/dailyWisdom\(|WISDOM_LIBRARY|DAILY_WISDOM_PAIRS|30 günlük|\. gün/,
    'no local 30-day catalog');
  assert.match(hook,/await fetch\(DIYANET_DAILY_CONTENT_URL,\{\n\s*headers:\{Accept:'application\/json'\},signal:controller\.signal,/);
  assert.match(hook,/return parseDiyanetDailyContent\(await response\.json\(\),dateISO\);/);
  assert.match(hook,/if\(!isDiyanetContentForDate\(fetched,dateISO\)\)return;/,'yesterday\'s content is never kept as today\'s');
  assert.match(hook,/if\(isDailyWisdom\(value\)\)stored=value;/,'a stored day is used only while whole');
  assert.match(section,/const \{wisdom,status,retry\}=useDailyWisdom\(dateISO\);/);
  assert.match(section,/verse:'Kur’an-ı Kerim’de oku',hadith:'Hadislerle İslâm’da oku',/);
  assert.match(section,/onPress=\{\(\)=>openSource\(detail\)\}/,'the detail opens the source');
  // Notlar-2 (08.12.2026): the verse opens in the app's own Qur'an, at its
  // verse; only the hadith leaves for Diyanet's site.
  assert.match(section,/const place=quranPlaceFromReference\(item\.reference\);\n\s*close\(\);\n\s*router\.push\(\(place\?quranRoute\(place\):'\/kuran'\) as never\);/);
  assert.match(section,/void Linking\.openURL\(item\.sourceUrl\)\.catch\(\(\)=>undefined\);/);
  // The source link is the last thing on the detail page.
  const detail=section.slice(section.indexOf(':detail?<ScrollView'));
  assert.ok(detail.indexOf('openSource(detail)')>detail.indexOf('>Paylaş<'),'the source link sits at the bottom');
  assert.match(favourites,/const KEY='@camideyiz\/wisdom-favorites\/v4';/);
  assert.match(favourites,/if\(!isWisdomItem\(item\)\|\|seen\.has\(item\.id\)\)return false;/);
}

// Owner (04.12.2026): Günün Seçkisi (with its Zikir and Ezanı Dinle row)
// comes first under the prayer cards; (Notlar-2 §7) the Dualar menu right
// under it, the kerahet panel under that. The old Ezan ve Dua section is gone.
assert.match(home,/<DailyWisdomSection dateISO=\{zoned\.dateISO\} dark=\{dark\}\/>\n\s*<DualarPanel\/>\n\s*<KerahatPanel view=\{kerahat\}/);
assert.doesNotMatch(home,/<AdhanExperience/,'the ezan player lives in the Seçki row');
// Tasarım Atölyesi 2 (owner, 04.12.2026: "WhatsApp'ta paylaşırken olduğu
// gibi"): the picture never scrolls away; tools beside it, choices under
// it; text typed in place in its final look and dragged on the picture.
{
  const editor=read('apps/mobile/src/app/gallery-editor.tsx');
  const canvas=read('apps/mobile/src/features/gallery/GalleryCanvas.tsx');
  assert.doesNotMatch(editor,/<ScrollView ref=\{scrollRef\}|styles\.panel/,'no long page of panels under the picture');
  for(const tool of ["{id:'text'","{id:'font'","{id:'size'","{id:'color'","{id:'place'","{id:'shade'","{id:'presets'"])
    assert.ok(editor.includes(tool),'tool beside the picture: '+tool);
  assert.match(editor,/const next=galleryTextDrag\(drag\.current\.startY,gesture\.dy\/Math\.max\(1,live\.current\.previewHeight\)\);/,
    'the text is dragged on the picture');
  assert.match(editor,/if\(!drag\.current\.moved\)\{setTool\(null\);setTyping\(true\);\}/,'a tap on the text opens the typing');
  assert.match(editor,/style=\{\[galleryTextStyle\(draft,Math\.max\(previewWidth,260\)\),styles\.typeInput,/,
    'typed in the final font, colour and size');
  assert.match(editor,/hideText=\{typing\}/);
  // Laid out at the export's native 1080 px, shown scaled: the PNG stays sharp.
  assert.match(editor,/const exportWidth=1080\/PixelRatio\.get\(\);/);
  assert.match(editor,/transform:\[\{scale\}\]\}\}>\n\s*<GalleryCanvas key=\{asset\.id\} ref=\{canvasRef\}/);
  assert.match(canvas,/const y=galleryTextTop\(draft\);/);
  assert.match(canvas,/export function galleryTextStyle\(/);
  // Owner (05.12.2026): the shared picture is the photograph itself with
  // its text: no mat, blurred fill, frame, bars or rounded corners of the
  // app's, in its own shape by default or filling 9:16 / 4:5.
  assert.doesNotMatch(canvas,/blurRadius|resizeMode="contain"|galleryPhotoFraming|borderRadius:12/,'nothing of the app around the photograph');
  // Notlar-2 §13 (08.12.2026): the photograph edge to edge, and the owner's
  // camideyiz.biz band at the bottom centre, nothing else.
  assert.equal((canvas.match(/<Image /g)??[]).length,2,'the photograph and the band');
  assert.match(canvas,/<Image key=\{'band-'\+draft\.band\} source=\{GALLERY_BAND_ART\[draft\.band\]\} resizeMode="stretch"/);
  assert.match(canvas,/style=\{\{position:'absolute',left:band\.left,top:band\.top,width:band\.width,height:band\.height\}\}/);
  assert.match(canvas,/const band=galleryBandRect\(width,height\);/);
  assert.ok(canvas.indexOf("<Image key={'band-'")>canvas.indexOf('{draft.text}</Text>'),'the band over the shade, never darkened');
  for(const band of ['gray','blue','black']){
    assert.match(canvas,new RegExp(band+":require\\('\\.\\./\\.\\./\\.\\./assets/gallery-band/band-"+band+"\\.png'\\)"));
    const png=readFileSync(new URL('../apps/mobile/assets/gallery-band/band-'+band+'.png',import.meta.url));
    assert.equal(png.readUInt32BE(16)+'×'+png.readUInt32BE(20),'1200×223',band+': the artwork at its size');
  }
  assert.match(editor,/\{id:'gray',name:'Gri'\},\{id:'blue',name:'Mavi'\},\{id:'black',name:'Siyah'\},/);
  assert.match(editor,/\{id:'band',label:'Alt bant',icon:'dock-bottom'\}/);
  assert.match(editor,/&&bandLoaded===draft\.band&&draftReady/,'shared only once the band is drawn');
  assert.match(editor,/if\(!photo\|\|!imageLoaded\|\|bandLoaded!==draft\.band\|\|/);
  // The photograph gets exact numbers from core galleryCoverRect (tested):
  // given absoluteFill, Android drew the WebP from its top-left at its
  // pixel size, 2.75× too large (05.12.2026; the tiles on 18.11.2026).
  assert.match(canvas,/<Image key=\{'photo-'\+slot\.id\} source=\{source\} resizeMode="stretch" resizeMethod="scale"\n\s*fadeDuration=\{0\} style=\{\{position:'absolute',left:photo\.left,top:photo\.top,\n\s*width:photo\.width,height:photo\.height\}\}/);
  assert.match(canvas,/const height=Math\.round\(width\/aspect\);\n\s*const photo=galleryCoverRect\(width,height,photoAspect\);/);
  const photoImage=canvas.slice(canvas.indexOf("<Image key={'photo-'"),canvas.indexOf('</View>:<Svg'));
  assert.doesNotMatch(photoImage,/absoluteFill|width:'100%'|resizeMethod="resize"/,'the photograph never sized by the platform');
  assert.match(editor,/aspect=\{aspect\} photoAspect=\{photoAspect\}/);
  assert.match(canvas,/canvas:\{overflow:'hidden',position:'relative'\},/);
  assert.match(editor,/\{id:'original',label:'Orijinal',name:'Fotoğrafın kendi boyutu'\},/);
  assert.match(editor,/const resolved=Image\.resolveAssetSource\(photo\);/);
  assert.match(editor,/const aspect=galleryAspect\(draft\.format,photoAspect\);/);
  assert.match(editor,/const exportHeight=Math\.round\(exportWidth\/aspect\);/);
  assert.match(editor,/width=\{exportWidth\} aspect=\{aspect\} photoAspect=\{photoAspect\} onImageLoaded=\{setImageLoaded\}/);
  assert.doesNotMatch(editor,/photoFit/,'no mat to switch to');
}

// Zikir and Ezanı Dinle (owner, 04.12.2026; Notlar-2 §7, 08.12.2026): a
// second Seçki row, Zikir under the verse on its deep paper, the ezan player
// under the hadith on its ivory; the Dualar menu (Ezan Duaları, Namaz
// Duaları, Kur'an'daki Dualar) under the row, with open palms for its icon.
{
  const section=read('apps/mobile/src/features/wisdom/DailyWisdomSection.tsx');
  const cards=read('apps/mobile/src/features/devotion/DevotionCards.tsx');
  const adhan=read('apps/mobile/src/features/adhan/AdhanExperience.tsx');
  const panel=read('apps/mobile/src/features/devotion/DualarPanel.tsx');
  const hands=read('apps/mobile/src/components/OpenHandsIcon.tsx');
  const store=read('apps/mobile/src/features/devotion/devotionStore.ts');
  const zikir=read('apps/mobile/src/app/zikir.tsx');
  const dualar=read('apps/mobile/src/app/dualar.tsx');
  const layout=read('apps/mobile/src/app/_layout.tsx');
  const more=read('apps/mobile/src/app/(tabs)/more.tsx');
  const content=read('packages/core/src/prayerDevotions.ts');
  assert.ok(section.indexOf("{card(wisdom?.hadith,'hadith')}")<section.indexOf('<DevotionRow isDark={dark} compact={compact}/>'),
    'the devotion row sits under the verse and hadith');
  assert.match(cards,/<ZikirCard isDark=\{isDark\}\/>\n\s*<AdhanExperience isDark=\{isDark\}\/>/,'Zikir left, Ezanı Dinle right');
  assert.match(cards,/return <CardFrame kind="verse" isDark=\{isDark\}>/,'Zikir on the verse paper');
  assert.match(adhan,/return <CardFrame kind="hadith" isDark=\{isDark\}>/,'Ezanı Dinle on the hadith paper');
  assert.match(adhan,/>Ezanı Dinle<\/Text>/);
  assert.match(cards,/onPress=\{\(\)=>router\.push\('\/zikir'\)\}/);
  assert.doesNotMatch(cards+adhan+panel+dualar,/hands-pray/,'never the joined praying hands');
  assert.match(panel,/<OpenHandsIcon size=\{23\}/);
  assert.match(hands,/transform="matrix\(-1 0 0 1 24 0\)"/,'two open palms, mirrored');
  for(const tab of ["{tab:'ezan',label:'Ezan Duaları'","{tab:'namaz',label:'Namaz Duaları'","{tab:'kuran',label:'Kur’an’daki Dualar'"])
    assert.ok(panel.includes(tab),'Dualar panel: '+tab);
  assert.match(panel,/router\.push\(\{pathname:'\/dualar',params:\{tab\}\}\)/);
  for(const part of ["{key:'ezan',title:'Ezan Duaları'","{key:'namaz',title:'Namaz Duaları'","{key:'kuran',title:'Kur’an’daki Dualar'",
    'quranDuaVerses(dua,text.ar.slice(dua.ayahFrom-1,dua.ayahTo))','mealGroups(text.tr.slice(dua.ayahFrom-1,dua.ayahTo))',
    "router.push({pathname:'/kuran',params:{sure:String(shown.dua!.sura)"])
    assert.ok(dualar.includes(part),'Dualar screen: '+part);
  for(const name of ['zikir','dualar'])
    assert.match(layout,new RegExp('<Stack\\.Screen name="'+name+'" options=\\{\\{presentation:\'card\'\\}\\}/>'));
  // Kept on the phone; a new day starts fresh; every tap is felt.
  assert.match(store,/const KEY='@camideyiz\/devotion\/v1';/);
  assert.match(store,/return current\.dayISO===day\?current/);
  assert.match(store,/Haptics\.selectionAsync\(\)/);
  assert.match(zikir,/activateKeepAwakeAsync\(KEEP_AWAKE_TAG\)/,'the screen stays awake while counting');
  for(const part of ['<Ring size={ring}','devotion.tap','devotion.zikirTap','ZIKIR_TARGETS.map'])
    assert.ok(zikir.includes(part),'zikir screen: '+part);
  // Notlar-2 §6: the Zikirler after the prayers, by section, each with its
  // Arabic, reading, meaning, count and time; a sura opens in the Qur'an.
  for(const part of ["{key:'zikirler',title:'Zikirler'}",'ZIKIR_SECTIONS.map(section=>',
    'POST_PRAYER_ZIKIRS.filter(item=>item.section===section.key)','{item.arabic}','{item.reading}',
    "item.meaning.split('\\n\\n')",'{item.count}','{item.when}',"router.push({pathname:'/kuran',params:{sure:String(item.sura)}})"])
    assert.ok(zikir.includes(part),'zikirler: '+part);
  for(const part of ['{shown.when??shown.note}','{shown.arabic}','OKUNUŞU','{shown.reading}','{shown.meaningLabel}','shown.meaning.split','{shown.hadith}'])
    assert.ok(dualar.includes(part),'Dualar screen: '+part);
  // Sources: Diyanet's own publications; Tanzil credited, as its terms ask.
  for(const source of ['Diyanet İşleri Başkanlığı Yayınları 22 / Cep Kitapları 96',
    'Din İşleri Yüksek Kurulu, "Namazlardan sonra tesbîhât nasıl','Tanzil Quran Text (Simple Plain'])
    assert.ok(content.includes(source),'content source: '+source);
  // Notlar-3 §9 (09.12.2026): no source lines in Ayarlar; Tanzil's credit
  // at the foot of the Qur'an's sura list, linked.
  assert.doesNotMatch(more,/TANZIL_URL|Tanzil|METNO_LICENSE_URL|MET Norway/);
  const quran=read('apps/mobile/src/app/kuran.tsx');
  assert.match(quran,/ListFooterComponent=\{<Pressable accessibilityRole="link"/);
  assert.match(quran,/void Linking\.openURL\(TANZIL_URL\)/);
  assert.match(more,/<Page title="Ayarlar ve Açıklamalar" subtitle="Görünüm ve bildirim ayarları, widgetlar">/);
  assert.match(more,/Camideyiz Biz · Namaz vakitleri, günlük ayet ve hadis, zikir ve dualar, kerahet açıklamaları, kıble, galeri\./);
}

// Hava durumu (owner, 04.12.2026): MET Norway, free for any use, asked only
// as its terms allow; the home tile opens the forecast screen.
{
  const store=read('apps/mobile/src/features/weather/weatherStore.ts');
  const tile=read('apps/mobile/src/features/weather/HomeWeatherTile.tsx');
  const screen=read('apps/mobile/src/app/weather.tsx');
  const layout=read('apps/mobile/src/app/_layout.tsx');
  const more=read('apps/mobile/src/app/(tabs)/more.tsx');
  const core=read('packages/core/src/weather.ts');
  // MET's terms: identify the app, honour Expires, send If-Modified-Since,
  // no requests while the app is not in use, at most 4 coordinate decimals.
  assert.match(store,/'User-Agent':metnoUserAgent\(Constants\.expoConfig\?\.version\?\?'1'\),/);
  assert.match(store,/if\(same&&now<same\.refreshAt\)return;/,'never before Expires');
  assert.match(store,/headers\['If-Modified-Since'\]=same\.lastModified;/);
  assert.match(store,/response\.status===304&&same/);
  assert.match(store,/const refreshAt=nextWeatherRefresh\(fetchedAt,response\.headers\.get\('expires'\)\);/);
  assert.match(store,/if\(AppState\.currentState==='background'\|\|AppState\.currentState==='inactive'\)return;/);
  assert.match(store,/const CACHE_KEY='@camideyiz\/weather\/v1';/);
  assert.match(core,/const fixed=\(value:number\)=>String\(Number\(value\.toFixed\(2\)\)\);/,'2 decimals');
  assert.match(core,/export const METNO_FORECAST_URL='https:\/\/api\.met\.no\/weatherapi\/locationforecast\/2\.0\/complete';/);
  // The district's seat, bundled: no geocoding, no permission, no GPS sent.
  // Abroad (Notlar-3 §1) the city's published name is geocoded once.
  assert.match(core,/import \{TURKEY_DISTRICT_POINTS,TURKEY_PROVINCE_POINTS\} from '\.\/turkeyPlacePoints\.ts';/);
  assert.match(read('packages/core/src/turkeyPlacePoints.ts'),/^\/\/ Generated by scripts\/build-turkey-place-points\.mjs/);
  assert.match(core,/if\(!place\|\|\(place\.countryId!==undefined&&place\.countryId!==TURKIYE_COUNTRY_ID\)\)return null;/,
    'a place abroad never reads a Turkish seat by a colliding ID');
  const point=read('apps/mobile/src/features/weather/usePlaceWeatherPoint.ts');
  assert.match(point,/const builtIn=useMemo\(\(\)=>weatherPointForPlace\(place\),/);
  assert.match(point,/Location\.geocodeAsync\(query\)/);
  assert.match(tile,/const point=usePlaceWeatherPoint\(place\);/);
  assert.match(screen,/const point=usePlaceWeatherPoint\(place\);/);
  // Notlar-3 §1: places worldwide. The picker has a country step, GPS
  // resolves country → region → city on Diyanet's own spellings, a place
  // abroad reads only the calendar that publishes each day's UTC offset,
  // and every clock (home, widgets, alerts) runs on that offset.
  {
    const picker=read('apps/mobile/src/features/prayer/LocationPicker.tsx');
    const api=read('apps/mobile/src/features/prayer/prayerApi.ts');
    const gps=read('apps/mobile/src/features/prayer/useDevicePrayerLocation.ts');
    const source=read('apps/mobile/src/features/prayer/usePrayerSource.ts');
    const shared=read('apps/mobile/src/features/widgets/widgetSyncShared.ts');
    assert.match(picker,/onPress=\{\(\)=>void loadCountries\(\)\}/);
    assert.match(picker,/>Ülkeyi değiştir</);
    assert.match(picker,/\.\.\.\(abroad\?\{countryId:country\.id,countryName:prettyWorldPlace\(country\.name\)\}:\{\}\)/,
      'Türkiye selections are saved exactly as before');
    assert.match(api,/publishedGet\(root,'\/ulkeler',8000\)/);
    assert.match(api,/publishedGet\(root,'\/sehirler\/'\+countryId,8000\)/);
    assert.match(api,/if\(abroad\(place\)\)\{[\s\S]*?publishedGet\(BACKUP_DIRECTORY,'\/vakitler\/'\+place\.id,9000\)[\s\S]*?'emushaf',true\);/,
      'abroad: eMushaf only, with each day\'s published offset');
    assert.doesNotMatch(gps,/Outside Turkish district directory/);
    assert.match(gps,/const country=findWorldPlace\(\[address\.country\],countries\);/);
    assert.match(gps,/if\(!city\|\|city\.state_id!==state\.id\)throw new Error\(UNLISTED\);/,'no guessed city');
    assert.match(source,/const dateISO=zonedClock\(now,placeTimezone\(place,data\)\)\.dateISO;/);
    assert.match(source,/const official=officialConfigured&&!abroad\(place\);/);
    assert.match(shared,/zonedClock\(new Date\(source\.updatedAt\),source\.zone\)/);
    assert.match(shared,/    zone:source\.zone,/);
  }
  // Home tile → forecast screen; the screen is a registered card.
  assert.match(tile,/onPress=\{\(\)=>router\.push\('\/weather'\)\}/);
  assert.match(layout,/<Stack\.Screen name="weather" options=\{\{presentation:'card'\}\}\/>/);
  // The screen: now, hourly with the prayers, the days, details, daylight.
  for(const part of ['<HourStrip hours={view.hours} marks={marks}','weatherPrayerMarks(view.hours,',
    "title={days.length+' günlük tahmin'}",'<RangeBar day={day}','label="Hissedilen"','label="Nem"',
    'label="Rüzgâr"','label="En yüksek UV"','label="Yağış"','label="Basınç"','title="Gün ışığı"',
    '<RefreshControl refreshing={refreshing} onRefresh={refresh}'])
    assert.ok(screen.includes(part),'weather screen: '+part);
  // Notlar-3 §9 (owner, 09.12.2026): the CC BY credit MET asks for at the
  // very bottom of the weather screen, linked; nothing of it in Ayarlar.
  assert.match(screen,/<Text style=\{\[styles\.creditText,\{color:colors\.muted\}\]\}>Veriler: MET Norway · CC BY 4\.0<\/Text>\n\s*<\/Pressable>\n\s*<\/ScrollView>\}/);
  assert.match(screen,/void Linking\.openURL\(METNO_LICENSE_URL\)/);
  assert.doesNotMatch(more,/MET Norway|METNO/);
}

// The four dials (owner, 06.12.2026, 07.12.2026; Notlar-2, 08.12.2026):
// Halka · Daire turns as a whole; Çember (round or oval, RingDial) and
// Halka · Elips (BandOvalDial) stand still while their cards glide round
// them; Okyanus's Güneş on Çember's cards by default; Çember Ayarları
// styles the dial the home screen shows, Çember without band and icons.
{
  assert.match(wheel,/const mode=style\.mode;\n\s*const still=mode!=='full';\n\s*const oval=mode==='oval'\|\|mode==='bandOval';/);
  assert.match(wheel,/const ring=useMemo\(\(\)=>mode==='full'\?null:mode==='bandOval'\n\s*\?dialBandOvalRing\(prayerDialBadge\(narrowest\)\):dialRingOf\(mode\),\[mode,narrowest\]\);/);
  assert.match(wheel,/\{mode==='bandOval'&&ring\?<BandOvalDial ring=\{ring\}/,'Halka · Elips draws its own dial');
  assert.match(wheel,/:still&&ring\?<RingDial ring=\{ring\}/,'Çember draws its own dial');
  assert.match(wheel,/\{!still&&kerahatArcs\.length>0\?<Animated\.View pointerEvents="none"/,'the round inner marks only on the turning dial');
  assert.match(wheel,/\{still\?null:<Svg width="100%" height="100%" viewBox=\{'0 0 '\+MEDALLION_VIEWBOX/,'a still dial draws its medallion on its ring');
  assert.match(wheel,/style\.plain\[item\.key\]\?\.border\?\?/,'a border of one\'s own colours the leader');
  assert.match(wheel,/const layout=prayerSectorVisualLayout\(sector\.from,sector\.to,narrowest\);/);
  assert.doesNotMatch(wheel,/DIAL_PLAIN|plain\?/,'no Sade branches left in the turning dial');
  const screen=read('apps/mobile/src/app/prayer-colors.tsx');
  assert.match(screen,/<DialShapePicker mode=\{dial\.style\.mode\} look=\{shapes\} width=\{width-52\} colors=\{colors\}\n\s*onChange=\{mode=>\{tick\(\);dial\.setMode\(mode\);\}\}\/>/,'the preview\'s shapes are the home dial\'s own');
  assert.match(screen,/const plain=dialLook\(dial\.style\.mode\)==='line';/,'both Çember dials wear Çember\'s cards');
  assert.match(screen,/const targets=plain\?BADGE_TARGETS\.filter\(item=>item\.key!=='band'&&/,'Çember: no band piece');
  assert.match(screen,/const cards=plain\?dial\.style\.plain:dial\.style\.badges;/);
  assert.doesNotMatch(screen,/dial\.style\.badges\[selected\]/,'every card piece reads the dial being styled');
  assert.match(screen,/\{!plain&&cards\[selected\]\?\.card===undefined\?<View style=\{styles\.inks\}/,'Koyu / Açık follow the band: full dial only');
  const store=read('apps/mobile/src/features/prayer/dialStyleStore.ts');
  assert.match(store,/reset\(\)\{set\(resetDialStyle\(state\)\);\}/,'Sıfırla keeps the dial the person chose');
  const style=await import('../packages/core/src/dialStyle.ts');
  const colors=await import('../packages/core/src/prayerColors.ts');
  assert.equal(style.PLAIN_DIAL_CARD,colors.PRAYER_PALETTE_PRESETS.find(preset=>preset.id==='okyanus').colors.gunes);
  assert.equal(colors.PRAYER_PALETTE_PRESETS[0].id,'okyanus','Okyanus is the full dial\'s own');
}

// The still dials (owner, 07.12.2026; Notlar-2, 08.12.2026): their cards,
// leaders and kerahet marks glide round the ring (core dialRingBadges);
// Çember shows only the inner kerahet mark; Halka · Elips the full dial's
// band on an oval; their centres at the round dial's sizes
// (centerOvalLayout); four dials in the home switch and in Çember Ayarları.
{
  const ringDial=read('apps/mobile/src/features/prayer/RingDial.tsx');
  const bandDial=read('apps/mobile/src/features/prayer/BandOvalDial.tsx');
  const picker=read('apps/mobile/src/features/prayer/DialShapePicker.tsx');
  assert.ok(!existsSync(new URL('../apps/mobile/src/features/prayer/OvalDial.tsx',import.meta.url)));
  assert.match(wheel,/<Animated\.View key=\{mode\} entering=\{reduceMotion\?undefined:FadeIn\.duration\(320\)\}/,'one dial fades into the next');
  assert.match(wheel,/const height=prayerDialHeight\(size,mode\);/);
  for(const [name,dial] of [['RingDial',ringDial],['BandOvalDial',bandDial]]){
    assert.doesNotMatch(dial,/rotateZ|rotate\(/,name+': the ring never turns');
    assert.match(dial,/const cards=useDerivedValue\(\(\)=>dialRingBadges\(ring,angles,rotation\.value\),\[angles,ring\]\);/,name+': the cards glide with the day');
  }
  assert.match(ringDial,/const from=dialRingRimEdge\(ring,angle\+turn\.value\),to=cards\.value\[index\];/,'leaders from the rim at their own time');
  assert.match(ringDial,/d:dialRingArc\(ring,from\+turn\.value,to\+turn\.value,grow\),/,'arcs turn with the day');
  // Notlar-2: "sadece kerahet çemberinin içini göstermeli".
  assert.match(ringDial,/grow:ring\.kerahetInner\}/);
  assert.doesNotMatch(ringDial,/kerahetOuter/,'Çember: the inner mark alone');
  // Halka · Elips: the full dial's band, dividers, hour marks, kerahet
  // track, next prayer's glow, icons and cards, all gliding.
  for(const part of ["key={'band-'+item.key}","key={'edge-'+item.key}","key={'glow-'+item.key}",
    "key={'contour-'+key}","key={'inner-'+key}",'<BandIcon ','<RingBadge ','<RingStrokes angles={angles}'])
    assert.ok(bandDial.includes(part),'Halka · Elips: '+part);
  assert.match(bandDial,/opacity:Math\.max\(0,Math\.min\(1,\(room-1\)\/3\)\),/,'an icon gives way to the cards where the oval crowds it');
  assert.match(picker,/\{title:'Görünüm',items:DIAL_LOOKS\.map\(/,'Halka or Çember');
  assert.match(picker,/\{title:'Şekil',items:DIAL_SHAPES\.map\(/,'Daire or Elips');
  // Its centre: every row inside the oval's gold dots on every dial size;
  // the location never moves; a kerahet countdown on one line.
  const inside=(x,y,rx,ry)=>(x/rx)**2+(y/ry)**2<=1+1e-9;
  // Notlar-2: "fontlar ... İmsağa kalan, konum fontları ve büyüklükleri
  // aynı kalacak. Sadece minare kısalacak": the round dial's unit.
  for(const [shape,ring] of [['Çember · Elips',DIAL_OVAL],['Halka · Elips',DIAL_BAND_OVAL]])
  for(const dial of [260,280,300,320,340,350,360,366]){
    const scale=dial/ring.width,unit=dial/CENTER_DESIGN_DIAL;
    const dots={rx:(ring.rx+ring.medallion.dots)*scale,ry:(ring.ry+ring.medallion.dots)*scale};
    const inner={rx:(ring.rx+ring.medallion.inner)*scale,ry:(ring.ry+ring.medallion.inner)*scale};
    const breath=CENTER_BREATH*unit;
    const plainCentre=centerOvalLayout(dial,false,ring),kerahet=centerOvalLayout(dial,true,ring);
    const round=centerMedallionLayout(dial,0,'above');
    for(const [name,layout] of [['ornament',plainCentre],['kerahet',kerahet]]){
      const label=dial+'pt '+shape+', '+name;
      close(layout.unit,round.unit,label+': the round dial\'s sizes');
      close(layout.box.height,dial*ring.height/ring.width,label+': canvas');
      close(layout.centre,layout.box.height/2,label+': centre');
      for(const row of ['title','countdown'])for(const key of ['top','height'])
        close(layout[row][key],plainCentre[row][key],label+': '+row+' fixed');
      // The widest title ("İkindiye kalan", 18px serif) and the countdown's stack.
      assert.ok(inside(140*unit/2,layout.title.top-layout.centre,dots.rx-breath,dots.ry-breath),label+': title inside the dots');
      for(const y of [layout.countdown.top,layout.countdown.top+layout.countdown.height])
        assert.ok(inside(CENTER_STACK_WIDTH*unit/2,y-layout.centre,dots.rx-breath,dots.ry-breath),label+': countdown inside the dots');
      close(layout.crown.top,layout.centre-dots.ry+breath,label+': crown one breath under the dots');
      close(layout.title.top-layout.crown.base,CROWN_TO_TITLE*unit,label+': crown above the title');
      const m=layout.minaret;
      close(m.left*2+m.width,dial,label+': minaret centred');
      for(const [x,y] of minaretGold)
        if(!inside(m.left+x/40*m.width-dial/2,m.top+y/96*m.height-layout.centre,dots.rx-.99*breath,dots.ry-.99*breath))
          assert.fail(label+': minaret gold ('+x+','+y+') keeps a breath from the dots');
      const g=layout.logo;
      assert.ok(inside(g.width/2,g.top-layout.centre,dots.rx-breath,dots.ry-breath),label+': logo corners inside the dots');
      assert.ok(m.height>=dial*.07,label+': a shorter minaret, still to see ('+m.height.toFixed(1)+')');
      assert.ok(m.height<round.minaret.height,label+': shorter than on the round dial');
      close(layout.location.top,plainCentre.location.top,label+': the location never moves');
      const bottom=layout.location.top+layout.location.height;
      assert.ok(inside(layout.location.maxWidth/2,bottom-layout.centre,inner.rx,inner.ry),label+': location inside the inner ring');
      assert.ok(layout.location.maxWidth>=115*unit,label+': location keeps its room');
      if(layout.kerahet){
        assert.equal(layout.kerahet.inline,true,label+': label and clock on one line');
        close(layout.kerahet.rows[0]/unit,CENTER_ROWS.kerahetLine,label+': one kerahet line');assert.equal(layout.kerahet.rows.length,1);
        const low=layout.kerahet.top+layout.kerahet.rows[0];
        assert.ok(inside(layout.kerahet.maxWidth/2,low-layout.centre,dots.rx-breath,dots.ry-breath),label+': kerahet inside the dots');
        // "Kerahetin çıkmasına 1:02:33" (~14em at 12.5px) fits at 80% or more.
        assert.ok(layout.kerahet.maxWidth>=14*12.5*unit*.8,label+': room for the kerahet line');
      }else assert.ok(layout.ornament,label+': the ornament');
    }
  }
}

console.log('Home visual QA: the owner logo kept small, dial fitted above the fold, the dates in their centred row above it (arched only in the dial widgets), the minaret, always, one breath under the gold dots, the countdown fixed on the centre line with one or two kerahet lines under it on every dial size, uncropped aligned gallery, removed redundant rows, strong kerahet cues and reminders titles that fit beside their switches OK');
