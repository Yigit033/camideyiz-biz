import {useCallback,useEffect,useState} from 'react';
import {AppState,NativeModules,Platform,Pressable,StyleSheet,Text,View} from 'react-native';
import {Feather} from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useAppTheme} from '@/theme/ThemeProvider';
import {getExactAlarmAccess,requestExactAlarmAccess} from '@/features/companion/notificationService';

/** Hidden for a week after "Sonra". */
const LATER_KEY='@camideyiz/widget-precision-later/v1';
const LATER_MS=7*24*60*60*1000;

/** How many of the app's widgets are on the home screen (native status). */
async function pinnedWidgets():Promise<number>{
  const bridge=NativeModules.CamideyizWidgetBridge as {getStatus?:()=>Promise<string>}|undefined;
  if(typeof bridge?.getStatus!=='function')return 0;
  try{
    const status=JSON.parse(await bridge.getStatus()) as Record<string,unknown>;
    return Object.entries(status).reduce((sum,[key,value])=>
      key.startsWith('installed')&&typeof value==='number'?sum+value:sum,0);
  }catch{return 0;}
}

/**
 * Owner (08.12.2026: a 1×1 showed "Kalan −13:44" after Akşam, "bu tarz
 * hatalar olmasın kesinlikle"). A widget's countdown runs in the launcher;
 * only an exact alarm repaints it on the published second. Without Android's
 * "Alarmlar ve hatırlatıcılar" access the repaint may come minutes late
 * (WidgetBoundaryScheduler.INEXACT_WINDOW_MS) and the countdown runs on past
 * zero. So as soon as a widget is on the home screen without that access,
 * the home screen offers it, one tap away; granted, the card is gone and
 * the widgets re-arm themselves (SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED).
 */
export function WidgetPrecisionCard(){
  const {colors}=useAppTheme();
  const dark=colors.isDark;
  const [needed,setNeeded]=useState(false);
  const check=useCallback(async()=>{
    if(Platform.OS!=='android'){setNeeded(false);return;}
    const [exact,widgets,later]=await Promise.all([
      getExactAlarmAccess(),pinnedWidgets(),AsyncStorage.getItem(LATER_KEY).catch(()=>null),
    ]);
    const resting=later!==null&&Date.now()-Number(later)<LATER_MS;
    setNeeded(exact===false&&widgets>0&&!resting);
  },[]);
  useEffect(()=>{
    void check();
    const listener=AppState.addEventListener('change',state=>{if(state==='active')void check();});
    return ()=>listener.remove();
  },[check]);
  if(!needed)return null;
  const allow=async()=>{
    await requestExactAlarmAccess().catch(()=>null);
    await check();
  };
  const later=()=>{
    setNeeded(false);
    AsyncStorage.setItem(LATER_KEY,String(Date.now())).catch(()=>undefined);
  };
  return <View style={[styles.card,{
    backgroundColor:dark?'rgba(16,48,71,.94)':'#FBF2DE',
    borderColor:dark?'rgba(212,185,126,.46)':'#D6B97E',
  }]}>
    <View style={[styles.icon,{backgroundColor:dark?'rgba(236,209,155,.14)':'rgba(136,101,44,.1)'}]}>
      <Feather name="clock" size={18} color={colors.gold}/>
    </View>
    <Text style={[styles.title,{color:colors.text}]} numberOfLines={2}>
      Widget vakti tam dakikasında değiştirsin
    </Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Widget için alarm iznini aç"
      onPress={()=>void allow()} hitSlop={6}
      style={({pressed})=>[styles.allow,{backgroundColor:colors.gold,opacity:pressed?.82:1}]}>
      <Text style={[styles.allowText,{color:dark?'#0B2236':'#FFFDF8'}]}>İzin ver</Text>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Sonra" onPress={later} hitSlop={8}
      style={styles.close}>
      <Feather name="x" size={16} color={colors.muted}/>
    </Pressable>
  </View>;
}

const styles=StyleSheet.create({
  card:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:10,paddingLeft:10,paddingRight:6,
    borderRadius:18,borderWidth:1},
  icon:{width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center'},
  title:{flex:1,fontFamily:'serif',fontSize:13.5,fontWeight:'700',lineHeight:18},
  allow:{height:34,paddingHorizontal:14,borderRadius:17,alignItems:'center',justifyContent:'center'},
  allowText:{fontSize:13,fontWeight:'800'},
  close:{width:28,height:34,alignItems:'center',justifyContent:'center'},
});
