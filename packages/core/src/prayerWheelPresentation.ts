import {DEFAULT_KERAHAT_COUNTDOWN,type KerahatCountdownSettings} from './kerahat.ts';
import type {RestrictionWindow} from './timeline.ts';
import {timeToMinutes,type PrayerTime} from './prayer.ts';
import {clockSecondsToVisualAngle} from './visualDial.ts';

/** The clock and its prayer name share the exact beginning separator.
 * A separate prayer icon is centered angularly within its own coloured wedge.
 * Geometry is computed on the same 360-unit canvas as the wheel: no drifting
 * labels when the user rotates repeatedly or the date/location changes.
 */
export function prayerSectorLabelAngle(from:number,to:number):number{
  if(!Number.isFinite(from)||!Number.isFinite(to)||
    from<0||to>360||to<=from)throw new RangeError('Invalid dial sector');
  return (from+to)/2;
}

/** The coloured annular band occupies radii 106.5..171.5. */
export const DIAL_BAND={inner:106.5,outer:171.5} as const;
const bandAt=(fraction:number)=>DIAL_BAND.inner+fraction*(DIAL_BAND.outer-DIAL_BAND.inner);

/** The inner gold rim's outer edge (r 106, 2.2 wide) and the inner edge of
 * the outer kerahet track (r 161, 8.5 wide plus a 3-unit contour). */
export const DIAL_INNER_RIM=107.1;
export const DIAL_KERAHET_TRACK=155.25;
/** Owner (03.12.2026): the badges ride their divider's free stretch,
 * between the inner rim and the kerahet track, so they neither touch the
 * inner circle nor cover a kerahet mark next to their divider.
 * Owner (06.12.2026: "dıştaki halkaya doğru biraz büyüsün"): they grow into
 * that stretch, a little more outward: 2 units of air kept off the inner
 * rim, .75 off the kerahet track. */
export const DIAL_BADGE_AIR={inner:2,outer:.75} as const;
export const DIAL_BADGE_RADIUS=(DIAL_INNER_RIM+DIAL_BADGE_AIR.inner+DIAL_KERAHET_TRACK-DIAL_BADGE_AIR.outer)/2;
/** The tallest badge whose reach fits that stretch (was 29 before 06.12.2026). */
export const DIAL_BADGE_MAX_HEIGHT=31.8;
/** A badge's reach per unit of its height (width 1.32, corner .3 of it). */
const DIAL_BADGE_REACH=Math.hypot(.66-.3,.5-.3)+.3;
/** How far an upright rounded badge reaches from its centre in its
 * farthest direction (out to a corner's arc): as the dial turns, every
 * direction faces a neighbour at some moment. */
export function prayerDialBadgeReach(badge:{width:number;height:number;corner:number}):number{
  return Math.hypot(badge.width/2-badge.corner,badge.height/2-badge.corner)+badge.corner;
}

/**
 * One badge size for the whole dial (owner, 29.11.2026). Badges (prayer
 * name over its clock) sit on their divider at DIAL_BADGE_RADIUS. The dial
 * turns through every angle in a day, so two neighbouring badges must clear
 * each other at ANY rotation: the rounded box's effective diagonal stays
 * under the chord between the two closest boundaries (the shortest prayer,
 * usually Akşam to Yatsı). All six share that size and one font pair, with
 * equal room above, between and below the two lines.
 */
export function prayerDialBadge(narrowestSectorDegrees:number){
  if(!Number.isFinite(narrowestSectorDegrees)||narrowestSectorDegrees<=0)
    throw new RangeError('Invalid narrowest dial sector');
  const radius=DIAL_BADGE_RADIUS;
  const chord=2*radius*Math.sin(Math.min(narrowestSectorDegrees,120)/2*Math.PI/180);
  // Owner (06.12.2026: larger, "ikonlara değmeden"): the narrowest prayer's
  // icon, at its outermost place, keeps its air from both badges.
  const half=Math.min(narrowestSectorDegrees,180)/2*Math.PI/180;
  const iconRoom=Math.hypot(DIAL_ICON.outermost*Math.cos(half)-radius,DIAL_ICON.outermost*Math.sin(half))-
    DIAL_ICON.size/2-ICON_BADGE_AIR;
  // width = 1.32 height, corner = .3 height: effective diagonal ≈ 1.408 height.
  // Never smaller than before 06.12.2026 (29 at most, by the chord alone).
  const height=Math.max(22,Math.min(29,(chord-1)/1.408),
    Math.min(DIAL_BADGE_MAX_HEIGHT,(chord-1)/1.408,iconRoom/DIAL_BADGE_REACH));
  return dialBadgeOfHeight(radius,height);
}
/** A badge of this height on this radius: its width, corner, fonts and the
 * two baselines with three equal spaces. */
