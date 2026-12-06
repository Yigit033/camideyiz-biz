import {useEffect,useSyncExternalStore} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_DIAL_STYLE,applyDialTextPreset,copyDialBadgeToAll,parseDialStyle,resetDialBadge,
  setDialBadgeColor,setDialColor,setDialFont,
  type DialBadgePart,type DialCenterPart,type DialFont,type DialStyle,type DialTextPart,type PrayerKey,
} from '@camideyiz/core';
import {setWidgetDialStyle} from './prayerPaletteStore';

/**
 * The dial's own look (owner, 06.12.2026, core dialStyle): one state for
 * the whole app, so the home dial and the Vakit Renkleri preview repaint the
 * moment a piece is chosen. Only what differs from Otomatik is stored.
 */
const KEY='@camideyiz/dial-style/v1';
let state:DialStyle=DEFAULT_DIAL_STYLE;
let loading:Promise<void>|null=null;
const listeners=new Set<()=>void>();
let saveTimer:ReturnType<typeof setTimeout>|null=null;

function set(next:DialStyle,persist=true){
  state=next;
  listeners.forEach(listener=>listener());
  if(!persist)return;
  // A slider sends many colours a second: keep only the one it rests on.
  if(saveTimer)clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>{
    saveTimer=null;
    AsyncStorage.setItem(KEY,JSON.stringify(state)).catch(()=>undefined);
    setWidgetDialStyle(state);
  },300);
}
function load(){
  loading??=(async()=>{
    try{
      const raw=await AsyncStorage.getItem(KEY);
      if(raw){
        set(parseDialStyle(JSON.parse(raw) as unknown),false);
        // The dial widgets keep the home dial's cards.
        setWidgetDialStyle(state);
      }
    }catch{/* unreadable: the app's own look */}
  })();
  return loading;
}
const subscribe=(listener:()=>void)=>{listeners.add(listener);return ()=>{listeners.delete(listener);};};
const snapshot=()=>state;

/** The dial's look to paint with. */
export function useDialStyle():DialStyle{
  const value=useSyncExternalStore(subscribe,snapshot,snapshot);
  useEffect(()=>{void load();},[]);
  return value;
}
/** The settings screen: the look and how to change it. */
export function useDialStyleChoice(){
  const style=useDialStyle();
  return {
    style,
    setBadge(key:PrayerKey,part:DialBadgePart,hex:string|null){set(setDialBadgeColor(state,key,part,hex));},
    textPreset(key:PrayerKey,id:string){set(applyDialTextPreset(state,key,id));},
    copyToAll(key:PrayerKey){set(copyDialBadgeToAll(state,key));},
    resetBadge(key:PrayerKey){set(resetDialBadge(state,key));},
    setColor(part:DialCenterPart,hex:string|null){set(setDialColor(state,part,hex));},
    setFont(part:DialTextPart,font:DialFont){set(setDialFont(state,part,font));},
    reset(){set(DEFAULT_DIAL_STYLE);},
  };
}
