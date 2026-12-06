import {useEffect,useSyncExternalStore} from 'react';
import {NativeModules,Platform} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_DIAL_STYLE,choosePrayerColor,choosePrayerInk,parsePrayerColorChoice,parsePrayerInkChoice,resolvePrayerInks,
  resolvePrayerPalette,widgetDialBadges,widgetPrayerPalette,
  type DialStyle,type PrayerColorChoice,type PrayerInkChoice,type PrayerInkMode,type PrayerInks,type PrayerKey,
  type PrayerPalette,
} from '@camideyiz/core';

/**
 * The person's prayer colours and the text on them (owner, 04.12.2026), one
 * state for the whole app: the dial, the prayer cards, the 30-day calendar
 * and the weather's prayer marks all repaint the moment one is chosen; the
 * Android widgets get them once the choice settles (core widgetPrayerPalette).
 *
 * Stored as the colour choice with the ink choice under `inks`, so a value
 * saved before inks existed reads as the same colours, Otomatik text.
 */
const KEY='@camideyiz/prayer-colors/v1';
type State={choice:PrayerColorChoice;inkChoice:PrayerInkChoice;palette:PrayerPalette;inks:PrayerInks};
let state:State=make({},{});
let loading:Promise<void>|null=null;
const listeners=new Set<()=>void>();

function make(choice:PrayerColorChoice,inkChoice:PrayerInkChoice):State{
  const palette=resolvePrayerPalette(choice);
  return {choice,inkChoice,palette,inks:resolvePrayerInks(palette,inkChoice)};
}
let saveTimer:ReturnType<typeof setTimeout>|null=null;
function set(choice:PrayerColorChoice,inkChoice:PrayerInkChoice,persist=true){
  state=make(choice,inkChoice);
  listeners.forEach(listener=>listener());
  if(!persist)return;
  // A slider sends many colours a second: keep only the one it rests on.
  if(saveTimer)clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>{
    saveTimer=null;
    AsyncStorage.setItem(KEY,JSON.stringify({...state.choice,inks:state.inkChoice})).catch(()=>undefined);
    sendToWidgets();
  },300);
}
/** The dial's cards as the person styled them (dialStyleStore hands them
 * over), so the dial widgets keep the home dial's look (owner, 06.12.2026). */
let dialStyle:DialStyle=DEFAULT_DIAL_STYLE;
let loaded=false;
export function setWidgetDialStyle(style:DialStyle){
  dialStyle=style;
  // Before the colours are read, load() sends both together.
  if(loaded)sendToWidgets();
}
/** The Android widgets paint with the same colours, inks and cards; the
 * bridge skips an unchanged palette, so this is free when nothing changed. */
function sendToWidgets(){
  if(Platform.OS!=='android')return;
  const bridge=NativeModules.CamideyizWidgetBridge as {
    setPrayerPalette?:(json:string)=>Promise<boolean>;
  }|undefined;
  if(typeof bridge?.setPrayerPalette!=='function')return;
  const badge=widgetDialBadges(state.palette,state.inks,dialStyle);
  bridge.setPrayerPalette(JSON.stringify({...widgetPrayerPalette(state.palette,state.inkChoice),badge}))
    .catch(()=>undefined);
}
function load(){
  loading??=(async()=>{
    try{
      const raw=await AsyncStorage.getItem(KEY);
      if(raw){
        const value=JSON.parse(raw) as unknown;
        set(parsePrayerColorChoice(value),
          parsePrayerInkChoice((value as {inks?:unknown}|null)?.inks),false);
      }
    }catch{/* unreadable: the app's own colours */}
    // A reinstalled or updated app tells the widgets once at start.
    loaded=true;
    sendToWidgets();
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
/** The inks on them: the badge text, and the icons / filled card text. */
export function usePrayerInks():PrayerInks{
  return useColorState().inks;
}
/** The settings screen: the choices and how to change them. */
export function usePrayerColorChoice(){
  const value=useColorState();
  return {
    ...value,
    choose(key:PrayerKey,hex:string){set(choosePrayerColor(state.choice,key,hex),state.inkChoice);},
    chooseInk(key:PrayerKey,mode:PrayerInkMode){set(state.choice,choosePrayerInk(state.inkChoice,key,mode));},
    applyPalette(colors:PrayerPalette){
      let next:PrayerColorChoice={};
      for(const [key,hex] of Object.entries(colors))next=choosePrayerColor(next,key as PrayerKey,hex);
      set(next,state.inkChoice);
    },
    /** One prayer back to the app's own colour and Otomatik text. */
    resetPrayer(key:PrayerKey){
      const choice={...state.choice},inkChoice={...state.inkChoice};
      delete choice[key];delete inkChoice[key];
      set(choice,inkChoice);
    },
    reset(){set({},{});},
  };
}
