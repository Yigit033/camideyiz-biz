import {memo,useMemo,useState} from 'react';
import {Alert,Linking,Pressable,Text,View,useWindowDimensions} from 'react-native';
import {Feather} from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {CamideyizBrandLogo} from '@/components/CamideyizBrandLogo';
import {HomeWeatherTile} from '@/features/weather/HomeWeatherTile';
import {useAppTheme} from '@/theme/ThemeProvider';
import {DIAL_MODES,wallClockFormat} from '@camideyiz/core';
import {abroad,type PrayerPlaceSelection} from './prayerApi';
import type {PrayerPlaceMode} from './usePrayerSource';
import type {DevicePlaceStatus} from './useDevicePrayerLocation';
import {useDialMode} from './dialStyleStore';
import {DialModeGlyph} from './DialModeGlyph';

/** The clock tile never gets narrower than "23:59" needs. */
const HEADER_MIN_CLOCK=56;
/** Owner (04.12.2026, his sketch): the right half holds the weather and
 * the clock, the weather wider; (Notlar-3 §3, 09.12.2026) with its first word
 * gone the clock narrows and the dial switch takes the room. */
const HEADER_CLOCK_SHARE=.38;
/** Owner (06.12.2026): the dial switch at the row's right end; each tap
 * brings the next dial (core nextDialMode), round the four (Notlar-2);
 * wider (Notlar-3 §3). */
const HEADER_DIAL_SWITCH={width:38,small:32} as const;

/** One HH:MM formatter per zone; building one each minute costs a JS frame on Hermes. */
const clockFormats=new Map<string,Intl.DateTimeFormat>();
function clockFormat(zone:string):Intl.DateTimeFormat{
  let format=clockFormats.get(zone);
  if(!format){
    format=new Intl.DateTimeFormat('tr-TR',{
      hour:'2-digit',minute:'2-digit',hour12:false,timeZone:zone,
    });
    clockFormats.set(zone,format);
  }
  return format;
}

/**
 * Premium home header: brand, then one row: the city/district selector on
 * the left half; today's weather (a tap opens the forecast) and the local
 * clock on the right half (owner, 04.12.2026). Theme and alerts live in
 * the "Diğer" tab. The GPS control stays distinct from the manual choice.
 */
