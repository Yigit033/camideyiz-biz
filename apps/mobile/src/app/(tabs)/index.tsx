import {memo,useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {
  Alert, Pressable, ScrollView, StyleSheet, Text,
  useWindowDimensions, View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Feather,MaterialCommunityIcons} from '@expo/vector-icons';
import Animated,{Easing,interpolateColor,useAnimatedProps,useAnimatedStyle,useReducedMotion,
  useSharedValue,withTiming} from 'react-native-reanimated';
import {formatCountdown,wallClockFormat,zonedClock,calculateTimeAwareness,calculateVerifiedPhase,minutesToNextEvent,PRAYER_KEYS,MIRROR_SOURCE,MIRROR_CACHE_MS,MIRROR_OFFLINE_CACHE_MS,calculateMirrorPhase,getKerahatView,PRAYER_CARD,prayerCardLayout,prayerDialHeight,type PrayerTime} from '@camideyiz/core';
import Svg,{Text as SvgText} from 'react-native-svg';
import {useAppTheme} from '@/theme/ThemeProvider';
import {PrayerWheel} from '@/features/prayer/PrayerWheel';
import {usePrayerInks,usePrayerPalette} from '@/features/prayer/prayerPaletteStore';
import {useDialMode} from '@/features/prayer/dialStyleStore';
import {Atmosphere} from '@/components/LuxuryArtwork';
import {HomeBrandHeader} from '@/features/prayer/HomeBrandHeader';
import {useKerahatSettings} from '@/features/prayer/KerahatSettingsProvider';
import {KerahatPanel} from '@/features/prayer/KerahatPanel';
import {DailyWisdomSection} from '@/features/wisdom/DailyWisdomSection';
import {WidgetPrecisionCard} from '@/features/widgets/WidgetPrecisionCard';
import {DualarPanel} from '@/features/devotion/DualarPanel';
import {HomeCalendarSection} from '@/features/calendar/HomeCalendarSection';
import {usePrayerSource} from '@/features/prayer/usePrayerSource';
import {useSharedPrayerSource} from '@/features/prayer/PrayerSourceProvider';
import {LocationPicker} from '@/features/prayer/LocationPicker';
import {markStartup,startStartupPerformanceMonitor} from '@/features/performance/startupMetrics';

const CHIP_BORDER=1.2;
/** The card's two lines take their ink from the card's fill animation. */
const AnimatedSvgText=Animated.createAnimatedComponent(SvgText);
const ICONS={
  imsak:'moon-waning-crescent',
  gunes:'weather-sunset-up',
  ogle:'white-balance-sunny',
  ikindi:'timer-sand',
  aksam:'weather-sunset-down',
  yatsi:'weather-night',
} as const;

/** Identical space on both sides of the Hijri | Gregorian rule. */
const DATE_RULE_GAP=9;
// The date row re-renders with every one-second tick. Building Intl formatters
// is expensive on Hermes, so each is built once and only format() runs per tick.
let hijriFormat:Intl.DateTimeFormat|null|undefined;
function formatHijri(now:Date){
  if(hijriFormat===undefined){
    try {
      hijriFormat=new Intl.DateTimeFormat('tr-TR-u-ca-islamic',{
        day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Istanbul',
      });
    } catch {hijriFormat=null;}
  }
  try {return hijriFormat?.format(now)??null;} catch {return null;}
}
const gregorianFormats=new Map<string,Intl.DateTimeFormat>();
function formatGregorian(now:Date,timezone:string){
  // A place abroad: its own published offset (Notlar-3 §1).
  const wall=wallClockFormat(now,timezone);
  let format=gregorianFormats.get(wall.timeZone);
  if(!format){
    format=new Intl.DateTimeFormat('tr-TR',{
      weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:wall.timeZone,
    });
    gregorianFormats.set(wall.timeZone,format);
  }
  return format.format(wall.date);
}
/** The day's two dates in their row above the dial (owner, 05.12.2026:
 * the arc inside the medallion is the dial widgets' alone). */
function DateDivider({now,timezone,hijriDate}:{
  now:Date;timezone:string;hijriDate:string|null;
}){
  const {colors}=useAppTheme();
  const date=formatGregorian(now,timezone);
  const hijri=hijriDate??formatHijri(now);
  // Owner (29.11.2026): both dates in the widgets' gold, bold.
  const dateInk=colors.isDark?'#F4D392':'#91652D';
  // Equal flexible halves keep the vertical rule at the actual screen centre.
  // Each date hugs the rule (Hijri right-aligned, Gregorian left-aligned), so
  // both text-to-rule gaps are exactly the rule's equal side margins.
  return <View style={styles.dateSection}
    accessible accessibilityLabel={hijri?hijri+'; '+date:date}>
    {hijri?<Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.67}
      style={[styles.dateText,styles.dateHijri,{color:dateInk}]}>{hijri}</Text>:null}
    {hijri?<View pointerEvents="none"
      style={[styles.dateRule,{backgroundColor:colors.gold}]}/>:null}
    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.67}
      style={[styles.dateText,hijri?styles.dateGregorian:null,{color:dateInk}]}>{date}</Text>
  </View>;
}
/** A card is coloured only for the current published prayer period.
 * Temporary manual wheel exploration gets a subtle outline, not a false
 * active-vakit fill. Contrast stays readable throughout the 300ms transition.
 */
