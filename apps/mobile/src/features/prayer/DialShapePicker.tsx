import {memo} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import Svg,{Circle,Ellipse,G,Line,Path,Rect} from 'react-native-svg';
import {
  DIAL_BADGE_RADIUS,DIAL_BAND_OVAL,DIAL_BAND_OVAL_GROW,DIAL_LOOKS,DIAL_SHAPES,dialLook,dialModeOf,dialRingArc,
  dialRingBadges,dialRingOf,dialRingRimEdge,dialShape,prayerDialBadge,
  type DialMode,type PrayerKey,type PrayerPalette,type ResolvedDialBadge,
} from '@camideyiz/core';
import type {ColorTokens} from '@/theme/tokens';

type Sector={key:PrayerKey;from:number;to:number};
type Look={
  /** Today's prayers on the dial, and how far it is turned (degrees). */
  sectors:readonly Sector[];turn:number;
  palette:PrayerPalette;
  /** Halka's cards and Çember's. */
  full:Record<PrayerKey,ResolvedDialBadge>;plain:Record<PrayerKey,ResolvedDialBadge>;
  /** The gold rim and the countdown's colour, as the person has them. */
  gold:string;countdown:string;
};

function polar(degrees:number,radius:number){
  const a=degrees*Math.PI/180;
  return {x:180+radius*Math.sin(a),y:180-radius*Math.cos(a)};
}
function arc(from:number,to:number,radius:number){
  const start=polar(from,radius),end=polar(to,radius);
  return 'M '+start.x+' '+start.y+' A '+radius+' '+radius+' 0 '+(to-from>180?1:0)+' 1 '+end.x+' '+end.y;
}
/** A card in little: its colour and border, no text at this size. */
function Card({x,y,width,height,corner,badge}:{x:number;y:number;width:number;height:number;corner:number;badge:ResolvedDialBadge}){
  return <Rect x={x-width/2} y={y-height/2} width={width} height={height} rx={corner}
    fill={badge.card} stroke={badge.border} strokeWidth={3}/>;
}
/** The medallion's heart in little: the minaret's gold over the countdown. */
function Heart({cx,cy,look,scale=1}:{cx:number;cy:number;look:Look;scale?:number}){
  return <G>
    <Line x1={cx} y1={cy-46*scale} x2={cx} y2={cy-12*scale} stroke={look.gold} strokeWidth={7*scale} strokeLinecap="round"/>
    <Line x1={cx-40*scale} y1={cy+8*scale} x2={cx+40*scale} y2={cy+8*scale} stroke={look.countdown}
      strokeWidth={17*scale} strokeLinecap="round"/>
    <Line x1={cx-26*scale} y1={cy+36*scale} x2={cx+26*scale} y2={cy+36*scale} stroke={look.gold}
      strokeOpacity={.55} strokeWidth={5*scale} strokeLinecap="round"/>
  </G>;
}

/** Each dial as it stands now, in little: Halka's coloured band, Çember's
 * rim with its leaders, on a circle or an oval; the person's colours and
 * cards, today's prayers, turned as the preview is. */
function Miniature({mode,look,width,height,colors}:{mode:DialMode;look:Look;width:number;height:number;colors:ColorTokens}){
  const centerFill=colors.isDark?'#0A2A43':'#FFF9EF';
  const narrowest=Math.min(...look.sectors.map(item=>item.to-item.from));
  const angles=look.sectors.map(item=>item.from);
  if(mode!=='full'){
    const ring=mode==='bandOval'?{...DIAL_BAND_OVAL,badge:prayerDialBadge(narrowest)}:dialRingOf(mode);
    const {cx,cy,rx,ry}=ring;
    const b=ring.badge;
    const cards=dialRingBadges(ring,angles,look.turn);
    const band=mode==='bandOval';
    const ratio=ring.height/ring.width;
    const w=Math.min(width,height/ratio);
    const heart=ring.width===ring.height?1:.85;
    return <Svg width={w} height={w*ratio} viewBox={'0 0 '+ring.width+' '+ring.height}>
      {band?<>
        <Ellipse cx={cx} cy={cy} rx={rx+DIAL_BAND_OVAL_GROW.band} ry={ry+DIAL_BAND_OVAL_GROW.band}
          stroke={colors.isDark?'#0D304C':'#E9E3D2'} strokeWidth={65} fill="none"/>
        {look.sectors.map(item=><Path key={'b'+item.key}
          d={dialRingArc(ring,item.from+look.turn+1.5,item.to+look.turn-1.5,DIAL_BAND_OVAL_GROW.band)}
          stroke={look.palette[item.key]} strokeWidth={58} fill="none"/>)}
      </>:look.sectors.map((item,i)=>{
        const from=dialRingRimEdge(ring,item.from+look.turn);
        return <Line key={'l'+item.key} x1={from.x} y1={from.y} x2={cards[i].x} y2={cards[i].y}
          stroke={look.plain[item.key].card} strokeWidth={4}/>;
      })}
      <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={centerFill} stroke={look.gold} strokeWidth={band?6:5}/>
      {look.sectors.map((item,i)=><Card key={item.key} x={cards[i].x} y={cards[i].y}
        width={b.width} height={b.height} corner={b.corner} badge={(band?look.full:look.plain)[item.key]}/>)}
      <Heart cx={cx} cy={cy+4} look={look} scale={heart}/>
    </Svg>;
  }
  const size=Math.min(width,height);
  const b=prayerDialBadge(narrowest);
  return <Svg width={size} height={size} viewBox="0 0 360 360">
    <Circle cx={180} cy={180} r={139} stroke={colors.isDark?'#0D304C':'#E9E3D2'} strokeWidth={65} fill="none"/>
    {look.sectors.map(item=><Path key={'b'+item.key} d={arc(item.from+look.turn+1.5,item.to+look.turn-1.5,139)}
      stroke={look.palette[item.key]} strokeWidth={60} fill="none"/>)}
    <Circle cx={180} cy={180} r={106} fill={centerFill} stroke={look.gold} strokeWidth={6}/>
    {look.sectors.map(item=>{
      const p=polar(item.from+look.turn,DIAL_BADGE_RADIUS);
      return <Card key={item.key} x={p.x} y={p.y} width={b.width} height={b.height} corner={b.corner} badge={look.full[item.key]}/>;
    })}
    <Heart cx={180} cy={180} look={look}/>
  </Svg>;
}

