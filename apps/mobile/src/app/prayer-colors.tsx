import {useEffect,useMemo,useRef,useState,type ComponentProps} from 'react';
import {Alert,PanResponder,Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Feather,MaterialCommunityIcons} from '@expo/vector-icons';
import {router} from 'expo-router';
import * as Haptics from 'expo-haptics';
import Svg,{Defs,LinearGradient,Path,Rect,Stop,Text as SvgText} from 'react-native-svg';
import {
  DEFAULT_PRAYER_PALETTE,DIAL_FONTS,dialLook,DIAL_MODE_BADGE_PARTS,DIAL_STYLE_SWATCHES,DIAL_TEXT_PRESETS,PLAIN_DIAL_CARD,
  PRAYER_COLOR_SWATCHES,PRAYER_KEYS,
  PRAYER_PALETTE_PRESETS,effectivePrayerInk,formatCountdown,getKerahatView,isDefaultDialStyle,isHexColor,
  prayerBadgeInk,prayerColorFromHueTone,prayerColorHueTone,prayerDialBadge,prayerDialBadgeHalo,prayerInkOptions,
  clockSecondsToVisualAngle,makeVisualDialSectors,resolveDialBadge,
  timeToMinutes,zonedClock,
  type DialBadgePart,type DialCenterPart,type DialMode,type KerahatCountdown,type PrayerInkMode,type PrayerKey,
  type PrayerPalette,type PrayerTime,type ResolvedDialBadge,
} from '@camideyiz/core';
import {DIAL_FONT_FACES,PrayerWheel,PRAYER_ICONS} from '@/features/prayer/PrayerWheel';
import {useSharedPrayerSource} from '@/features/prayer/PrayerSourceProvider';
import {usePrayerColorChoice} from '@/features/prayer/prayerPaletteStore';
import {useDialStyleChoice} from '@/features/prayer/dialStyleStore';
import {DialShapePicker} from '@/features/prayer/DialShapePicker';
import {useKerahatSettings} from '@/features/prayer/KerahatSettingsProvider';
import {useAppTheme} from '@/theme/ThemeProvider';

/**
 * Vakit Renkleri (owner, 04.12.2026: "kullanıcı hangi vaktin barını hangi
 * renk yapmak isterse yapsın"; 06.12.2026: "herkes kendine göre bir görsel
 * oluşturmuş olur"): the real home dial as the preview. For each prayer,
 * its band and its name/clock card piece by piece (card, text, the text's
 * outline, border, icon); for the centre, the countdown and the kerahet
 * lines (colour and font), the minaret, the gold ring round it and the
 * kerahet ring. Every piece is Otomatik until a colour is picked from the
 * palette or made on the two sliders; every change is live on the dial.
 *
 * Görünüm (Halka, Çember) and Şekil (Daire, Elips) (owner, 06.12.2026:
 * "sade halinde de ayarlar aynı şekilde yapılabilmeli"; 07.12.2026; Notlar-2,
 * 08.12.2026): the four dials in little over the preview (DialShapePicker)
 * are the home switch's own choice. The two Çember dials share their cards,
 * painted piece by piece the same way; they have no band and no icons, so
 * those two pieces are not offered there. The two Halka dials share theirs.
 */
const NAMES:Record<PrayerKey,string>={imsak:'İmsak',gunes:'Güneş',ogle:'Öğle',ikindi:'İkindi',aksam:'Akşam',yatsi:'Yatsı'};
const PLACEHOLDER:readonly PrayerTime[]=PRAYER_KEYS.map(key=>({key,label:NAMES[key],time:'00:00'}));
const tick=()=>{Haptics.selectionAsync().catch(()=>undefined);};

