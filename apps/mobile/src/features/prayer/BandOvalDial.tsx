import {memo,useMemo,type ComponentProps} from 'react';
import {StyleSheet,View} from 'react-native';
import Svg,{Circle,Defs,Ellipse,LinearGradient,Path,RadialGradient,Stop} from 'react-native-svg';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import Animated,{useAnimatedProps,useAnimatedStyle,useDerivedValue,type SharedValue} from 'react-native-reanimated';
import {
  DIAL_BAND_OVAL_GROW,DIAL_ICON,dialRingBadges,dialRingEvenPoints,dialRingPoint,prayerSectorIconRadius,
  type DialRing,type KerahetRingColors,type PrayerKey,type ResolvedDialBadge,type Urgency,
} from '@camideyiz/core';
import {MEDALLION_UNIT,RingArc,RingBadge,type RingKerahetArc,type RingSector} from './RingDial';
import {KERAHET_CONTOUR,PRAYER_ICONS,blendHex} from './dialShared';

const AnimatedPath=Animated.createAnimatedComponent(Path);
const GROW=DIAL_BAND_OVAL_GROW;
/** A dark divider between two prayers, across the band. */
const DIVIDER={from:2,to:GROW.edgeLine};

/** Short strokes along the ring's normal-ish radius (the grown oval's
 * points at one angle), as one path: the dividers, or one prayer's hour
 * marks of one weight. */
function RingStrokes({angles,from,to,turn,ring,...path}:{
  angles:readonly number[];from:number;to:number;turn:SharedValue<number>;ring:DialRing;
}&Omit<ComponentProps<typeof Path>,'d'>){
  const animatedProps=useAnimatedProps(()=>{
    let d='';
    for(let i=0;i<angles.length;i++){
      const a=dialRingPoint(ring,angles[i]+turn.value,from),b=dialRingPoint(ring,angles[i]+turn.value,to);
      d+='M '+a.x.toFixed(2)+' '+a.y.toFixed(2)+' L '+b.x.toFixed(2)+' '+b.y.toFixed(2)+' ';
    }
    return {d:d||'M 0 0'};
  });
  return <AnimatedPath animatedProps={animatedProps} fill="none" {...path}/>;
}

/** A prayer's icon in the middle of its stretch of the band, upright. Where
 * the oval's ends crowd a short prayer, the icon gives way to the cards. */
function BandIcon({sector,index,grow,turn,cards,ring,badge,scale}:{
  sector:RingSector;index:number;grow:number;turn:SharedValue<number>;
  cards:SharedValue<{x:number;y:number}[]>;ring:DialRing;badge:ResolvedDialBadge;scale:number;
}){
  const size=DIAL_ICON.size*scale;
  const middle=(sector.from+sector.to)/2;
  const place=useAnimatedStyle(()=>{
    const p=dialRingPoint(ring,middle+turn.value,grow);
    const b=ring.badge,all=cards.value;
    let room=Infinity;
    for(const j of [index,(index+1)%all.length]){
      const c=all[j];
      room=Math.min(room,Math.max(Math.abs(p.x-c.x)-b.width/2,Math.abs(p.y-c.y)-b.height/2)-DIAL_ICON.size/2);
    }
    return {
      opacity:Math.max(0,Math.min(1,(room-1)/3)),
      transform:[{translateX:p.x*scale-size/2},{translateY:p.y*scale-size/2}],
    };
  });
  return <Animated.View pointerEvents="none" style={[styles.icon,{width:size,height:size},place]}>
    <MaterialCommunityIcons name={PRAYER_ICONS[sector.key]} size={size} color={badge.icon}/>
  </Animated.View>;
}

/**
 * Halka · Elips (owner, Notlar-2, 08.12.2026: "Hem sade hem bandlı hali için
 * daire ya da elips"): the full dial's band, laid on an oval (core
 * dialBandOvalRing). The oval stands still; the prayers' stretches of the
 * band, their dividers, icons and cards, the hour marks and the kerahet
 * track glide round it with the day (the full dial's `rotation`), so the
 * day reads as on the full dial and the oval never warps.
 *
 * As on the full dial: the next prayer glows, the chosen prayer's band is
 * wider with a cream edge, the kerahet warning rides the band's outer edge
 * with its interval mark just inside the gold rim, and the outer rims take
 * the warning colour while a window lasts or nears.
 */
