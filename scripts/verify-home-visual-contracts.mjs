import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  centerMedallionLayout,CENTER_DESIGN_DIAL,CENTER_GAP,CENTER_ROWS,CENTER_STACK_WIDTH,
  MEDALLION_FRACTION,MEDALLION_RINGS,MEDALLION_VIEWBOX,
  MINARET_BASE_HEIGHT,MINARET_BREATH,MINARET_SCALE,MINARET_VIEWBOX,
} from '../apps/mobile/src/features/prayer/centerMedallionLayout.ts';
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
assert.equal((header.match(/\.\.\.tile,/g)??[]).length,2,'location and clock tiles share one size');
assert.match(header,/<HomeWeatherTile place=\{place\} width=\{weatherWidth\} height=\{tile\.height\}\n\s*radius=\{tile\.borderRadius\}/);
assert.ok(header.indexOf('<HomeWeatherTile')<header.indexOf("accessibilityLabel={'Yerel saat '"),'weather before the clock');
assert.doesNotMatch(header,/setMode|Koyu temaya geç|name="bell"|router\.push\('\/companion'\)/,'no theme or alerts button in the header');
{
  const more=read('apps/mobile/src/app/(tabs)/more.tsx');
  assert.match(more,/setMode\(item\.value\)/,'theme stays reachable in Diğer');
  assert.match(more,/router\.push\('\/companion'\)/,'alerts stay reachable in Diğer');
}
assert.doesNotMatch(header,/minHeight:6\d|actionSize|height:actionSize/,'no tile sizes itself');
// Owner (29.11.2026): the gap after the location sits on the screen's middle
// line, all gaps are equal and both outer margins match: the location is
// exactly half the measured row minus half a gap; weather and clock share
// the other half, the weather a little wider.
assert.match(header,/const half=\(row-gap\)\/2;/);
assert.match(header,/\.\.\.tile,width:half,minWidth:0,/);
assert.match(header,/const HEADER_CLOCK_SHARE=\.43;/);
assert.match(header,/const timeWidth=Math\.max\(HEADER_MIN_CLOCK,Math\.round\(\(half-gap\)\*HEADER_CLOCK_SHARE\)\);\n\s*const weatherWidth=half-gap-timeWidth;/);
assert.match(header,/<View style=\{\{flexDirection:'row',alignItems:'center',gap\}\}/);
// Place texts in grey; both dates in the widgets' gold, bold.
assert.match(header,/color:placeInk\}\} numberOfLines=\{1\}/);
assert.match(home,/const dateInk=colors\.isDark\?'#F4D392':'#91652D';/);
assert.match(home,/dateText:\{fontFamily:'serif',fontSize:12\.6,fontWeight:'700',/);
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

// No status row between the dial and the prayer cards ("● Akşam vaktine …",
// "KERAHET · …", "Kerahete N dk"): the dial centre carries that information.
assert.doesNotMatch(home,/tinyActions/);
assert.doesNotMatch(home,/'KERAHET · '\+restriction\.title|'Kerahete '\+kerahatMinutes/);

// The Ottoman minaret is the stationary crown of the centre medallion: it
// must not rotate with the outer physical dial, and it is anchored to the
// top of the ring, OUT of the stack's shared gap. Below it, in order and one
// equal gap apart: ornament, "<vakit>a Kalan", countdown, [Kerahet],
// ornament, location, with no kicker line.
// Owner (26.11.2026): the dial is never turned by hand. It follows the clock
// (and a tapped prayer card); touches pass through it, so scrolling the page
// never turns it.
assert.doesNotMatch(wheel,/GestureDetector|usePanGesture|react-native-gesture-handler|onGestureStart/,
  'the dial has no hand-rotation gesture');
assert.match(wheel,/<View style=\{\{width: size, height: size\}\} pointerEvents="none">\s*<Animated\.View style=\{\[\{width: size, height: size\}, ringStyle\]\}>/,
  'the turning dial lets touches through');
assert.doesNotMatch(home,/onGestureStart|onGestureEnd|Çevirerek/,'no "turn to explore" hint or wiring');
const gestureClosed=wheel.indexOf('</Animated.View>\n    </View>');
const minaretAt=wheel.indexOf('<OttomanMinaret width={layout.minaret.width}');
const centerStack=wheel.indexOf('width:layout.stack.width,gap:layout.stack.gap,');
const order=['<CenterOrnament','PRAYER_COUNTDOWN_LABELS[nextKey]',
  ':countdown}','{kerahet.label+\' \'}','<CenterOrnament','map-marker-outline']
  .reduce((positions,token)=>{
    const from=positions.length?positions.at(-1)+1:centerStack;
    return [...positions,wheel.indexOf(token,from)];
  },[]);
assert.ok(gestureClosed>=0&&minaretAt>gestureClosed&&centerStack>minaretAt&&
  order.every(i=>i>centerStack),
  'Centre must be stationary (outside the turning dial): the minaret anchored '+
  'on its own, then ornament, title, countdown, Kerahet, ornament, location');
assert.equal((wheel.match(/<OttomanMinaret /g)??[]).length,1);
assert.doesNotMatch(wheel,/CENTER_GAP\*unit|<OttomanMinaret width=\{18\*unit\}/,
  'the minaret is no longer a stack item sharing the ornaments\' gap');
assert.match(wheel,/const layout=centerMedallionLayout\(size,showKerahet\);\s*const unit=layout\.unit;/);
assert.match(wheel,/minaret:\{position:'absolute'\}/);
assert.match(wheel,/<View style=\{\[styles\.minaret,\{\s*left:layout\.minaret\.left,top:layout\.minaret\.top,\s*\}\]\}>/);
assert.match(wheel,/<OttomanMinaret width=\{layout\.minaret\.width\} height=\{layout\.minaret\.height\}/);
assert.match(wheel,/center:\{position:'absolute',alignItems:'center'\}/);
assert.match(wheel,/left:layout\.stack\.left,top:layout\.stack\.top,/);
// The drawn medallion and rows are exactly the measured ones below.
assert.match(wheel,/width:layout\.medallion,height:layout\.medallion,/);
assert.match(wheel,/viewBox=\{'0 0 '\+MEDALLION_VIEWBOX\+' '\+MEDALLION_VIEWBOX\}/);
assert.match(wheel,/r=\{MEDALLION_RINGS\.outer\}/);
assert.match(wheel,/r=\{MEDALLION_RINGS\.inner\}[\s\S]{0,80}strokeWidth=\{MEDALLION_RINGS\.innerStroke\}/);
assert.match(wheel,/cy=\{MEDALLION_MID\+MEDALLION_RINGS\.dots\*Math\.sin\(a\)\}\s*r=\{MEDALLION_RINGS\.dotRadius\}/);
assert.match(wheel,/height:CENTER_ROWS\.ornament\*unit/);
assert.match(wheel,/lineHeight:CENTER_ROWS\.title\*unit/);
assert.match(wheel,/lineHeight:CENTER_ROWS\.countdown\*unit,\s*marginTop:CENTER_ROWS\.countdownGap\*unit/);
assert.match(wheel,/lineHeight:CENTER_ROWS\.kerahet\*unit/);
assert.match(wheel,/height:CENTER_ROWS\.location\*unit,maxWidth:layout\.locationMaxWidth/);
assert.match(wheel,/<Svg width=\{width\} height=\{height\}\s*viewBox=\{'0 0 '\+MINARET_VIEWBOX\.width\+' '\+MINARET_VIEWBOX\.height\}>/);
assert.match(medallion,/const unit=size\/CENTER_DESIGN_DIAL;/);
assert.equal(CENTER_DESIGN_DIAL,366);
assert.equal(MEDALLION_FRACTION,.585);
assert.equal(MEDALLION_VIEWBOX,220);
assert.deepEqual({...MEDALLION_RINGS},{outer:108,inner:104,innerStroke:.8,dots:101,dotRadius:.68});
assert.deepEqual({...MINARET_VIEWBOX},{width:40,height:96,top:3.2,bottom:95.8});
assert.deepEqual({...CENTER_ROWS},
  {ornament:10,title:21,countdownGap:1,countdown:36,kerahet:16,location:16});
assert.equal(CENTER_STACK_WIDTH,180);
// Size: 1.5× the former 44px minaret, same proportions. Position: one even
// 3px breath under the top gold dot ring and above the first ornament.
assert.equal(MINARET_BASE_HEIGHT,44);
assert.equal(MINARET_SCALE,1.5);
assert.equal(MINARET_BREATH,3);
assert.deepEqual({...CENTER_GAP},{normal:6.5,kerahet:3});

// Owner (03.12.2026): the six prayer cards are whole on the first screen of
// every phone. The dial is as wide as the phone allows (width-10, up to 366)
// but no taller than the measured visible screen leaves after the fold's
// chrome (header, dates, cards, tick bar), never under 260.
assert.match(home,/const DIAL_MAX=366;\nconst DIAL_MIN=260;/);
assert.match(home,/const widthDial=Math\.min\(width-10,DIAL_MAX\);/);
assert.match(home,/\?Math\.max\(DIAL_MIN,Math\.min\(widthDial,Math\.floor\(viewport-foldChrome-FOLD_BREATH\)\)\)\n\s*:widthDial;/);
assert.match(home,/<ScrollView showsVerticalScrollIndicator=\{false\} overScrollMode="never"\n\s*onLayout=\{event=>\{\n\s*const next=Math\.round\(event\.nativeEvent\.layout\.height\);/,
  'the visible screen is measured');
assert.match(home,/const next=Math\.ceil\(y\+barHeight-wheelSize\);/,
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
const reference={false:centerMedallionLayout(CENTER_DESIGN_DIAL,false),
  true:centerMedallionLayout(CENTER_DESIGN_DIAL,true)};
for(const dial of [260,280,300,310,320,340,350,360,366]){
  for(const kerahet of [false,true]){
    const label=dial+'pt dial, '+(kerahet?'Kerahet':'normal');
    const layout=centerMedallionLayout(dial,kerahet);
    const unit=dial/CENTER_DESIGN_DIAL,side=dial*MEDALLION_FRACTION,centre=side/2;
    const ring=side/MEDALLION_VIEWBOX;
    const dotRing=(MEDALLION_RINGS.dots-MEDALLION_RINGS.dotRadius)*ring;
    const innerRing=(MEDALLION_RINGS.inner-MEDALLION_RINGS.innerStroke/2)*ring;
    const breath=MINARET_BREATH*unit;
    close(layout.medallion,side,label+': medallion');
    // Everything scales with the dial: same layout in 366pt design px.
    for(const [key,value] of Object.entries(layout.minaret))
      close(value/unit,reference[kerahet].minaret[key],label+': minaret.'+key+' scales');
    for(const [key,value] of Object.entries(layout.stack))
      close(value/unit,reference[kerahet].stack[key],label+': stack.'+key+' scales');
    // Minaret: 1.5× tall, art proportions, centred, anchored at the top.
    const {left,top,width,height}=layout.minaret;
    close(height,MINARET_BASE_HEIGHT*1.5*unit,label+': minaret height');
    close(width/height,40/96,label+': minaret proportions');
    close(left*2+width,side,label+': minaret centred');
    const alemTip=top+height*3.2/96,base=top+height*95.8/96;
    close(alemTip-(centre-dotRing),breath,label+': alem tip one breath under the gold dot ring');
    assert.ok(alemTip<side*.07,label+': minaret anchored near the medallion top');
    // The horns sit just off the centre line, so radially they keep 99% of
    // the vertical breath; every other vertex keeps more.
    for(const [x,y] of minaretGold){
      const r=Math.hypot(left+x/40*width-centre,top+y/96*height-centre);
      if(!(r<=dotRing-.99*breath))
        assert.fail(label+': minaret gold ('+x+','+y+') keeps clear of the ring');
    }
    // Stack: starts one breath under the minaret base (never under its box),
    // centred, one equal gap between its own rows.
    const stack=layout.stack;
    close(stack.top-base,breath,label+': stack one breath under the minaret');
    assert.ok(stack.top>top+height,label+': stack clear of the minaret box');
    close(stack.left*2+stack.width,side,label+': stack centred');
    close(stack.width,CENTER_STACK_WIDTH*unit,label+': stack width');
    close(stack.gap,(kerahet?CENTER_GAP.kerahet:CENTER_GAP.normal)*unit,label+': stack gap');
    assert.ok(stack.gap>=breath-1e-9,label+': stack gap never tighter than the breath');
    const rows=[CENTER_ROWS.ornament,
      CENTER_ROWS.title+CENTER_ROWS.countdownGap+CENTER_ROWS.countdown+
        (kerahet?CENTER_ROWS.kerahet:0),
      CENTER_ROWS.ornament,CENTER_ROWS.location].map(row=>row*unit);
    close(stack.height,rows.reduce((a,b)=>a+b)+3*stack.gap,label+': equal gaps between rows');
    const rowTop=rows.map((_,i)=>stack.top+rows.slice(0,i).reduce((a,b)=>a+b,0)+i*stack.gap);
    // Both ornaments (rules 54 + gaps 6 + star 10) end inside the dot ring.
    for(const i of [0,2]){
      const rule=Math.hypot(65*unit,rowTop[i]+rows[i]/2-centre);
      assert.ok(rule<=dotRing-breath+1e-9,label+': ornament '+(i?2:1)+' inside the ring');
    }
    // The title line, up to the full stack width, stays inside the dot ring.
    for(const y of [rowTop[1],rowTop[1]+CENTER_ROWS.title*unit])
      assert.ok(Math.hypot(stack.width/2,y-centre)<dotRing,label+': title inside the ring');
    // Location row: never lower than the dot ring, corners on or inside the
    // inner gold ring, and at least the room the Kerahet state always had.
    const bottom=stack.top+stack.height;
    assert.ok(bottom-centre<=dotRing-breath,label+': location row above the ring');
    assert.ok(Math.hypot(layout.locationMaxWidth/2,bottom-centre)<=innerRing+1e-9,
      label+': location row corners inside the inner gold ring');
    assert.ok(layout.locationMaxWidth>=86*unit,label+': location row keeps its room');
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
assert.equal((wheel.match(/<CenterOrnament unit=\{unit\}/g)??[]).length,2);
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
// A fixed portrait frame with explicit Android Image width/height prevents
// unexpected source zooming; aligned rows are now the product requirement.
assert.match(gallery,/const photo=galleryPhoto\(item\.id\)/);
assert.doesNotMatch(gallery,/galleryThumbnail\(/);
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
assert.match(wheel,/const kerahatArcs=ringWindows\.flatMap/);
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
assert.match(wheel,/paddingTop:layout\.clockPadTop\*scale,paddingBottom:layout\.clockPadBottom\*scale,/);
assert.match(wheel,/lineHeight:layout\.timeLineHeight\*scale,color:ink,fontWeight:'900',/);
assert.match(wheel,/fontSize:layout\.fontSize\*scale,lineHeight:layout\.nameLineHeight\*scale,/);
assert.doesNotMatch(wheel,/clockGap|fontSize\*1\.05\*scale/);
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
assert.match(wheel,/const ink=prayerDialBadgeInkFor\(sector\.key,badgeColor\);\n\s*const badgeBorder='rgba\(8,26,38,\.56\)';/);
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
  for(const part of ['<PrayerWheel times={times}','PRAYER_PALETTE_PRESETS.map','PRAYER_COLOR_SWATCHES.map',
    '<Slider label="Renk tonu"','<Slider label="Koyuluk"','choose(selected,DEFAULT_PRAYER_PALETTE[selected])'])
    assert.ok(screen.includes(part),'prayer colours screen: '+part);
  assert.match(read('apps/mobile/src/app/(tabs)/more.tsx'),/router\.push\('\/prayer-colors'\)/);
  assert.match(read('apps/mobile/src/app/_layout.tsx'),/<Stack\.Screen name="prayer-colors"/);
  assert.match(read('apps/mobile/src/features/prayer/prayerPaletteStore.ts'),/const KEY='@camideyiz\/prayer-colors\/v1';/);
}
assert.match(wheel,/borderWidth:\.8\*scale,/);
assert.doesNotMatch(wheel,/next=\{!preview&&item\.key===nextKey\}|badgeBorder=next/,'no white frame on the next prayer');
// "… Kalan" takes the countdown's blue.
assert.match(wheel,/color:preview\|\|isManualSelection\?colors\.text:colors\.emerald/);
// Owner (03.12.2026): under the countdown the dial counts down to the
// kerahet window's end while it lasts (orange) and to its start in the
// ring's 20-minute notice (amber), from core's kerahatCountdown; tabular
// digits, at most the chord one breath inside the gold dot ring.
assert.match(wheel,/const KERAHET_LABEL_COLOR=\{\n\s*active:\{dark:'#F2A54A',light:'#A64B0B'\},\n\s*approaching:\{dark:'#E9C27A',light:'#8A5A12'\},\n\} as const;/);
assert.match(wheel,/const kerahet=preview\|\|isManualSelection\?null:kerahatCountdown\(indicativeWindows,nowSeconds\);\n\s*const showKerahet=kerahet!==null;/);
assert.match(wheel,/\{kerahet\?<Text allowFontScaling=\{false\} numberOfLines=\{1\}\n\s*adjustsFontSizeToFit minimumFontScale=\{\.8\}/);
assert.match(wheel,/color:KERAHET_LABEL_COLOR\[kerahet\.state\]\[colors\.isDark\?'dark':'light'\],\n\s*fontSize:12\.5\*unit,lineHeight:CENTER_ROWS\.kerahet\*unit,\n\s*maxWidth:layout\.kerahetMaxWidth,/);
// Owner (04.12.2026): before Öğle and before Akşam the window ends as the
// prayer begins; core gives no clock there and the line reads "Kerahet Vakti".
assert.match(wheel,/\{kerahet\.clock\?<>\{kerahet\.label\+' '\}<Text style=\{styles\.kerahetClock\}>\{kerahet\.clock\}<\/Text><\/>\n\s*:kerahet\.label\}<\/Text>/);
assert.match(read('packages/core/src/prayerWheelPresentation.ts'),
  /if\(active&&window\.kind!=='sunrise'\)\n\s*return \{state:'active',kind:window\.kind,label:KERAHAT_ACTIVE_LABEL,clock:null,seconds\};/);
assert.match(wheel,/kerahetClock:\{fontVariant:\['tabular-nums'\]\}/);
for(const dial of [260,310,366]){
  // The longest line ("Kerahetin çıkmasına 15:27", ~12em bold) fits its
  // chord at 80% size or more, so it is never squeezed to unreadable.
  const room=centerMedallionLayout(dial,true).kerahetMaxWidth;
  assert.ok(room>=12*12.5*(dial/CENTER_DESIGN_DIAL)*.8,dial+'pt dial: room for the kerahet countdown');
  assert.equal(centerMedallionLayout(dial,false).kerahetMaxWidth,0);
}

// Reminders screen: each section title shares its row with a switch or a
// button. The title takes only the width left beside it (9pt gap) and
// shrinks to fit on one line instead of running under the control.
assert.match(reminders,/const SECTION_TITLE_FIT=\{numberOfLines:1,adjustsFontSizeToFit:true,minimumFontScale:\.65\} as const;/);
assert.match(reminders,/sectionHeader:\{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:9\}/);
assert.match(reminders,/sectionLead:\{flex:1,flexDirection:'row',gap:8,alignItems:'center'\}/);
assert.match(reminders,/sectionTitle:\{flexShrink:1,/);
const sectionHeaders=(reminders.match(/<View style=\{styles\.sectionHeader\}>/g)??[]).length;
const fittedTitles=(reminders.match(
  /<View style=\{styles\.sectionHeader\}>\s*<View style=\{styles\.sectionLead\}>\s*<[A-Za-z]+ name="[\w-]+" size=\{\d+\} color=\{colors\.gold\}\/>\s*<Text \{\.\.\.SECTION_TITLE_FIT\} style=\{\[styles\.sectionTitle,/g)??[]).length;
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
  assert.match(section,/onPress=\{\(\)=>\{void Linking\.openURL\(detail\.sourceUrl\)\.catch\(\(\)=>undefined\);\}\}/,
    'the detail opens the source');
  // The source link is the last thing on the detail page.
  const detail=section.slice(section.indexOf(':detail?<ScrollView'));
  assert.ok(detail.indexOf('Linking.openURL')>detail.indexOf("'Paylaş'")||
    detail.indexOf('Linking.openURL')>detail.indexOf('>Paylaş<'),'the source link sits at the bottom');
  assert.match(favourites,/const KEY='@camideyiz\/wisdom-favorites\/v4';/);
  assert.match(favourites,/if\(!isWisdomItem\(item\)\|\|seen\.has\(item\.id\)\)return false;/);
}

// Owner (04.12.2026): Günün Seçkisi (with its zikir and prayers row) comes
// first under the prayer cards, the kerahet panel right under it.
assert.match(home,/<DailyWisdomSection dateISO=\{zoned\.dateISO\} dark=\{dark\}\/>\n\s*<KerahatPanel view=\{kerahat\}/);
assert.ok(home.indexOf('<KerahatPanel view={kerahat}')<home.indexOf('<AdhanExperience/>'),'then the rest in order');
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
}

// Zikir and Namaz Duaları (owner, 04.12.2026): a second Seçki row, Zikir
// under the verse on its deep paper, Namaz Duaları under the hadith on its
// ivory; every text quoted from Diyanet (core prayerDevotions, tested).
{
  const section=read('apps/mobile/src/features/wisdom/DailyWisdomSection.tsx');
  const cards=read('apps/mobile/src/features/devotion/DevotionCards.tsx');
  const store=read('apps/mobile/src/features/devotion/devotionStore.ts');
  const zikir=read('apps/mobile/src/app/zikir.tsx');
  const dualar=read('apps/mobile/src/app/namaz-dualari.tsx');
  const layout=read('apps/mobile/src/app/_layout.tsx');
  const more=read('apps/mobile/src/app/(tabs)/more.tsx');
  const content=read('packages/core/src/prayerDevotions.ts');
  assert.ok(section.indexOf("{card(wisdom?.hadith,'hadith')}")<section.indexOf('<DevotionRow dateISO={dateISO} isDark={dark} compact={compact}/>'),
    'the devotion row sits under the verse and hadith');
  assert.match(cards,/<ZikirCard isDark=\{isDark\}\/>\n\s*<DuaCard isDark=\{isDark\} dateISO=\{dateISO\}\/>/,'Zikir left, Namaz Duaları right');
  assert.match(cards,/return <CardFrame kind="verse" isDark=\{isDark\}>/,'Zikir on the verse paper');
  assert.match(cards,/return <CardFrame kind="hadith" isDark=\{isDark\}>/,'Namaz Duaları on the hadith paper');
  assert.match(cards,/onPress=\{\(\)=>router\.push\('\/zikir'\)\}/);
  assert.match(cards,/router\.push\(\{pathname:'\/namaz-dualari',params:\{dua:dua\.id\}\}\)/);
  for(const name of ['zikir','namaz-dualari'])
    assert.match(layout,new RegExp('<Stack\\.Screen name="'+name+'" options=\\{\\{presentation:\'card\'\\}\\}/>'));
  // Kept on the phone; a new day starts fresh; every tap is felt.
  assert.match(store,/const KEY='@camideyiz\/devotion\/v1';/);
  assert.match(store,/return current\.dayISO===day\?current/);
  assert.match(store,/Haptics\.selectionAsync\(\)/);
  assert.match(zikir,/activateKeepAwakeAsync\(KEEP_AWAKE_TAG\)/,'the screen stays awake while counting');
  for(const part of ['<Ring size={ring}','devotion.tap','devotion.zikirTap','ZIKIR_TARGETS.map'])
    assert.ok(zikir.includes(part),'zikir screen: '+part);
  for(const part of ['{dua.when}','{dua.arabic}','OKUNUŞU','{dua.reading}','ANLAMI','dua.meaning.split'])
    assert.ok(dualar.includes(part),'namaz duaları screen: '+part);
  // Sources: Diyanet's own publications; Tanzil credited, as its terms ask.
  for(const source of ['Diyanet İşleri Başkanlığı Yayınları 22 / Cep Kitapları 96',
    'Din İşleri Yüksek Kurulu, "Namazlardan sonra tesbîhât nasıl','Tanzil Quran Text (Simple)'])
    assert.ok(content.includes(source),'content source: '+source);
  assert.match(more,/Linking\.openURL\(TANZIL_URL\)/);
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
  assert.match(core,/import \{TURKEY_DISTRICT_POINTS,TURKEY_PROVINCE_POINTS\} from '\.\/turkeyPlacePoints\.ts';/);
  assert.match(read('packages/core/src/turkeyPlacePoints.ts'),/^\/\/ Generated by scripts\/build-turkey-place-points\.mjs/);
  assert.match(tile,/const point=useMemo\(\(\)=>weatherPointForPlace\(place\),\[place\?\.id,place\?\.stateId\]\);/);
  assert.match(screen,/const point=useMemo\(\(\)=>weatherPointForPlace\(place\),\[place\?\.id,place\?\.stateId\]\);/);
  // Home tile → forecast screen; the screen is a registered card.
  assert.match(tile,/onPress=\{\(\)=>router\.push\('\/weather'\)\}/);
  assert.match(layout,/<Stack\.Screen name="weather" options=\{\{presentation:'card'\}\}\/>/);
  // The screen: now, hourly with the prayers, the days, details, daylight.
  for(const part of ['<HourStrip hours={view.hours} marks={marks}','weatherPrayerMarks(view.hours,',
    "title={days.length+' günlük tahmin'}",'<RangeBar day={day}','label="Hissedilen"','label="Nem"',
    'label="Rüzgâr"','label="En yüksek UV"','label="Yağış"','label="Basınç"','title="Gün ışığı"',
    '<RefreshControl refreshing={refreshing} onRefresh={refresh}'])
    assert.ok(screen.includes(part),'weather screen: '+part);
  // No source line on the weather screen (UI copy policy); the CC BY credit
  // MET asks for sits in "Diğer", on a page of its own.
  assert.doesNotMatch(screen,/MET Norway|met\.no|CC BY/);
  assert.match(more,/Hava durumu verileri MET Norway'den alınır \(CC BY 4\.0\) ve uygulamada düzenlenerek gösterilir\./);
  assert.match(more,/Linking\.openURL\(METNO_LICENSE_URL\)/);
}

console.log('Home visual QA: the owner logo kept small, dial fitted above the fold, centred date rule, 1.5× Süleymaniye-type minaret crowning the medallion one breath under its gold ring with an equal-gap stack and live Kerahet line on every dial size, uncropped aligned gallery, removed redundant rows, strong kerahet cues and reminders titles that fit beside their switches OK');
