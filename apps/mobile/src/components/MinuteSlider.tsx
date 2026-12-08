import {memo,useMemo,useRef,useState} from 'react';
import {PanResponder,StyleSheet,Text,View} from 'react-native';
import {useAppTheme} from '@/theme/ThemeProvider';

const THUMB=24;
const TRACK=6;

type Props={
  value:number;min:number;max:number;
  /** Called once, when the finger lifts: a drag never reschedules on every minute. */
  onChange:(value:number)=>void;
  /** Shown while dragging and read by TalkBack, e.g. "10 dakika önce" or "Yok". */
  format:(value:number)=>string;
  label:string;
  disabled?:boolean;
  ticks?:readonly number[];
};

/**
 * Minutes on a slider (owner, Notlar-2 §11: "Sağa sola kaydırarak 0-60 arası
 * istenen dakika ayarlanabilsin"): drag or tap anywhere on the track, one
 * minute at a time. TalkBack moves it in five-minute steps.
 */
export const MinuteSlider=memo(function MinuteSlider({
  value,min,max,onChange,format,label,disabled=false,ticks,
}:Props){
  const {colors}=useAppTheme();
  const [width,setWidth]=useState(0);
  const [live,setLive]=useState<number|null>(null);
  const shown=live??value;
  // The responder is created once; it reads the latest props from here.
  const latest=useRef({width,min,max,onChange,disabled,startX:0,value:shown});
  latest.current={...latest.current,width,min,max,onChange,disabled};
  const at=(x:number)=>{
    const s=latest.current;
    const ratio=s.width>THUMB?Math.max(0,Math.min(1,(x-THUMB/2)/(s.width-THUMB))):0;
    return Math.round(s.min+ratio*(s.max-s.min));
  };
  const responder=useMemo(()=>PanResponder.create({
    onStartShouldSetPanResponder:()=>!latest.current.disabled,
    onMoveShouldSetPanResponder:(_,g)=>!latest.current.disabled&&Math.abs(g.dx)>Math.abs(g.dy),
    // Inside a vertical ScrollView: once sliding, the page must not take over.
    onPanResponderTerminationRequest:()=>false,
    onPanResponderGrant:event=>{
      latest.current.startX=event.nativeEvent.locationX;
      const next=at(latest.current.startX);
      latest.current.value=next;setLive(next);
    },
    onPanResponderMove:(_,g)=>{
      const next=at(latest.current.startX+g.dx);
      if(next!==latest.current.value){latest.current.value=next;setLive(next);}
    },
    onPanResponderRelease:()=>{latest.current.onChange(latest.current.value);setLive(null);},
    onPanResponderTerminate:()=>{latest.current.onChange(latest.current.value);setLive(null);},
  }),[]);
  const step=(direction:1|-1)=>{
    const next=direction>0?Math.min(max,Math.floor(value/5)*5+5):Math.max(min,Math.ceil(value/5)*5-5);
    if(next!==value)onChange(next);
  };
  const ratio=max>min?(shown-min)/(max-min):0;
  const left=ratio*Math.max(0,width-THUMB);
  const accent=disabled?colors.border:colors.gold;
  return <View style={{gap:4,opacity:disabled?.5:1}}>
    <View {...responder.panHandlers}
      accessible accessibilityRole="adjustable" accessibilityLabel={label}
      accessibilityState={{disabled}}
      accessibilityValue={{min,max,now:value,text:format(value)}}
      accessibilityActions={[{name:'increment'},{name:'decrement'}]}
      onAccessibilityAction={event=>step(event.nativeEvent.actionName==='increment'?1:-1)}
      onLayout={event=>setWidth(event.nativeEvent.layout.width)}
      hitSlop={{top:8,bottom:8}}
      style={styles.hit}>
      <View pointerEvents="none" style={[styles.track,{backgroundColor:colors.border}]}>
        <View style={[styles.fill,{width:left,backgroundColor:accent}]}/>
      </View>
      <View pointerEvents="none" style={[styles.thumb,{left,borderColor:accent,
        backgroundColor:colors.surface,transform:[{scale:live===null?1:1.15}]}]}>
        <View style={[styles.dot,{backgroundColor:accent}]}/>
      </View>
    </View>
    {ticks?<View pointerEvents="none" style={styles.ticks}>
      {ticks.map(tick=><Text key={tick} allowFontScaling={false}
        style={[styles.tick,{color:colors.muted,
          left:(max>min?(tick-min)/(max-min):0)*Math.max(0,width-THUMB)+THUMB/2-14}]}>
        {tick}
      </Text>)}
    </View>:null}
  </View>;
});

const styles=StyleSheet.create({
  hit:{height:34,justifyContent:'center'},
  track:{height:TRACK,borderRadius:TRACK/2,marginHorizontal:THUMB/2,overflow:'hidden'},
  fill:{height:TRACK,borderRadius:TRACK/2},
  thumb:{position:'absolute',width:THUMB,height:THUMB,borderRadius:THUMB/2,borderWidth:2.5,
    alignItems:'center',justifyContent:'center',
    shadowColor:'#000',shadowOpacity:.18,shadowRadius:3,shadowOffset:{width:0,height:1},elevation:2},
  dot:{width:6,height:6,borderRadius:3},
  ticks:{height:13},
  tick:{position:'absolute',width:28,textAlign:'center',fontSize:9.5,fontWeight:'700',
    fontVariant:['tabular-nums']},
});