export const BandOvalDial=memo(function BandOvalDial({
  ring,size,rotation,sectors,selectedIndex,preview,badges,palette,nextKey,urgency,narrowest,ticks,
  arcs,ringInk,warningTint,kerahatActive,kerahatApproaching,rim,medallionRim,medallionGold,dark,centerFill,
}:{
  ring:DialRing;size:number;rotation:SharedValue<number>;sectors:readonly RingSector[];selectedIndex:number;
  preview:boolean;badges:Record<PrayerKey,ResolvedDialBadge>;palette:Record<PrayerKey,string>;
  nextKey:PrayerKey;urgency:Urgency;narrowest:number;
  /** The civil hours' marks: angle, whether a three-hour mark, and the prayer it falls in. */
  ticks:readonly {angle:number;major:boolean;key:PrayerKey}[];
  arcs:readonly RingKerahetArc[];ringInk:KerahetRingColors;warningTint:string|null;
  kerahatActive:boolean;kerahatApproaching:boolean;
  rim:string;medallionRim:string;medallionGold:string;dark:boolean;centerFill:string;
}){
  const scale=size/ring.width;
  const height=ring.height*scale;
  const viewBox='0 0 '+ring.width+' '+ring.height;
  const dots=useMemo(()=>dialRingEvenPoints(ring,36,ring.medallion.dots),[ring]);
  const angles=useMemo(()=>sectors.map(item=>item.from),[sectors]);
  const cards=useDerivedValue(()=>dialRingBadges(ring,angles,rotation.value),[angles,ring]);
  const {cx,cy,rx,ry}=ring;
  const oval=(grow:number)=>({cx,cy,rx:rx+grow,ry:ry+grow});
  const baseStroke=dark?'#0D304C':'#E9E3D2';
  const boost=urgency==='normal'?0.12:urgency==='approaching'?0.45:0.8;
  const glow=0.12+0.5*boost;
  const along=(from:number,to:number,grow:number)=>({from,to,grow,turn:rotation,ring});
  // The hour marks, one path per prayer and weight (each in its prayer's tint).
  const tickGroups=useMemo(()=>sectors.flatMap(sector=>([true,false] as const).map(major=>({
    key:sector.key,major,angles:ticks.filter(item=>item.key===sector.key&&item.major===major).map(item=>item.angle),
  }))).filter(group=>group.angles.length>0),[sectors,ticks]);
  return <View pointerEvents="none" style={{position:'absolute',left:0,top:0,width:size,height}}>
    {/* Still: the warning glow, the outer rims and the band's bed. */}
    <Svg width={size} height={height} viewBox={viewBox} style={StyleSheet.absoluteFill}>
      {warningTint?<Ellipse {...oval(GROW.warning)} stroke={warningTint} strokeWidth={kerahatActive?9:6}
        strokeOpacity={kerahatActive?.42:.30} fill="none"/>:null}
      <Ellipse {...oval(GROW.outerRim)} stroke={warningTint??rim}
        strokeWidth={kerahatActive?3.5:kerahatApproaching?2.6:.8} strokeOpacity={warningTint?1:.55} fill="none"/>
      <Ellipse {...oval(GROW.edgeLine)} stroke={rim} strokeWidth="1" strokeOpacity=".36" fill="none"/>
      <Ellipse {...oval(GROW.band)} stroke={baseStroke} strokeWidth={65} fill="none"/>
    </Svg>
    {/* Gliding with the day: the band, its dividers, the hour marks and the
        kerahet track. */}
    <Svg width={size} height={height} viewBox={viewBox} style={StyleSheet.absoluteFill}>
      <Defs>
        {sectors.map(item=><LinearGradient id={'band-'+item.key} key={item.key} x1="12%" y1="5%" x2="92%" y2="98%">
          <Stop offset="0%" stopColor={blendHex(palette[item.key],'#FFFFFF',dark?.29:.44)}/>
          <Stop offset="28%" stopColor={palette[item.key]}/>
          <Stop offset="72%" stopColor={blendHex(palette[item.key],dark?'#061A2C':'#061B1C',dark?.29:.12)}/>
          <Stop offset="100%" stopColor={blendHex(palette[item.key],dark?'#061A2C':'#061B1C',dark?.48:.26)}/>
        </LinearGradient>)}
      </Defs>
      {sectors.map((item,index)=>[
        !preview&&item.key===nextKey?<RingArc key={'glow-'+item.key} {...along(item.from+.6,item.to-.6,GROW.band)}
          stroke={warningTint??palette[item.key]} strokeOpacity={glow*.46} strokeWidth={urgency==='normal'?80:88}
          strokeLinecap="butt"/>:null,
        !preview&&item.key===nextKey?<RingArc key={'shine-'+item.key} {...along(item.from+.6,item.to-.6,GROW.band)}
          stroke={warningTint??blendHex(palette[item.key],'#FCECCB',.25)} strokeOpacity={glow}
          strokeWidth={urgency==='normal'?71:77} strokeLinecap="butt"/>:null,
        <RingArc key={'band-'+item.key} {...along(item.from+.9,item.to-.9,GROW.band)}
          stroke={'url(#band-'+item.key+')'} strokeLinecap="butt"
          strokeWidth={index===selectedIndex?GROW.selectedWidth:GROW.bandWidth}/>,
        <RingArc key={'edge-'+item.key} {...along(item.from+2,item.to-2,GROW.edgeLine)}
          stroke={index===selectedIndex?'#FFE9B7':'#F9F2DC'} strokeOpacity={index===selectedIndex?.94:.37}
          strokeWidth={index===selectedIndex?4.3:1.8} strokeLinecap="butt"/>,
      ])}
      {tickGroups.map(group=><RingStrokes key={'ticks-'+group.key+group.major} angles={group.angles}
        turn={rotation} ring={ring}
        from={group.major?GROW.ticks.major.from:GROW.ticks.minor.from}
        to={group.major?GROW.ticks.major.to:GROW.ticks.minor.to}
        stroke={blendHex(palette[group.key],'#E9D09B',.54)}
        strokeWidth={group.major?1.75:1.05} strokeOpacity={group.major?.95:.73}/>)}
      {arcs.map(window=>{
        const key=window.kind+'-'+window.sectorKey;
        const width=window.state==='active'?14:window.state==='approaching'?12:8.5;
        const track=along(window.from,window.to,GROW.kerahet);
        return [
          <RingArc key={'contour-'+key} {...track} stroke={KERAHET_CONTOUR} strokeOpacity=".55"
            strokeWidth={width+3} strokeLinecap="butt"/>,
          window.state!=='inactive'?<RingArc key={'glow-'+key} {...track}
            stroke={window.state==='active'?ringInk.glowActive:ringInk.glowApproaching}
            strokeOpacity={window.state==='active'?.48:.34} strokeWidth={window.state==='active'?21:18}
            strokeLinecap="butt"/>:null,
          <RingArc key={'mark-'+key} {...track}
            stroke={window.state==='active'?ringInk.active:window.state==='approaching'?ringInk.approaching:ringInk.inactive}
            strokeOpacity={window.state==='inactive'?.82:1} strokeWidth={width} strokeLinecap="butt"/>,
          window.state==='active'?<RingArc key={'line-'+key} {...along(window.from,window.to,GROW.kerahet-2.5)}
            stroke="#FFE2CA" strokeWidth={2.2} strokeLinecap="butt"/>:null,
        ];
      })}
      <RingStrokes angles={angles} from={DIVIDER.from} to={DIVIDER.to} turn={rotation} ring={ring}
        stroke={dark?'#071E2D':'#FFF9EA'} strokeWidth={2.7} strokeOpacity={.87}/>
    </Svg>
    {/* Still, over the band's inner edge: the gold rim and the medallion. */}
    <Svg width={size} height={height} viewBox={viewBox} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="bandOvalInner" cx="46%" cy="40%" rx="72%" ry="72%">
          <Stop offset="0%" stopColor={dark?'#264F6B':'#FFFFFF'}/>
          <Stop offset="100%" stopColor={centerFill}/>
        </RadialGradient>
        <RadialGradient id="bandOvalMedallion" cx="50%" cy="52%" rx="60%" ry="61%">
          <Stop offset="0%" stopColor={dark?'#0B2D47':'#FFFDF8'}/>
          <Stop offset="76%" stopColor={dark?'#08253C':'#FEF7EA'}/>
          <Stop offset="100%" stopColor={dark?'#0A3452':'#DDD6C7'}/>
        </RadialGradient>
      </Defs>
      <Ellipse {...oval(0)} stroke={rim} strokeWidth={ring.rim} strokeOpacity={.7} fill="url(#bandOvalInner)"/>
      <Ellipse {...oval(ring.medallion.outer)} fill="url(#bandOvalMedallion)" stroke={warningTint??medallionRim}
        strokeWidth={(kerahatActive?3.4:kerahatApproaching?2.5:1.65)*MEDALLION_UNIT}/>
      <Ellipse {...oval(ring.medallion.inner)} fill="none" stroke={medallionRim}
        strokeOpacity=".38" strokeWidth={.8*MEDALLION_UNIT}/>
      {dots.map((dot,i)=><Circle key={i} cx={dot.x} cy={dot.y} r={.68*MEDALLION_UNIT}
        fill={medallionGold} opacity={dark?.44:.42}/>)}
    </Svg>
    {/* The kerahet interval marks just inside the rim, over the medallion. */}
    {arcs.length>0?<Svg width={size} height={height} viewBox={viewBox} style={StyleSheet.absoluteFill}>
      {arcs.map(window=>{
        const key=window.kind+'-'+window.sectorKey;
        const width=window.state==='active'?5:window.state==='approaching'?4.2:3.2;
        const mark=along(window.from,window.to,ring.kerahetInner);
        return [
          <RingArc key={'inner-contour-'+key} {...mark} stroke={KERAHET_CONTOUR} strokeOpacity=".6" strokeWidth={width+2}/>,
          <RingArc key={'inner-'+key} {...mark}
            stroke={window.state==='active'?ringInk.innerActive
              :window.state==='approaching'?ringInk.innerApproaching:ringInk.innerInactive}
            strokeOpacity={window.state==='inactive'?.9:1} strokeWidth={width}/>,
        ];
      })}
    </Svg>:null}
    {sectors.map((item,index)=><BandIcon key={'icon-'+item.key} sector={item} index={index}
      grow={prayerSectorIconRadius(item.to-item.from,narrowest)-106} turn={rotation} cards={cards}
      ring={ring} badge={badges[item.key]} scale={scale}/>)}
    {preview?null:sectors.map((item,index)=><RingBadge key={'card-'+item.key} index={index}
      sector={item} cards={cards} badge={badges[item.key]} scale={scale} ring={ring}/>)}
  </View>;
});

const styles=StyleSheet.create({
  icon:{position:'absolute',left:0,top:0,alignItems:'center',justifyContent:'center'},
});
