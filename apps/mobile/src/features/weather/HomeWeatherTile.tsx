import {memo,useMemo} from 'react';
import {Pressable,Text,View} from 'react-native';
import {router} from 'expo-router';
import {formatTemperature,weatherCondition,weatherPointForPlace,weatherView} from '@camideyiz/core';
import type {PrayerPlaceSelection} from '@/features/prayer/prayerApi';
import {WeatherGlyph} from './WeatherGlyph';
import {useWeather} from './weatherStore';

/** While nothing is known yet: a quiet cloud, never a made-up figure. */
const QUIET=weatherCondition('cloudy');

/**
 * Home's weather tile (owner, 04.12.2026): today's temperature and look
 * beside the location; a tap opens the full forecast.
 */
export const HomeWeatherTile=memo(function HomeWeatherTile({
  place,width,height,radius,dark,small,now,timezone,
}:{
  place:PrayerPlaceSelection|null;width:number;height:number;radius:number;
  dark:boolean;small:boolean;now:Date;timezone:string;
}){
  const point=useMemo(()=>weatherPointForPlace(place),[place?.id,place?.stateId]);
  const {series}=useWeather(point);
  const minute=Math.floor(now.getTime()/60000);
  const view=useMemo(()=>series?weatherView(series,now.getTime(),timezone,1):null,
    [series,minute,timezone]);
  const temperature=view?formatTemperature(view.now.temp):'–°';
  const glyph=Math.min(height-18,small?30:34);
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
      flexDirection:'row',alignItems:'center',justifyContent:'center',
      gap:small?2:5,paddingHorizontal:small?4:7,opacity:pressed?.82:1,
    })}>
    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.8} style={{
      fontVariant:['tabular-nums'],fontSize:small?20:23,lineHeight:small?26:29,
      fontWeight:'600',letterSpacing:-.2,
      color:view?(dark?'#F2F7FB':'#152821'):(dark?'#7F9AB0':'#9AA9A2'),
    }}>{temperature}</Text>
    <View style={{opacity:view?1:.55}}>
      <WeatherGlyph condition={view?.now.condition??QUIET} size={glyph} dark={dark}/>
    </View>
  </Pressable>;
});
