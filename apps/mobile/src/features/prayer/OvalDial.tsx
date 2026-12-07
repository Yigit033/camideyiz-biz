import {memo,useMemo,type ComponentProps} from 'react';
import {StyleSheet,View} from 'react-native';
import Svg,{Circle,Defs,Ellipse,Line,Path,RadialGradient,Stop} from 'react-native-svg';
import Animated,{useAnimatedProps,useAnimatedStyle,useDerivedValue,type SharedValue} from 'react-native-reanimated';
import {
  DIAL_OVAL,DIAL_PLAIN,dialOvalArc,dialOvalBadges,dialOvalEvenPoints,dialOvalRimEdge,
  type KerahatRingWindow,type KerahetRingColors,type PrayerKey,type PrayerTime,type ResolvedDialBadge,
} from '@camideyiz/core';
import {DialBadgeText} from './DialBadgeText';

const AnimatedLine=Animated.createAnimatedComponent(Line);
const AnimatedPath=Animated.createAnimatedComponent(Path);

/** The medallion's rings in the dial's units: the round dial's medallion
 * (.585 of the dial, a 220-unit viewBox) drawn 0.957 units per its unit. */
const MEDALLION_UNIT=.585*360/220;
const VIEWBOX='0 0 '+DIAL_OVAL.width+' '+DIAL_OVAL.height;
/** The medallion's 36 gold dots, evenly spaced round the oval. */
const DOTS=dialOvalEvenPoints(36,DIAL_OVAL.medallion.dots);

export type OvalSector=PrayerTime&{from:number;to:number};
export type OvalKerahetArc=KerahatRingWindow&{from:number;to:number;sectorKey:PrayerKey};

/** One card, gliding round the oval with the dial's turn (core
 * dialOvalBadges); upright, as on the round dials. */
