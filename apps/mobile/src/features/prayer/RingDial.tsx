import {memo,useMemo,type ComponentProps} from 'react';
import {StyleSheet,View} from 'react-native';
import Svg,{Circle,Defs,Ellipse,Line,Path,RadialGradient,Stop} from 'react-native-svg';
import Animated,{useAnimatedProps,useAnimatedStyle,useDerivedValue,type SharedValue} from 'react-native-reanimated';
import {
  DIAL_PLAIN,DIAL_RING_HALO,dialRingArc,dialRingBadges,dialRingEvenPoints,dialRingRimEdge,
  type DialRing,type KerahatRingWindow,type KerahetRingColors,type PrayerKey,type PrayerTime,type ResolvedDialBadge,
} from '@camideyiz/core';
import {DialBadgeText} from './DialBadgeText';

const AnimatedLine=Animated.createAnimatedComponent(Line);
const AnimatedPath=Animated.createAnimatedComponent(Path);

/** The medallion's rings in the dial's units: the round dial's medallion
 * (.585 of the dial, a 220-unit viewBox) drawn 0.957 units per its unit. */
export const MEDALLION_UNIT=.585*360/220;

export type RingSector=PrayerTime&{from:number;to:number};
export type RingKerahetArc=KerahatRingWindow&{from:number;to:number;sectorKey:PrayerKey};

/** One card, gliding round the ring with the dial's turn (core
 * dialRingBadges); upright, as on the round dial. */
export function RingBadge({index,sector,cards,badge,scale,ring}:{
  index:number;sector:RingSector;cards:SharedValue<{x:number;y:number}[]>;
  badge:ResolvedDialBadge;scale:number;ring:DialRing;
}){
  const b=ring.badge;
  const width=b.width*scale,height=b.height*scale,border=badge.borderWidth*scale;
  const place=useAnimatedStyle(()=>{
    const card=cards.value[index];
    return {transform:[{translateX:card.x*scale-width/2},{translateY:card.y*scale-height/2}]};
  });
  return <Animated.View pointerEvents="none" accessible accessibilityLabel={sector.label+' '+sector.time}
    style={[styles.badge,{width,height,borderRadius:b.corner*scale,borderWidth:border,
      backgroundColor:badge.card,borderColor:badge.border},place]}>
    <DialBadgeText badge={badge} name={sector.label} time={sector.time}
      width={width} height={height} border={border}
      nameBaseline={b.nameBaseline*scale} timeBaseline={b.timeBaseline*scale}
      nameFont={b.nameFont*scale} timeFont={b.timeFont*scale}/>
  </Animated.View>;
}

/** A card's leader: from the rim at its prayer's own time to the card,
 * which may have glided a little aside to clear a neighbour. */
function RingLeader({index,angle,turn,cards,ring,...line}:{
  index:number;angle:number;turn:SharedValue<number>;cards:SharedValue<{x:number;y:number}[]>;ring:DialRing;
}&Omit<ComponentProps<typeof Line>,'x1'|'y1'|'x2'|'y2'>){
  const animatedProps=useAnimatedProps(()=>{
    const from=dialRingRimEdge(ring,angle+turn.value),to=cards.value[index];
    return {x1:from.x,y1:from.y,x2:to.x,y2:to.y};
  });
  return <AnimatedLine animatedProps={animatedProps} {...line}/>;
}

/** An arc along the ring (a kerahet mark, a band), turning with the day
 * (`turn`, the dial's rotation). */
export function RingArc({from,to,grow,turn,ring,...path}:{
  from:number;to:number;grow:number;turn:SharedValue<number>;ring:DialRing;
}&Omit<ComponentProps<typeof Path>,'d'>){
  const animatedProps=useAnimatedProps(()=>({
    d:dialRingArc(ring,from+turn.value,to+turn.value,grow),
  }));
  return <AnimatedPath animatedProps={animatedProps} fill="none" strokeLinecap="round" {...path}/>;
}

/**
 * Çember, round or oval (owner, 06.12.2026 and 07.12.2026; Notlar-2,
 * 08.12.2026): the gold rim and the medallion inside it stand still; the
 * cards, their leaders and the kerahet marks follow the dial's turn round
 * it (the same `rotation` as the full dial), so the day moves as it does on
 * the full dial and the oval never warps. Every card stands the same air
 * off the rim (core dialRingBadgeCentre).
 *
 * The kerahet ring (Notlar-2: "sadece kerahet çemberinin içini
 * göstermeli"): one slim mark just inside the rim, with a soft glow while a
 * window lasts or nears; the rim itself takes the warning colour then.
 */