type IconName=ComponentProps<typeof MaterialCommunityIcons>['name'];
type Scope=PrayerKey|'center';
type BadgeTarget='band'|DialBadgePart;
const BADGE_TARGETS:readonly {key:BadgeTarget;label:string;icon:IconName}[]=[
  {key:'band',label:'Bant',icon:'circle-slice-8'},
  {key:'card',label:'Kart',icon:'card-outline'},
  {key:'text',label:'Yazı',icon:'format-color-text'},
  {key:'outline',label:'Kontur',icon:'format-text-variant-outline'},
  {key:'border',label:'Kenarlık',icon:'border-all-variant'},
  {key:'icon',label:'İkon',icon:'star-four-points-outline'},
];
const CENTER_TARGETS:readonly {key:DialCenterPart;label:string;icon:IconName}[]=[
  {key:'countdown',label:'Kalan süre',icon:'timer-outline'},
  {key:'kerahet',label:'Kerahet yazısı',icon:'weather-sunset'},
  {key:'location',label:'Konum',icon:'map-marker-outline'},
  {key:'minaret',label:'Minare',icon:'mosque'},
  {key:'ring',label:'Altın halka',icon:'circle-outline'},
  {key:'kerahetRing',label:'Kerahet halkası',icon:'circle-double'},
];
/** What the sliders start from while a centre piece is Otomatik. */
const CENTER_START:Record<DialCenterPart,string>={
  countdown:'#22B4E8',kerahet:'#E07B39',location:'#B2C6D6',minaret:'#E3CC9C',ring:'#C9AE85',kerahetRing:'#B8434E',
};
/** The kerahet line shown in the preview while its look is being chosen. */
const KERAHET_SAMPLE:KerahatCountdown={state:'approaching',kind:'zenith',label:'Kerahete kalan',clock:'24:18',seconds:1458};

/** Six arcs of a theme, as a small ring. */
function ThemeRing({colors,size}:{colors:PrayerPalette;size:number}){
  const r=size/2-5,c=size/2;
  return <Svg width={size} height={size}>
    {PRAYER_KEYS.map((key,i)=>{
      const a0=(i*60-90+2)*Math.PI/180,a1=((i+1)*60-90-2)*Math.PI/180;
      return <Path key={key} d={`M ${c+r*Math.cos(a0)} ${c+r*Math.sin(a0)} A ${r} ${r} 0 0 1 ${c+r*Math.cos(a1)} ${c+r*Math.sin(a1)}`}
        stroke={colors[key]} strokeWidth={8} strokeLinecap="round" fill="none"/>;
    })}
  </Svg>;
}

/** One prayer's card as the dial draws it (core prayerDialBadge), larger. */
const SAMPLE=prayerDialBadge(30);
function BadgeSample({badge,name,time,scale}:{badge:ResolvedDialBadge;name:string;time:string;scale:number}){
  const width=SAMPLE.width*scale,height=SAMPLE.height*scale,border=badge.borderWidth*scale;
  const line=(text:string,y:number,font:number,family:string,weight:'900'|'700')=>
    (['halo','ink'] as const).map(pass=><SvgText key={pass} x={width/2-border} y={y-border} textAnchor="middle"
      fontSize={font} fontFamily={family} fontWeight={weight}
      fill={pass==='ink'?badge.text:badge.outline} stroke={pass==='ink'?'none':badge.outline}
      strokeWidth={pass==='ink'?0:font*badge.outlineWidth} strokeLinejoin="round">{text}</SvgText>);
  return <View accessible accessibilityLabel={name+' '+time+' kartı'}
    style={{width,height,borderRadius:SAMPLE.corner*scale,borderWidth:border,
      backgroundColor:badge.card,borderColor:badge.border}}>
    <Svg width={width-2*border} height={height-2*border}>
      {line(name,SAMPLE.nameBaseline*scale,SAMPLE.nameFont*scale,'serif','700')}
      {line(time,SAMPLE.timeBaseline*scale,SAMPLE.timeFont*scale,'sans-serif','900')}
    </Svg>
  </View>;
}

/** A gradient bar with a thumb, dragged or tapped anywhere along it. */
function Slider({value,onChange,stops,label,thumb}:{value:number;onChange:(value:number)=>void;
  stops:readonly string[];label:string;thumb:string}){
  const {colors}=useAppTheme();
  const [width,setWidth]=useState(0);
  const live=useRef({width:0,start:0,onChange});
  live.current.width=width;live.current.onChange=onChange;
  const pan=useMemo(()=>PanResponder.create({
    onStartShouldSetPanResponder:()=>true,
    onPanResponderTerminationRequest:()=>false,
    onPanResponderGrant:event=>{
      live.current.start=event.nativeEvent.locationX;
      live.current.onChange(Math.min(1,Math.max(0,live.current.start/Math.max(1,live.current.width))));
    },
    onPanResponderMove:(_,gesture)=>{
      live.current.onChange(Math.min(1,Math.max(0,(live.current.start+gesture.dx)/Math.max(1,live.current.width))));
    },
  }),[]);
  const id=label.replace(/[^a-z]/gi,'');
  return <View accessible accessibilityRole="adjustable" accessibilityLabel={label}
    accessibilityValue={{min:0,max:100,now:Math.round(value*100)}}
    accessibilityActions={[{name:'increment'},{name:'decrement'}]}
    onAccessibilityAction={event=>onChange(Math.min(1,Math.max(0,value+(event.nativeEvent.actionName==='increment'?.05:-.05))))}
    style={styles.slider} onLayout={event=>setWidth(event.nativeEvent.layout.width)} {...pan.panHandlers}>
    {width>0?<Svg width={width} height={44} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id={'bar'+id} x1="0" y1="0" x2="1" y2="0">
          {stops.map((stop,i)=><Stop key={i} offset={i/(stops.length-1)} stopColor={stop}/>)}
        </LinearGradient>
      </Defs>
      <Rect x={0} y={12} width={width} height={20} rx={10} fill={'url(#bar'+id+')'}/>
    </Svg>:null}
    {width>0?<View pointerEvents="none" style={[styles.thumb,{left:value*(width-30),backgroundColor:thumb,
      borderColor:colors.isDark?'#F2F7FB':'#FFFFFF'}]}/>:null}
  </View>;
}