const Pill=memo(function Pill({title,current,focused,icon,clock,accent,fillInk,width,onSelect,index,dark}:{
  title:string;current:boolean;focused:boolean;
  icon:typeof ICONS[keyof typeof ICONS];clock:string;accent:string;
  /** The text on the filled card: Otomatik or the person's Kart yazısı. */
  fillInk:string;
  width:number;onSelect:(index:number)=>void;index:number;dark:boolean;
}){
  const {colors}=useAppTheme();
  const reducedMotion=useReducedMotion();
  const animatedActive=useSharedValue(current?1:0);
  const idleBg=dark?'#0D263C':'#FCFDFC';
  const idleBorder=dark?'#395975':'#DAD7CE';
  const finalInk=fillInk;
  const inkPalette=useMemo(()=>cardInkTransition(idleBg,accent),[idleBg,accent]);

  useEffect(()=>{
    animatedActive.value=reducedMotion?(current?1:0):withTiming(current?1:0,{
      duration:300,easing:Easing.inOut(Easing.cubic),
    });
  },[current,reducedMotion,animatedActive]);
  const surface=useAnimatedStyle(()=>({
    backgroundColor:interpolateColor(animatedActive.value,[0,1],[idleBg,accent]),
    borderColor:interpolateColor(animatedActive.value,[0,1],
      [focused?colors.gold:idleBorder,accent]),
  }),[idleBg,idleBorder,focused,colors.gold,accent]);
  const ink=useAnimatedProps(()=>({
    fill:animatedActive.value>=.999?finalInk:
      animatedActive.value<inkPalette.switchAt?
        inkPalette.startInk:inkPalette.endInk,
  }),[inkPalette,finalInk]);
  // Owner (04.12.2026): icon, name and clock with four equal spaces, the
  // name and clock a size larger, each line on its baseline (core
  // prayerCardLayout).
  const card=prayerCardLayout(width,title,clock);
  // Measured from the card's outer edge; drawn inside its border.
  const inner=width-2*CHIP_BORDER;

  return <Pressable accessibilityRole="button" onPress={()=>onSelect(index)}
    accessibilityState={{selected:focused}}
    accessibilityLabel={title+(clock?' '+clock:'')+(current?' · Şu anki vakit':'')}
    style={{width,borderRadius:15,
      shadowColor:current?accent:'#776D5E',
      shadowOpacity:current?.22:.045,shadowRadius:current?10:3,
      shadowOffset:{width:0,height:2},elevation:current?3:1}}>
    <Animated.View pointerEvents="none" style={[styles.prayerChip,surface]}>
      <View style={[styles.chipIcon,{top:card.iconTop-CHIP_BORDER}]}>
        <MaterialCommunityIcons name={icon} size={PRAYER_CARD.icon}
          color={current?finalInk:(dark?'#E4BF7D':'#B78D3D')}/>
      </View>
      <Svg width={inner} height={PRAYER_CARD.height-2*CHIP_BORDER} style={StyleSheet.absoluteFill}>
        <AnimatedSvgText animatedProps={ink} x={inner/2} y={card.nameBaseline-CHIP_BORDER} textAnchor="middle"
          fontFamily="serif" fontWeight="700" fontSize={card.nameFont}>{title}</AnimatedSvgText>
        <AnimatedSvgText animatedProps={ink} x={inner/2} y={card.timeBaseline-CHIP_BORDER} textAnchor="middle"
          fontFamily="serif" fontWeight="700" fontSize={card.timeFont}>{clock}</AnimatedSvgText>
      </Svg>
    </Animated.View>
  </Pressable>;
});

