import {memo,useMemo} from 'react';
import {Pressable,Text,View} from 'react-native';
import {router} from 'expo-router';
import {formatTemperature,weatherCondition,weatherView} from '@camideyiz/core';
import type {PrayerPlaceSelection} from '@/features/prayer/prayerApi';
import {WeatherGlyph} from './WeatherGlyph';
import {useWeather} from './weatherStore';
import {usePlaceWeatherPoint} from './usePlaceWeatherPoint';

/** While nothing is known yet: a quiet cloud, never a made-up figure. */
const QUIET=weatherCondition('cloudy');

/**
 * Home's weather tile (owner, 04.12.2026): today's temperature and look
 * beside the location; a tap opens the full forecast. Owner (06.12.2026):
 * the tile is split down its middle, the degree centred in the left half,
 * the sky's look in the right.
 */
export const HomeWeatherTile=memo(function HomeWeatherTile({
  place,width,height,radius,dark,small,now,timezone,
}:{
  place:PrayerPlaceSelection|null;width:number;height:number;radius:number;
  dark:boolean;small:boolean;now:Date;timezone:string;
}){
  const point=usePlaceWeatherPoint(place);
  const {series}=useWeather(point);
  const minute=Math.floor(now.getTime()/60000);
  const view=useMemo(()=>series?weatherView(series,now.getTime(),timezone,1):null,
    [series,minute,timezone]);
  const temperature=view?formatTemperature(view.now.temp):'–°';
  // The glyph fits its half of the tile.
  const glyph=Math.min(height-18,small?30:34,Math.max(18,width/2-(small?4:6)));
  return <Pressable accessibilityRole="button"
    accessibilityLabel={view
      ?'Hava durumu: '+temperature.replace('°',' derece')+', '+view.now.condition.label.toLocaleLowerCase('tr-TR')+
        '. Saatlik ve günlük tahmin için dokun.'
      :'Hava durumu. Saatlik ve günlük tahmin için dokun.'}
    onPress={()=>router.push('/weather')}
    style={({pressed})=>({
      width,height,borderRadius:radius,borderWidth:1,
      borderColor:dark?'rgba(32,182,235,.36)':'#CFE3DA',
      backgroundColor:dark?'rgba(12,49,77,.94)':'#F3FAF6',
      flexDirection:'row',alignItems:'center',
      paddingHorizontal:small?2:4,opacity:pressed?.82:1,
    })}>
    <View style={{flex:1,minWidth:0,alignItems:'center',justifyContent:'center'}}>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.58} style={{
        fontVariant:['tabular-nums'],fontSize:small?20:23,lineHeight:small?26:29,
        fontWeight:'600',letterSpacing:-.2,textAlign:'center',
        color:view?(dark?'#F2F7FB':'#152821'):(dark?'#7F9AB0':'#9AA9A2'),
      }}>{temperature}</Text>
    </View>
    <View style={{flex:1,minWidth:0,alignItems:'center',justifyContent:'center',opacity:view?1:.55}}>
      <WeatherGlyph condition={view?.now.condition??QUIET} size={glyph} dark={dark}/>
    </View>
  </Pressable>;
});