/**
 * The dial's look in Çember Ayarları (owner, 07.12.2026: "kullanıcı şu
 * anda çemberini nasıl preview de görüyorsa bunları da aynı şekilde orada
 * görebilmeli seçebilmeli"; Notlar-2, 08.12.2026: "halka ve çember gibi iki
 * görünüm seçeneği ... Hem sade hem bandlı hali için daire ya da elips"):
 * two rows, Görünüm (Halka, Çember) and Şekil (Daire, Elips). Each choice
 * shows, in little, the dial it would bring with the other row as it is; a
 * tap shows it on the home screen and in the large preview under the rows.
 * The same choice as the home switch.
 */
export const DialShapePicker=memo(function DialShapePicker({mode,onChange,look,width,colors}:{
  mode:DialMode;onChange:(mode:DialMode)=>void;look:Look;width:number;colors:ColorTokens;
}){
  const gap=8;
  const card=(width-gap)/2;
  const art={width:card-16,height:(card-16)*.62};
  const dark=colors.isDark;
  const rows=[
    {title:'Görünüm',items:DIAL_LOOKS.map(item=>({name:item.name,mode:dialModeOf(item.id,dialShape(mode))}))},
    {title:'Şekil',items:DIAL_SHAPES.map(item=>({name:item.name,mode:dialModeOf(dialLook(mode),item.id)}))},
  ];
  return <View style={{width,gap:10}}>
    {rows.map(row=><View key={row.title} style={{gap:6}}>
      <Text style={[styles.rowTitle,{color:colors.muted}]}>{row.title}</Text>
      <View style={[styles.row,{gap}]} accessibilityRole="radiogroup" accessibilityLabel={'Çember '+row.title.toLocaleLowerCase('tr-TR')}>
        {row.items.map(item=>{
          const active=item.mode===mode;
          return <Pressable key={item.name} accessibilityRole="radio" accessibilityState={{selected:active}}
            accessibilityLabel={item.name}
            onPress={()=>{if(!active)onChange(item.mode);}}
            style={({pressed})=>[styles.card,{width:card,
              borderColor:active?colors.gold:colors.border,
              backgroundColor:active?(dark?'rgba(216,191,141,.13)':'#FBF2DE'):(dark?'rgba(8,29,47,.5)':'rgba(255,255,255,.8)'),
              opacity:pressed?.8:1}]}>
            <View style={[styles.art,{height:art.height}]}>
              <Miniature mode={item.mode} look={look} width={art.width} height={art.height} colors={colors}/>
            </View>
            <View style={styles.label}>
              {active?<View style={[styles.dot,{backgroundColor:colors.gold}]}/>:null}
              <Text numberOfLines={1} style={{color:active?colors.text:colors.muted,fontSize:13,
                fontWeight:active?'800':'700'}}>{item.name}</Text>
            </View>
          </Pressable>;
        })}
      </View>
    </View>)}
  </View>;
});

const styles=StyleSheet.create({
  row:{flexDirection:'row'},
  rowTitle:{fontSize:11.5,fontWeight:'800',letterSpacing:.6,textTransform:'uppercase'},
  card:{alignItems:'center',paddingTop:8,paddingBottom:7,gap:6,borderRadius:18,borderWidth:1.4},
  art:{alignSelf:'stretch',alignItems:'center',justifyContent:'center'},
  label:{flexDirection:'row',alignItems:'center',gap:5,height:18},
  dot:{width:6,height:6,borderRadius:3},
});
