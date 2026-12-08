import {memo, useEffect, useMemo, useRef, type ComponentProps} from 'react';
import {Image,Platform,StyleSheet,Text,View} from 'react-native';
import Svg, {Circle, Defs, G, Line, LinearGradient, Path, RadialGradient, Stop} from 'react-native-svg';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import Animated, {
  cancelAnimation, Easing, FadeIn, FadeOut, LayoutAnimationConfig, useAnimatedStyle,
  useReducedMotion, useSharedValue, withSpring, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import type {
  DialFont,DialMode,KerahatCountdown,KerahatCountdownSettings,MinaretTone,PrayerTime,PrayerKey,RestrictionWindow,Urgency,
} from '@camideyiz/core';
import {
  DIAL_OVAL,DIAL_PLAIN,DIAL_PLAIN_BADGE_RADIUS,nearestCenterRotation, makeVisualDialSectors, clockSecondsToVisualAngle,
  kerahatRingWindows,kerahatCountdown,prayerDialHeight,prayerSectorVisualLayout,nearestLiveDialRotation,
  kerahetRingColors,minaretTone,resolveDialBadge,type ResolvedDialBadge,
} from '@camideyiz/core';
import {usePrayerInks,usePrayerPalette} from './prayerPaletteStore';
import {useDialStyle} from './dialStyleStore';
import {type ColorTokens} from '@/theme/tokens';
import {DialLighting} from './DialLighting';
import {DialBadgeText} from './DialBadgeText';
import {OvalDial} from './OvalDial';
import {
  centerMedallionLayout,centerOvalLayout,CENTER_ROWS,MEDALLION_RINGS,MEDALLION_VIEWBOX,MINARET_VIEWBOX,
} from './centerMedallionLayout';

/** The camideyiz logo crowns the medallion while a kerahet window lasts. */
const HOME_LOGO=require('../../../assets/home-logo.png') as number;
import {
  MINARET_DETAIL,MINARET_FILLS,MINARET_PALETTE,MINARET_SHAPES,MINARET_STOPS,MINARET_STROKE,
} from './ottomanMinaret';


/**
 * The app's OWN prayer colours: the defaults every person starts with and
 * the widgets keep. What the dial paints with is the person's palette
 * (Vakit Renkleri, owner 04.12.2026), over these (usePrayerPalette).
 *
 * Okyanus (owner, 06.12.2026: "Tam daire de default olarak okyanus
 * gelsin"), core DEFAULT_PRAYER_PALETTE: İmsak deep navy, Güneş ice blue,
 * Öğle the logo's cyan, İkindi turquoise, Akşam sapphire, Yatsı night blue.
 * No violet, green or red. The same six colours drive the widgets
 * (PrayerRingBitmapRenderer, widget_cell_on_*). The first palette (gold for
 * the sun's path) is the Klasik preset.
 */
export const PRAYER_COLORS: Record<PrayerTime['key'], string> = {
  imsak:'#1F2F5C',
  gunes:'#9CC9EE',
  ogle:'#22B4E8',
  ikindi:'#1FA7A8',
  aksam:'#3D6FD6',
  yatsi:'#2F4E96',
};

const CENTER = 180;
const RADIUS = 139;
const DIAMETER = 360;
const MEDALLION_MID = MEDALLION_VIEWBOX/2;
function blendHex(a:string,b:string,alpha:number):string {
  const extract=(s:string,n:number)=>parseInt(s.slice(n,n+2),16);
  const mix=(x:number,y:number)=>Math.round(x*(1-alpha)+y*alpha).toString(16).padStart(2,'0');
  return '#'+[1,3,5].map(p=>mix(extract(a,p),extract(b,p))).join('');
}
const PRAYER_COUNTDOWN_LABELS:Record<PrayerTime['key'],string> = {
  imsak:'İmsağa kalan',gunes:'Güneşe kalan',ogle:'Öğleye kalan',
  ikindi:'İkindiye kalan',aksam:'Akşama kalan',yatsi:'Yatsıya kalan',
};
export const PRAYER_ICONS: Record<PrayerTime['key'], ComponentProps<typeof MaterialCommunityIcons>['name']> = {
  imsak:'moon-waning-crescent',gunes:'weather-sunset-up',ogle:'white-balance-sunny',
  ikindi:'timer-sand',aksam:'weather-sunset-down',yatsi:'weather-night',
};
type PrayerArc = PrayerTime & {from: number; to: number};

/** The centre's fonts (core DIAL_FONTS): the app's serif, or one of the
 * phone's own faces; nothing is downloaded. */
export const DIAL_FONT_FACES:Record<DialFont,{fontFamily:string;fontWeight:'400'|'700'|'800'}>=Platform.select({
  ios:{
    classic:{fontFamily:'Georgia',fontWeight:'800'},
    modern:{fontFamily:'AvenirNext-DemiBold',fontWeight:'700'},
    condensed:{fontFamily:'HelveticaNeue-CondensedBold',fontWeight:'700'},
    light:{fontFamily:'HelveticaNeue-Light',fontWeight:'400'},
  },
  default:{
    classic:{fontFamily:'serif',fontWeight:'800'},
    modern:{fontFamily:'sans-serif',fontWeight:'700'},
    condensed:{fontFamily:'sans-serif-condensed',fontWeight:'700'},
    light:{fontFamily:'sans-serif-light',fontWeight:'400'},
  },
})!;

/** Dark edge under the kerahet marks, legible on every prayer colour. */
const KERAHET_CONTOUR='#071E2D';
/** Inner kerahet marks: just inside the inner gold rim (r=106), clear of
 * the badges whose lowest edge stays above r=108. */
const INNER_KERAHET_RADIUS=102.5;
/** Short status under the live countdown while a kerahet window is active. */
/** Orange while kerahet lasts (the widgets' "Kerahet Vakti"); the ring's
 * amber notice before it. */
const KERAHET_LABEL_COLOR={
  active:{dark:'#F2A54A',light:'#A64B0B'},
  approaching:{dark:'#E9C27A',light:'#8A5A12'},
} as const;

/**
 * Classical Ottoman minaret (Süleymaniye type), drawn from ottomanMinaret.ts:
 * gilded alem, lead pencil külah, petek windows, three şerefe on muqarnas
 * corbels and a slender fluted stone shaft, each piece shaded as a cylinder.
 * Openings are cut in the medallion colour so they read as pierced on either
 * theme. Memoised: the dial re-renders every second, the minaret only when
 * the theme or the dial size changes.
 */
const OttomanMinaret=memo(function OttomanMinaret({width,height,dark,cutout,own}:{
  width:number;height:number;dark:boolean;cutout:string;
  /** A stone colour of one's own (core minaretTone); the alem and roofs stay. */
  own?:MinaretTone|null;
}){
  const theme=dark?MINARET_PALETTE.dark:MINARET_PALETTE.light;
  const tone=own?{...theme,...own}:theme;
  return <View accessible accessibilityRole="image" accessibilityLabel="Osmanlı minaresi"
    style={{width,height}}>
    <Svg width={width} height={height}
      viewBox={'0 0 '+MINARET_VIEWBOX.width+' '+MINARET_VIEWBOX.height}>
      <Defs>
        {MINARET_FILLS.map(fill=><LinearGradient key={fill} id={'minaret-'+fill}
          x1="0" y1="0" x2="1" y2="0">
          {tone[fill].map((color,i)=>
            <Stop key={i} offset={MINARET_STOPS[i]} stopColor={color}/>)}
        </LinearGradient>)}
        <LinearGradient id="minaret-drop" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={tone.niche} stopOpacity={MINARET_STROKE.dropOpacity}/>
          <Stop offset="1" stopColor={tone.niche} stopOpacity="0"/>
        </LinearGradient>
      </Defs>
      {MINARET_SHAPES.map((shape,i)=><Path key={i} d={shape.d}
        fill={'url(#minaret-'+shape.fill+')'} stroke={tone.edge}
        strokeWidth={MINARET_STROKE.edge} strokeOpacity={MINARET_STROKE.edgeOpacity}
        strokeLinejoin="round"/>)}
      <Path d={MINARET_DETAIL.drops} fill="url(#minaret-drop)"/>
      <Path d={MINARET_DETAIL.courses} fill="none" stroke={tone.course}
        strokeWidth={MINARET_STROKE.course} strokeOpacity={tone.courseOpacity}/>
      <Path d={MINARET_DETAIL.niches} fill={tone.niche} fillOpacity={tone.nicheOpacity}/>
      <Path d={MINARET_DETAIL.cut} fill={cutout}/>
      <Path d={MINARET_DETAIL.glints} fill="none" stroke={tone.glint}
        strokeWidth={MINARET_STROKE.glint} strokeOpacity={MINARET_STROKE.glintOpacity}
        strokeLinecap="round"/>
    </Svg>
  </View>;
});

/** line ✦ line ornament of the centre medallion. */
function CenterOrnament({unit,color}:{unit:number;color:string}){
  const rule={width:54*unit,height:1,backgroundColor:color,opacity:.7};
  return <View style={{flexDirection:'row',alignItems:'center',
    gap:6*unit,height:CENTER_ROWS.ornament*unit}}>
    <View style={rule}/>
    <MaterialCommunityIcons name="star-four-points-outline"
      size={CENTER_ROWS.ornament*unit} color={color}/>
    <View style={rule}/>
  </View>;
}

/** Published prayer period length / 24-hour clock. No nonlinear decoration. */
export function segmentAngles(times:readonly PrayerTime[]):PrayerArc[] {
  return makeVisualDialSectors(times);
}
function polar(degrees: number, radius: number) {
  const a = degrees * Math.PI / 180;
  return {x: CENTER + radius * Math.sin(a), y: CENTER - radius * Math.cos(a)};
}
function arc(from: number, to: number, radius: number) {
  const start = polar(from, radius), end = polar(to, radius);
  return 'M ' + start.x.toFixed(3) + ' ' + start.y.toFixed(3) +
    ' A ' + radius + ' ' + radius + ' 0 ' + (to - from > 180 ? 1 : 0) +
    ' 1 ' + end.x.toFixed(3) + ' ' + end.y.toFixed(3);
}
/** One upright pictogram at the exact angular centre of its prayer period. */
function SectorIcon({sector,size,rotation,narrowest,badge}:{
  sector:PrayerArc;size:number;rotation:SharedValue<number>;narrowest:number;
  badge:ResolvedDialBadge;
}){
  const layout=prayerSectorVisualLayout(sector.from,sector.to,narrowest);
  const point=polar(layout.labelAngle,layout.labelRadius);
  const scale=size/DIAMETER;
  const width=layout.labelWidth*scale,height=layout.labelHeight*scale;
  // Icons take the badge ink: each prayer's own colour family.
  // Owner (04.12.2026: Yatsı's moon "bu da siyah olmalı"): the icons follow
  // the badges' rule, a dark ink on all six of the app's own colours, or
  // the person's Kart yazısı choice (core resolvePrayerInks), or a colour
  // of the person's own (06.12.2026, core resolveDialBadge).
  const contrastInk=badge.icon;
  const unrotate=useAnimatedStyle(()=>({
    transform:[{rotateZ:-rotation.value+'deg'}],
  }));
  return <Animated.View pointerEvents="none"
    style={[styles.sectorLabel,{
      left:point.x*scale-width/2,top:point.y*scale-height/2,
      width,height,
    },unrotate]}>
    <MaterialCommunityIcons name={PRAYER_ICONS[sector.key]}
      size={layout.iconSize*scale} color={contrastInk}/>
  </Animated.View>;
}

/** The prayer's name over its HH:MM (owner, 06.12.2026) share one capsule
 * at the exact boundary angle, on its divider's free stretch
 * (DIAL_BADGE_RADIUS). All six capsules share one size and one font pair
 * (prayerDialBadge), with equal room above, between and below the lines.
 * Counter-rotation keeps both text lines upright as the dial turns.
 */
function SectorStartClock({sector,size,rotation,narrowest,badge,mode,preview=false}:{
  sector:PrayerArc;size:number;rotation:SharedValue<number>;narrowest:number;
  badge:ResolvedDialBadge;mode:Exclude<DialMode,'oval'>;preview?:boolean;
}){
  // Sade (owner, 06.12.2026): the same badge, outside the gold rim.
  const layout=prayerSectorVisualLayout(sector.from,sector.to,narrowest,mode);
  const point=polar(layout.clockAngle,layout.clockRadius);
  const scale=size/DIAMETER;
  const width=layout.clockWidth*scale,height=layout.clockHeight*scale;
  // Otomatik (core resolveDialBadge): each badge in its exact sector
  // colour; owner (03.12.2026) every badge reads in a dark ink of its own
  // colour family, Yatsı's too, inside one dark outline; no badge is singled
  // out (the centre already names the next prayer). The app's own colours
  // keep the owner's dark ink, a chosen colour the ink that reads best on
  // it, unless the person picked Koyu or Açık. Owner (06.12.2026): the
  // card, its text, the text's outline and the border, each a colour of
  // one's own if the person likes.
  const badgeColor=badge.card;
  const badgeBorder=badge.border;
  const unrotate=useAnimatedStyle(()=>({
    transform:[{rotateZ:-rotation.value+'deg'}],
  }));
  if(preview)return null;
  // Owner (04.12.2026): three equal spaces round the name and the clock,
  // each line on its own baseline (core prayerDialBadge), with a thin halo.
  const border=badge.borderWidth*scale;
  return <Animated.View pointerEvents="none" accessible
    accessibilityLabel={sector.label+' '+sector.time}
    style={[styles.sectorStartClock,{
      left:point.x*scale-width/2,top:point.y*scale-height/2,
      width,height,borderRadius:layout.clockCorner*scale,
      borderWidth:border,
      backgroundColor:badgeColor,borderColor:badgeBorder,
    },unrotate]}>
    <DialBadgeText badge={badge} name={sector.label} time={sector.time}
      width={width} height={height} border={border}
      nameBaseline={layout.clockNameBaseline*scale} timeBaseline={layout.clockTimeBaseline*scale}
      nameFont={layout.fontSize*scale} timeFont={layout.timeFontSize*scale}/>
  </Animated.View>;
}

type Props = {
  times: readonly PrayerTime[];
  selectedIndex: number;
  focusRequest: number;
  size: number;
  colors: ColorTokens;
  countdown: string;
  isManualSelection: boolean;
  nowSeconds: number;
  urgency: Urgency;
  nextKey: PrayerKey;
  restriction: RestrictionWindow | null;
  indicativeWindows: readonly RestrictionWindow[];
  /** Explicit no-schedule state: a visual wheel with no computed times. */
  preview?: boolean;
  locationName?: string;
  previousYatsiTime?:string|null;
  nextImsakTime?:string|null;
  /** The person's kerahet countdown choices (Kerahet Vakitleri settings). */
  kerahatCountdownSettings?:KerahatCountdownSettings;
  /** Owner (06.12.2026): the kerahet ring on its own switch, whatever the
   * countdowns do. Off: no marks and no warning rim. */
  kerahatRing?:boolean;
  /** Vakit Renkleri's preview: a kerahet line to show its colour and font
   * whatever the hour. */
  kerahetSample?:KerahatCountdown|null;
};
export function PrayerWheel({
  times, selectedIndex, focusRequest, size,
  colors, countdown, isManualSelection, nowSeconds,
  urgency, nextKey, restriction, indicativeWindows,
  preview=false, locationName, previousYatsiTime, nextImsakTime, kerahatCountdownSettings,
  kerahatRing=true, kerahetSample=null,
}: Props) {
  const palette=usePrayerPalette();
  const inks=usePrayerInks();
  const style=useDialStyle();
  // Sade (owner, 06.12.2026): no band, icons or hour marks; the badges
  // stand outside the gold rim on short leaders. Elips (07.12.2026): Sade
  // on an oval that stands still while its cards glide round it (OvalDial).
  const mode=style.mode;
  const plain=mode==='plain';
  const oval=mode==='oval';
  const height=prayerDialHeight(size,mode);
  const badges=useMemo(()=>Object.fromEntries(times.map(item=>
    [item.key,resolveDialBadge(item.key,palette,inks,style)])) as Record<PrayerKey,ResolvedDialBadge>,
  [times,palette,inks,style]);
  const ringInk=useMemo(()=>kerahetRingColors(style.colors.kerahetRing),[style.colors.kerahetRing]);
  // Sade's and Elips's leaders: the border of one's own, else the card's
  // colour, a shade deeper on the light theme so it holds on ivory.
  const plainLeaders=useMemo(()=>Object.fromEntries(times.map(item=>[item.key,
    style.plain[item.key]?.border??(colors.isDark?badges[item.key].card
      :blendHex(badges[item.key].card,'#0A2236',.28))])) as Record<PrayerKey,string>,
  [times,style.plain,badges,colors.isDark]);
  const ownMinaret=useMemo(()=>style.colors.minaret?minaretTone(style.colors.minaret):null,[style.colors.minaret]);
  // Placeholders must NEVER be parsed as real clock times or used to calculate phases.
  const sectors = useMemo(() => preview
    ?times.map((item,index)=>({...item,from:index*60,to:(index+1)*60}))
    :segmentAngles(times), [times,preview]);
  const reduceMotion = useReducedMotion();
  const initialAngle=preview
    ?(sectors[selectedIndex]?(sectors[selectedIndex].from+sectors[selectedIndex].to)/2:0)
    :clockSecondsToVisualAngle(nowSeconds,times,sectors);
  const rotation = useSharedValue(-initialAngle);
  const previousFocus = useRef(focusRequest);
  const previousManual=useRef(isManualSelection);

  // Live 24-hour clock drives the entire ring. One revolution is one real
  // day; no synthetic speed boost and no jump at 360°/tomorrow's İmsak.
  // The dial is never turned by hand (owner, 26.11.2026): it only follows
  // the clock, and a tapped prayer card turns it to that prayer until the
  // idle auto-return.
  const liveAngle=preview?0:clockSecondsToVisualAngle(nowSeconds,times,sectors);
  useEffect(()=>{
    const focusChanged=previousFocus.current!==focusRequest;
    const returning=previousManual.current&&!isManualSelection;
    previousFocus.current=focusRequest;
    previousManual.current=isManualSelection;
    if(preview||isManualSelection){
      if(!focusChanged||!sectors[selectedIndex])return;
      cancelAnimation(rotation);
      const focused=nearestCenterRotation(rotation.value,sectors[selectedIndex]);
      rotation.value=reduceMotion?withTiming(focused,{duration:0}):
        withSpring(focused,{damping:22,stiffness:96,
          mass:.9,overshootClamping:true});
      return;
    }
    const destination=nearestLiveDialRotation(rotation.value,liveAngle);
    // Faster damped return after exploring a prayer, then very gentle
    // linear second-by-second tracking.
    if(returning){
      cancelAnimation(rotation);
      rotation.value=reduceMotion?withTiming(destination,{duration:0}):
        withSpring(destination,{damping:25,stiffness:108,
          mass:.92,overshootClamping:true});
    }else if(oval&&Math.abs(destination-rotation.value)<.05){
      // Elips lays its cards out afresh on every frame the dial turns. The
      // live day moves a 240th of a degree a second, far under a pixel, so
      // the oval takes it as one quiet step a second instead.
      cancelAnimation(rotation);
      rotation.value=destination;
    }else{
      rotation.value=withTiming(destination,{
        duration:reduceMotion?0:1100,easing:Easing.linear,
      });
    }
  },[focusRequest,selectedIndex,isManualSelection,preview,liveAngle,reduceMotion,oval]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{rotateZ: rotation.value + 'deg'}],
  }));
  // The inner kerahet marks turn with the dial but lie OVER the stationary
  // medallion, so they get their own turning layer.
  const innerMarksStyle = useAnimatedStyle(() => ({
    transform: [{rotateZ: rotation.value + 'deg'}],
  }));
  // Badge size follows the closest pair of prayers (usually Akşam–Yatsı).
  const narrowest = useMemo(() => Math.min(...sectors.map(item => item.to - item.from)), [sectors]);

  // Clock marks are painted only INSIDE the time band they belong to.
  // No generic 72-tick decorative ring or whole-circle progress arc.
  const clockTicks=preview?[]:Array.from({length:24},(_,hour)=>{
    const angle=clockSecondsToVisualAngle(hour*3600,times,sectors);
    const sector=sectors.find(item=>
      angle>item.from+.8&&angle<item.to-.8);
    if(!sector)return null;
    return {hour,angle,sector};
  }).filter((entry):entry is {hour:number;angle:number;sector:PrayerArc}=>entry!==null);
  const selected = sectors[selectedIndex];
  const centerFill = colors.isDark ? '#081D2F' : '#FFF9EF';
  const rim = colors.isDark ? '#ECD19B' : '#C39B55';
  // Owner (06.12.2026): the gold ring round the minaret (the medallion's
  // rings, dots and ornament) in a colour of one's own.
  const medallionRim=style.colors.ring??rim;
  const medallionGold=style.colors.ring??colors.gold;
  const baseStroke = colors.isDark ? '#0D304C' : '#E9E3D2';
  // Recompute progress from the actual civil-time prayer boundaries,
  // independent from any manually selected dial wedge.
  const boost=urgency==='normal'?0.12:urgency==='approaching'?0.45:0.8;
  const ringWindows=preview?[]:kerahatRingWindows(indicativeWindows,nowSeconds);
  // The ring's own switch (owner, 06.12.2026): off, no marks and no rim.
  const kerahatActive=kerahatRing&&ringWindows.some(window=>window.state==='active');
  const kerahatApproaching=kerahatRing&&ringWindows.some(window=>window.state==='approaching');
  // Distinct high-contrast status colours; no change to kerahet intervals.
  const warningTint=kerahatActive?ringInk.rimActive:kerahatApproaching?ringInk.rimApproaching:null;
  // Owner (03.12.2026): under the live countdown the dial counts down to the
  // kerahet window's end while it lasts, and to its start in the ring's
  // 20-minute notice before it. Exploring a prayer hides the line.
  const kerahet=kerahetSample??(preview||isManualSelection?null
    :kerahatCountdown(indicativeWindows,nowSeconds,kerahatCountdownSettings));
  // The dates sit in the home row above the dial, not on an arc (owner,
  // 05.12.2026: the arc is the widgets' alone).
  // Elips: the rows inside the oval, a kerahet countdown on one line.
  const layout=oval?centerOvalLayout(size,kerahet!==null,DIAL_OVAL)
    :centerMedallionLayout(size,kerahet?kerahet.clock?2:1:0,'above');
  const unit=layout.unit;
  // Owner (04.12.2026): while a kerahet window lasts the logo crowns the
  // medallion in the minaret's place.
  const crownLogo=!preview&&ringWindows.some(window=>window.state==='active');
  // Owner (06.12.2026): the countdown and the kerahet lines, each a colour
  // and a font of one's own.
  const kerahetInk=kerahet?style.colors.kerahet??KERAHET_LABEL_COLOR[kerahet.state][colors.isDark?'dark':'light']:'';
  const kerahetFace=DIAL_FONT_FACES[style.fonts.kerahet??'classic'];
  const countdownInk=style.colors.countdown??colors.emerald;
  const countdownFace=DIAL_FONT_FACES[style.fonts.countdown??'classic'];
  // Owner (08.12.2026, Notlar-2 §3): the location line too; Klasik is its
  // own quiet serif.
  const locationInk=style.colors.location??colors.muted;
  const locationFace=style.fonts.location?DIAL_FONT_FACES[style.fonts.location]:null;
  const kerahatArcs=(kerahatRing?ringWindows:[]).flatMap(window=>{
    const from=clockSecondsToVisualAngle(window.startSeconds,times,sectors);
    const to=clockSecondsToVisualAngle(window.endSeconds,times,sectors);
    // Explicitly clip to each matching prayer period, never paint a warning
    // across the dividers into a different coloured prayer band.
    return sectors.flatMap(sector=>{
      const start=Math.max(from,sector.from);
      const end=Math.min(to,sector.to);
      // Never trim minute-based kerahet durations by a decorative margin.
      return end>start+.02?[{...window,from:start,to:end,
        sectorKey:sector.key}]:[];
    });
  });
  const nextGlowStrength=0.12+0.5*boost;

  return <View style={{width: size, height, alignSelf: 'center', justifyContent: 'center'}}>
    {/* One dial at a time: a tap on the home switch or in Vakit Renkleri
        brings the next in softly (not on the screen's first frame). */}
    <LayoutAnimationConfig skipEntering>
    <Animated.View key={mode} entering={reduceMotion?undefined:FadeIn.duration(320)}
      style={{width:size,height,justifyContent:'center'}}>
    <DialLighting size={size} height={height} dark={colors.isDark}/>
    {/* The turning dial. Touches pass through it, so scrolling the page
        never turns it. Elips: the oval stands, its cards glide. */}
    {oval?<OvalDial size={size} rotation={rotation} sectors={sectors} selectedIndex={selectedIndex}
      preview={preview} badges={badges} leaders={plainLeaders} arcs={kerahatArcs} ringInk={ringInk}
      warningTint={warningTint} kerahatActive={kerahatActive} kerahatApproaching={kerahatApproaching}
      rim={rim} medallionRim={medallionRim} medallionGold={medallionGold} dark={colors.isDark}
      centerFill={centerFill} contour={KERAHET_CONTOUR}/>
    :<View style={{width: size, height: size}} pointerEvents="none">
      <Animated.View style={[{width: size, height: size}, ringStyle]}>
        <Svg width={size} height={size} viewBox="0 0 360 360" pointerEvents="none">
          <Defs>
            <RadialGradient id="dialInner" cx="46%" cy="40%" rx="72%" ry="72%">
              <Stop offset="0%" stopColor={colors.isDark ? '#264F6B' : '#FFFFFF'}/>
              <Stop offset="100%" stopColor={centerFill}/>
            </RadialGradient>
            {sectors.map(item => <LinearGradient id={'fill-'+item.key} key={item.key}
              x1="12%" y1="5%" x2="92%" y2="98%">
              <Stop offset="0%" stopColor={blendHex(palette[item.key],'#FFFFFF',colors.isDark?.29:.44)}/>
              <Stop offset="28%" stopColor={palette[item.key]}/>
              <Stop offset="72%" stopColor={blendHex(palette[item.key],colors.isDark?'#061A2C':'#061B1C',colors.isDark?.29:.12)}/>
              <Stop offset="100%" stopColor={blendHex(palette[item.key],colors.isDark?'#061A2C':'#061B1C',colors.isDark?.48:.26)}/>
            </LinearGradient>)}
          </Defs>
          {plain?null:<>
          {warningTint?<Circle cx="180" cy="180" r="173"
            stroke={warningTint} strokeWidth={kerahatActive?9:6}
            strokeOpacity={kerahatActive?.42:.30} fill="none"/>:null}
          <Circle cx="180" cy="180" r="176" stroke={warningTint??rim}
            strokeWidth={kerahatActive?3.5:kerahatApproaching?2.6:.8}
            strokeOpacity={warningTint?1:.55} fill="none"/>
          <Circle cx="180" cy="180" r="169" stroke={rim} strokeWidth="1" strokeOpacity=".36" fill="none"/>
          <Circle cx="180" cy="180" r={RADIUS} stroke={baseStroke} strokeWidth="65" fill="none"/>
          {sectors.map((item,index) => <G key={item.key}>
            {!preview && item.key===nextKey && <>
              <Path d={arc(item.from+.6,item.to-.6,RADIUS)}
                stroke={warningTint??palette[item.key]}
                strokeOpacity={nextGlowStrength*.46}
                strokeWidth={urgency==='normal'?80:88} fill="none"/>
              <Path d={arc(item.from+.6,item.to-.6,RADIUS)}
                stroke={warningTint??blendHex(palette[item.key],'#FCECCB',.25)}
                strokeOpacity={nextGlowStrength}
                strokeWidth={urgency==='normal'?71:77} fill="none"/>
            </>}
            <Path d={arc(item.from+.9,item.to-.9,RADIUS)}
              stroke={'url(#fill-'+item.key+')'}
              strokeWidth={index===selectedIndex?63:58} fill="none"/>
            <Path d={arc(item.from+2,item.to-2,169)}
              stroke={index===selectedIndex?'#FFE9B7':'#F9F2DC'}
              strokeOpacity={index===selectedIndex?.94:.37}
              strokeWidth={index===selectedIndex?4.3:1.8} fill="none"/>
          </G>)}
          {/* 24 civil-hour divisions, each coloured by its actual
              prayer interval. Render above wedges, below kerahet warnings. */}
          {clockTicks.map(item=>{
            const major=item.hour%3===0;
            const start=polar(item.angle,major?167:170);
            const end=polar(item.angle,major?177:175);
            return <Line key={'hour-'+item.hour}
              x1={start.x} y1={start.y}
              x2={end.x} y2={end.y}
              stroke={blendHex(palette[item.sector.key],'#E9D09B',.54)}
              strokeWidth={major?1.75:1.05}
              strokeOpacity={major?.95:.73}/>;
          })}
          </>}
          {/* Sade: each badge tied to the rim by a short leader in its card's
              colour (or the border of one's own); the chosen prayer's a
              little bolder, as its band is on the full dial. */}
          {plain&&!preview?sectors.map((item,index)=>{
            const p1=polar(item.from,DIAL_PLAIN.leaderFrom),p2=polar(item.from,DIAL_PLAIN_BADGE_RADIUS);
            return <Line key={'leader-'+item.key} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
              stroke={plainLeaders[item.key]} strokeWidth={index===selectedIndex?2.6:1.7}
              strokeLinecap="round" strokeOpacity={index===selectedIndex?1:.92}/>;
          }):null}
          <Circle cx="180" cy="180" r="106" stroke={plain?warningTint??rim:rim}
            strokeWidth={plain&&warningTint?kerahatActive?3.4:2.6:2.2}
            strokeOpacity={plain&&warningTint?1:.7} fill="url(#dialInner)"/>
          {plain?null:sectors.map(item => {
            const p1=polar(item.from,108),p2=polar(item.from,169);
            return <Line key={'sep-'+item.key} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
              stroke={colors.isDark?'#071E2D':'#FFF9EA'} strokeWidth="2.7" opacity=".87"/>;
          })}
          {/* Owner (26.11.2026): no faint concentric strokes inside the band
              (no mid-band sheen, inner hairline, full kerahet track or second
              inner rim) and no halo outside the selected prayer: the band
              reads as one clean ring, the selected prayer as a wider band
              with a cream outer edge.
              Approximate kerahet arcs share the SAME angular coordinates
              on two concentric tracks. Outer = warning, inner = interval.
              Both rotate WITH the physical dial, never with elapsed progress.
              Active: deep burgundy; next 20min: warm amber; otherwise muted. */}
          {/* Sade (owner, 06.12.2026: "kerahet çemberinin dışta kalan kısmı
              nasıl olur"): with no band to ride, the outer track hugs the
              gold rim from outside, slim like the inner marks inside it, so
              the rim is held between the two marks of one window and reads
              as a kerahet ring round the medallion. Same states, same
              colours (core DIAL_PLAIN); drawn over the leaders' roots. */}
          {plain?kerahatArcs.map(window=>{
            const width=DIAL_PLAIN.kerahetWidth[window.state];
            const d=arc(window.from,window.to,DIAL_PLAIN.kerahetRadius);
            return <G key={'kerahat-'+window.kind+'-'+window.sectorKey}>
              {window.state!=='inactive'?<Path d={d}
                stroke={window.state==='active'?ringInk.glowActive:ringInk.glowApproaching}
                strokeOpacity={window.state==='active'?.42:.3}
                strokeWidth={DIAL_PLAIN.kerahetWidth.glow} fill="none" strokeLinecap="round"/>:null}
              <Path d={d} stroke={KERAHET_CONTOUR} strokeOpacity=".6" fill="none" strokeLinecap="round"
                strokeWidth={width+DIAL_PLAIN.kerahetWidth.contour}/>
              <Path d={d} stroke={window.state==='active'?ringInk.active
                  :window.state==='approaching'?ringInk.approaching:ringInk.inactive}
                strokeOpacity={window.state==='inactive'?.9:1} fill="none" strokeLinecap="round"
                strokeWidth={width}/>
            </G>;
          }):kerahatArcs.map(window=><G key={'kerahat-'+window.kind+'-'+window.sectorKey}>
            {/* A thin dark contour under the mark keeps the approaching
                amber readable on the gold Güneş and İkindi bands. The inner
                mark lives just inside the inner rim (see below). */}
            <Path d={arc(window.from,window.to,161)} stroke={KERAHET_CONTOUR}
              strokeOpacity=".55" fill="none" strokeLinecap="butt"
              strokeWidth={(window.state==='active'?14:window.state==='approaching'?12:8.5)+3}/>
            {window.state!=='inactive'?<Path
              d={arc(window.from,window.to,161)}
              stroke={window.state==='active'?ringInk.glowActive:ringInk.glowApproaching}
              strokeOpacity={window.state==='active'?.48:.34}
              strokeWidth={window.state==='active'?21:18}
              fill="none" strokeLinecap="butt"/>:null}
            <Path d={arc(window.from,window.to,161)}
              stroke={window.state==='active'?ringInk.active
                :window.state==='approaching'?ringInk.approaching:ringInk.inactive}
              strokeOpacity={window.state==='inactive'?.82:1}
              strokeWidth={window.state==='active'?14
                :window.state==='approaching'?12:8.5}
              fill="none" strokeLinecap="butt"/>
            {window.state==='active'?<Path
              d={arc(window.from,window.to,158.5)}
              stroke="#FFE2CA" strokeOpacity="1"
              strokeWidth="2.2" fill="none"/>:null}
          </G>)}
        </Svg>
        {plain?null:sectors.map(item=><SectorIcon key={'icon-'+item.key} narrowest={narrowest}
           sector={item} size={size} rotation={rotation} badge={badges[item.key]}/>)}
        {sectors.map(item=><SectorStartClock key={'clock-'+item.key} narrowest={narrowest}
          sector={item} size={size} rotation={rotation} preview={preview} badge={badges[item.key]}
          mode={plain?'plain':'full'}/>)}
      </Animated.View>
    </View>}

    <View pointerEvents="none" style={oval?{position:'absolute',left:0,top:0,width:size,height}:{
      position:'absolute',alignSelf:'center',
      width:layout.medallion,height:layout.medallion,
    }}>
      {/* Elips draws its medallion on the oval (OvalDial). */}
      {oval?null:<Svg width="100%" height="100%" viewBox={'0 0 '+MEDALLION_VIEWBOX+' '+MEDALLION_VIEWBOX}
        style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="medallion" cx="50%" cy="52%" rx="60%" ry="61%">
            <Stop offset="0%" stopColor={colors.isDark?'#0B2D47':'#FFFDF8'}/>
            <Stop offset="76%" stopColor={colors.isDark?'#08253C':'#FEF7EA'}/>
            <Stop offset="100%" stopColor={colors.isDark?'#0A3452':'#DDD6C7'}/>
          </RadialGradient>
        </Defs>
        <Circle cx={MEDALLION_MID} cy={MEDALLION_MID} r={MEDALLION_RINGS.outer}
          fill="url(#medallion)" stroke={warningTint??medallionRim}
          strokeWidth={kerahatActive?3.4:kerahatApproaching?2.5:1.65}/>
        <Circle cx={MEDALLION_MID} cy={MEDALLION_MID} r={MEDALLION_RINGS.inner}
          fill="none" stroke={medallionRim} strokeOpacity=".38" strokeWidth={MEDALLION_RINGS.innerStroke}/>
        {Array.from({length:36},(_,i)=>{
          const a=(i*10)*Math.PI/180;return <Circle key={i}
            cx={MEDALLION_MID+MEDALLION_RINGS.dots*Math.cos(a)}
            cy={MEDALLION_MID+MEDALLION_RINGS.dots*Math.sin(a)}
            r={MEDALLION_RINGS.dotRadius}
            fill={medallionGold} opacity={colors.isDark?.44:.42}/>;
        })}
      </Svg>}
      {/* Stationary centre (outside the rotating dial), laid out by
          centerMedallionLayout: the crown one breath under the gold dots, the title
          and countdown fixed on the centre line, then an ornament or the
          kerahet lines, then the location. Every size scales with the dial;
          texts do not font-scale, so all of it stays inside the ring. */}
      <LayoutAnimationConfig skipEntering>
        {crownLogo
          ?<Animated.View key="crown-logo" entering={FadeIn.duration(450)} exiting={FadeOut.duration(300)}
            style={[styles.crown,{left:layout.logo.left,top:layout.logo.top}]}>
            <Image source={HOME_LOGO} resizeMode="contain" accessibilityIgnoresInvertColors
              style={{width:layout.logo.width,height:layout.logo.height}}/>
          </Animated.View>
          :<Animated.View key="crown-minaret" entering={FadeIn.duration(450)} exiting={FadeOut.duration(300)}
            style={[styles.crown,{left:layout.minaret.left,top:layout.minaret.top}]}>
            <OttomanMinaret width={layout.minaret.width} height={layout.minaret.height}
              dark={colors.isDark} cutout={colors.isDark?'#08253C':'#FEF7EA'} own={ownMinaret}/>
          </Animated.View>}
      </LayoutAnimationConfig>
      <View style={[styles.row,{left:layout.stack.left,width:layout.stack.width,
        top:layout.title.top,height:layout.title.height}]}>
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit
          style={[styles.prayerName,{
            // Owner (29.11.2026): "… kalan" in the countdown's blue, or
            // the countdown's colour and font of one's own (06.12.2026).
            color:preview||isManualSelection?colors.text:countdownInk,
            ...(preview||isManualSelection?null:countdownFace),
            fontSize:18*unit,lineHeight:CENTER_ROWS.title*unit}]}>
          {preview?'Takvim Bekleniyor'
            :isManualSelection?(selected?.label??'Vakit')
              :PRAYER_COUNTDOWN_LABELS[nextKey]}
        </Text>
      </View>
      <View style={[styles.row,{left:layout.stack.left,width:layout.stack.width,
        top:layout.countdown.top,height:layout.countdown.height}]}>
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit
          style={[styles.countdown,{color:countdownInk,...countdownFace,
            fontSize:32*unit,lineHeight:CENTER_ROWS.countdown*unit}]}>
          {preview?'--:--':isManualSelection?selected?.time??'--:--':countdown}
        </Text>
      </View>
      {layout.ornament?<View style={[styles.row,{left:layout.stack.left,width:layout.stack.width,
        top:layout.ornament.top,height:layout.ornament.height}]}>
        <CenterOrnament unit={unit} color={medallionGold}/>
      </View>:null}
      {kerahet&&layout.kerahet?<View accessible
        accessibilityLabel={kerahet.clock?kerahet.label+' '+kerahet.clock:kerahet.label}
        style={[styles.row,{left:(layout.box.width-layout.kerahet.maxWidth)/2,width:layout.kerahet.maxWidth,
          top:layout.kerahet.top,height:layout.kerahet.rows.reduce((a,b)=>a+b,0),justifyContent:'flex-start'}]}>
        {/* Elips: the label and its clock side by side on one line. */}
        {layout.kerahet.inline?<Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.8}
          style={[styles.kerahet,{color:kerahetInk,...kerahetFace,fontSize:12.5*unit,
            lineHeight:CENTER_ROWS.kerahetLine*unit}]}>
          {kerahet.label}{kerahet.clock?<Text style={styles.kerahetClock}>{'  '+kerahet.clock}</Text>:null}
        </Text>
        :kerahet.clock?<>
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.8}
            style={[styles.kerahet,{color:kerahetInk,...kerahetFace,fontSize:10.5*unit,
              lineHeight:CENTER_ROWS.kerahetLabel*unit}]}>{kerahet.label}</Text>
          <Text allowFontScaling={false} numberOfLines={1}
            style={[styles.kerahet,styles.kerahetClock,{color:kerahetInk,...kerahetFace,fontSize:13*unit,
              lineHeight:CENTER_ROWS.kerahetClock*unit}]}>{kerahet.clock}</Text>
        </>:<Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.8}
          style={[styles.kerahet,{color:kerahetInk,...kerahetFace,fontSize:12.5*unit,
            lineHeight:CENTER_ROWS.kerahetLine*unit}]}>{kerahet.label}</Text>}
      </View>:null}
      {/* As wide as the inner gold ring allows at the row's lowest edge.
          Owner (06.12.2026): the district alone, no location icon. */}
      <View style={[styles.row,{
        left:(layout.box.width-layout.location.maxWidth)/2,width:layout.location.maxWidth,
        top:layout.location.top,height:layout.location.height}]}>
        <Text allowFontScaling={false} numberOfLines={1}
          adjustsFontSizeToFit minimumFontScale={.6}
          style={[styles.caption,{color:locationInk,maxWidth:'100%',...locationFace,
            fontSize:12*unit,lineHeight:CENTER_ROWS.location*unit}]}>
          {preview?'Konum takvimi bekleniyor':locationName??'İlçe seçilmedi'}
        </Text>
      </View>
    </View>
    {/* Owner (29.11.2026): the inner kerahet marks moved from the band, where
        the Akşam badge covered them, to just inside the inner gold rim. They
        turn with the dial on their own layer above the medallion. */}
    {!oval&&kerahatArcs.length>0?<Animated.View pointerEvents="none"
      style={[StyleSheet.absoluteFill,innerMarksStyle]}>
      <Svg width={size} height={size} viewBox="0 0 360 360">
        {kerahatArcs.map(window=><G key={'inner-'+window.kind+'-'+window.sectorKey}>
          <Path d={arc(window.from,window.to,INNER_KERAHET_RADIUS)} stroke={KERAHET_CONTOUR}
            strokeOpacity=".6" fill="none" strokeLinecap="round"
            strokeWidth={(window.state==='active'?5:window.state==='approaching'?4.2:3.2)+2}/>
          <Path d={arc(window.from,window.to,INNER_KERAHET_RADIUS)}
            stroke={window.state==='active'?ringInk.innerActive
              :window.state==='approaching'?ringInk.innerApproaching:ringInk.innerInactive}
            strokeOpacity={window.state==='inactive'?.9:1} fill="none" strokeLinecap="round"
            strokeWidth={window.state==='active'?5:window.state==='approaching'?4.2:3.2}/>
        </G>)}
      </Svg>
    </Animated.View>:null}
    </Animated.View>
    </LayoutAnimationConfig>
  </View>;
}

const styles=StyleSheet.create({
  sectorLabel:{position:'absolute',alignItems:'center',justifyContent:'center'},
  sectorStartClock:{position:'absolute',alignItems:'center',justifyContent:'center',
    borderWidth:.8},
  crown:{position:'absolute'},
  row:{position:'absolute',alignItems:'center',justifyContent:'center'},
  prayerName:{fontFamily:'serif',fontWeight:'800',textAlign:'center',
    includeFontPadding:false,textAlignVertical:'center'},
  countdown:{fontWeight:'800',fontFamily:'serif',fontVariant:['tabular-nums'],letterSpacing:-.8,
    textAlign:'center',includeFontPadding:false,textAlignVertical:'center'},
  kerahet:{fontFamily:'serif',fontWeight:'800',letterSpacing:.3,textAlign:'center',
    includeFontPadding:false,textAlignVertical:'center'},
  /** Fixed-width digits: the line keeps its width as the seconds tick. */
  kerahetClock:{fontVariant:['tabular-nums']},
  caption:{fontFamily:'serif',textAlign:'center',
    includeFontPadding:false,textAlignVertical:'center'},
});
