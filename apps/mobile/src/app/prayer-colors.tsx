import {useEffect,useMemo,useRef,useState} from 'react';
import {Alert,PanResponder,Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Feather,MaterialCommunityIcons} from '@expo/vector-icons';
import {router} from 'expo-router';
import * as Haptics from 'expo-haptics';
import Svg,{Defs,LinearGradient,Path,Rect,Stop} from 'react-native-svg';
import {
  DEFAULT_PRAYER_PALETTE,PRAYER_COLOR_SWATCHES,PRAYER_KEYS,PRAYER_PALETTE_PRESETS,
  effectivePrayerInk,prayerInkOptions,type PrayerInkMode,
  prayerBadgeInk,prayerColorFromHueTone,prayerColorHueTone,zonedClock,
  type PrayerKey,type PrayerPalette,type PrayerTime,
} from '@camideyiz/core';
import {PrayerWheel,PRAYER_ICONS} from '@/features/prayer/PrayerWheel';
import {useSharedPrayerSource} from '@/features/prayer/PrayerSourceProvider';
import {usePrayerColorChoice} from '@/features/prayer/prayerPaletteStore';
import {useAppTheme} from '@/theme/ThemeProvider';

/**
 * Vakit Renkleri (owner, 04.12.2026: "kullanıcı hangi vaktin barını hangi
 * renk yapmak isterse yapsın"): the real home dial as the preview, turned to
 * the prayer being painted; ready themes for all six; a curated palette;
 * and a colour of one's own on two sliders. Every change is live on the
 * dial here and everywhere the prayer colours appear.
 */