export default function PrayerColorsScreen(){
  const {colors}=useAppTheme();
  const dark=colors.isDark;
  const {width}=useWindowDimensions();
  const {choice,inkChoice,palette,inks,choose,chooseInk,applyPalette,resetPrayer,reset}=usePrayerColorChoice();
  const dial=useDialStyleChoice();
  const {settings:kerahatSettings}=useKerahatSettings();
  const source=useSharedPrayerSource();
  const [scope,setScope]=useState<Scope>('imsak');
  const [badgeChoice,setBadgeTarget]=useState<BadgeTarget>('band');
  // The dial being styled is the one on the home screen; Çember's cards
  // have no band and no icon, so their first piece is the card.
  // Çember (round or oval) has no band and no icons, and cards of its own.
  const plain=dialLook(dial.style.mode)==='line';
  const targets=plain?BADGE_TARGETS.filter(item=>item.key!=='band'&&
    DIAL_MODE_BADGE_PARTS.plain.includes(item.key as DialBadgePart)):BADGE_TARGETS;
  const badgeTarget:BadgeTarget=targets.some(item=>item.key===badgeChoice)?badgeChoice:targets[0].key;
  const cards=plain?dial.style.plain:dial.style.badges;
  const [centerTarget,setCenterTarget]=useState<DialCenterPart>('countdown');
  const [focus,setFocus]=useState(0);
  const today=source.days?.today??null;
  const times=today?.times??PLACEHOLDER;
  const selected:PrayerKey=scope==='center'?'imsak':scope;
  const center=scope==='center';
  const selectedIndex=Math.max(0,times.findIndex(time=>time.key===selected));
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),center?1000:60_000);return ()=>clearInterval(timer);},[center]);
  const zoned=zonedClock(now,today?.timezone??'Europe/Istanbul');
  const nowSeconds=zoned.secondsOfDay;
  const badge=resolveDialBadge(selected,palette,inks,dial.style);

  // The piece being painted, its colour now, and whether it is Otomatik.
  const target=center?centerTarget:badgeTarget;
  const stored=center?dial.style.colors[centerTarget]
    :badgeTarget==='band'?choice[selected]:cards[selected]?.[badgeTarget];
  const shown=center?stored??(centerTarget==='location'?colors.muted:CENTER_START[centerTarget])
    :badgeTarget==='band'?palette[selected]:badge[badgeTarget];
  const current=isHexColor(shown)?shown:palette[selected];
  const isAuto=stored===undefined&&!(badgeTarget==='text'&&!center&&!plain&&inkChoice[selected]!==undefined);
  const paint=(hex:string)=>{
    if(center)dial.setColor(centerTarget,hex);
    else if(badgeTarget==='band')choose(selected,hex);
    else dial.setBadge(selected,badgeTarget,hex);
  };
  const toAuto=()=>{
    tick();
    if(center)dial.setColor(centerTarget,null);
    else if(badgeTarget==='band')choose(selected,DEFAULT_PRAYER_PALETTE[selected]);
    else{
      dial.setBadge(selected,badgeTarget,null);
      if(badgeTarget==='text'&&!plain)chooseInk(selected,'auto');
    }
  };

  const [hueTone,setHueTone]=useState(()=>prayerColorHueTone(current));
  // The sliders follow a colour picked from the palette, a theme or another piece.
  const lastSet=useRef(current);
  useEffect(()=>{
    if(current!==lastSet.current){setHueTone(prayerColorHueTone(current));lastSet.current=current;}
  },[current]);
  const pickScope=(next:Scope)=>{
    tick();setScope(next);
    if(next!=='center')setFocus(value=>value+1);
  };
  const setCustom=(next:{hue:number;tone:number})=>{
    setHueTone(next);
    const hex=prayerColorFromHueTone(next.hue,next.tone);
    lastSet.current=hex;paint(hex);
  };
  const hueStops=useMemo(()=>[0,60,120,180,240,300,360].map(h=>prayerColorFromHueTone(h,.5)),[]);
  const toneStops=useMemo(()=>[0,.5,1].map(t=>prayerColorFromHueTone(hueTone.hue,t)),[hueTone.hue]);
  const dialSize=Math.min(width-48,300);
  const customised=Object.keys(choice).length>0||Object.keys(inkChoice).length>0||!isDefaultDialStyle(dial.style);
  const selectedCustom=plain?cards[selected]!==undefined
    :palette[selected]!==DEFAULT_PRAYER_PALETTE[selected]||inkChoice[selected]!==undefined||cards[selected]!==undefined;
  // Kart yazısı: Otomatik, Koyu or Açık on the selected prayer's colour.
  const inkMode=effectivePrayerInk(selected,palette[selected],inkChoice);
  const inkOptions=prayerInkOptions(selected,palette[selected]);
  const selectedTime=today?.times.find(time=>time.key===selected)?.time??'00:00';
  const activePreset=PRAYER_PALETTE_PRESETS.find(preset=>
    PRAYER_KEYS.every(key=>preset.colors[key]===palette[key]))?.id??null;
  const surface={backgroundColor:colors.surface,borderColor:colors.border};
  const chipOn={borderColor:colors.gold,backgroundColor:dark?'rgba(216,191,141,.12)':'#FBF2DE'};
  const chipOff={borderColor:colors.border,backgroundColor:colors.canvas};

  // The centre preview: the live countdown to the next prayer, today's
  // kerahet marks and a kerahet line, so every centre piece shows.
  const nextPrayer=today?times.find(time=>timeToMinutes(time.time)*60>nowSeconds)??times[0]:null;
  const untilNext=nextPrayer?((timeToMinutes(nextPrayer.time)*60-nowSeconds)%86400+86400)%86400:0;
  const kerahatWindows=useMemo(()=>today&&center
    ?getKerahatView(today,zoned.dateISO,nowSeconds,kerahatSettings).windows:[],
  [today,center,zoned.dateISO,Math.floor(nowSeconds/60),kerahatSettings]);
  // The four dials in little, as the preview stands: today's prayers,
  // turned to the prayer being painted, or live for the centre.
  const sectors=useMemo(()=>today?makeVisualDialSectors(times)
    :times.map((time,index)=>({...time,from:index*60,to:(index+1)*60})),[today,times]);
  const shapes=useMemo(()=>{
    const focused=sectors[selectedIndex];
    const look=(mode:DialMode)=>Object.fromEntries(PRAYER_KEYS.map(key=>
      [key,resolveDialBadge(key,palette,inks,{...dial.style,mode})])) as Record<PrayerKey,ResolvedDialBadge>;
    return {
      sectors,palette,full:look('full'),plain:look('plain'),
      turn:center&&today?-clockSecondsToVisualAngle(nowSeconds,times,sectors):-(focused.from+focused.to)/2,
      gold:dial.style.colors.ring??(dark?'#ECD19B':'#C39B55'),
      countdown:dial.style.colors.countdown??colors.emerald,
    };
  },[sectors,selectedIndex,palette,inks,dial.style,center,today,Math.floor(nowSeconds/60),times,dark,colors.emerald]);
  const swatches=!center&&badgeTarget==='band'?PRAYER_COLOR_SWATCHES:DIAL_STYLE_SWATCHES;
  const targetName=center?CENTER_TARGETS.find(item=>item.key===centerTarget)!.label
    :NAMES[selected]+' · '+targets.find(item=>item.key===badgeTarget)!.label;
  const fontPart=center&&(centerTarget==='countdown'||centerTarget==='kerahet'||centerTarget==='location')?centerTarget:null;

  return <SafeAreaView edges={['top','bottom']} style={[styles.screen,{backgroundColor:colors.canvas}]}>
    <View style={styles.top}>
      <Pressable onPress={()=>router.back()} accessibilityRole="button" accessibilityLabel="Geri dön"
        style={[styles.square,surface]}>
        <Feather name="arrow-left" color={colors.text} size={21}/>
      </Pressable>
      <View style={{flex:1}}>
        <Text style={[styles.title,{color:colors.text}]}>Çember Ayarları</Text>
        <Text style={[styles.subtitle,{color:colors.muted}]}>Şeklini seç, kendi zevkine göre boya</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Bütün renkleri ve yazıları varsayılana döndür"
        disabled={!customised}
        onPress={()=>Alert.alert('Her şey sıfırlansın mı?','Çember, kartlar ve yazılar uygulamanın kendi görünümüne döner.',[
          {text:'Vazgeç',style:'cancel'},
          {text:'Sıfırla',style:'destructive',onPress:()=>{reset();dial.reset();tick();}},
        ])}
        style={[styles.square,surface,{opacity:customised?1:.4}]}>
        <Feather name="rotate-ccw" color={colors.gold} size={18}/>
      </Pressable>
    </View>

    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* The real dial: turned to the prayer being painted, or live for the
          centre; the dial shown on the home screen. */}
      <View style={[styles.preview,{backgroundColor:dark?'rgba(16,43,64,.55)':'rgba(255,255,255,.7)',
        borderColor:colors.border}]}>
        <DialShapePicker mode={dial.style.mode} look={shapes} width={width-52} colors={colors}
          onChange={mode=>{tick();dial.setMode(mode);}}/>
        <PrayerWheel times={times} selectedIndex={selectedIndex} focusRequest={focus}
          size={dialSize} colors={colors} countdown={formatCountdown(untilNext)}
          isManualSelection={!center||!today} nowSeconds={nowSeconds}
          urgency="normal" nextKey={center&&nextPrayer?nextPrayer.key:selected} restriction={null}
          indicativeWindows={kerahatWindows} kerahatRing={center||kerahatSettings.ring}
          kerahetSample={center&&today?KERAHET_SAMPLE:null}
          preview={!today} locationName={center?source.place?.name??'Merkez':NAMES[selected]+' rengi'}/>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.prayers}>
        {PRAYER_KEYS.map(key=>{
          const active=key===scope;
          const color=palette[key];
          return <Pressable key={key} accessibilityRole="tab" accessibilityState={{selected:active}}
            accessibilityLabel={NAMES[key]+' renklerini değiştir'}
            onPress={()=>pickScope(key)}
            style={[styles.prayer,{borderColor:active?color:colors.border,
              backgroundColor:active?color:colors.surface}]}>
            <MaterialCommunityIcons name={PRAYER_ICONS[key]} size={16} color={active?inks[key].icon:color}/>
            <Text style={{color:active?inks[key].icon:colors.text,fontWeight:'800',fontSize:13}}>{NAMES[key]}</Text>
          </Pressable>;
        })}
        <Pressable accessibilityRole="tab" accessibilityState={{selected:center}}
          accessibilityLabel="Çemberin ortasını boya: kalan süre, kerahet yazısı, konum, minare ve halkalar"
          onPress={()=>pickScope('center')}
          style={[styles.prayer,center?{borderColor:colors.gold,backgroundColor:colors.gold}
            :{borderColor:colors.border,backgroundColor:colors.surface}]}>
          <MaterialCommunityIcons name="mosque" size={16} color={center?'#1B1405':colors.gold}/>
          <Text style={{color:center?'#1B1405':colors.text,fontWeight:'800',fontSize:13}}>Merkez</Text>
        </Pressable>
      </ScrollView>

      {/* What to paint: the prayer's band and card pieces, or the centre's. */}
      <View style={[styles.card,surface]}>
        <View style={styles.cardHead}>
          <MaterialCommunityIcons name="shape-outline" size={17} color={colors.gold}/>
          <Text style={[styles.cardTitle,{color:colors.text}]}>{center?'Merkezde ne boyansın?':NAMES[selected]+' için ne boyansın?'}</Text>
          {!center&&selectedCustom?<Pressable accessibilityRole="button"
            accessibilityLabel={NAMES[selected]+' rengini, kartını ve yazısını varsayılana döndür'}
            onPress={()=>{tick();if(!plain)resetPrayer(selected);dial.resetBadge(selected);}}
            style={[styles.small,{borderColor:colors.border}]}>
            <View style={[styles.dot,{backgroundColor:plain?PLAIN_DIAL_CARD:DEFAULT_PRAYER_PALETTE[selected]}]}/>
            <Text style={{color:colors.text,fontSize:11.5,fontWeight:'700'}}>Varsayılan</Text>
          </Pressable>:null}
        </View>
        <View style={styles.targets} accessibilityRole="tablist">
          {(center?CENTER_TARGETS:targets).map(item=>{
            const active=item.key===target;
            const own=center?dial.style.colors[item.key as DialCenterPart]!==undefined
              ||(item.key==='countdown'||item.key==='kerahet')&&dial.style.fonts[item.key]!==undefined
              :item.key==='band'?choice[selected]!==undefined
                :cards[selected]?.[item.key as DialBadgePart]!==undefined;
            return <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{selected:active}}
              accessibilityLabel={item.label+(own?', kendi seçimin':', otomatik')}
              onPress={()=>{tick();if(center)setCenterTarget(item.key as DialCenterPart);else setBadgeTarget(item.key as BadgeTarget);}}
              style={[styles.target,active?chipOn:chipOff]}>
              <MaterialCommunityIcons name={item.icon} size={17} color={active?colors.gold:colors.muted}/>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.8}
                style={{color:colors.text,fontSize:11.5,fontWeight:active?'800':'700'}}>{item.label}</Text>
              {own?<View style={[styles.ownDot,{backgroundColor:colors.gold}]}/>:null}
            </Pressable>;
          })}
        </View>
        {!center&&badgeTarget!=='band'?<View style={styles.sampleRow}>
          <BadgeSample badge={badge} name={NAMES[selected]} time={selectedTime} scale={1.9}/>
          {cards[selected]?<Pressable accessibilityRole="button"
            accessibilityLabel={NAMES[selected]+' kartını altı vakte de uygula'}
            onPress={()=>{tick();dial.copyToAll(selected);}}
            style={[styles.small,{borderColor:colors.border}]}>
            <MaterialCommunityIcons name="content-copy" size={14} color={colors.gold}/>
            <Text style={{color:colors.text,fontSize:11.5,fontWeight:'700'}}>Altı vakte uygula</Text>
          </Pressable>:null}
        </View>:null}
      </View>

      {!center&&badgeTarget==='band'?<View style={[styles.card,surface]}>
        <View style={styles.cardHead}>
          <MaterialCommunityIcons name="palette-swatch-outline" size={17} color={colors.gold}/>
          <Text style={[styles.cardTitle,{color:colors.text}]}>Hazır temalar</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10}}>
          {PRAYER_PALETTE_PRESETS.map(preset=>{
            const active=preset.id===activePreset;
            return <Pressable key={preset.id} accessibilityRole="button" accessibilityState={{selected:active}}
              accessibilityLabel={preset.name+' temasını uygula'}
              onPress={()=>{tick();applyPalette(preset.colors);}}
              style={[styles.theme,active?chipOn:chipOff]}>
              <ThemeRing colors={preset.colors} size={54}/>
              <Text style={{color:colors.text,fontSize:12,fontWeight:'800'}}>{preset.name}</Text>
            </Pressable>;
          })}
        </ScrollView>
      </View>:null}

      {/* Kart yazısı: the app's dark or light ink of the prayer's colour, or
          the two looks that read on any card. */}
      {!center&&badgeTarget==='text'?<View style={[styles.card,surface]}>
        <View style={styles.cardHead}>
          <MaterialCommunityIcons name="format-letter-case" size={17} color={colors.gold}/>
          <Text style={[styles.cardTitle,{color:colors.text}]}>{NAMES[selected]+' kart yazısı'}</Text>
        </View>
        {/* Koyu / Açık follow the band's colour: the full dial's cards. */}
        {!plain&&cards[selected]?.card===undefined?<View style={styles.inks} accessibilityRole="radiogroup">
          {(['auto','dark','light'] as const).map(mode=>{
            const ink=mode==='auto'?inkOptions.auto.badge:inkOptions[mode].ink;
            const readable=mode==='auto'||inkOptions[mode].readable;
            const active=inkMode===mode&&cards[selected]?.text===undefined;
            const name=mode==='auto'?'Otomatik':mode==='dark'?'Koyu':'Açık';
            return <Pressable key={mode} accessibilityRole="radio" disabled={!readable}
              accessibilityState={{selected:active,disabled:!readable}}
              accessibilityLabel={name+(readable?'':', bu renkte okunmaz')}
              onPress={()=>{tick();dial.setBadge(selected,'text',null);chooseInk(selected,mode as PrayerInkMode);}}
              style={[styles.inkOption,active?chipOn:chipOff,{opacity:readable?1:.38}]}>
              <BadgeSample badge={{...badge,text:ink,
                outline:cards[selected]?.outline??prayerDialBadgeHalo(ink)}}
                name={NAMES[selected]} time={selectedTime} scale={1.4}/>
              <View style={{flexDirection:'row',alignItems:'center',gap:4}}>
                {active?<Feather name="check" size={13} color={colors.gold}/>:null}
                <Text style={{color:colors.text,fontSize:12,fontWeight:'800'}}>{name}</Text>
              </View>
              {!readable?<Text style={{color:colors.muted,fontSize:10}}>Bu renkte okunmaz</Text>:null}
            </Pressable>;
          })}
        </View>:null}
        <View style={styles.inks}>
          {DIAL_TEXT_PRESETS.map(preset=>{
            const own=cards[selected];
            const active=own?.text===preset.text&&own?.outline===preset.outline;
            return <Pressable key={preset.id} accessibilityRole="button" accessibilityState={{selected:active}}
              accessibilityLabel={preset.name}
              onPress={()=>{tick();dial.textPreset(selected,preset.id);}}
              style={[styles.inkOption,active?chipOn:chipOff]}>
              <BadgeSample badge={{...badge,text:preset.text,outline:preset.outline,outlineWidth:.2}}
                name={NAMES[selected]} time={selectedTime} scale={1.4}/>
              <Text numberOfLines={2} style={{color:colors.text,fontSize:11.5,fontWeight:'800',textAlign:'center'}}>
                {active?'✓ ':''}{preset.name}
              </Text>
            </Pressable>;
          })}
        </View>
      </View>:null}

      {/* The countdown's and the kerahet line's font. */}
      {fontPart?<View style={[styles.card,surface]}>
        <View style={styles.cardHead}>
          <MaterialCommunityIcons name="format-font" size={17} color={colors.gold}/>
          <Text style={[styles.cardTitle,{color:colors.text}]}>Yazı tipi</Text>
        </View>
        <View style={styles.fonts} accessibilityRole="radiogroup">
          {DIAL_FONTS.map(font=>{
            const active=(dial.style.fonts[fontPart]??'classic')===font.id;
            return <Pressable key={font.id} accessibilityRole="radio" accessibilityState={{selected:active}}
              accessibilityLabel={font.name+' yazı tipi'}
              onPress={()=>{tick();dial.setFont(fontPart,font.id);}}
              style={[styles.font,active?chipOn:chipOff]}>
              <Text allowFontScaling={false} style={{...DIAL_FONT_FACES[font.id],fontSize:19,color:colors.text,
                fontVariant:['tabular-nums']}}>{fontPart==='countdown'?'01:24':fontPart==='location'?'Üsküdar':'24:18'}</Text>
              <Text style={{color:colors.muted,fontSize:11,fontWeight:'700'}}>{font.name}</Text>
            </Pressable>;
          })}
        </View>
      </View>:null}

      <View style={[styles.card,surface]}>
        <View style={styles.cardHead}>
          <MaterialCommunityIcons name="palette-outline" size={17} color={colors.gold}/>
          <Text style={[styles.cardTitle,{color:colors.text}]} numberOfLines={1}>{targetName}</Text>
          <Pressable accessibilityRole="button" accessibilityState={{selected:isAuto}}
            accessibilityLabel={targetName+': otomatik'}
            onPress={toAuto}
            style={[styles.small,isAuto?chipOn:{borderColor:colors.border}]}>
            {isAuto?<Feather name="check" size={13} color={colors.gold}/>:<MaterialCommunityIcons name="auto-fix" size={14} color={colors.gold}/>}
            <Text style={{color:colors.text,fontSize:11.5,fontWeight:'700'}}>{!center&&badgeTarget==='band'?'Varsayılan':'Otomatik'}</Text>
          </Pressable>
        </View>
        <View style={styles.swatches}>
          {swatches.map(swatch=>{
            const active=!isAuto&&swatch.hex===current;
            return <Pressable key={swatch.hex} accessibilityRole="button" accessibilityState={{selected:active}}
              accessibilityLabel={swatch.name}
              onPress={()=>{tick();paint(swatch.hex);}}
              style={[styles.swatchRing,{borderColor:active?colors.text:'transparent'}]}>
              <View style={[styles.swatch,{backgroundColor:swatch.hex,
                borderWidth:swatch.hex==='#FFFFFF'||swatch.hex==='#000000'?1:0,borderColor:colors.border}]}>
                {active?<Feather name="check" size={16} color={prayerBadgeInk(swatch.hex)}/>:null}
              </View>
            </Pressable>;
          })}
        </View>
        <View style={styles.cardHead}>
          <MaterialCommunityIcons name="eyedropper-variant" size={17} color={colors.gold}/>
          <Text style={[styles.cardTitle,{color:colors.text}]}>Kendi rengin</Text>
          <View style={[styles.result,{backgroundColor:current}]}>
            <Text style={{color:prayerBadgeInk(current),fontSize:11,fontWeight:'800',letterSpacing:.5}}>
              {isAuto?'Otomatik':current}
            </Text>
          </View>
        </View>
        <Text style={[styles.label,{color:colors.muted}]}>RENK</Text>
        <Slider label="Renk tonu" value={hueTone.hue/360} stops={hueStops} thumb={current}
          onChange={value=>setCustom({hue:value*360,tone:hueTone.tone})}/>
        <Text style={[styles.label,{color:colors.muted}]}>KOYULUK</Text>
        <Slider label="Koyuluk" value={hueTone.tone} stops={toneStops} thumb={current}
          onChange={value=>setCustom({hue:hueTone.hue,tone:value})}/>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

