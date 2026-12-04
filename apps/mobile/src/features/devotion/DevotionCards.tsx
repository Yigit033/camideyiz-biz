import {memo} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {router} from 'expo-router';
import {NAMAZ_DUALARI,TESBIHAT,namazDuasiOfDay,tesbihatFraction} from '@camideyiz/core';
import {useAppTheme} from '@/theme/ThemeProvider';
import {CardFrame} from '@/features/wisdom/WisdomCardFrame';
import {TesbihMark} from './TesbihMark';
import {useDevotion} from './devotionStore';

/**
 * The home's second Seçki row (owner, 04.12.2026): Zikir under the verse,
 * on the verse's deep paper; Namaz Duaları under the hadith, on its ivory.
 */
function ZikirCard({isDark}:{isDark:boolean}){
  const {ready,tesbihat,completedToday}=useDevotion();
  const started=tesbihat.step>0||tesbihat.count>0;
  const step=TESBIHAT[tesbihat.step];
  const fraction=tesbihatFraction(tesbihat);
  const arabic=tesbihat.done||!started?TESBIHAT[3].arabic:step.arabic;
  const line=tesbihat.done?'Bugünkü tesbihat tamam'
    :started?step.name+(step.count>1?' · '+tesbihat.count+'/'+step.count:'')
    :'Namaz sonrası tesbihat';
  const hint=tesbihat.done||!started
    ?completedToday>0?'Bugün '+completedToday+' kez tamamlandı':'Zikre başlamak için dokun'
    :'Kaldığın yerden devam et';
  const caption=isDark?'#C4E7F7':'#C2DFCD';
  return <CardFrame kind="verse" isDark={isDark}>
    <Pressable accessibilityRole="button"
      accessibilityLabel={'Zikir. '+line+'. '+hint}
      onPress={()=>router.push('/zikir')}
      style={styles.press}>
      <View style={styles.top}>
        <TesbihMark size={22} color="#F1D292"/>
        <Text style={[styles.title,{color:'#F3D69D'}]}>Zikir</Text>
      </View>
      {/* A word of tesbih reads large; a longer text (selam duası,
          Âyetü'l-Kürsî, tevhid) shows its opening, smaller. */}
      <Text numberOfLines={2}
        style={[styles.arabicDeep,arabic.length>30?styles.arabicLong:null,{opacity:ready?1:.6}]}>{arabic}</Text>
      <View style={{gap:6}}>
        <Text numberOfLines={1} style={{color:'#FFF9EA',fontSize:12.5,fontWeight:'700',fontFamily:'serif'}}>{line}</Text>
        <View style={styles.track}>
          <View style={[styles.fill,{width:(fraction*100)+'%'}]}/>
        </View>
        <Text numberOfLines={1} style={{fontSize:9.5,color:caption}}>{hint}</Text>
      </View>
    </Pressable>
  </CardFrame>;
}

function DuaCard({isDark,dateISO}:{isDark:boolean;dateISO:string}){
  const {colors}=useAppTheme();
  let dua=NAMAZ_DUALARI[0];
  try{dua=namazDuasiOfDay(dateISO);}catch{/* a malformed date shows the first */}
  return <CardFrame kind="hadith" isDark={isDark}>
    <Pressable accessibilityRole="button"
      accessibilityLabel={'Namaz Duaları. Bugün: '+dua.name+'. '+dua.when+' Duaları okumak için dokun'}
      onPress={()=>router.push({pathname:'/namaz-dualari',params:{dua:dua.id}})}
      style={styles.press}>
      <View style={styles.top}>
        <MaterialCommunityIcons name="hands-pray" size={21} color={colors.gold}/>
        <Text style={[styles.title,{color:colors.text}]}>Namaz Duaları</Text>
      </View>
      <View style={{gap:7}}>
        <Text numberOfLines={1} style={{fontFamily:'serif',fontSize:15.5,fontWeight:'800',color:colors.text}}>
          {dua.name}
        </Text>
        <Text numberOfLines={2} style={[styles.arabicPaper,{color:colors.text}]}>{dua.arabic}</Text>
      </View>
      <View style={{gap:5}}>
        <Text numberOfLines={2} style={{color:colors.muted,fontSize:11,lineHeight:15}}>{dua.when}</Text>
        <Text style={{fontSize:9.5,color:colors.muted}}>{NAMAZ_DUALARI.length+' duayı okumak için dokun'}</Text>
      </View>
    </Pressable>
  </CardFrame>;
}

export const DevotionRow=memo(function DevotionRow({dateISO,isDark,compact}:{
  dateISO:string;isDark:boolean;compact:boolean;
}){
  return <View style={[styles.row,{flexDirection:compact?'column':'row'}]}>
    <ZikirCard isDark={isDark}/>
    <DuaCard isDark={isDark} dateISO={dateISO}/>
  </View>;
});

const styles=StyleSheet.create({
  row:{gap:9,alignItems:'stretch',width:'100%'},
  press:{flex:1,gap:9,justifyContent:'space-between'},
  top:{flexDirection:'row',gap:6,alignItems:'center'},
  title:{fontSize:13.5,fontFamily:'serif',fontWeight:'700',flex:1},
  arabicDeep:{fontSize:25,lineHeight:44,color:'#FFF9EA',textAlign:'center',writingDirection:'rtl'},
  arabicLong:{fontSize:18,lineHeight:33},
  arabicPaper:{fontSize:16,lineHeight:30,textAlign:'right',writingDirection:'rtl'},
  track:{height:4,borderRadius:2,backgroundColor:'rgba(255,255,255,.16)',overflow:'hidden'},
  fill:{height:4,borderRadius:2,backgroundColor:'#E9C77E'},
});