const NAMES:Record<PrayerKey,string>={imsak:'İmsak',gunes:'Güneş',ogle:'Öğle',ikindi:'İkindi',aksam:'Akşam',yatsi:'Yatsı'};
const PLACEHOLDER:readonly PrayerTime[]=PRAYER_KEYS.map(key=>({key,label:NAMES[key],time:'00:00'}));
const tick=()=>{Haptics.selectionAsync().catch(()=>undefined);};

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
  const source=useSharedPrayerSource();
  const [selected,setSelected]=useState<PrayerKey>('imsak');
  const [focus,setFocus]=useState(0);
  const today=source.days?.today??null;
  const times=today?.times??PLACEHOLDER;
  const selectedIndex=Math.max(0,times.findIndex(time=>time.key===selected));
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),60_000);return ()=>clearInterval(timer);},[]);
  const nowSeconds=zonedClock(now,today?.timezone??'Europe/Istanbul').secondsOfDay;
  const current=palette[selected];
  const [hueTone,setHueTone]=useState(()=>prayerColorHueTone(current));
  // The sliders follow a colour picked from the palette or a theme.
  const lastSet=useRef(current);
  useEffect(()=>{
    if(current!==lastSet.current){setHueTone(prayerColorHueTone(current));lastSet.current=current;}
  },[current]);
  const pickPrayer=(key:PrayerKey)=>{
    tick();setSelected(key);setFocus(value=>value+1);
    setHueTone(prayerColorHueTone(palette[key]));lastSet.current=palette[key];
  };
  const setCustom=(next:{hue:number;tone:number})=>{
    setHueTone(next);
    const hex=prayerColorFromHueTone(next.hue,next.tone);
    lastSet.current=hex;choose(selected,hex);
  };
  const hueStops=useMemo(()=>[0,60,120,180,240,300,360].map(h=>prayerColorFromHueTone(h,.5)),[]);
  const toneStops=useMemo(()=>[0,.5,1].map(t=>prayerColorFromHueTone(hueTone.hue,t)),[hueTone.hue]);
  const dial=Math.min(width-48,300);
  const customised=Object.keys(choice).length>0||Object.keys(inkChoice).length>0;
  const selectedCustom=palette[selected]!==DEFAULT_PRAYER_PALETTE[selected]||inkChoice[selected]!==undefined;
  // Kart yazısı: Otomatik, Koyu or Açık on the selected prayer's colour.
  const inkMode=effectivePrayerInk(selected,current,inkChoice);
  const inkOptions=prayerInkOptions(selected,current);
  const selectedTime=today?.times.find(time=>time.key===selected)?.time??'00:00';
  const activePreset=PRAYER_PALETTE_PRESETS.find(preset=>
    PRAYER_KEYS.every(key=>preset.colors[key]===palette[key]))?.id??null;
  const surface={backgroundColor:colors.surface,borderColor:colors.border};

  return <SafeAreaView edges={['top','bottom']} style={[styles.screen,{backgroundColor:colors.canvas}]}>
    <View style={styles.top}>
      <Pressable onPress={()=>router.back()} accessibilityRole="button" accessibilityLabel="Geri dön"
        style={[styles.square,surface]}>
        <Feather name="arrow-left" color={colors.text} size={21}/>
      </Pressable>
      <View style={{flex:1}}>
        <Text style={[styles.title,{color:colors.text}]}>Vakit Renkleri</Text>
        <Text style={[styles.subtitle,{color:colors.muted}]}>Çemberdeki vakitleri dilediğin renge boya</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Bütün renkleri varsayılana döndür"
        disabled={!customised}
        onPress={()=>Alert.alert('Renkler sıfırlansın mı?','Altı vakit de uygulamanın kendi renklerine döner.',[
          {text:'Vazgeç',style:'cancel'},
          {text:'Sıfırla',style:'destructive',onPress:()=>{reset();tick();}},
        ])}
        style={[styles.square,surface,{opacity:customised?1:.4}]}>
        <Feather name="rotate-ccw" color={colors.gold} size={18}/>
      </Pressable>
    </View>

    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* The real dial, turned to the prayer being painted. */}
      <View style={[styles.preview,{backgroundColor:dark?'rgba(16,43,64,.55)':'rgba(255,255,255,.7)',
        borderColor:colors.border}]}>
        <PrayerWheel times={times} selectedIndex={selectedIndex} focusRequest={focus}
          size={dial} colors={colors} countdown="" isManualSelection nowSeconds={nowSeconds}
          urgency="normal" nextKey={selected} restriction={null} indicativeWindows={[]}
          preview={!today} locationName={NAMES[selected]+' rengi'}/>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.prayers}>
        {PRAYER_KEYS.map(key=>{
          const active=key===selected;
          const color=palette[key];
          return <Pressable key={key} accessibilityRole="tab" accessibilityState={{selected:active}}
            accessibilityLabel={NAMES[key]+' rengini değiştir'}
            onPress={()=>pickPrayer(key)}
            style={[styles.prayer,{borderColor:active?color:colors.border,
              backgroundColor:active?color:colors.surface}]}>
            <MaterialCommunityIcons name={PRAYER_ICONS[key]} size={16} color={active?inks[key].icon:color}/>
            <Text style={{color:active?inks[key].icon:colors.text,fontWeight:'800',fontSize:13}}>{NAMES[key]}</Text>
          </Pressable>;
        })}
      </ScrollView>

      <View style={[styles.card,surface]}>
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
              style={[styles.theme,{borderColor:active?colors.gold:colors.border,
                backgroundColor:active?(dark?'rgba(216,191,141,.12)':'#FBF2DE'):colors.canvas}]}>
              <ThemeRing colors={preset.colors} size={54}/>
              <Text style={{color:colors.text,fontSize:12,fontWeight:'800'}}>{preset.name}</Text>
            </Pressable>;
          })}
        </ScrollView>
      </View>

      <View style={[styles.card,surface]}>
        <View style={styles.cardHead}>
          <MaterialCommunityIcons name="palette-outline" size={17} color={colors.gold}/>
          <Text style={[styles.cardTitle,{color:colors.text}]}>{NAMES[selected]+' için renk'}</Text>
          {selectedCustom?<Pressable accessibilityRole="button"
            accessibilityLabel={NAMES[selected]+' rengini ve yazısını varsayılana döndür'}
            onPress={()=>{tick();resetPrayer(selected);}}
            style={[styles.small,{borderColor:colors.border}]}>
            <View style={[styles.dot,{backgroundColor:DEFAULT_PRAYER_PALETTE[selected]}]}/>
            <Text style={{color:colors.text,fontSize:11.5,fontWeight:'700'}}>Varsayılan</Text>
          </Pressable>:null}
        </View>
        <View style={styles.swatches}>
          {PRAYER_COLOR_SWATCHES.map(swatch=>{
            const active=swatch.hex===current;
            return <Pressable key={swatch.hex} accessibilityRole="button" accessibilityState={{selected:active}}
              accessibilityLabel={swatch.name}
              onPress={()=>{tick();choose(selected,swatch.hex);}}
              style={[styles.swatchRing,{borderColor:active?colors.text:'transparent'}]}>
              <View style={[styles.swatch,{backgroundColor:swatch.hex}]}>
                {active?<Feather name="check" size={16} color={prayerBadgeInk(swatch.hex)}/>:null}
              </View>
            </Pressable>;
          })}
        </View>
      </View>

      <View style={[styles.card,surface]}>
        <View style={styles.cardHead}>
          <MaterialCommunityIcons name="eyedropper-variant" size={17} color={colors.gold}/>
          <Text style={[styles.cardTitle,{color:colors.text}]}>Kendi rengin</Text>
          <View style={[styles.result,{backgroundColor:current}]}>
            <Text style={{color:inks[selected].icon,fontSize:11,fontWeight:'800',letterSpacing:.5}}>{current}</Text>
          </View>
        </View>
        <Text style={[styles.label,{color:colors.muted}]}>RENK</Text>
        <Slider label="Renk tonu" value={hueTone.hue/360} stops={hueStops} thumb={current}
          onChange={value=>setCustom({hue:value*360,tone:hueTone.tone})}/>
        <Text style={[styles.label,{color:colors.muted}]}>KOYULUK</Text>
        <Slider label="Koyuluk" value={hueTone.tone} stops={toneStops} thumb={current}
          onChange={value=>setCustom({hue:hueTone.hue,tone:value})}/>
      </View>

      <View style={[styles.card,surface]}>
        <View style={styles.cardHead}>
          <MaterialCommunityIcons name="format-color-text" size={17} color={colors.gold}/>
          <Text style={[styles.cardTitle,{color:colors.text}]}>{NAMES[selected]+' kart yazısı'}</Text>
        </View>
        <View style={styles.inks} accessibilityRole="radiogroup">
          {(['auto','dark','light'] as const).map(mode=>{
            const ink=mode==='auto'?inkOptions.auto.badge:inkOptions[mode].ink;
            const readable=mode==='auto'||inkOptions[mode].readable;
            const active=inkMode===mode;
            const name=mode==='auto'?'Otomatik':mode==='dark'?'Koyu':'Açık';
            return <Pressable key={mode} accessibilityRole="radio" disabled={!readable}
              accessibilityState={{selected:active,disabled:!readable}}
              accessibilityLabel={name+(readable?'':', bu renkte okunmaz')}
              onPress={()=>{tick();chooseInk(selected,mode as PrayerInkMode);}}
              style={[styles.inkOption,{borderColor:active?colors.gold:colors.border,
                backgroundColor:active?(dark?'rgba(216,191,141,.12)':'#FBF2DE'):colors.canvas,
                opacity:readable?1:.38}]}>
              {/* The badge as the dial shows it, in this ink. */}
              <View style={[styles.inkBadge,{backgroundColor:current}]}>
                <Text style={{color:ink,fontSize:13,fontWeight:'900',fontVariant:['tabular-nums']}}>{selectedTime}</Text>
                <Text style={{color:ink,fontSize:11,fontWeight:'700',fontFamily:'serif'}}>{NAMES[selected]}</Text>
              </View>
              <View style={{flexDirection:'row',alignItems:'center',gap:4}}>
                {active?<Feather name="check" size={13} color={colors.gold}/>:null}
                <Text style={{color:colors.text,fontSize:12,fontWeight:'800'}}>{name}</Text>
              </View>
              {!readable?<Text style={{color:colors.muted,fontSize:10}}>Bu renkte okunmaz</Text>:null}
            </Pressable>;
          })}
        </View>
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
  preview:{alignItems:'center',paddingVertical:14,borderRadius:24,borderWidth:1},
  prayers:{gap:8,paddingVertical:2},
  prayer:{flexDirection:'row',alignItems:'center',gap:6,height:40,paddingHorizontal:14,borderRadius:20,borderWidth:1.5},
  card:{borderRadius:20,borderWidth:1,padding:14,gap:12},
  cardHead:{flexDirection:'row',alignItems:'center',gap:8},
  cardTitle:{flex:1,fontFamily:'serif',fontSize:16,fontWeight:'800'},
  theme:{width:92,alignItems:'center',gap:6,paddingVertical:10,borderRadius:16,borderWidth:1.5},
  swatches:{flexDirection:'row',flexWrap:'wrap',gap:8,justifyContent:'space-between'},
  swatchRing:{width:46,height:46,borderRadius:23,borderWidth:2,alignItems:'center',justifyContent:'center'},
  swatch:{width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center'},
  small:{flexDirection:'row',alignItems:'center',gap:6,height:32,paddingHorizontal:10,borderRadius:16,borderWidth:1},
  dot:{width:12,height:12,borderRadius:6},
  result:{height:28,paddingHorizontal:10,borderRadius:14,alignItems:'center',justifyContent:'center'},
  inks:{flexDirection:'row',gap:8},
  inkOption:{flex:1,alignItems:'center',gap:7,paddingVertical:10,borderRadius:16,borderWidth:1.5},
  inkBadge:{width:66,height:46,borderRadius:13,alignItems:'center',justifyContent:'center',
    borderWidth:.8,borderColor:'rgba(8,26,38,.56)'},
  label:{fontSize:10.5,fontWeight:'800',letterSpacing:1.1,marginBottom:-6},
  slider:{height:44,justifyContent:'center'},
  thumb:{position:'absolute',top:7,width:30,height:30,borderRadius:15,borderWidth:3,
    shadowColor:'#000',shadowOpacity:.3,shadowRadius:4,elevation:4},
});