function dialBadgeOfHeight(radius:number,height:number){
  const width=height*1.32;
  const timeFont=height*.358,nameFont=timeFont*.87;
  // Owner (04.12.2026): three equal spaces, above the top line, between
  // the two, under the bottom line. Both lines sit on their own baselines
  // (drawn as SVG / on a canvas), so the spacing holds whatever font the
  // phone has. Owner (06.12.2026): the name on top, the clock under it.
  const digits=timeFont*DIAL_BADGE_DIGIT_HEIGHT,name=nameFont*DIAL_BADGE_NAME_HEIGHT;
  const space=(height-digits-name)/3;
  return {radius,width,height,corner:height*.3,timeFont,nameFont,space,
    nameBaseline:space+name,timeBaseline:height-space};
}
/**
 * The badge's text on its baselines (owner, 04.12.2026: "şu üç çizginin
 * yüksekliği aynı olacak", with the pinned screenshot). Heights in em of
 * each line's own font: the clock's digits (the sans cap height), and the
 * name from its baseline to the top of its capitals and ascenders (İ's dot,
 * Ö's dots sit above, in the middle space; ğ's tail below, in the last).
 */
export const DIAL_BADGE_DIGIT_HEIGHT=.711;
export const DIAL_BADGE_NAME_HEIGHT=.75;
/** "Fontların etrafında ince bir beyaza yakın çizgi": a thin halo round
 * both lines, as a stroke this many em wide (half of it shows outside). */
export const DIAL_BADGE_HALO=.14;
/**
 * The home's six prayer cards under the dial (owner, 04.12.2026: "ikon,
 * metin ve vakit varsa 4 ara da eşit", and the name and clock "bir ya da
 * iki font daha büyük"): the icon's box, the name (baseline to its
 * capitals) and the clock's digits, with four equal spaces above, between
 * and under them. Both lines sit on baselines. A narrow card shrinks a
 * line to fit, never below 82%.
 */
