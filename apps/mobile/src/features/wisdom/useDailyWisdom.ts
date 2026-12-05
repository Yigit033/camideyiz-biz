import {useCallback,useEffect,useRef,useState} from 'react';
import {AppState} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DIYANET_DAILY_CONTENT_URL,isDailyWisdom,isDiyanetContentForDate,parseDiyanetDailyContent,
  type DailyWisdom,type DiyanetDailyWisdom,
} from '@camideyiz/core';

const CACHE_KEY='@camideyiz/daily-wisdom/v1';
const TIMEOUT_MS=10_000;

export type DailyWisdomStatus=
  /** Nothing to show yet; Diyanet is being asked. */
  |'loading'
  /** Content on screen (today's, or the last one while today's is coming). */
  |'ready'
  /** Nothing stored and Diyanet out of reach. */
  |'offline';

async function fetchDailyWisdom(dateISO:string):Promise<DiyanetDailyWisdom>{
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),TIMEOUT_MS);
  try{
    const response=await fetch(DIYANET_DAILY_CONTENT_URL,{
      headers:{Accept:'application/json'},signal:controller.signal,
    });
    if(!response.ok)throw new Error('Diyanet daily content HTTP '+response.status);
    return parseDiyanetDailyContent(await response.json(),dateISO);
  }finally{clearTimeout(timer);}
}

/**
 * The day's verse and hadith from Diyanet (owner, 03.12.2026). Asked once
 * per day (Istanbul date) and kept, so the cards open instantly and work
 * offline; until today's arrives the last day's stays on screen. A failed
 * request is retried when the app comes back to the foreground or on tap.
 */
export function useDailyWisdom(dateISO:string){
  const [wisdom,setWisdom]=useState<DailyWisdom|null>(null);
  const [status,setStatus]=useState<DailyWisdomStatus>('loading');
  const [attempt,setAttempt]=useState(0);
  const current=useRef(false);

  useEffect(()=>{
    let live=true;
    current.current=false;
    void (async()=>{
      let stored:DailyWisdom|null=null;
      try{
        const raw=await AsyncStorage.getItem(CACHE_KEY);
        const value:unknown=raw?JSON.parse(raw):null;
        if(isDailyWisdom(value))stored=value;
      }catch{/* unreadable cache: ask Diyanet */}
      if(!live)return;
      if(stored){setWisdom(stored);setStatus('ready');}
      if(stored?.dateISO===dateISO){current.current=true;return;}
      if(!stored)setStatus('loading');
      try{
        const fetched=await fetchDailyWisdom(dateISO);
        if(!live)return;
        const today:DailyWisdom={dateISO,verse:fetched.verse,hadith:fetched.hadith};
        setWisdom(today);setStatus('ready');
        // Still yesterday's around midnight: show it, ask again later.
        if(!isDiyanetContentForDate(fetched,dateISO))return;
        current.current=true;
        AsyncStorage.setItem(CACHE_KEY,JSON.stringify(today)).catch(()=>undefined);
      }catch{
        if(live&&!stored)setStatus('offline');
      }
    })();
    return ()=>{live=false;};
  },[dateISO,attempt]);

  const retry=useCallback(()=>{
    if(!current.current)setAttempt(value=>value+1);
  },[]);
  // Back in the foreground without today's content: ask again.
  useEffect(()=>{
    const subscription=AppState.addEventListener('change',state=>{
      if(state==='active')retry();
    });
    return ()=>subscription.remove();
  },[retry]);

  return {wisdom,status,retry};
}