/** At the background's luminance midpoint, switch between white and black
 * rather than fading through low-contrast grey during the colour animation.
 */
function cardInkTransition(from:string,to:string){
  const luminance=(hex:string)=>{
    const values=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
      .map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));
    return values[0]*.2126+values[1]*.7152+values[2]*.0722;
  };
  const cutoff=Math.sqrt(.05*1.05)-.05;
  const fromLight=luminance(from)>=cutoff;
  const toLight=luminance(to)>=cutoff;
  let switchAt=1;
  if(fromLight!==toLight){
    // Binary search needs 12 luminance calculations instead of up to 1000
    // for EACH badge during cold start. Identical visual cutoff (<0.03%).
    let lo=0,hi=1;
    for(let i=0;i<12;i++){
      const p=(lo+hi)/2;
      const middle='#'+[1,3,5].map(k=>Math.round(
        parseInt(from.slice(k,k+2),16)*(1-p)+
        parseInt(to.slice(k,k+2),16)*p).toString(16).padStart(2,'0')).join('');
      if((luminance(middle)>=cutoff)!==fromLight)hi=p;
      else lo=p;
    }
    switchAt=hi;
  }
  return {switchAt,startInk:fromLight?'#000000':'#FFFFFF',
    endInk:toLight?'#000000':'#FFFFFF'};
}
/**
 * Owner (03.12.2026): the six prayer cards are always whole on the first
 * screen, on every phone. The dial is as wide as the phone allows (up to
 * DIAL_MAX) but never taller than the room the visible screen leaves after
 * everything else above the fold: the header, the dates, the cards and
 * their tick bar. That room is measured, not assumed, so font and display
 * size, notches and navigation bars are all accounted for. Below DIAL_MIN
 * the dial's ring labels would get too small; only then may the page
 * scroll. Elips (owner, 07.12.2026) is two thirds as tall as it is wide:
 * the room is shared by its height, and the cards come up under it.
 */
const DIAL_MAX=366;
const DIAL_MIN=260;
/** Air between the tick bar and the bottom of the screen. */
const FOLD_BREATH=6;
/** The last measured fold chrome, so a remounted home (another district)
 * draws its first frame at the fitted size. */
let lastFoldChrome=0;