export const PRAYER_CARD={height:66,icon:18,nameFont:13,timeFont:14,charWidth:.6,inset:4} as const;
export function prayerCardLayout(width:number,name:string,clock:string){
  const room=Math.max(1,width-2*PRAYER_CARD.inset);
  const fit=(font:number,text:string)=>Math.max(font*.82,
    Math.min(font,room/(Math.max(1,Array.from(text).length)*PRAYER_CARD.charWidth)));
  const nameFont=fit(PRAYER_CARD.nameFont,name),timeFont=fit(PRAYER_CARD.timeFont,clock||'00:00');
  // Laid out on the full sizes, so every card's rows line up across the row.
  const space=(PRAYER_CARD.height-PRAYER_CARD.icon-PRAYER_CARD.nameFont*DIAL_BADGE_NAME_HEIGHT-
    PRAYER_CARD.timeFont*DIAL_BADGE_DIGIT_HEIGHT)/4;
  const nameBaseline=2*space+PRAYER_CARD.icon+PRAYER_CARD.nameFont*DIAL_BADGE_NAME_HEIGHT;
  return {space,iconTop:space,nameBaseline,
    timeBaseline:PRAYER_CARD.height-space,nameFont,timeFont};
}
/** The halo: near-white round a dark ink, deep navy round a light one. */
export function prayerDialBadgeHalo(ink:string):string{
  if(!/^#[0-9a-f]{6}$/i.test(ink))throw new RangeError('Expected six-digit ink');
  const [r,g,b]=[1,3,5].map(i=>parseInt(ink.slice(i,i+2),16));
  return .299*r+.587*g+.114*b<128?'rgba(255,250,238,0.82)':'rgba(8,26,38,0.6)';
}
/** Icons (owner, 03.12.2026): in the middle of the band; never further out
 * than the old three-quarter mark. */
export const DIAL_ICON={radius:bandAt(.5),outermost:bandAt(.75),size:24} as const;
/** Air between an icon and a badge. */
const ICON_BADGE_AIR=2;

/**
 * Where a prayer's icon sits: the middle of the band, unless the prayer is
 * so narrow (İmsak, Akşam) that a centred icon would touch the badges on
 * its two dividers. Then it moves out just far enough to clear them at any
 * rotation of the dial, and no further than DIAL_ICON.outermost.
 */
export function prayerSectorIconRadius(sectorDegrees:number,narrowestSectorDegrees:number=sectorDegrees){
  if(!Number.isFinite(sectorDegrees)||sectorDegrees<=0)throw new RangeError('Invalid dial sector');
  const half=Math.min(sectorDegrees,180)/2*Math.PI/180;
  const clearance=prayerDialBadgeReach(prayerDialBadge(narrowestSectorDegrees))+
    DIAL_ICON.size/2+ICON_BADGE_AIR;
  const across=DIAL_BADGE_RADIUS*Math.sin(half);
  if(clearance<=across)return DIAL_ICON.radius;
  // Distance from the icon at radius r to a badge = clearance, outer root.
  const needed=DIAL_BADGE_RADIUS*Math.cos(half)+Math.sqrt(clearance**2-across**2);
  return Math.min(DIAL_ICON.outermost,Math.max(DIAL_ICON.radius,needed));
}

/**
 * The dial's four looks (owner, Notlar-2, 08.12.2026: "halka ve çember gibi
 * iki görünüm ... Hem sade hem bandlı hali için daire ya da elips"): Halka,
 * the coloured band, or Çember, the band gone and the cards standing round
 * the gold rim; each on a Daire or an Elips.
 *
 * - `full`: Halka · Daire, the round dial that turns with the day.
 * - `plain`: Çember · Daire.
 * - `oval`: Çember · Elips.
 * - `bandOval`: Halka · Elips.
 *
 * Every dial but `full` stands still while its cards, leaders, band and
 * kerahet marks glide round it with the day (a DialRing).
 */
export type DialMode='full'|'plain'|'oval'|'bandOval';
export type DialLook='band'|'line';
export type DialShape='circle'|'oval';
export function dialLook(mode:DialMode):DialLook{
  return mode==='full'||mode==='bandOval'?'band':'line';
}
export function dialShape(mode:DialMode):DialShape{
  return mode==='oval'||mode==='bandOval'?'oval':'circle';
}
export function dialModeOf(look:DialLook,shape:DialShape):DialMode{
  return look==='band'?shape==='circle'?'full':'bandOval':shape==='circle'?'plain':'oval';
}

/** The kerahet marks' widths on Çember (active, approaching, otherwise), a
 * dark contour of `contour` round each and the active glow. */
export const DIAL_PLAIN={
  kerahetWidth:{active:5,approaching:4.2,inactive:3.2,contour:2,glow:9},
} as const;

/** The cards' height on Çember, round and oval alike (owner, Notlar-2:
 * "Alanlar eşit büyüklükte olsun ve çembere mesafesi aynı olsun"; on Elips
 * "kart büyüklükleri aynı kalacak"): larger than the full dial's (31.8),
 * there being no icon to clear. */
export const DIAL_LINE_CARD_HEIGHT=37;

/**
 * A dial that stands still (all but `full`), in the round dial's units (360
 * across): its canvas, the gold rim's oval (a circle when rx = ry), the
 * cards and how they sit.
 *
 * - `ride` null (Çember): every card stands `gap` of air off the rim's outer
 *   edge, measured to its nearest point, so all six are the same distance
 *   from the rim at any turn of the day.
 * - `ride` a number (Halka · Elips): the cards ride the band, their centres
 *   on the rim's oval grown by `ride`.
 *
 * Two cards closer than `air` glide apart along their path, each by half.
 */
export type DialRing={
  width:number;height:number;cx:number;cy:number;rx:number;ry:number;
  rim:number;gap:number;edge:number;air:number;
  badge:{width:number;height:number;corner:number;timeFont:number;nameFont:number;space:number;
    nameBaseline:number;timeBaseline:number};
  ride:number|null;
  /** The inner kerahet marks' oval (grown from the rim, inward). */
  kerahetInner:number;
  /** The medallion's rings inside the rim, as on the round dial (its outer
   * ring, the faint inner one and the gold dots). */
  medallion:{outer:number;inner:number;dots:number};
  /** Elips's centre: the countdown's top this far above the centre line. */
  countdownTop:number;
};
/** The soft disc round a still dial's rim (Notlar-3 §5, owner, 09.12.2026):
 * the rim's own oval grown by this much, so on Elips it is an even oval
 * band too (it was a fixed-size pill behind the dial, which showed at the
 * oval's four slants). */
export const DIAL_RING_HALO=14;
const RING_RIM=2.2,RING_EDGE=2.25,RING_MEDALLION={outer:-2.6,inner:-6.4,dots:-9.3} as const;
const LINE_BADGE=dialBadgeOfHeight(0,DIAL_LINE_CARD_HEIGHT);
const LINE_GAP=11;

/** Çember · Daire: the round rim (106) of the full dial, the cards round it. */
export const DIAL_PLAIN_RING:DialRing={
  width:360,height:360,cx:180,cy:180,rx:106,ry:106,
  rim:RING_RIM,gap:LINE_GAP,edge:RING_EDGE,air:4,badge:LINE_BADGE,ride:null,
  kerahetInner:-3.5,medallion:RING_MEDALLION,countdownTop:0,
};

/**
 * Çember · Elips (owner, 07.12.2026, with the screenshot; Notlar-2: "fontlar,
 * kart büyüklükleri, ortadaki İmsağa kalan, konum fontları ve büyüklükleri
 * aynı kalacak. Sadece minare kısalacak ve daire elipse dönecek"): the round
 * dial's cards and centre at their own sizes, on an oval as wide as the
 * cards allow and just tall enough for the centre's rows; the minaret takes
 * what is left above the title.
 *
 * The oval is the round dial seen at a slant: every time keeps its angle on
 * the round dial, squashed onto the oval (the ellipse's parametric angle),
 * so the day reads the same. At the oval's two ends the cards' width and
 * the canvas edge fix rx.
 */
const OVAL_RY=82;
export const DIAL_OVAL:DialRing={
  width:360,
  height:2*(OVAL_RY+RING_RIM/2+LINE_GAP+LINE_BADGE.height+RING_EDGE),
  cx:180,
  cy:OVAL_RY+RING_RIM/2+LINE_GAP+LINE_BADGE.height+RING_EDGE,
  rx:180-RING_EDGE-RING_RIM/2-LINE_GAP-LINE_BADGE.width,
  ry:OVAL_RY,
  rim:RING_RIM,gap:LINE_GAP,edge:RING_EDGE,air:4,badge:LINE_BADGE,ride:null,
  kerahetInner:-3.5,medallion:RING_MEDALLION,countdownTop:13,
};

/**
 * Halka · Elips: the full dial's band on an oval. The same band (its colours,
 * icons, hour marks, the next prayer's glow, the kerahet track on its outer
 * edge) and the full dial's cards riding it, round the same centre as Elips.
 * Everything is the full dial's, grown from the rim: the band's middle at
 * +33 (139 - 106), 58 wide; the cards at DIAL_BADGE_RADIUS - 106; the
 * kerahet track at +55; the hour marks from +61 to +71; the outer rims at
 * +63 and +70.
 */
export const DIAL_BAND_OVAL_GROW={
  band:33,bandWidth:58,selectedWidth:63,kerahet:55,
  ticks:{major:{from:61,to:71},minor:{from:64,to:69}},
  edgeLine:63,outerRim:70,warning:67,icon:{middle:33,outermost:49},
} as const;
const BAND_OVAL_RY=79;
const BAND_OVAL_OUT=DIAL_BAND_OVAL_GROW.outerRim+1.5;
/** Halka · Elips with the day's card (the full dial's, prayerDialBadge). */
export function dialBandOvalRing(badge:DialRing['badge']):DialRing{
  return {
    width:360,height:2*(BAND_OVAL_RY+BAND_OVAL_OUT+RING_EDGE),
    cx:180,cy:BAND_OVAL_RY+BAND_OVAL_OUT+RING_EDGE,
    rx:180-RING_EDGE-BAND_OVAL_OUT,ry:BAND_OVAL_RY,
    rim:RING_RIM,gap:0,edge:RING_EDGE,air:2,badge,ride:DIAL_BADGE_RADIUS-106,
    kerahetInner:-3.5,medallion:RING_MEDALLION,countdownTop:15,
  };
}
/** Halka · Elips's canvas, whatever the day's card. */
export const DIAL_BAND_OVAL=dialBandOvalRing(dialBadgeOfHeight(0,DIAL_BADGE_MAX_HEIGHT));

/** How tall a dial of this width is drawn. */
export function prayerDialHeight(width:number,mode:DialMode):number{
  return mode==='oval'?width*DIAL_OVAL.height/DIAL_OVAL.width
    :mode==='bandOval'?width*DIAL_BAND_OVAL.height/DIAL_BAND_OVAL.width:width;
}
/** The ring a still dial stands on. */
export function dialRingOf(mode:Exclude<DialMode,'full'>,fullBadge?:DialRing['badge']):DialRing{
  return mode==='plain'?DIAL_PLAIN_RING:mode==='oval'?DIAL_OVAL
    :fullBadge?dialBandOvalRing(fullBadge):DIAL_BAND_OVAL;
}

/** The point at `angle` (degrees from the top, clockwise) of the rim's oval
 * grown by `grow` units (concentric: radii rx+grow, ry+grow). */
export function dialRingPoint(g:DialRing,angle:number,grow:number):{x:number;y:number}{
  'worklet';
  const a=angle*Math.PI/180;
  return {x:g.cx+(g.rx+grow)*Math.sin(a),y:g.cy-(g.ry+grow)*Math.cos(a)};
}
/** `distance` out from the rim's centre line along its normal at `angle`. */
export function dialRingOut(g:DialRing,angle:number,distance:number):{x:number;y:number}{
  'worklet';
  const a=angle*Math.PI/180,s=Math.sin(a),c=Math.cos(a);
  let nx=s/g.rx,ny=-c/g.ry;
  const n=Math.hypot(nx,ny);nx/=n;ny/=n;
  return {x:g.cx+g.rx*s+nx*distance,y:g.cy-g.ry*c+ny*distance};
}
/** Where a leader leaves the rim: its outer edge at the time's angle. */
export function dialRingRimEdge(g:DialRing,angle:number):{x:number;y:number}{
  'worklet';
  return dialRingOut(g,angle,g.rim/2);
}
/** A card's centre for its place on the ring: riding the band, or `gap` of
 * air between the rim's outer edge and the card's nearest point.
 *
 * The rim curves away under a card, so the air is measured to the rim
 * itself, not to its tangent: near the card the rim is its circle of
 * curvature (exact on Çember · Daire), and the card stands where that
 * circle, grown by the rim's half width and the gap, just touches the
 * rounded card. Solved in closed form for the card's corner arc or its
 * flat side, whichever faces the rim. */
export function dialRingBadgeCentre(g:DialRing,angle:number):{x:number;y:number}{
  'worklet';
  if(g.ride!==null)return dialRingPoint(g,angle,g.ride);
  const t=angle*Math.PI/180,s=Math.sin(t),c=Math.cos(t);
  let nx=s/g.rx,ny=-c/g.ry;
  const n=Math.hypot(nx,ny);nx/=n;ny/=n;
  // The rim's radius of curvature here.
  const speed=Math.sqrt(g.rx*g.rx*c*c+g.ry*g.ry*s*s);
  const rho=speed*speed*speed/(g.rx*g.ry);
  const b=g.badge;
  const a=Math.abs(nx),e=Math.abs(ny);
  const A=b.width/2-b.corner,B=b.height/2-b.corner;
  const reach=rho+g.rim/2+g.gap+b.corner;
  // D: from the circle of curvature's centre to the card's centre.
  const k=a*A+e*B;
  let D=k+Math.sqrt(Math.max(0,k*k-(A*A+B*B-reach*reach)));
  if(D*a<A)D=(B+reach)/Math.max(e,1e-9);
  else if(D*e<B)D=(A+reach)/Math.max(a,1e-9);
  return dialRingOut(g,angle,D-rho);
}
/** The six cards' angles (degrees) for the dial's angles in day order, the
 * dial turned by `rotation`: two cards closer than `air` glide apart along
 * their path, each by half, until they clear; every step is proportional to
 * the overlap, so as the day turns the cards move smoothly, never jump. */
export function dialRingBadgeAngles(g:DialRing,angles:readonly number[],rotation:number):number[]{
  'worklet';
  const count=angles.length;
  const at:number[]=[];
  for(let i=0;i<count;i++){
    at.push(i===0?angles[0]+rotation:at[i-1]+(((angles[i]-angles[i-1])%360)+360)%360);
  }
  const w=g.badge.width+g.air,h=g.badge.height+g.air;
  for(let pass=0;pass<16;pass++){
    let moved=false;
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      const ta=at[i],tb=j===0?at[0]+360:at[j];
      const a=dialRingBadgeCentre(g,ta),b=dialRingBadgeCentre(g,tb);
      const ox=w-Math.abs(a.x-b.x),oy=h-Math.abs(a.y-b.y);
      if(ox<=0||oy<=0)continue;
      // How fast the two part per degree of spread, near their middle.
      const p=dialRingBadgeCentre(g,(ta+tb)/2-.5),q=dialRingBadgeCentre(g,(ta+tb)/2+.5);
      const step=Math.min(ox/Math.max(.05,Math.abs(q.x-p.x)),oy/Math.max(.05,Math.abs(q.y-p.y)),8);
      at[i]-=step/2;at[j]+=step/2;
      moved=true;
    }
    if(!moved)break;
  }
  return at;
}
/** The six cards' centres (units). */
export function dialRingBadges(g:DialRing,angles:readonly number[],rotation:number):{x:number;y:number}[]{
  'worklet';
  return dialRingBadgeAngles(g,angles,rotation).map(angle=>dialRingBadgeCentre(g,angle));
}
/** An SVG arc along the rim's oval grown by `grow`, clockwise from `from`
 * to `to` (degrees, any turn). */
