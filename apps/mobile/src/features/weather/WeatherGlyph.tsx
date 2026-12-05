import {memo,useId} from 'react';
import Svg,{Circle,Defs,G,Line,LinearGradient,Path,RadialGradient,Rect,Stop} from 'react-native-svg';
import type {WeatherCondition} from '@camideyiz/core';

/**
 * The app's own weather marks, drawn in its palette: a gold sun, a pale
 * gold moon, clouds in soft blue-greys, cyan rain, white-blue snow and a
 * gold bolt. One 64-unit drawing per condition, scaled to any size; the
 * clouds are darker on the light theme so they hold on ivory and white.
 */
type Inks={cloud:[string,string];back:[string,string];rain:string;snow:string;fog:string};
const DARK:Inks={cloud:['#F5F9FC','#C6D6E3'],back:['#A9BDCD','#7893A8'],rain:'#46C8F2',snow:'#EAF7FF',fog:'#9FB6C6'};
const LIGHT:Inks={cloud:['#E9F0F5','#A9BECD'],back:['#C2D0DA','#87A0B2'],rain:'#1C93C9',snow:'#7FAFCF',fog:'#8DA4B4'};

function CloudShape({fill}:{fill:string}){
  // Three round tops on a flat base: x 13–54, y 21–49.
  return <G>
    <Circle cx={22} cy={40} r={9} fill={fill}/>
    <Circle cx={33.5} cy={33} r={12} fill={fill}/>
    <Circle cx={45} cy={40} r={9} fill={fill}/>
    <Rect x={22} y={36} width={23} height={13} fill={fill}/>
  </G>;
}

function Sun({id,cx,cy,r,rays=true}:{id:string;cx:number;cy:number;r:number;rays?:boolean}){
  return <G>
    {rays?Array.from({length:8},(_,i)=>{
      const a=i*Math.PI/4;
      return <Line key={i} x1={cx+Math.cos(a)*(r+4.5)} y1={cy+Math.sin(a)*(r+4.5)}
        x2={cx+Math.cos(a)*(r+9.5)} y2={cy+Math.sin(a)*(r+9.5)}
        stroke="#F5B53D" strokeWidth={3.2} strokeLinecap="round"/>;
    }):null}
    <Circle cx={cx} cy={cy} r={r} fill={'url(#sun'+id+')'}/>
  </G>;
}
function Moon({id,cx,cy,r}:{id:string;cx:number;cy:number;r:number}){
  // A crescent opening to the upper right.
  const k=r/14;
  return <G transform={'translate('+(cx-32*k)+' '+(cy-32*k)+') scale('+k+')'}>
    <Path d="M37.5 18.5 A14 14 0 1 0 45.5 41.5 A11.5 11.5 0 0 1 37.5 18.5 Z" fill={'url(#moon'+id+')'}/>
  </G>;
}

export const WeatherGlyph=memo(function WeatherGlyph({condition,size,dark}:{
  condition:WeatherCondition;size:number;dark:boolean;
}){
  const id=useId().replace(/[^a-zA-Z0-9]/g,'');
  const ink=dark?DARK:LIGHT;
  const {sky,precipitation,intensity,thunder,night,showers}=condition;
  const wet=precipitation!=='none';
  const celestial=sky==='clear'||sky==='fair'||sky==='partly'||(wet&&showers);
  const overcast=sky==='cloudy'&&!(wet&&showers);
  // Clear: the body alone. Fair: large body, small cloud. Partly or
  // showers: the body peeks out behind a full cloud.
  const body=sky==='clear'&&!wet?{cx:32,cy:32,r:12.5}
    :sky==='fair'&&!wet?{cx:27,cy:25,r:11}:{cx:23,cy:21,r:9};
  const drops=intensity==='light'?2:intensity==='heavy'?4:3;
  const lift=wet||thunder||sky==='fog'?-7:0;
  const cloudShift=sky==='fair'&&!wet?'translate(19 17) scale(.62)':'translate(0 '+lift+')';
  return <Svg width={size} height={size} viewBox="0 0 64 64" accessible={false}>
    <Defs>
      <RadialGradient id={'sun'+id} cx="40%" cy="38%" r="70%">
        <Stop offset="0" stopColor="#FFE9A6"/><Stop offset=".55" stopColor="#F9C454"/><Stop offset="1" stopColor="#EE9B2D"/>
      </RadialGradient>
      <LinearGradient id={'moon'+id} x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={dark?'#FBF0CC':'#F0D68A'}/><Stop offset="1" stopColor={dark?'#DDBF77':'#C29A45'}/>
      </LinearGradient>
      <LinearGradient id={'cloud'+id} x1="0" y1="21" x2="0" y2="49" gradientUnits="userSpaceOnUse">
        <Stop offset="0" stopColor={ink.cloud[0]}/><Stop offset="1" stopColor={ink.cloud[1]}/>
      </LinearGradient>
      <LinearGradient id={'back'+id} x1="0" y1="21" x2="0" y2="49" gradientUnits="userSpaceOnUse">
        <Stop offset="0" stopColor={ink.back[0]}/><Stop offset="1" stopColor={ink.back[1]}/>
      </LinearGradient>
    </Defs>
    {celestial&&!overcast?night
      ?<Moon id={id} {...body}/>
      :<Sun id={id} {...body} rays={body.r>=11||sky==='partly'||wet}/>:null}
    {overcast?<G transform={'translate(7 '+(lift-7)+') scale(.82)'}>
      <CloudShape fill={'url(#back'+id+')'}/></G>:null}
    {sky!=='clear'||wet?<G transform={cloudShift}>
      <CloudShape fill={'url(#cloud'+id+')'}/></G>:null}
    {sky==='fog'&&!wet?[47,53.5,60].map((y,i)=><Line key={y} x1={14+i*3} y1={y} x2={50-i*2} y2={y}
      stroke={ink.fog} strokeWidth={3} strokeLinecap="round"/>):null}
    {wet?Array.from({length:thunder?2:drops},(_,i)=>{
      // With a bolt the drops step aside to its two flanks.
      const span=thunder?24:drops===2?12:drops===3?10:8.5;
      const count=thunder?2:drops;
      const x=33.5-(count-1)*span/2+i*span;
      const snowy=precipitation==='snow'||(precipitation==='sleet'&&i%2===1);
      return snowy
        ?<Circle key={i} cx={x-1} cy={i%2?55:51} r={2.6} fill={ink.snow}/>
        :<Line key={i} x1={x+1.5} y1={i%2?49.5:47} x2={x-2} y2={i%2?57.5:55}
          stroke={ink.rain} strokeWidth={3.2} strokeLinecap="round"/>;
    }):null}
    {thunder?<Path d="M36 44 L28.5 55.5 H34 L31 63 L41.5 50.5 H35.5 L38.5 44 Z"
      fill="#F7C548" stroke={dark?'#0B2238':'#FFFFFF'} strokeWidth={1} strokeLinejoin="round"/>:null}
  </Svg>;
});
