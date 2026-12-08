import AsyncStorage from '@react-native-async-storage/async-storage';
import {createContext,useContext,useEffect,useMemo,useState,type PropsWithChildren} from 'react';
import {NativeModules,Platform,useColorScheme} from 'react-native';
import {type ColorTokens,type ThemeMode,darkTokens,lightTokens} from './tokens';
type AppTheme={colors:ColorTokens;mode:ThemeMode;setMode:(mode:ThemeMode)=>void};
const ThemeContext=createContext<AppTheme|null>(null);
const KEY='@camideyiz/theme/v1';
/**
 * Owner (08.12.2026, Notlar-2 §1): Görünüm has two choices, Açık and Koyu.
 * Whoever has not chosen yet (a first launch, or the former "Telefona göre")
 * keeps the look the phone shows that moment, saved as their own choice, so
 * nothing changes under them and nothing changes later by itself.
 */
export function ThemeProvider({children}:PropsWithChildren) {
  const phone=useColorScheme()==='dark'?'dark':'light';
  const [mode,updateMode]=useState<ThemeMode>(phone);
  const [hydrated,setHydrated]=useState(false);
  useEffect(()=>{
    let active=true;
    AsyncStorage.getItem(KEY).then(stored=>{
      if(!active)return;
      if(stored==='light'||stored==='dark'){updateMode(stored);return;}
      updateMode(phone);
      AsyncStorage.setItem(KEY,phone).catch(()=>undefined);
    }).catch(()=>undefined).finally(()=>{if(active)setHydrated(true);});
    return ()=>{active=false;};
    // The phone's look is read once, when the saved choice is loaded.
  },[]);
  const setMode=(next:ThemeMode)=>{
    updateMode(next);
    AsyncStorage.setItem(KEY,next).catch(()=>undefined);
  };
  const resolved=mode;
  useEffect(()=>{
    // Native appearance is persisted only after user settings are loaded.
    // The bridge skips unchanged values and performs all widget repaint work
    // on its existing background queue: no calendar re-fetch or main-thread IO.
    if(!hydrated||Platform.OS!=='android')return;
    const native=NativeModules.CamideyizWidgetBridge as {
      setAppearance?:(mode:ThemeMode,resolved:'light'|'dark')=>Promise<boolean>;
    }|undefined;
    if(typeof native?.setAppearance==='function')
      native.setAppearance(mode,resolved).catch(()=>undefined);
  },[hydrated,mode,resolved]);
  const value=useMemo(()=>({colors:resolved==='dark'?darkTokens:lightTokens,mode,setMode}),[mode,resolved]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export function useAppTheme():AppTheme {
  const context=useContext(ThemeContext);
  if(!context) throw new Error('useAppTheme must be used inside ThemeProvider');
  return context;
}
