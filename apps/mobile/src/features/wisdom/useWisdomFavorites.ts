import {useCallback,useEffect,useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {isWisdomItem,type WisdomItem} from '@camideyiz/core';

/** Saved verses and hadiths, whole (text, reference, link): the daily
 * content comes from Diyanet, so a saved item must not depend on the day
 * it was shown, and opens offline. */
const KEY='@camideyiz/wisdom-favorites/v4';
/** The retired 30-day catalog's saved ids (owner, 03.12.2026). */
const RETIRED_KEY='@camideyiz/wisdom-favorites/v3';
const MAX_SAVED=500;

export function useWisdomFavorites(){
  const [saved,setSaved]=useState<readonly WisdomItem[]>([]);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    let live=true;
    AsyncStorage.removeItem(RETIRED_KEY).catch(()=>undefined);
    AsyncStorage.getItem(KEY).then(raw=>{
      if(!live||!raw)return;
      try{
        const data:unknown=JSON.parse(raw);
        if(Array.isArray(data)){
          const seen=new Set<string>();
          setSaved(data.filter((item):item is WisdomItem=>{
            if(!isWisdomItem(item)||seen.has(item.id))return false;
            seen.add(item.id);return true;
          }).slice(0,MAX_SAVED));
        }
      }catch{/* ignore an unreadable store */}
    }).catch(()=>undefined).finally(()=>{if(live)setReady(true);});
    return ()=>{live=false;};
  },[]);
  // Persist only after the first load. Never perform IO from a React state
  // updater, which can be re-evaluated during concurrent rendering.
  useEffect(()=>{
    if(!ready)return;
    AsyncStorage.setItem(KEY,JSON.stringify(saved)).catch(()=>undefined);
  },[ready,saved]);
  const isSaved=useCallback((id:string)=>saved.some(item=>item.id===id),[saved]);
  const toggle=useCallback((item:WisdomItem)=>{
    if(!ready||!isWisdomItem(item))return;
    setSaved(old=>old.some(x=>x.id===item.id)
      ?old.filter(x=>x.id!==item.id)
      :[item,...old].slice(0,MAX_SAVED));
  },[ready]);
  return {saved,ready,isSaved,toggle};
}