export const RingDial=memo(function RingDial({
  ring,size,rotation,sectors,selectedIndex,preview,badges,leaders,arcs,ringInk,warningTint,
  kerahatActive,kerahatApproaching,rim,medallionRim,medallionGold,dark,centerFill,contour,
}:{
  ring:DialRing;size:number;rotation:SharedValue<number>;sectors:readonly RingSector[];selectedIndex:number;preview:boolean;
  badges:Record<PrayerKey,ResolvedDialBadge>;leaders:Record<PrayerKey,string>;arcs:readonly RingKerahetArc[];
  ringInk:KerahetRingColors;warningTint:string|null;kerahatActive:boolean;kerahatApproaching:boolean;
  rim:string;medallionRim:string;medallionGold:string;dark:boolean;centerFill:string;contour:string;
}){
  const scale=size/ring.width;
  const height=ring.height*scale;
  const viewBox='0 0 '+ring.width+' '+ring.height;
  const dots=useMemo(()=>dialRingEvenPoints(ring,36,ring.medallion.dots),[ring]);
  const angles=useMemo(()=>sectors.map(item=>item.from),[sectors]);
  const cards=useDerivedValue(()=>dialRingBadges(ring,angles,rotation.value),[angles,ring]);
  const {cx,cy,rx,ry}=ring;
  const oval=(grow:number)=>({cx,cy,rx:rx+grow,ry:ry+grow});
  const width=DIAL_PLAIN.kerahetWidth;
  return <View pointerEvents="none" style={{position:'absolute',left:0,top:0,width:size,height}}>
    {/* Still: the gold rim and the medallion with its rings and dots. */}
    <Svg width={size} height={height} viewBox={viewBox} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="ringInner" cx="46%" cy="40%" rx="72%" ry="72%">
          <Stop offset="0%" stopColor={dark?'#264F6B':'#FFFFFF'}/>
          <Stop offset="100%" stopColor={centerFill}/>
        </RadialGradient>
        <RadialGradient id="ringMedallion" cx="50%" cy="52%" rx="60%" ry="61%">
          <Stop offset="0%" stopColor={dark?'#0B2D47':'#FFFDF8'}/>
          <Stop offset="76%" stopColor={dark?'#08253C':'#FEF7EA'}/>
          <Stop offset="100%" stopColor={dark?'#0A3452':'#DDD6C7'}/>
        </RadialGradient>
      </Defs>
      <Ellipse {...oval(DIAL_RING_HALO)} fill={dark?'rgba(32,182,235,.08)':'rgba(203,168,100,.12)'}/>
      <Ellipse {...oval(0)} stroke={warningTint??rim}
        strokeWidth={warningTint?kerahatActive?3.4:2.6:ring.rim}
        strokeOpacity={warningTint?1:.7} fill="url(#ringInner)"/>
      <Ellipse {...oval(ring.medallion.outer)} fill="url(#ringMedallion)" stroke={warningTint??medallionRim}
        strokeWidth={(kerahatActive?3.4:kerahatApproaching?2.5:1.65)*MEDALLION_UNIT}/>
      <Ellipse {...oval(ring.medallion.inner)} fill="none" stroke={medallionRim}
        strokeOpacity=".38" strokeWidth={.8*MEDALLION_UNIT}/>
      {dots.map((dot,i)=><Circle key={i} cx={dot.x} cy={dot.y} r={.68*MEDALLION_UNIT}
        fill={medallionGold} opacity={dark?.44:.42}/>)}
    </Svg>
    {/* Turning with the day: the leaders, then the kerahet marks just
        inside the rim. */}
    <Svg width={size} height={height} viewBox={viewBox} style={StyleSheet.absoluteFill}>
      {preview?null:sectors.map((item,index)=><RingLeader key={'leader-'+item.key}
        index={index} angle={item.from} turn={rotation} cards={cards} ring={ring}
        stroke={leaders[item.key]} strokeWidth={index===selectedIndex?2.6:1.7}
        strokeLinecap="round" strokeOpacity={index===selectedIndex?1:.92}/>)}
      {arcs.map(window=>{
        const key=window.kind+'-'+window.sectorKey;
        const inner=window.state==='active'?ringInk.innerActive
          :window.state==='approaching'?ringInk.innerApproaching:ringInk.innerInactive;
        const along={from:window.from,to:window.to,turn:rotation,ring,grow:ring.kerahetInner};
        return [
          window.state!=='inactive'?<RingArc key={'glow-'+key} {...along}
            stroke={window.state==='active'?ringInk.glowActive:ringInk.glowApproaching}
            strokeOpacity={window.state==='active'?.42:.3} strokeWidth={width.glow}/>:null,
          <RingArc key={'contour-'+key} {...along}
            stroke={contour} strokeOpacity=".6" strokeWidth={width[window.state]+width.contour}/>,
          <RingArc key={'inner-'+key} {...along}
            stroke={inner} strokeOpacity={window.state==='inactive'?.9:1} strokeWidth={width[window.state]}/>,
        ];
      })}
    </Svg>
    {preview?null:sectors.map((item,index)=><RingBadge key={'card-'+item.key} index={index}
      sector={item} cards={cards} badge={badges[item.key]} scale={scale} ring={ring}/>)}
  </View>;
});

const styles=StyleSheet.create({
  badge:{position:'absolute',left:0,top:0,alignItems:'center',justifyContent:'center'},
});