const styles=StyleSheet.create({
  screen:{flex:1},
  top:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16,paddingTop:8,paddingBottom:6},
  square:{width:42,height:42,borderRadius:14,borderWidth:1,alignItems:'center',justifyContent:'center'},
  title:{fontSize:21,fontWeight:'700',fontFamily:'serif'},
  subtitle:{fontSize:12,marginTop:1},
  content:{paddingHorizontal:16,paddingBottom:30,gap:14},
  preview:{alignItems:'center',paddingTop:10,paddingBottom:14,gap:10,borderRadius:24,borderWidth:1},
  prayers:{gap:8,paddingVertical:2},
  prayer:{flexDirection:'row',alignItems:'center',gap:6,height:40,paddingHorizontal:14,borderRadius:20,borderWidth:1.5},
  card:{borderRadius:20,borderWidth:1,padding:14,gap:12},
  cardHead:{flexDirection:'row',alignItems:'center',gap:8},
  cardTitle:{flex:1,fontFamily:'serif',fontSize:16,fontWeight:'800'},
  targets:{flexDirection:'row',flexWrap:'wrap',gap:8},
  target:{flexGrow:1,flexBasis:'30%',minWidth:0,height:62,borderRadius:14,borderWidth:1.5,
    alignItems:'center',justifyContent:'center',gap:4,paddingHorizontal:6},
  ownDot:{position:'absolute',top:7,right:8,width:7,height:7,borderRadius:4},
  sampleRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10,flexWrap:'wrap'},
  theme:{width:92,alignItems:'center',gap:6,paddingVertical:10,borderRadius:16,borderWidth:1.5},
  swatches:{flexDirection:'row',flexWrap:'wrap',gap:8,justifyContent:'space-between'},
  swatchRing:{width:46,height:46,borderRadius:23,borderWidth:2,alignItems:'center',justifyContent:'center'},
  swatch:{width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center'},
  small:{flexDirection:'row',alignItems:'center',gap:6,height:32,paddingHorizontal:10,borderRadius:16,borderWidth:1},
  dot:{width:12,height:12,borderRadius:6},
  result:{height:28,paddingHorizontal:10,borderRadius:14,alignItems:'center',justifyContent:'center'},
  inks:{flexDirection:'row',gap:8},
  inkOption:{flex:1,alignItems:'center',gap:7,paddingVertical:10,paddingHorizontal:4,borderRadius:16,borderWidth:1.5},
  fonts:{flexDirection:'row',gap:8},
  font:{flex:1,minWidth:0,alignItems:'center',gap:4,paddingVertical:10,borderRadius:14,borderWidth:1.5},
  label:{fontSize:10.5,fontWeight:'800',letterSpacing:1.1,marginBottom:-6},
  slider:{height:44,justifyContent:'center'},
  thumb:{position:'absolute',top:7,width:30,height:30,borderRadius:15,borderWidth:3,
    shadowColor:'#000',shadowOpacity:.3,shadowRadius:4,elevation:4},
});