export function dialRingArc(g:DialRing,from:number,to:number,grow:number):string{
  'worklet';
  const start=dialRingPoint(g,from,grow),end=dialRingPoint(g,to,grow);
  return 'M '+start.x.toFixed(2)+' '+start.y.toFixed(2)+
    ' A '+(g.rx+grow)+' '+(g.ry+grow)+' 0 '+(to-from>180?1:0)+
    ' 1 '+end.x.toFixed(2)+' '+end.y.toFixed(2);
}
/** `count` points evenly spaced by length round the rim's oval grown by
 * `grow` (the medallion's gold dots), the first at the top. */
export function dialRingEvenPoints(g:DialRing,count:number,grow:number):{x:number;y:number}[]{
  if(!Number.isInteger(count)||count<1)throw new RangeError('Invalid point count');
  const samples=1440,lengths=[0];
  let previous=dialRingPoint(g,0,grow);
  for(let i=1;i<=samples;i++){
    const point=dialRingPoint(g,i*360/samples,grow);
    lengths.push(lengths[i-1]+Math.hypot(point.x-previous.x,point.y-previous.y));
    previous=point;
  }
  const total=lengths[samples];
  const points:{x:number;y:number}[]=[];
  let i=0;
  for(let k=0;k<count;k++){
    const target=total*k/count;
    while(lengths[i+1]<target)i++;
    const t=(target-lengths[i])/(lengths[i+1]-lengths[i]||1);
    points.push(dialRingPoint(g,(i+t)*360/samples,grow));
  }
  return points;
}

