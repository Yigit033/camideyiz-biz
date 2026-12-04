import {useEffect,useSyncExternalStore} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  choosePrayerColor,parsePrayerColorChoice,resolvePrayerPalette,
  type PrayerColorChoice,type PrayerKey,type PrayerPalette,
} from '@camideyiz/core';

/**
 * The person's prayer colours (owner, 04.12.2026), one state for the whole
 * app: the dial, the prayer cards, the 30-day calendar and the weather's
 * prayer marks all repaint the moment a colour is chosen.
 */
const KEY='@camideyiz/prayer-colors/v1';
type State={choice:PrayerColorChoice;palette:PrayerPalette};
let state:State={choice:{},palette:resolvePrayerPalette(null)};
let loading:Promise<void>|null=null;
const listeners=new Set<()=>void>();

let saveTimer:ReturnType<typeof setTimeout>|null=null;
function set(choice:PrayerColorChoice,persist=true){
  state={choice,palette:resolvePrayerPalette(choice)};
  listeners.forEach(listener=>listener());
  if(!persist)return;
  // A slider sends many colours a second: keep only the one it rests on.
  if(saveTimer)clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>{
    saveTimer=null;
    AsyncStorage.setItem(KEY,JSON.stringify(state.choice)).catch(()=>undefined);
  },300);
}
function load(){
  loading??=(async()=>{
    try{
      const raw=await AsyncStorage.getItem(KEY);
      if(raw)set(parsePrayerColorChoice(JSON.parse(raw) as unknown),false);
    }catch{/* unreadable: the app's own colours */}
  })();
  return loading;
}
const subscribe=(listener:()=>void)=>{listeners.add(listener);return ()=>{listeners.delete(listener);};};
const snapshot=()=>state;

function useColorState(){
  const value=useSyncExternalStore(subscribe,snapshot,snapshot);
  useEffect(()=>{void load();},[]);
  return value;
}
/** The six colours to paint with. */
export function usePrayerPalette():PrayerPalette{
  return useColorState().palette;
}
/** The settings screen: the choice and how to change it. */
export function usePrayerColorChoice(){
  const value=useColorState();
  return {
    ...value,
    choose(key:PrayerKey,hex:string){set(choosePrayerColor(state.choice,key,hex));},
    applyPalette(colors:PrayerPalette){
      let next:PrayerColorChoice={};
      for(const [key,hex] of Object.entries(colors))next=choosePrayerColor(next,key as PrayerKey,hex);
      set(next);
    },
    reset(){set({});},
  };
}