export const HomeBrandHeader=memo(function HomeBrandHeader({
  place,onOpenLocation,onEnableAutoLocation,locationMode,autoLocationStatus,
  compact=false,now,timezone='Europe/Istanbul',
}:{
  place:PrayerPlaceSelection|null;
  onOpenLocation:()=>void;
  onEnableAutoLocation:()=>Promise<void>|void;
  locationMode:PrayerPlaceMode|'booting';
  autoLocationStatus:DevicePlaceStatus;
  compact?:boolean;
  now:Date;
  timezone?:string;
}){
  const {colors}=useAppTheme();
  const dial=useDialMode();
  const {width:screenWidth}=useWindowDimensions();
  const small=screenWidth<355;
  const dark=colors.isDark;
  const minute=Math.floor(now.getTime()/60000);
  const localClock=useMemo(()=>{
    // A place abroad prints its own published offset (Notlar-3 §1).
    const format=(zone:string)=>{
      const wall=wallClockFormat(now,zone);
      return clockFormat(wall.timeZone).format(wall.date);
    };
    try{return format(timezone);}
    catch{return format('Europe/Istanbul');}
  },[minute,timezone]);

  // Abroad (Notlar-3 §1): the city, then its country.
  const away=abroad(place);
  const district=place
    ?!away&&place.name.toLocaleLowerCase('tr-TR')===place.stateName.toLocaleLowerCase('tr-TR')
      ?'İl merkezi':place.name
    :'İl / ilçe seç';
  const placeRegion=place?(away?place.countryName??place.stateName:place.stateName):null;
  // Short, whole messages: the line never ends in "…" on any phone.
  const autoIssue=locationMode==='auto'&&autoLocationStatus!=='active'&&
    autoLocationStatus!=='locating';
  const region=locationMode==='auto'
    ?autoLocationStatus==='active'
      ?'Otomatik · '+(placeRegion??'Konum')
      :autoLocationStatus==='locating'
        ?'Konum bulunuyor…'
        :autoLocationStatus==='permission-denied'
          ?'Konum izni gerekli'
          :autoLocationStatus==='unlisted'
            ?'İlçeni listeden seç'
            :autoLocationStatus==='location-off'
              ?'Konum kapalı'
              :autoLocationStatus==='precise-needed'
                ?'Hassas konum gerekli'
                :'Konum alınamadı'
    :placeRegion??'Konum';

  // One tile for the whole row: location, weather and local time share the
  // same height, corner and border, and sit on one baseline.
  const tile={height:small?54:58,borderRadius:16,borderWidth:1} as const;
  const tileSurface=dark?'rgba(13,47,72,.93)':'rgba(255,255,255,.88)';
  // Owner (29.11.2026): the gap after the location is centred on the
  // screen's middle line, every gap in the row is the same, and the row's
  // two outer margins are equal (the screen's content padding). So the
  // location takes exactly half the row minus half a gap; the weather, the
  // clock and the dial switch (owner, 06.12.2026) share the other half.
  const gap=small?5:7;
  const [rowWidth,setRowWidth]=useState(0);
  const row=rowWidth>0?rowWidth:screenWidth-22;
  const half=(row-gap)/2;
  const switchWidth=small?HEADER_DIAL_SWITCH.small:HEADER_DIAL_SWITCH.width;
  const rest=half-2*gap-switchWidth;
  const timeWidth=Math.max(HEADER_MIN_CLOCK,Math.round(rest*HEADER_CLOCK_SHARE));
  const weatherWidth=rest-timeWidth;
  const shownDial=DIAL_MODES.find(item=>item.id===dial.mode)!;
  const switchOn=dark?'#F2D79E':'#7A5620',switchOff=dark?'rgba(219,203,165,.38)':'rgba(136,101,44,.34)';
  // Location texts in grey (owner): the place reads quietly beside the clock.
  const placeInk=dark?'#C3D0DA':'#55635D';
  return <View style={{gap:compact?6:7,paddingTop:compact?0:2,marginBottom:2}}>
    {/* The mark's three heads reach the top of its image, so their room is
        explicit padding (not a centred fixed-height box) and nothing clips:
        heads ~22pt under the status bar (14 compact), wordmark ~12pt (10)
        above the location row. */}
    <View style={{alignItems:'center',overflow:'visible',
      paddingTop:compact?5:7,paddingBottom:compact?3:4}}>
      <CamideyizBrandLogo compact={compact}/>
    </View>

    <View style={{flexDirection:'row',alignItems:'center',gap}}
      onLayout={event=>{
        const next=Math.round(event.nativeEvent.layout.width);
        if(next!==rowWidth)setRowWidth(next);
      }}>
      <View style={{
        ...tile,width:half,minWidth:0,
        borderColor:colors.border,backgroundColor:tileSurface,
        paddingHorizontal:small?6:8,alignItems:'center',flexDirection:'row',
        gap:small?5:7,
      }}>
        <Pressable accessibilityRole="button"
          accessibilityLabel={locationMode==='auto'
            ?autoLocationStatus==='unlisted'?'İlçeni listeden seç'
              :autoLocationStatus==='location-off'?'Konumu aç'
              :autoLocationStatus==='precise-needed'?'Hassas konuma izin ver'
              :'Otomatik konumu yeniden bul'
            :'GPS ile konumumu otomatik bul'}
          onPress={()=>{
            // GPS found a district without a calendar of its own: pick one.
            if(locationMode==='auto'&&autoLocationStatus==='unlisted'){
              onOpenLocation();return;
            }
            if(locationMode==='auto'&&autoLocationStatus==='permission-denied'){
              Alert.alert('Konum izni gerekli',
                'İlçeni otomatik bulabilmek için telefonun konum iznine ihtiyacımız var.',
                [{text:'İlçeyi elle seç',onPress:onOpenLocation},
                 {text:'Ayarları aç',onPress:()=>{
                   void Linking.openSettings().catch(()=>undefined);
                 }}]);
              return;
            }
            if(locationMode==='auto'&&autoLocationStatus==='precise-needed'){
              Alert.alert('Hassas konum gerekli',
                'İlçeni doğru bulabilmek için konum izninde hassas konumu aç.',
                [{text:'İlçeyi elle seç',onPress:onOpenLocation},
                 {text:'Ayarları aç',onPress:()=>{
                   void Linking.openSettings().catch(()=>undefined);
                 }},
                 {text:'İzin ver',onPress:()=>{
                   void Promise.resolve(onEnableAutoLocation()).catch(()=>undefined);
                 }}]);
              return;
            }
            // Location off: the tap restarts auto-location, which shows the
            // system "turn on location" sheet.
            void Promise.resolve(onEnableAutoLocation()).catch(()=>{
              Alert.alert('Konum başlatılamadı',
                'Tekrar deneyebilir veya il ve ilçeyi elle seçebilirsin.');
            });
          }}
          hitSlop={6}
          style={{width:small?32:36,height:small?38:40,borderRadius:12,
            alignItems:'center',justifyContent:'center',
            backgroundColor:locationMode==='auto'
              ?(dark?'rgba(28,103,145,.75)':'#E1F4E9'):colors.soft}}>
          <Feather name={locationMode==='auto'?'crosshair':'map-pin'}
            size={17} color={colors.emerald}/>
        </Pressable>
        <Pressable accessibilityRole="button"
          accessibilityLabel={place
            ?away?place.name+', '+(placeRegion??'')+' namaz vakitleri. Konumu değiştirmek için dokun.'
            :place.stateName+' ilinin '+place.name+
              ' namaz vakitleri. İl veya ilçeyi değiştirmek için dokun.'
            :'Namaz vakitleri için il veya ilçe seç'}
          onPress={onOpenLocation}
          hitSlop={{top:7,bottom:7,right:4}}
          style={{flex:1,minWidth:0,flexDirection:'row',
            alignItems:'center',alignSelf:'stretch',gap:3}}>
          <View style={{flex:1,minWidth:0,gap:3}}>
            <Text style={{fontSize:small?10:10.5,lineHeight:small?12.5:13,
              fontWeight:'800',letterSpacing:.1,
              color:autoIssue?colors.gold:colors.muted}}
              numberOfLines={2} adjustsFontSizeToFit minimumFontScale={.85}>{region}</Text>
            <Text style={{fontSize:small?12.5:14,fontWeight:'800',
              color:placeInk}} numberOfLines={1}
              adjustsFontSizeToFit minimumFontScale={.78}>{district}</Text>
          </View>
          <Feather name="chevron-down" size={small?13:15} color={colors.gold}/>
        </Pressable>
      </View>

      <HomeWeatherTile place={place} width={weatherWidth} height={tile.height}
        radius={tile.borderRadius} dark={dark} small={small} now={now} timezone={timezone}/>

      <View accessible accessibilityLabel={'Saat '+localClock}
        style={{
          ...tile,width:timeWidth,
          borderColor:dark?'rgba(212,185,126,.46)':'#D6B97E',
          backgroundColor:dark?'rgba(16,48,71,.94)':'#FBF2DE',
          alignItems:'center',justifyContent:'center',gap:4,
          paddingHorizontal:3,
        }}>
        {/* Notlar-3 §3 (owner, 09.12.2026): "SAAT" alone, the icon close to
            it, the pair centred in the tile. */}
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:2}}>
          <Feather name="clock" size={small?9.5:10} color={dark?'#D8BE85':'#88652C'}/>
          <Text numberOfLines={1} style={{
            color:dark?'#DBCBA5':'#88652C',fontSize:small?7.5:8.2,
            fontWeight:'800',letterSpacing:.4,
          }}>SAAT</Text>
        </View>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.85} style={{
          fontVariant:['tabular-nums'],fontSize:small?14:16,
          lineHeight:small?19:21,fontWeight:'900',letterSpacing:.45,
          color:dark?'#FFF0CC':'#64461F',
        }}>{localClock}</Text>
      </View>

      {/* The four little dials stacked (Notlar-2, 08.12.2026), the one
          shown lit; a tap anywhere on the tile brings the next. */}
      <Pressable accessibilityRole="button" accessibilityLabel={'Çember: '+shownDial.name}
        accessibilityHint="Sıradaki çembere geçer"
        onPress={()=>{
          Haptics.selectionAsync().catch(()=>undefined);
          dial.next();
        }}
        hitSlop={{top:6,bottom:6,right:6}}
        style={({pressed})=>({
          ...tile,width:switchWidth,
          borderColor:dark?'rgba(212,185,126,.46)':'#D6B97E',
          backgroundColor:dark?'rgba(16,48,71,.94)':'#FBF2DE',
          alignItems:'center',justifyContent:'center',gap:1,
          opacity:pressed?.78:1,
        })}>
        {/* Notlar-3 §3: no plate behind the dial shown; only its colour. */}
        {DIAL_MODES.map(item=>{
          const on=item.id===dial.mode;
          return <View key={item.id} style={{
            width:switchWidth-6,height:(tile.height-8)/4,
            alignItems:'center',justifyContent:'center',
          }}>
            <DialModeGlyph mode={item.id} size={small?12:13} color={on?switchOn:switchOff}/>
          </View>;
        })}
      </Pressable>
    </View>
  </View>;
});