export function prayerSectorVisualLayout(from:number,to:number,
  narrowestSectorDegrees:number=to-from){
  const badge=prayerDialBadge(narrowestSectorDegrees);
  return {
    labelAngle:prayerSectorLabelAngle(from,to),
    labelRadius:prayerSectorIconRadius(to-from,narrowestSectorDegrees),
    labelWidth:DIAL_ICON.size,
    labelHeight:DIAL_ICON.size,
    iconSize:DIAL_ICON.size,
    fontSize:badge.nameFont,
    timeFontSize:badge.timeFont,
    clockTimeBaseline:badge.timeBaseline,
    clockNameBaseline:badge.nameBaseline,
    clockCorner:badge.corner,
    clockAngle:from,
    clockRadius:badge.radius,
    clockWidth:badge.width,
    clockHeight:badge.height,
  };
}

/** Keep small HH:MM and prayer captions legible on their *exact* sector
 * colour, in both themes. Choose the foreground by WCAG 2.1 contrast rather
 * than by assumed darkness or arbitrary translucent text overlays.
 */
export const PRAYER_BADGE_DARK_INK='#081A26';
export const PRAYER_BADGE_LIGHT_INK='#FFFFFF';
export function prayerBadgeForeground(backgroundHex:string):string{
  if(!/^#[0-9a-f]{6}$/i.test(backgroundHex))
    throw new RangeError('Expected six-digit sector colour');
  const luminance=(hex:string)=>{
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
      .map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  };
  const bg=luminance(backgroundHex);
  const dark=luminance(PRAYER_BADGE_DARK_INK);
  const light=luminance(PRAYER_BADGE_LIGHT_INK);
  const darkContrast=(Math.max(bg,dark)+.05)/(Math.min(bg,dark)+.05);
  const lightContrast=(Math.max(bg,light)+.05)/(Math.min(bg,light)+.05);
  return darkContrast>=lightContrast?PRAYER_BADGE_DARK_INK:PRAYER_BADGE_LIGHT_INK;
}

/**
 * Text on a prayer-colour badge in that prayer's own colour family (owner,
 * 29.11.2026: Yatsı's white text read as a highlight). Light colours take a
 * deep shade of themselves, dark colours a pale tint, each still at least
 * 4.5:1; if a tint cannot reach that, the plain dark/light ink is used.
 */
export function prayerBadgeInk(backgroundHex:string):string{
  const base=prayerBadgeForeground(backgroundHex);
  const mix=(a:string,b:string,t:number)=>'#'+[1,3,5].map(i=>Math.round(
    parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t)
    .toString(16).padStart(2,'0')).join('').toUpperCase();
  const lum=(hex:string)=>{
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
      .map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  };
  const ratio=(a:string,b:string)=>{
    const [x,y]=[lum(a),lum(b)];
    return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
  };
  for(const t of [.8,.84,.88]){
    const tinted=mix(backgroundHex,base,t);
    if(ratio(tinted,backgroundHex)>=4.5)return tinted;
  }
  return base;
}

/**
 * Text on the dial's badges (owner, 03.12.2026: Yatsı's light text read as
 * white beside the other five): always a deep shade of the badge's own
 * colour, or the plain dark ink when no shade reaches 4.5:1 (Yatsı's dark
 * blue), never a light ink.
 */
export function prayerDialBadgeInk(backgroundHex:string):string{
  const ink=prayerBadgeInk(backgroundHex);
  return prayerBadgeForeground(backgroundHex)===PRAYER_BADGE_LIGHT_INK?PRAYER_BADGE_DARK_INK:ink;
}

export type CurrentPrayerArc={
  sectorIndex:number;
  from:number;
  to:number;
  progressAngle:number;
  progress:number;
};

/** The current clock-time progress lives within ONE prayer wedge, rather than
 * an unrelated 0..360° decorative circle. The night wedge uses tomorrow's
 * actual İmsak clock and, after midnight, yesterday's actual Yatsı clock when
 * those verified daily schedules are available.
 *
 * Geometry still uses the existing 24h visual dial wedges; only the marker's
 * fraction of the night wedge is day-aware. Missing neighbouring days use
 * same-day times instead of making up tomorrow's schedule.
 */
export function currentPrayerArc(
  secondsOfDay:number,
  times:readonly PrayerTime[],
  sectors:readonly {from:number;to:number}[],
  previousYatsiTime?:string|null,
  nextImsakTime?:string|null,
):CurrentPrayerArc|null{
  if(times.length===0)return null;
  const angle=clockSecondsToVisualAngle(secondsOfDay,times,sectors);
  const index=sectors.findIndex(s=>angle>=s.from&&angle<s.to);
  if(index<0)throw new RangeError('Current clock has no prayer sector');
  const sector=sectors[index];
  let ratio=(angle-sector.from)/(sector.to-sector.from);
  if(times[index].key==='yatsi'){
    const first=timeToMinutes(times[0].time)*60;
    const last=timeToMinutes(times[index].time)*60;
    const afterYatsi=secondsOfDay>=last;
    const start=afterYatsi?last
      :(previousYatsiTime?timeToMinutes(previousYatsiTime)*60:last);
    const end=afterYatsi
      ?(nextImsakTime?timeToMinutes(nextImsakTime)*60:first)
      :first;
    const total=86400-start+end;
    const elapsed=afterYatsi?secondsOfDay-start:86400-start+secondsOfDay;
    if(total<=0)throw new RangeError('Invalid overnight prayer period');
    ratio=elapsed/total;
  }
  ratio=Math.max(0,Math.min(1,ratio));
  return {sectorIndex:index,from:sector.from,to:sector.to,
    progressAngle:sector.from+(sector.to-sector.from)*ratio,progress:ratio};
}

export type KerahatRingState='inactive'|'approaching'|'active';
export type KerahatRingWindow=RestrictionWindow&{
  state:KerahatRingState;
};
/** A restrained 20-minute notice before an *approximate* kerahet window.
 * Half-open [start,end) boundaries prevent false active highlights.
 */
export const KERAHAT_APPROACH_SECONDS=20*60;
export function kerahatRingWindows(
  windows:readonly RestrictionWindow[],
  secondsOfDay:number,
  approachSeconds=KERAHAT_APPROACH_SECONDS,
):KerahatRingWindow[]{
  if(!Number.isFinite(secondsOfDay)||secondsOfDay<0||secondsOfDay>=86400)
    throw new RangeError('Invalid local time');
  if(!Number.isInteger(approachSeconds)||approachSeconds<0||
    approachSeconds>3600)throw new RangeError('Invalid approach duration');
  return windows.map(window=>{
    const active=secondsOfDay>=window.startSeconds&&secondsOfDay<window.endSeconds;
    const approaching=!active&&secondsOfDay<window.startSeconds&&
      window.startSeconds-secondsOfDay<=approachSeconds;
    return {...window,state:active?'active':approaching?'approaching':'inactive'};
  });
}

/**
 * The dial centre's kerahet lines (owner, 04.12.2026):
 * - From the sun's rising, while the morning window lasts, two lines:
 *   "Kerahetin çıkmasına" over the time left until it ends.
 * - Before the windows before Öğle and before Akşam (30 and 60 minutes by
 *   default, the person's own lead otherwise), two lines: "Kerahete kalan"
 *   over the time left until it begins.
 * - While any window lasts without a countdown (those two always, the
 *   morning one when its countdown is off), one line: "Kerahet vakti".
 * Each countdown can be turned off. Seconds round up, so a countdown never
 * shows 00:00 while its state still holds.
 */
export const KERAHAT_ACTIVE_LABEL='Kerahet vakti';
export const KERAHAT_ENDS_LABEL='Kerahetin çıkmasına';
export const KERAHAT_STARTS_LABEL='Kerahete kalan';
export type KerahatCountdown={
  state:'active'|'approaching';
  kind:RestrictionWindow['kind'];
  label:string;
  /** MM:SS, or H:MM:SS from an hour on; null for the one-line "Kerahet vakti". */
  clock:string|null;
  seconds:number;
};
export function kerahatCountdown(
  windows:readonly RestrictionWindow[],
  secondsOfDay:number,
  countdown:KerahatCountdownSettings=DEFAULT_KERAHAT_COUNTDOWN,
):KerahatCountdown|null{
  if(!Number.isFinite(secondsOfDay)||secondsOfDay<0||secondsOfDay>=86400)
    throw new RangeError('Invalid local time');
  const active=windows.find(window=>secondsOfDay>=window.startSeconds&&secondsOfDay<window.endSeconds);
  if(active){
    const seconds=Math.max(1,Math.ceil(active.endSeconds-secondsOfDay));
    return active.kind==='sunrise'&&countdown.sunrise
      ?{state:'active',kind:active.kind,label:KERAHAT_ENDS_LABEL,clock:countdownClock(seconds),seconds}
      :{state:'active',kind:active.kind,label:KERAHAT_ACTIVE_LABEL,clock:null,seconds};
  }
  // The morning window begins with the sun: "Güneşe kalan" already counts.
  const lead=(window:RestrictionWindow)=>window.kind==='zenith'
    ?countdown.zenith?countdown.zenithLead*60:0
    :window.kind==='sunset'?countdown.sunset?countdown.sunsetLead*60:0:0;
  const next=windows
    .filter(window=>window.startSeconds>secondsOfDay&&window.startSeconds-secondsOfDay<=lead(window))
    .sort((a,b)=>a.startSeconds-b.startSeconds)[0];
  if(!next)return null;
  const seconds=Math.max(1,Math.ceil(next.startSeconds-secondsOfDay));
  return {state:'approaching',kind:next.kind,label:KERAHAT_STARTS_LABEL,clock:countdownClock(seconds),seconds};
}
function countdownClock(total:number):string{
  const two=(value:number)=>String(value).padStart(2,'0');
  const hours=Math.floor(total/3600),minutes=Math.floor(total%3600/60),seconds=total%60;
  return hours>0?hours+':'+two(minutes)+':'+two(seconds):two(minutes)+':'+two(seconds);
}