function ConfiguredHome({official,now}: {official:ReturnType<typeof usePrayerSource>;now:Date}){
  const SCHEDULE=official.days!.today;
  const {settings:kerahatSettings}=useKerahatSettings();
  const {colors}=useAppTheme();
  const {width,height}=useWindowDimensions();
  const dark=colors.isDark;
  const prayerPalette=usePrayerPalette();
  const prayerInks=usePrayerInks();
  const dialMode=useDialMode().mode;
  // The visible screen and everything above the fold but the dial.
  const [viewport,setViewport]=useState(0);
  const [foldChrome,setFoldChrome]=useState(lastFoldChrome);
  const widthDial=Math.min(width-10,DIAL_MAX);
  const wheelSize=viewport>0&&foldChrome>0
    ?Math.max(DIAL_MIN,Math.min(widthDial,Math.floor((viewport-foldChrome-FOLD_BREATH)/prayerDialHeight(1,dialMode))))
    :widthDial;
  const wheelHeight=prayerDialHeight(wheelSize,dialMode);
  const chipWidth=Math.max(49,(width-26-10)/6);
  const [pickerOpen,setPickerOpen]=useState(false);
  const [manualIndex,setManualIndex]=useState<number|null>(null);
  const [focusRequest,setFocusRequest]=useState(0);
  // A tapped prayer card turns the dial to it for a moment, then the dial
  // gently self-centres on the live prayer again. Each tap restarts the wait.
  const liveReturnTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const cancelLiveReturn=useCallback(()=>{
    if(liveReturnTimer.current!==null){
      clearTimeout(liveReturnTimer.current);
      liveReturnTimer.current=null;
    }
  },[]);
  const scheduleLiveReturn=useCallback(()=>{
    cancelLiveReturn();
    liveReturnTimer.current=setTimeout(()=>{
      liveReturnTimer.current=null;
      setManualIndex(null);
      setFocusRequest(value=>value+1);
    },1800);
  },[cancelLiveReturn]);
  useEffect(()=>()=>cancelLiveReturn(),[cancelLiveReturn]);
  const focusIndex=useCallback((index:number)=>{
    cancelLiveReturn();
    setManualIndex(index);
    setFocusRequest(value=>value+1);
    scheduleLiveReturn();
  },[cancelLiveReturn,scheduleLiveReturn]);
  useEffect(()=>{
    cancelLiveReturn();
    setManualIndex(null);
  },[official.place?.id,cancelLiveReturn]);
  const zoned=useMemo(()=>zonedClock(now,SCHEDULE.timezone),[now,SCHEDULE.timezone]);
  const previewSeconds=zoned.secondsOfDay;
  const awareness=useMemo(
    ()=>calculateTimeAwareness(SCHEDULE,previewSeconds,zoned.dateISO,true),
    [previewSeconds,zoned.dateISO],
  );
  // Live estimates use the selected city's actual published prayer clock values.
  // Settings modify only the approximation bands, never the prayer clock.
  const kerahat=useMemo(()=>getKerahatView(SCHEDULE,zoned.dateISO,previewSeconds,kerahatSettings),
    [SCHEDULE,zoned.dateISO,previewSeconds,kerahatSettings]);
  const restriction=kerahat.active;
  const indicativeWindows=kerahat.windows;
  const approachingKerahat=!restriction&&kerahat.next&&
    kerahat.next.startSeconds-previewSeconds<=20*60
      ?kerahat.next:null;
  const kerahatMinutes=approachingKerahat
    ?Math.ceil((approachingKerahat.startSeconds-previewSeconds)/60):0;
  const phase=official.days
    ? official.days.source===MIRROR_SOURCE
      ? calculateMirrorPhase(official.days.previous,official.days.today,official.days.next,previewSeconds)
      : calculateVerifiedPhase(official.days.previous,official.days.today,official.days.next,previewSeconds)
    : awareness.phase;
  // Live prayer selection continues following the active period even though
  // the decorative fixed top pin is gone. Centre countdown shows the next prayer.
  const currentIndex=Math.max(0,SCHEDULE.times.findIndex(item=>item.key===phase.current.key));
  const remainingText=minutesToNextEvent(phase.secondsRemaining);
  const nafileOnly=phase.current.key==='imsak' && !restriction;
  const accented=restriction
    ? (dark?'#F49A94':'#B84448')
    : approachingKerahat ? (dark?'#EBC487':'#A47539')
    : nafileOnly ? (dark?'#E9C484':'#A17B3C')
    : phase.urgency==='imminent'?'#F3AF58'
    : phase.urgency==='approaching'?'#EAC178'
    : colors.emerald;
  const stateTitle=restriction
    ? 'KERAHET VAKTİ'
    : approachingKerahat?'KERAHET VAKTİ YAKLAŞIYOR'
    : nafileOnly ? 'NAFİLE NAMAZ BİLGİSİ'
    : phase.urgency==='imminent' ? phase.next.label.toLocaleUpperCase('tr-TR')+' VAKTİ ÇOK YAKIN'
    : phase.urgency==='approaching' ? phase.next.label.toLocaleUpperCase('tr-TR')+' VAKTİ YAKLAŞIYOR'
    : 'VAKİT AKIŞI';
  const stateDescription=restriction
    ? restriction.description
    : approachingKerahat
      ? kerahatMinutes+' dakika sonra kerahet vakti başlıyor.'
    : nafileOnly
    ? 'İmsak ile güneş arasında sabah namazının sünneti dışındaki nafile namazlarla ilgili kısıtlamalar vardır.'
    : phase.urgency!=='normal'
    ? phase.next.label+' vaktine '+remainingText+'. '
    : phase.next.label+' vaktine '+remainingText+'.';
  const selectedIndex=manualIndex??currentIndex;
  const selectedPrayer=SCHEDULE.times[selectedIndex];
  const compact=height<730;
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>markStartup('configured-home-frame'));
    return ()=>cancelAnimationFrame(frame);
  },[]);

  return <SafeAreaView edges={['top']} style={{flex:1,backgroundColor:colors.canvas}}>
    <Atmosphere dark={dark}/>
    <ScrollView showsVerticalScrollIndicator={false} overScrollMode="never"
      onLayout={event=>{
        const next=Math.round(event.nativeEvent.layout.height);
        if(next!==viewport)setViewport(next);
      }}
      contentContainerStyle={[styles.content,{paddingTop:compact?7:11}]}>
      <HomeBrandHeader place={official.place} now={now}
        timezone={SCHEDULE.timezone} compact={compact} onOpenLocation={()=>setPickerOpen(true)}
        locationMode={official.locationMode}
        autoLocationStatus={official.autoLocationStatus}
        onEnableAutoLocation={official.enableAutoLocation}/>
      <DateDivider now={now} timezone={SCHEDULE.timezone} hijriDate={official.days?.today.hijriDate??null}/>
      <View style={styles.wheelStage}>
        {/* Halka · Daire's soft disc; Çember (round or oval) draws its own,
            on the rim's oval (RingDial), Halka · Elips's band covers it. */}
        {dialMode==='full'?<View style={[styles.halo,
          {backgroundColor:dark?'rgba(32,182,235,.08)':'rgba(203,168,100,.12)'}]}/>:null}
        <PrayerWheel
          kerahatCountdownSettings={kerahatSettings.countdown}
          kerahatRing={kerahatSettings.ring}
          times={SCHEDULE.times} selectedIndex={selectedIndex}
          focusRequest={focusRequest}
          nowSeconds={previewSeconds} colors={colors}
          size={wheelSize} countdown={formatCountdown(phase.secondsRemaining)}
          isManualSelection={manualIndex!==null}
          previousYatsiTime={official.days?.previous?.times.find(item=>item.key==='yatsi')?.time}
          nextImsakTime={official.days?.next?.times.find(item=>item.key==='imsak')?.time}
          urgency={phase.urgency}
          nextKey={phase.next.key}
          restriction={restriction}
          indicativeWindows={indicativeWindows}
          locationName={official.place?.name
            ?(official.place.name===official.place.stateName
              ?official.place.name
              :official.place.name+' · '+official.place.stateName)
            :SCHEDULE.locationName}
        />
      </View>

      <View style={[styles.chipsContainer,{
        borderColor:dark?'#5C6353':'#ECE2D1',
        backgroundColor:dark?'rgba(12,36,54,.73)':'rgba(255,255,255,.76)',
      }]}>
        <View style={styles.chipsRow}>
          {SCHEDULE.times.map((item,index)=>
            <Pill key={item.key} title={item.label} clock={item.time}
              icon={ICONS[item.key]} current={currentIndex===index}
              focused={selectedIndex===index}
              accent={prayerPalette[item.key]} fillInk={prayerInks[item.key].icon} width={chipWidth}
              dark={dark} index={index} onSelect={focusIndex}/>)}
        </View>
      </View>

      <View style={styles.tickBar} pointerEvents="none"
        onLayout={event=>{
          // The tick bar's bottom, less the dial drawn in this layout, is the
          // fold's chrome; it does not depend on the dial, so this settles
          // after one pass.
          const {y,height:barHeight}=event.nativeEvent.layout;
          const next=Math.ceil(y+barHeight-wheelHeight);
          if(Math.abs(next-foldChrome)>=1){lastFoldChrome=next;setFoldChrome(next);}
        }}>
        {SCHEDULE.times.map((item,index)=><View key={item.key} style={{flex:1,alignItems:'center'}}>
          <View style={{
            height:index===selectedIndex?9:5,width:index===selectedIndex?9:5,
            borderRadius:6,borderWidth:index===selectedIndex?2:0,
            borderColor:colors.gold,
            backgroundColor:index===selectedIndex?(dark?'#F0D596':'#FFF9E8'):colors.emerald,
            opacity:index===selectedIndex?1:.53,
          }}/>
        </View>)}
        <View style={[styles.tickTrack,{backgroundColor:colors.gold,opacity:.32}]}/>
      </View>

      {/* Owner (08.12.2026, a widget's "Kalan −13:44"): only while a widget
          is pinned without exact-alarm access; one tap grants it. */}
      <WidgetPrecisionCard/>

      {/* Owner (04.12.2026): Günün Seçkisi (verse and hadith, then zikir and
          Ezanı Dinle) first; (Notlar-2 §7) the Dualar menu right under it,
          above the kerahet times; then the rest. */}
      <DailyWisdomSection dateISO={zoned.dateISO} dark={dark}/>
      <DualarPanel/>
      <KerahatPanel view={kerahat}
        locationName={SCHEDULE.locationName} secondsOfDay={previewSeconds}/>
      <Pressable accessibilityRole="button"
        accessibilityLabel="Güncel zaman durumu ve kerahet açıklamasını oku"
        onPress={()=>Alert.alert(
          restriction?'Kerahet vakti':phase.next.label+' vaktine kalan',
          restriction
            ? restriction.description
            : phase.next.label+' vaktine '+remainingText+' var.',
        )}
        style={[styles.kerahetNote,{
          borderColor:restriction ? (dark?'#B96364':'#D59A98') : colors.border,
          backgroundColor:restriction
            ? (dark?'rgba(165,56,61,.22)':'#FCF0ED')
            : (dark?'rgba(16,43,64,.86)':'rgba(255,255,255,.67)'),
          borderWidth:1,borderRadius:14,padding:10,
        }]}>
        <View style={{height:31,width:31,borderRadius:11,alignItems:'center',justifyContent:'center',
          backgroundColor:restriction?(dark?'#5B3032':'#F4D6D0'):(dark?'#234C69':'#D9E9E1')}}>
          <Feather name={restriction?'alert-triangle':nafileOnly?'book-open':phase.urgency==='normal'?'clock':'sun'}
            size={15} color={accented}/>
        </View>
        <View style={{flex:1,gap:3}}>
          <Text style={{fontSize:10,letterSpacing:.85,fontWeight:'800',color:accented}}>{stateTitle}</Text>
          <Text style={{fontSize:11,color:colors.text,lineHeight:16}}>{stateDescription}</Text>
        </View>
        <Feather name="chevron-right" size={14} color={colors.muted}/>
      </Pressable>
      {phase.current.key==='ikindi' && !restriction
        ?<Text style={{fontSize:10,color:colors.muted,paddingHorizontal:10}}>
          İkindi farzı kılındıktan sonra nafile namazlar konusunda ayrıca kısıtlamalar vardır.
        </Text>
        :null}
      <HomeCalendarSection dateISO={zoned.dateISO}
        today={SCHEDULE} placeName={official.place?.name??null}/>
      <View style={{height:7,marginBottom:4}}/>
    </ScrollView>
    <LocationPicker visible={pickerOpen} onClose={()=>setPickerOpen(false)}
      onSelect={async p=>{
        await official.selectPlace(p);
        setPickerOpen(false);
      }}/>
  </SafeAreaView>;
}

