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
 * Sade (owner, 06.12.2026: "Hafta sonu kampında sade sevdiğini söyleyenler
 * oldu"): the dial without its coloured band, icons and hour marks. The
 * medallion and its gold rim stay; the six badges stand outside the rim on
 * their dividers, each tied to the rim by a short leader line.
 *
 * The kerahet ring's outer track (on the band's outer edge in the full
 * dial) has no band to ride in Sade: it hugs the gold rim from outside,
 * a slim track at `kerahetRadius`, mirroring the inner marks just inside
 * the rim. The rim is then held between the two marks of the same window:
 * it reads as one kerahet ring round the medallion. The leaders grow out
 * of the rim; a kerahet mark lies over their roots, never under a badge.
 */
export type DialMode='full'|'plain'|'oval';
export const DIAL_PLAIN={
  /** The outer kerahet track's centre: the rim (106, 2.2 wide) plus air. */
  kerahetRadius:112.5,
  /** Its widths (active, approaching, otherwise), as the inner marks', a
   * dark contour of `contour` round each and the active glow. */
  kerahetWidth:{active:5,approaching:4.2,inactive:3.2,contour:2,glow:9},
  /** Leaders start on the rim's outer edge (DIAL_INNER_RIM). */
  leaderFrom:107.1,
  /** Badges stay this far inside the dial's square (radius 180). */
  edge:178,
  /** The tallest Sade badge: no icon to clear, so a little larger. */
  maxHeight:33,
} as const;
/** Sade badges' centre: the tallest badge's farthest reach meets `edge`. */
export const DIAL_PLAIN_BADGE_RADIUS=DIAL_PLAIN.edge-DIAL_PLAIN.maxHeight*DIAL_BADGE_REACH;
/** One badge size for the Sade dial, by the same rule as the full dial's:
 * any two neighbours clear each other at any rotation. */
export function prayerPlainDialBadge(narrowestSectorDegrees:number){
  if(!Number.isFinite(narrowestSectorDegrees)||narrowestSectorDegrees<=0)
    throw new RangeError('Invalid narrowest dial sector');
  const radius=DIAL_PLAIN_BADGE_RADIUS;
  const chord=2*radius*Math.sin(Math.min(narrowestSectorDegrees,120)/2*Math.PI/180);
  return dialBadgeOfHeight(radius,Math.max(22,Math.min(DIAL_PLAIN.maxHeight,(chord-1)/1.408)));
}

/**
 * Elips (owner, 07.12.2026, with the screenshot: "elips şeklinde bir
 * çember seçeneği"): Sade on an oval, so the dial takes two thirds of the
 * height and the cards under it come up. The same gold rim, medallion and
 * cards (Sade's, shared), each tied to the rim by a leader; the kerahet
 * ring as on Sade, one mark on each side of the rim.
 *
 * The oval is the round dial seen at a slant: every time keeps its angle
 * on the round dial, squashed onto the oval (the ellipse's parametric
 * angle), so the day reads the same and the top and bottom, where cards
 * stand side by side, get the longer stretches. The oval never turns: as
 * the day goes on, and when a prayer card is tapped, the cards glide round
 * it (dialOvalBadges).
 *
 * Units are the round dial's (360 across); the oval's canvas is as wide
 * and DIAL_OVAL.height tall. Every card keeps `gap` of air off the rim and
 * stays `edge` inside the canvas; at the oval's two ends that fixes rx.
 */
// The edge is 2.25 at the two ends: a rounded card's box reaches .21 past
// its normal there, so every card stays at least 2 inside the canvas.
const OVAL_RIM=2.2,OVAL_GAP=14,OVAL_EDGE=2.25,OVAL_RY=76;
const OVAL_BADGE=dialBadgeOfHeight(0,28);
export const DIAL_OVAL={
  width:360,
  height:2*(OVAL_RY+OVAL_RIM/2+OVAL_GAP+OVAL_BADGE.height+OVAL_EDGE),
  cx:180,
  cy:OVAL_RY+OVAL_RIM/2+OVAL_GAP+OVAL_BADGE.height+OVAL_EDGE,
  rx:180-OVAL_EDGE-OVAL_RIM/2-OVAL_GAP-OVAL_BADGE.width,
  ry:OVAL_RY,
  /** The gold rim's width, the air off it and the canvas edge. */
  rim:OVAL_RIM,gap:OVAL_GAP,edge:OVAL_EDGE,
  /** One card size, no icon to clear: Sade's look, a little smaller. */
  badge:OVAL_BADGE,
  /** The least air between two cards; closer, they glide apart. */
  air:4,
  /** The kerahet marks' ovals (grown from the rim): outside it as on Sade
   * (DIAL_PLAIN.kerahetRadius - 106), inside it as the inner marks. */
  kerahetOuter:6.5,kerahetInner:-3.5,
  /** The medallion's rings inside the rim, as on the round dial (its
   * outer ring, the faint inner one and the gold dots). */
  medallion:{outer:-2.6,inner:-6.4,dots:-9.3},
} as const;
/** The oval's height for one unit of width. */
export const DIAL_OVAL_ASPECT=DIAL_OVAL.height/DIAL_OVAL.width;
/** How tall a dial of this width is drawn. */
export function prayerDialHeight(width:number,mode:DialMode):number{
  return mode==='oval'?width*DIAL_OVAL_ASPECT:width;
}

