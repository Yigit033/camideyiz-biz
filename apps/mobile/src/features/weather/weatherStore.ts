import {useCallback,useEffect,useSyncExternalStore} from 'react';
import {AppState} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import {
  isWeatherSeries,metnoForecastUrl,metnoUserAgent,nextWeatherRefresh,parseMetnoForecast,
  type WeatherPoint,type WeatherSeries,
} from '@camideyiz/core';

/**
 * One forecast for the whole app (the home tile and the weather screen
 * read the same one), kept on the phone and asked of MET Norway only as
 * its terms allow:
 * - never again before the answer's Expires (and If-Modified-Since then);
 * - only while the app is in the foreground and something on screen shows
 *   the weather;
 * - always with the app's own User-Agent.
 */
const CACHE_KEY='@camideyiz/weather/v1';
const TIMEOUT_MS=12_000;
/** After a failed request: try again no sooner than this. */
const RETRY_MS=60_000;
const CHECK_MS=60_000;

export type WeatherStatus='idle'|'loading'|'ready'|'offline';
type Kept={key:string;series:WeatherSeries;fetchedAt:number;refreshAt:number;lastModified:string|null};
type State={key:string|null;series:WeatherSeries|null;status:WeatherStatus;refreshing:boolean;fetching:boolean};

let state:State={key:null,series:null,status:'idle',refreshing:false,fetching:false};
let kept:Kept|null=null;
let restored:Promise<void>|null=null;
let inFlight:string|null=null;
let failedAt=0;
const listeners=new Set<()=>void>();

function set(next:Partial<State>){
  state={...state,...next};
  listeners.forEach(listener=>listener());
}
const subscribe=(listener:()=>void)=>{listeners.add(listener);return ()=>{listeners.delete(listener);};};
const snapshot=()=>state;

function keyOf(point:WeatherPoint):string{return metnoForecastUrl(point);}

function restore():Promise<void>{
  restored??=(async()=>{
    try{
      const raw=await AsyncStorage.getItem(CACHE_KEY);
      const value:unknown=raw?JSON.parse(raw):null;
      const v=value as Partial<Kept>|null;
      if(v&&typeof v.key==='string'&&isWeatherSeries(v.series)&&
         typeof v.fetchedAt==='number'&&typeof v.refreshAt==='number')
        kept={key:v.key,series:v.series,fetchedAt:v.fetchedAt,refreshAt:v.refreshAt,
          lastModified:typeof v.lastModified==='string'?v.lastModified:null};
    }catch{/* unreadable: ask MET */}
  })();
  return restored;
}

async function request(point:WeatherPoint,key:string,manual:boolean){
  if(inFlight===key)return;
  await restore();
  const now=Date.now();
  const same=kept?.key===key?kept:null;
  if(same&&state.key===key&&state.series!==same.series)set({series:same.series,status:'ready'});
  if(same&&now<same.refreshAt)return;
  if(!manual&&now-failedAt<RETRY_MS)return;
  // MET: no requests while the app is not in use.
  if(AppState.currentState==='background'||AppState.currentState==='inactive')return;
  inFlight=key;
  set({fetching:true,refreshing:manual,...(state.series?{}:{status:'loading' as const})});
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),TIMEOUT_MS);
  try{
    const headers:Record<string,string>={
      Accept:'application/json',
      'User-Agent':metnoUserAgent(Constants.expoConfig?.version??'1'),
    };
    if(same?.lastModified)headers['If-Modified-Since']=same.lastModified;
    const response=await fetch(key,{headers,signal:controller.signal});
    const fetchedAt=Date.now();
    const refreshAt=nextWeatherRefresh(fetchedAt,response.headers.get('expires'));
    let next:Kept;
    if(response.status===304&&same){
      next={...same,fetchedAt,refreshAt};
    }else if(response.ok){
      next={key,series:parseMetnoForecast(await response.json()),fetchedAt,refreshAt,
        lastModified:response.headers.get('last-modified')};
    }else throw new Error('MET HTTP '+response.status);
    kept=next;failedAt=0;
    AsyncStorage.setItem(CACHE_KEY,JSON.stringify(next)).catch(()=>undefined);
    if(state.key===key)set({series:next.series,status:'ready'});
  }catch{
    failedAt=Date.now();
    if(state.key===key&&!state.series)set({status:'offline'});
  }finally{
    clearTimeout(timer);
    inFlight=null;
    set({fetching:false,refreshing:false});
  }
}

/** Show the place's kept forecast at once, then ask MET if it is due. */
function select(point:WeatherPoint|null){
  const key=point?keyOf(point):null;
  if(key!==state.key){
    const same=kept?.key===key?kept:null;
    set({key,series:same?.series??null,status:key?(same?'ready':'loading'):'idle'});
  }
  if(point&&key)void request(point,key,false);
}

/**
 * The forecast for a point (a district centre). While mounted in the
 * foreground it checks once a minute whether MET's Expires has passed.
 */
export function useWeather(point:WeatherPoint|null){
  const value=useSyncExternalStore(subscribe,snapshot,snapshot);
  const latitude=point?.latitude,longitude=point?.longitude;
  useEffect(()=>{
    const here=latitude===undefined||longitude===undefined?null:{latitude,longitude};
    void restore().then(()=>select(here));
    const timer=setInterval(()=>select(here),CHECK_MS);
    const subscription=AppState.addEventListener('change',next=>{
      if(next==='active')select(here);
    });
    return ()=>{clearInterval(timer);subscription.remove();};
  },[latitude,longitude]);
  const refresh=useCallback(()=>{
    if(latitude===undefined||longitude===undefined)return;
    const here={latitude,longitude};
    void request(here,keyOf(here),true);
  },[latitude,longitude]);
  const current=point&&value.key===keyOf(point)?value:{...value,series:null,status:'idle' as const};
  return {series:current.series,status:current.status,refreshing:value.refreshing,fetching:value.fetching,refresh};
}