// The full home screen stays visible even while a live provider is loading.
// No made-up hours, countdowns, or kerahet alerts can appear in this mode.
const NO_DATA_TIMES:readonly PrayerTime[]=PRAYER_KEYS.map((key,i)=>({
  key,label:['İmsak','Güneş','Öğle','İkindi','Akşam','Yatsı'][i],time:'00:00',
}));
function CalendarLoadingHome({official,now}:{
  official:ReturnType<typeof usePrayerSource>;now:Date;
}){
  const {colors}=useAppTheme();
  const {width}=useWindowDimensions();
  const dark=colors.isDark;
  const prayerPalette=usePrayerPalette();
  const prayerInks=usePrayerInks();
  const [pickerOpen,setPickerOpen]=useState(false);
  const [selectedIndex,setSelectedIndex]=useState(0);
  const [focusRequest,setFocusRequest]=useState(0);
  const selectPlaceholder=useCallback((index:number)=>{
    setSelectedIndex(index);
    setFocusRequest(x=>x+1);
  },[]);
  const label=official.status==='loading'?'Takvim yükleniyor'
    :official.status==='choose-location'?'Takvim konumunu seç'
    :'Takvim kaynağına erişilemedi';
  const info=official.status==='loading'
    ?'İnternet üzerinden ilçe takvimi kontrol ediliyor.'
    :official.status==='choose-location'
      ?'İl ve ilçeni seçerek vakitleri görüntüleyebilirsin.'
      :'Vakitler alınamadı. İnternet bağlantını kontrol edip tekrar dene.';
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>markStartup('loading-home-frame'));
    return ()=>cancelAnimationFrame(frame);
  },[]);
  return <SafeAreaView edges={['top']} style={{flex:1,backgroundColor:colors.canvas}}>
    <Atmosphere dark={dark}/>
    <ScrollView showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.content,{paddingTop:12,paddingBottom:30}]}>
      <HomeBrandHeader place={official.place} now={now}
        onOpenLocation={()=>setPickerOpen(true)}
        locationMode={official.locationMode}
        autoLocationStatus={official.autoLocationStatus}
        onEnableAutoLocation={official.enableAutoLocation}/>
      <DateDivider now={now} timezone="Europe/Istanbul" hijriDate={null}/>
      <View style={{flexDirection:'row',alignItems:'center',
        alignSelf:'center',gap:8,minHeight:35,
        paddingHorizontal:10,paddingVertical:6,borderRadius:13,
        backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border}}>
        <Feather name={official.status==='unavailable'?'alert-circle':'clock'}
          size={14} color={colors.gold}/>
        <Text style={{fontSize:11,color:colors.text,flexShrink:1}}>
          {official.status==='unavailable'
            ?official.failureReason==='calendar_missing_dates'
              ?'Seçilen ilçenin güncel vakitleri kaynaklarda bulunamadı'
              :official.failureReason==='calendar_invalid_response'
                ?'Gelen takvim doğrulanamadı'
                :official.failureReason==='calendar_rate_limited'
                  ?'Takvim kaynakları yoğun, yeniden dene'
                  :'Takvim bağlantısına erişilemedi'
            :official.status==='choose-location'
              ?'İl ve ilçeni seç':'Seçilen ilçenin takvimi yükleniyor'}
        </Text>
        {official.status==='unavailable'?<Pressable
          accessibilityRole="button" accessibilityLabel="Takvimi yeniden dene"
          onPress={official.retry} hitSlop={9}
          style={{padding:5}}>
          <Feather name="refresh-cw" size={17} color={colors.emerald}/>
        </Pressable>:null}
      </View>
      <View style={styles.wheelStage}>
        <View style={[styles.halo,{backgroundColor:dark?'rgba(32,182,235,.08)':'rgba(203,168,100,.12)'}]}/>
        <PrayerWheel preview times={NO_DATA_TIMES}
          selectedIndex={selectedIndex} focusRequest={focusRequest}
          nowSeconds={0} colors={colors}
          size={Math.min(width-10,366)} countdown=""
          isManualSelection={false}
          urgency="normal" nextKey="imsak"
          restriction={null} indicativeWindows={[]}
          locationName={official.place?.name??'Konum seçilmedi'}/>
      </View>
      <View style={[styles.chipsContainer,{
        borderColor:colors.border,backgroundColor:colors.surface,
      }]}>
        <View style={styles.chipsRow}>
          {NO_DATA_TIMES.map((item,index)=><Pill key={item.key}
            title={item.label} clock="" icon={ICONS[item.key]}
            current={false} focused={selectedIndex===index}
            accent={prayerPalette[item.key]} fillInk={prayerInks[item.key].icon}
            width={Math.max(49,(width-36)/6)}
            dark={dark} index={index} onSelect={selectPlaceholder}/>)}
        </View>
      </View>
      <DailyWisdomSection dateISO={zonedClock(now,'Europe/Istanbul').dateISO} dark={dark}/>
      <DualarPanel/>
      <View style={[styles.kerahetNote,{
        backgroundColor:colors.surface,borderColor:colors.border,
        borderWidth:1,borderRadius:16,paddingVertical:14,paddingHorizontal:13,
        flexDirection:'row',alignItems:'center',gap:10,
      }]}>
        <Feather name={official.status==='loading'?'clock':'wifi-off'}
          size={19} color={colors.gold}/>
        <View style={{flex:1,gap:4}}>
          <Text style={{fontSize:13,fontWeight:'800',color:colors.text}}>{label}</Text>
          <Text style={{fontSize:11,lineHeight:17,color:colors.muted}}>{info}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Takvimi yeniden kontrol et"
          onPress={official.retry} hitSlop={12}>
          <Feather name="refresh-cw" size={19} color={colors.emerald}/>
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" onPress={()=>setPickerOpen(true)}
        style={{alignSelf:'center',padding:12,flexDirection:'row',gap:8,alignItems:'center'}}>
        <Feather name="map-pin" size={16} color={colors.gold}/>
        <Text style={{fontSize:13,color:colors.text,fontWeight:'700'}}>Başka il veya ilçe seç</Text>
      </Pressable>
      <HomeCalendarSection dateISO={zonedClock(now,'Europe/Istanbul').dateISO}
        today={null} placeName={official.place?.name??null}/>
    </ScrollView>
    <LocationPicker visible={pickerOpen} onClose={()=>setPickerOpen(false)}
      onSelect={async place=>{
        await official.selectPlace(place);
        setPickerOpen(false);
      }}/>
  </SafeAreaView>;
}
export default function HomeScreen(){
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>startStartupPerformanceMonitor(),[]);
  useEffect(()=>{
    // A JS frame callback is a reproducible release-QA milestone; unlike a
    // native frame capture it does not claim pixels were drawn by the launcher.
    const frame=requestAnimationFrame(()=>markStartup('home-first-frame'));
    return ()=>cancelAnimationFrame(frame);
  },[]);
  useEffect(()=>{
    const timer=setInterval(()=>setNow(new Date()),1000);
    return ()=>clearInterval(timer);
  },[]);
  const official=useSharedPrayerSource();
  const usable=official.days&&(
    official.days.source!==MIRROR_SOURCE||
    now.getTime()-Date.parse(official.days.today.fetchedAt)<=
      (official.status==='mirror-cached'
        ?MIRROR_OFFLINE_CACHE_MS:MIRROR_CACHE_MS)
  );
  return usable
    ?<ConfiguredHome key={official.place?.id??0} official={official} now={now}/>
    :<CalendarLoadingHome official={official} now={now}/>;
}
const styles=StyleSheet.create({
  content:{paddingHorizontal:11,paddingBottom:14,gap:8},
  dateSection:{alignItems:'center',justifyContent:'center',alignSelf:'stretch',flexDirection:'row',paddingHorizontal:4,marginTop:1,minHeight:24},
  dateLine:{width:27,height:1,opacity:.65},
  dateText:{fontFamily:'serif',fontSize:12.6,fontWeight:'700',flex:1,minWidth:0,lineHeight:21,textAlign:'center'},
  dateHijri:{textAlign:'right'},
  dateGregorian:{textAlign:'left'},
  dateRule:{width:1,height:18,marginHorizontal:DATE_RULE_GAP,opacity:.85},
  // With the content gap this leaves 12pt between the dial and the prayer cards.
  wheelStage:{alignItems:'center',justifyContent:'center',position:'relative',marginTop:-2,marginBottom:4},
  halo:{position:'absolute',height:235,width:235,borderRadius:118},
  chipsContainer:{borderWidth:1.2,borderRadius:20,padding:3,shadowColor:'#746B5C',
    shadowOpacity:.1,shadowRadius:8,shadowOffset:{height:3,width:0},elevation:2},
  chipsRow:{flexDirection:'row',justifyContent:'space-between',gap:1},
  prayerChip:{borderRadius:15,height:PRAYER_CARD.height,borderWidth:CHIP_BORDER,overflow:'hidden'},
  chipIcon:{position:'absolute',left:0,right:0,alignItems:'center'},
  tickBar:{marginHorizontal:27,marginTop:0,marginBottom:2,height:10,flexDirection:'row',alignItems:'center'},
  tickTrack:{position:'absolute',left:'8%',right:'8%',top:4,height:1,zIndex:-1},
  dailyRow:{flexDirection:'row',gap:8,height:136,marginHorizontal:2,marginTop:6},
  dailyAyet:{flex:1.28,borderRadius:20,borderWidth:1,overflow:'hidden',padding:12,justifyContent:'space-between',
    shadowColor:'#0A2236',shadowOpacity:.18,shadowRadius:9,elevation:3},
  dailyHadis:{flex:1,borderRadius:20,borderWidth:1,overflow:'hidden',padding:12,justifyContent:'space-between',
    shadowColor:'#5E4932',shadowOpacity:.08,shadowRadius:5,elevation:2},
  dailyHeading:{fontFamily:'serif',fontSize:15,fontWeight:'700'},
  dailyBody:{fontFamily:'serif',fontSize:11.4,lineHeight:16,fontStyle:'italic',marginTop:5},
  dailyCredit:{fontFamily:'serif',fontSize:10.7},
  kerahetNote:{flexDirection:'row',alignItems:'center',gap:7,borderTopWidth:1,paddingVertical:8,marginHorizontal:4,marginTop:1},
});
