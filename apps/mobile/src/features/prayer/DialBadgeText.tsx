import {StyleSheet} from 'react-native';
import Svg,{Text as SvgText} from 'react-native-svg';
import type {ResolvedDialBadge} from '@camideyiz/core';

/**
 * A dial card's two lines (owner, 04.12.2026): the prayer's name over its
 * HH:MM, each on its own baseline with three equal spaces (core
 * prayerDialBadge), and a thin halo round the letters: the stroke is drawn
 * first, the ink over it. Every length is in px; baselines are measured
 * from the card's outer edge, and the SVG sits inside its border, so both
 * offsets take the border off (no sideways drift). The round dials and
 * Elips draw the same card.
 */
export function DialBadgeText({badge,name,time,width,height,border,nameBaseline,timeBaseline,nameFont,timeFont}:{
  badge:ResolvedDialBadge;name:string;time:string;
  width:number;height:number;border:number;
  nameBaseline:number;timeBaseline:number;nameFont:number;timeFont:number;
}){
  const inner=width-2*border;
  const line=(text:string,y:number,font:number,family:string,weight:'900'|'700')=>
    (['halo','ink'] as const).map(pass=><SvgText key={pass} x={inner/2} y={y-border} textAnchor="middle"
      fontSize={font} fontFamily={family} fontWeight={weight}
      fill={pass==='ink'?badge.text:badge.outline} stroke={pass==='ink'?'none':badge.outline}
      strokeWidth={pass==='ink'?0:font*badge.outlineWidth} strokeLinejoin="round">{text}</SvgText>);
  return <Svg width={inner} height={height-2*border} style={StyleSheet.absoluteFill}>
    {line(name,nameBaseline,nameFont,'serif','700')}
    {line(time,timeBaseline,timeFont,'sans-serif','900')}
  </Svg>;
}