function OvalBadge({index,sector,cards,badge,scale}:{
  index:number;sector:OvalSector;cards:SharedValue<{x:number;y:number}[]>;
  badge:ResolvedDialBadge;scale:number;
}){
  const b=DIAL_OVAL.badge;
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
function OvalLeader({index,angle,turn,cards,...line}:{
  index:number;angle:number;turn:SharedValue<number>;cards:SharedValue<{x:number;y:number}[]>;
}&Omit<ComponentProps<typeof Line>,'x1'|'y1'|'x2'|'y2'>){
  const animatedProps=useAnimatedProps(()=>{
    const from=dialOvalRimEdge(angle+turn.value),to=cards.value[index];
    return {x1:from.x,y1:from.y,x2:to.x,y2:to.y};
  });
  return <AnimatedLine animatedProps={animatedProps} {...line}/>;
}

/** A kerahet mark along the oval, turning with the day (`turn`, the
 * dial's rotation). */
function OvalArc({from,to,grow,turn,...path}:{
  from:number;to:number;grow:number;turn:SharedValue<number>;
}&Omit<ComponentProps<typeof Path>,'d'>){
  const animatedProps=useAnimatedProps(()=>({
    d:dialOvalArc(from+turn.value,to+turn.value,grow),
  }));
  return <AnimatedPath animatedProps={animatedProps} fill="none" strokeLinecap="round" {...path}/>;
}

/**
 * Elips (owner, 07.12.2026, with the screenshot): Sade on an oval (core
 * DIAL_OVAL). The oval, its gold rim and the medallion inside it stand
 * still; the cards, their leaders and the kerahet marks follow the dial's
 * turn round it (the same `rotation` as the round dials), so the day moves
 * as it does on the round dial and the oval never warps.
 *
 * The kerahet ring as on Sade: a slim mark outside the rim and one inside
 * it, the rim held between the two marks of one window; the rim itself
 * takes the warning colour while a window lasts or nears.
 */
export const OvalDial=memo(function OvalDial({
  size,rotation,sectors,selectedIndex,preview,badges,leaders,arcs,ringInk,warningTint,
  kerahatActive,kerahatApproaching,rim,medallionRim,medallionGold,dark,centerFill,contour,
}:{
  size:number;rotation:SharedValue<number>;sectors:readonly OvalSector[];selectedIndex:number;preview:boolean;
  badges:Record<PrayerKey,ResolvedDialBadge>;leaders:Record<PrayerKey,string>;arcs:readonly OvalKerahetArc[];
  ringInk:KerahetRingColors;warningTint:string|null;kerahatActive:boolean;kerahatApproaching:boolean;
  rim:string;medallionRim:string;medallionGold:string;dark:boolean;centerFill:string;contour:string;
}){
  const scale=size/DIAL_OVAL.width;
  const height=DIAL_OVAL.height*scale;
  const angles=useMemo(()=>sectors.map(item=>item.from),[sectors]);
  const cards=useDerivedValue(()=>dialOvalBadges(angles,rotation.value),[angles]);
  const {cx,cy,rx,ry}=DIAL_OVAL;
  const ring=(grow:number)=>({cx,cy,rx:rx+grow,ry:ry+grow});
  const width=DIAL_PLAIN.kerahetWidth;
  return <View pointerEvents="none" style={{position:'absolute',left:0,top:0,width:size,height}}>
    {/* Still: the gold rim and the medallion with its rings and dots. */}
    <Svg width={size} height={height} viewBox={VIEWBOX} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="ovalInner" cx="46%" cy="40%" rx="72%" ry="72%">
          <Stop offset="0%" stopColor={dark?'#264F6B':'#FFFFFF'}/>
          <Stop offset="100%" stopColor={centerFill}/>
        </RadialGradient>
        <RadialGradient id="ovalMedallion" cx="50%" cy="52%" rx="60%" ry="61%">
          <Stop offset="0%" stopColor={dark?'#0B2D47':'#FFFDF8'}/>
          <Stop offset="76%" stopColor={dark?'#08253C':'#FEF7EA'}/>
          <Stop offset="100%" stopColor={dark?'#0A3452':'#DDD6C7'}/>
        </RadialGradient>
      </Defs>
      <Ellipse {...ring(0)} stroke={warningTint??rim}
        strokeWidth={warningTint?kerahatActive?3.4:2.6:DIAL_OVAL.rim}
        strokeOpacity={warningTint?1:.7} fill="url(#ovalInner)"/>
      <Ellipse {...ring(DIAL_OVAL.medallion.outer)} fill="url(#ovalMedallion)" stroke={warningTint??medallionRim}
        strokeWidth={(kerahatActive?3.4:kerahatApproaching?2.5:1.65)*MEDALLION_UNIT}/>
      <Ellipse {...ring(DIAL_OVAL.medallion.inner)} fill="none" stroke={medallionRim}
        strokeOpacity=".38" strokeWidth={.8*MEDALLION_UNIT}/>
      {DOTS.map((dot,i)=><Circle key={i} cx={dot.x} cy={dot.y} r={.68*MEDALLION_UNIT}
        fill={medallionGold} opacity={dark?.44:.42}/>)}
    </Svg>
    {/* Turning with the day: the leaders, then the kerahet marks over their
        roots, outside the rim and inside it. */}
    <Svg width={size} height={height} viewBox={VIEWBOX} style={StyleSheet.absoluteFill}>
      {preview?null:sectors.map((item,index)=><OvalLeader key={'leader-'+item.key}
        index={index} angle={item.from} turn={rotation} cards={cards}
        stroke={leaders[item.key]} strokeWidth={index===selectedIndex?2.6:1.7}
        strokeLinecap="round" strokeOpacity={index===selectedIndex?1:.92}/>)}
      {arcs.map(window=>{
        const key=window.kind+'-'+window.sectorKey;
        const stroke=window.state==='active'?ringInk.active:window.state==='approaching'?ringInk.approaching:ringInk.inactive;
        const inner=window.state==='active'?ringInk.innerActive
          :window.state==='approaching'?ringInk.innerApproaching:ringInk.innerInactive;
        const along={from:window.from,to:window.to,turn:rotation};
        return [
          window.state!=='inactive'?<OvalArc key={'glow-'+key} {...along} grow={DIAL_OVAL.kerahetOuter}
            stroke={window.state==='active'?ringInk.glowActive:ringInk.glowApproaching}
            strokeOpacity={window.state==='active'?.42:.3} strokeWidth={width.glow}/>:null,
          <OvalArc key={'contour-'+key} {...along} grow={DIAL_OVAL.kerahetOuter}
            stroke={contour} strokeOpacity=".6" strokeWidth={width[window.state]+width.contour}/>,
          <OvalArc key={'mark-'+key} {...along} grow={DIAL_OVAL.kerahetOuter}
            stroke={stroke} strokeOpacity={window.state==='inactive'?.9:1} strokeWidth={width[window.state]}/>,
          <OvalArc key={'inner-contour-'+key} {...along} grow={DIAL_OVAL.kerahetInner}
            stroke={contour} strokeOpacity=".6" strokeWidth={width[window.state]+width.contour}/>,
          <OvalArc key={'inner-'+key} {...along} grow={DIAL_OVAL.kerahetInner}
            stroke={inner} strokeOpacity={window.state==='inactive'?.9:1} strokeWidth={width[window.state]}/>,
        ];
      })}
    </Svg>
    {preview?null:sectors.map((item,index)=><OvalBadge key={'card-'+item.key} index={index}
      sector={item} cards={cards} badge={badges[item.key]} scale={scale}/>)}
  </View>;
});

const styles=StyleSheet.create({
  badge:{position:'absolute',left:0,top:0,alignItems:'center',justifyContent:'center'},
});
