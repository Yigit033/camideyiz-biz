import {useEffect,useMemo,useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import {weatherPointForPlace,type WeatherPoint} from '@camideyiz/core';
import {abroad,type PrayerPlaceSelection} from '@/features/prayer/prayerApi';

const PREFIX='@camideyiz/world-weather-point/v1/';

function validPoint(value:unknown):value is WeatherPoint{
  if(!value||typeof value!=='object')return false;
  const {latitude,longitude}=value as WeatherPoint;
  return Number.isFinite(latitude)&&Math.abs(latitude)<=90&&
    Number.isFinite(longitude)&&Math.abs(longitude)<=180;
}

/** Where a place's weather is asked for. Türkiye: the bundled district seat.
 * Abroad (Notlar-3 §1): the city's own coordinates, found once by the
 * phone's geocoder from its published name and kept for the next visits. */
export function usePlaceWeatherPoint(place:PrayerPlaceSelection|null):WeatherPoint|null{
  const builtIn=useMemo(()=>weatherPointForPlace(place),
    [place?.id,place?.stateId,place?.countryId]);
  const [found,setFound]=useState<{id:number;point:WeatherPoint}|null>(null);
  useEffect(()=>{
    if(!place||!abroad(place))return;
    let live=true;
    const key=PREFIX+place.id;
    (async()=>{
      const saved=await AsyncStorage.getItem(key).catch(()=>null);
      if(saved){
        try{
          const point:unknown=JSON.parse(saved);
          if(validPoint(point)){if(live)setFound({id:place.id,point});return;}
        }catch{/* A corrupted entry is looked up again. */}
      }
      const query=[place.name,place.stateName,place.countryName]
        .filter((part,index,all):part is string=>Boolean(part)&&all.indexOf(part)===index)
        .join(', ');
      const hit=(await Location.geocodeAsync(query))[0];
      if(!hit)return;
      const point={latitude:hit.latitude,longitude:hit.longitude};
      if(!validPoint(point))return;
      AsyncStorage.setItem(key,JSON.stringify(point)).catch(()=>undefined);
      if(live)setFound({id:place.id,point});
    })().catch(()=>undefined);
    return ()=>{live=false;};
  },[place?.id,place?.name,place?.stateName,place?.countryName]);
  if(builtIn)return builtIn;
  return found&&place&&found.id===place.id?found.point:null;
}
