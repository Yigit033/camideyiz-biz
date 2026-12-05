import {useEffect,useSyncExternalStore} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import {
  TESBIHAT,TESBIHAT_START,ZIKIRLER,ZIKIR_TARGETS,isTesbihatProgress,
  tesbihatSkip,tesbihatTap,tesbihatUndo,type TesbihatProgress,type ZikirTarget,
} from '@camideyiz/core';

/**
 * The tesbihat and the free zikir counter, one state for the home card and
 * the zikir screen, kept on the phone: leaving mid-way and coming back
 * resumes; a new day starts a fresh tesbihat and a fresh daily tally.
 */
const KEY='@camideyiz/devotion/v1';

export type DevotionState={
  ready:boolean;
  dayISO:string;
  tesbihat:TesbihatProgress;
  /** Tesbihat completed today. */
  completedToday:number;
  zikir:{id:string;target:ZikirTarget;count:number;rounds:number};
};

function today(){
  const now=new Date();
  return now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
}
const FRESH_ZIKIR={id:ZIKIRLER[0].id,target:33 as ZikirTarget,count:0,rounds:0};
let state:DevotionState={ready:false,dayISO:today(),tesbihat:TESBIHAT_START,completedToday:0,zikir:FRESH_ZIKIR};
const listeners=new Set<()=>void>();
let loading:Promise<void>|null=null;

function emit(next:DevotionState,persist=true){
  state=next;
  listeners.forEach(listener=>listener());
  if(persist){
    const {ready:_,...kept}=next;
    AsyncStorage.setItem(KEY,JSON.stringify(kept)).catch(()=>undefined);
  }
}
/** A new day: fresh tesbihat and tally; the free counter's choice stays. */
function rolled(current:DevotionState):DevotionState{
  const day=today();
  return current.dayISO===day?current
    :{...current,dayISO:day,tesbihat:TESBIHAT_START,completedToday:0,zikir:{...current.zikir,count:0,rounds:0}};
}
function load(){
  loading??=(async()=>{
    let next:DevotionState={...state,ready:true};
    try{
      const raw=await AsyncStorage.getItem(KEY);
      const v=raw?JSON.parse(raw) as Partial<DevotionState>:null;
      const zikir=v?.zikir;
      if(v&&typeof v.dayISO==='string'&&isTesbihatProgress(v.tesbihat)&&
         Number.isInteger(v.completedToday)&&zikir&&ZIKIRLER.some(z=>z.id===zikir.id)&&
         (ZIKIR_TARGETS as readonly number[]).includes(zikir.target)&&
         Number.isInteger(zikir.count)&&zikir.count>=0&&Number.isInteger(zikir.rounds)&&zikir.rounds>=0)
        next={ready:true,dayISO:v.dayISO,tesbihat:v.tesbihat,completedToday:v.completedToday as number,
          zikir:{id:zikir.id,target:zikir.target,count:zikir.count,rounds:zikir.rounds}};
    }catch{/* unreadable: start fresh */}
    emit(rolled(next),false);
  })();
  return loading;
}

const subscribe=(listener:()=>void)=>{listeners.add(listener);return ()=>{listeners.delete(listener);};};
const snapshot=()=>state;

export function useDevotion():DevotionState{
  const value=useSyncExternalStore(subscribe,snapshot,snapshot);
  useEffect(()=>{
    void load().then(()=>{if(state.dayISO!==today())emit(rolled(state));});
  },[]);
  return value;
}

const tick=()=>{Haptics.selectionAsync().catch(()=>undefined);};
const stepDone=()=>{Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(()=>undefined);};
const allDone=()=>{Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(()=>undefined);};

function moveTesbihat(next:TesbihatProgress){
  const current=rolled(state);
  const finished=!current.tesbihat.done&&next.done;
  if(finished)allDone();
  else if(next.step!==current.tesbihat.step)stepDone();
  else tick();
  emit({...current,tesbihat:next,completedToday:current.completedToday+(finished?1:0)});
}

export const devotion={
  tap(){if(!rolled(state).tesbihat.done)moveTesbihat(tesbihatTap(rolled(state).tesbihat));},
  skip(){if(!rolled(state).tesbihat.done)moveTesbihat(tesbihatSkip(rolled(state).tesbihat));},
  undo(){
    const current=rolled(state);
    const next=tesbihatUndo(current.tesbihat);
    tick();
    // Undoing the last word takes the completion back out of the tally.
    emit({...current,tesbihat:next,
      completedToday:current.completedToday-(current.tesbihat.done&&!next.done?1:0)});
  },
  restart(){stepDone();emit({...rolled(state),tesbihat:TESBIHAT_START});},
  zikirTap(){
    const current=rolled(state);
    const {target}=current.zikir;
    const count=current.zikir.count+1;
    const round=target>0&&count%target===0;
    if(round)allDone();else tick();
    emit({...current,zikir:{...current.zikir,count,rounds:current.zikir.rounds+(round?1:0)}});
  },
  zikirUndo(){
    const current=rolled(state);
    if(current.zikir.count===0)return;
    const {target,count}=current.zikir;
    tick();
    emit({...current,zikir:{...current.zikir,count:count-1,
      rounds:current.zikir.rounds-(target>0&&count%target===0?1:0)}});
  },
  zikirReset(){stepDone();emit({...rolled(state),zikir:{...state.zikir,count:0,rounds:0}});},
  chooseZikir(id:string){
    if(!ZIKIRLER.some(zikir=>zikir.id===id)||state.zikir.id===id)return;
    tick();
    emit({...rolled(state),zikir:{...state.zikir,id,count:0,rounds:0}});
  },
  chooseTarget(target:ZikirTarget){
    if(state.zikir.target===target)return;
    tick();
    emit({...rolled(state),zikir:{...state.zikir,target,count:0,rounds:0}});
  },
};

export const TESBIHAT_TOTAL=TESBIHAT.reduce((sum,step)=>sum+step.count,0);