/** The point at `angle` (degrees from the top, clockwise) of the oval
 * grown by `grow` units (concentric: radii rx+grow, ry+grow). */
export function dialOvalPoint(angle:number,grow:number):{x:number;y:number}{
  'worklet';
  const a=angle*Math.PI/180;
  return {x:DIAL_OVAL.cx+(DIAL_OVAL.rx+grow)*Math.sin(a),y:DIAL_OVAL.cy-(DIAL_OVAL.ry+grow)*Math.cos(a)};
}
/** `distance` out from the rim's centre line along its normal at `angle`. */
function dialOvalOut(angle:number,distance:number):{x:number;y:number}{
  'worklet';
  const a=angle*Math.PI/180,s=Math.sin(a),c=Math.cos(a);
  let nx=s/DIAL_OVAL.rx,ny=-c/DIAL_OVAL.ry;
  const n=Math.hypot(nx,ny);nx/=n;ny/=n;
  return {x:DIAL_OVAL.cx+DIAL_OVAL.rx*s+nx*distance,y:DIAL_OVAL.cy-DIAL_OVAL.ry*c+ny*distance};
}
/** Where a leader leaves the rim: its outer edge at the time's angle. */
export function dialOvalRimEdge(angle:number):{x:number;y:number}{
  'worklet';
  return dialOvalOut(angle,DIAL_OVAL.rim/2);
}
/** A card's centre for its place on the oval: `gap` of air between the
 * rim's outer edge and the card's nearest point (the rounded card's reach
 * along the normal). */
export function dialOvalBadgeCentre(angle:number):{x:number;y:number}{
  'worklet';
  const a=angle*Math.PI/180;
  let nx=Math.sin(a)/DIAL_OVAL.rx,ny=-Math.cos(a)/DIAL_OVAL.ry;
  const n=Math.hypot(nx,ny);nx/=n;ny/=n;
  const b=DIAL_OVAL.badge;
  const reach=(b.width/2-b.corner)*Math.abs(nx)+(b.height/2-b.corner)*Math.abs(ny)+b.corner;
  return dialOvalOut(angle,DIAL_OVAL.rim/2+DIAL_OVAL.gap+reach);
}
/**
 * The six cards' centres (units) for the dial's angles in day order, the
 * dial turned by `rotation` degrees. Two cards closer than DIAL_OVAL.air
 * glide apart along the oval, each by half, until they clear; their
 * leaders still start at their own time. Every step is proportional to the
 * overlap, so as the dial turns the cards move smoothly, never jump.
 */
export function dialOvalBadges(angles:readonly number[],rotation:number):{x:number;y:number}[]{
  'worklet';
  const count=angles.length;
  const at:number[]=[];
  for(let i=0;i<count;i++){
    at.push(i===0?angles[0]+rotation:at[i-1]+(((angles[i]-angles[i-1])%360)+360)%360);
  }
  const w=DIAL_OVAL.badge.width+DIAL_OVAL.air,h=DIAL_OVAL.badge.height+DIAL_OVAL.air;
  for(let pass=0;pass<16;pass++){
    let moved=false;
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      const ta=at[i],tb=j===0?at[0]+360:at[j];
      const a=dialOvalBadgeCentre(ta),b=dialOvalBadgeCentre(tb);
      const ox=w-Math.abs(a.x-b.x),oy=h-Math.abs(a.y-b.y);
      if(ox<=0||oy<=0)continue;
      // How fast the two part per degree of spread, near their middle.
      const p=dialOvalBadgeCentre((ta+tb)/2-.5),q=dialOvalBadgeCentre((ta+tb)/2+.5);
      const step=Math.min(ox/Math.max(.05,Math.abs(q.x-p.x)),oy/Math.max(.05,Math.abs(q.y-p.y)),8);
      at[i]-=step/2;at[j]+=step/2;
      moved=true;
    }
    if(!moved)break;
  }
  return at.map(angle=>dialOvalBadgeCentre(angle));
}
/** An SVG arc along the oval grown by `grow`, clockwise from `from` to `to`. */
export function dialOvalArc(from:number,to:number,grow:number):string{
  'worklet';
  const start=dialOvalPoint(from,grow),end=dialOvalPoint(to,grow);
  return 'M '+start.x.toFixed(2)+' '+start.y.toFixed(2)+
    ' A '+(DIAL_OVAL.rx+grow)+' '+(DIAL_OVAL.ry+grow)+' 0 '+(to-from>180?1:0)+
    ' 1 '+end.x.toFixed(2)+' '+end.y.toFixed(2);
}
/** `count` points evenly spaced by length round the oval grown by `grow`
 * (the medallion's gold dots), the first at the top. */
export function dialOvalEvenPoints(count:number,grow:number):{x:number;y:number}[]{
  if(!Number.isInteger(count)||count<1)throw new RangeError('Invalid point count');
  const samples=1440,lengths=[0];
  let previous=dialOvalPoint(0,grow);
  for(let i=1;i<=samples;i++){
    const point=dialOvalPoint(i*360/samples,grow);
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
    points.push(dialOvalPoint((i+t)*360/samples,grow));
  }
  return points;
}

export function prayerSectorVisualLayout(from:number,to:number,
  narrowestSectorDegrees:number=to-from,mode:Exclude<DialMode,'oval'>='full'){
  const badge=mode==='plain'?prayerPlainDialBadge(narrowestSectorDegrees):prayerDialBadge(narrowestSectorDegrees);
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
