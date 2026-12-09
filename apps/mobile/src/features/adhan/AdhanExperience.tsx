import {memo,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {Feather,MaterialCommunityIcons} from '@expo/vector-icons';
import {useAdhanPlayback} from '@/features/adhan/AdhanPlaybackProvider';
import {CardFrame} from '@/features/wisdom/WisdomCardFrame';
import {useAppTheme} from '@/theme/ThemeProvider';

/**
 * Ezanı Dinle (owner, Notlar-2 §7, 08.12.2026: "Ana sayfada Namaz Duaları
 * yerine Ezanı Dinleyi koyuyoruz"): the offline ezan player, beside Zikir
 * on the hadith's paper. The duas read with the ezan are in the Dualar
 * panel under this row (Ezan Duaları).
 */
function timeLabel(seconds:number){
  if(!Number.isFinite(seconds)||seconds<0)return '0:00';
  const total=Math.floor(seconds);
  return Math.floor(total/60)+':'+String(total%60).padStart(2,'0');
}

export const AdhanExperience=memo(function AdhanExperience({isDark}:{isDark:boolean}){
  const {colors}=useAppTheme();
  const [barWidth,setBarWidth]=useState(0);
  const {playing,starting,loaded,currentTime:position,duration,error,toggle,seek}=useAdhanPlayback();
  const progress=duration?Math.min(1,position/duration):0;
  const ended=duration>0&&position>=duration-.4;
  return <CardFrame kind="hadith" isDark={isDark}>
    <View style={styles.body}>
      <View style={styles.top}>
        <MaterialCommunityIcons name="waveform" size={20} color={colors.gold}/>
        <Text style={[styles.title,{color:colors.text}]}>Ezanı Dinle</Text>
      </View>
      <View style={styles.playRow}>
        <Pressable accessibilityRole="button"
          accessibilityLabel={starting?'Ezan yüklenmesini iptal et':playing?'Ezanı duraklat':'Ezanı dinlemeye başla'}
          accessibilityHint="Çevrimdışı ezan kaydını oynatır veya duraklatır"
          onPress={()=>void toggle()}
          style={({pressed})=>[styles.play,{backgroundColor:colors.gold,opacity:pressed?.85:1}]}>
          <Feather name={starting?'loader':playing?'pause':'play'} size={22}
            color={isDark?'#0B2A44':'#FFF9EE'} style={playing||starting?null:{marginLeft:3}}/>
        </Pressable>
        <View style={{flex:1,gap:3}}>
          <Text numberOfLines={2} style={{fontSize:12.5,lineHeight:16,fontWeight:'800',color:colors.text,fontFamily:'serif'}}>
            {starting?'Ezan hazırlanıyor…':playing?'Ezan okunuyor':ended?'Yeniden dinle':'Dinlemeye başla'}
          </Text>
          <Text numberOfLines={2} style={{fontSize:9.5,lineHeight:13,color:colors.muted}}>
            {loaded||playing?'Kilit ekranında da çalar':'İnternetsiz dinlenir'}
          </Text>
        </View>
      </View>
      <View style={{gap:4}}>
        <Pressable accessible accessibilityRole="adjustable"
          accessibilityLabel="Ezan kaydında ilerle"
          accessibilityValue={{min:0,max:Math.max(1,Math.floor(duration)),now:Math.floor(position)}}
          onLayout={event=>setBarWidth(event.nativeEvent.layout.width)}
          onPress={event=>{
            if(barWidth>0&&duration>0)
              void seek(duration*Math.max(0,Math.min(1,event.nativeEvent.locationX/barWidth)));
          }}
          style={styles.progressHit}>
          <View style={[styles.track,{backgroundColor:isDark?'rgba(255,255,255,.16)':'rgba(168,138,92,.22)'}]}>
            <View style={[styles.fill,{width:(progress*100)+'%',backgroundColor:colors.gold}]}/>
          </View>
        </Pressable>
        <View style={styles.bottom}>
          <Text style={[styles.time,{color:colors.muted}]}>
            {timeLabel(position)} / {duration?timeLabel(duration):'--:--'}
          </Text>
          <View style={{flexDirection:'row',gap:4}}>
            <Pressable accessibilityRole="button" accessibilityLabel="10 saniye geri al" hitSlop={6}
              onPress={()=>void seek(position-10)} style={styles.mini}>
              <Feather name="rotate-ccw" size={14} color={colors.gold}/>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="10 saniye ileri al" hitSlop={6}
              onPress={()=>void seek(position+10)} style={styles.mini}>
              <Feather name="rotate-cw" size={14} color={colors.gold}/>
            </Pressable>
          </View>
        </View>
        {error?<Text accessibilityRole="alert" numberOfLines={2}
          style={{color:isDark?'#FFD4CB':'#9B3B33',fontSize:9.5}}>{error}</Text>:null}
      </View>
    </View>
  </CardFrame>;
});

const styles=StyleSheet.create({
  body:{flex:1,gap:9,justifyContent:'space-between'},
  top:{flexDirection:'row',gap:6,alignItems:'center'},
  title:{fontSize:13.5,fontFamily:'serif',fontWeight:'700',flex:1},
  playRow:{flexDirection:'row',alignItems:'center',gap:10},
  play:{width:46,height:46,borderRadius:23,alignItems:'center',justifyContent:'center'},
  progressHit:{height:20,justifyContent:'center'},
  track:{width:'100%',height:4,borderRadius:2,overflow:'hidden'},
  fill:{height:4,borderRadius:2},
  bottom:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  time:{fontSize:10,fontVariant:['tabular-nums'],fontWeight:'700'},
  mini:{width:28,height:26,alignItems:'center',justifyContent:'center'},
});
