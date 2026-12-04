import {useEffect,useRef,useState,type ComponentRef} from 'react';
import {Pressable,ScrollView,Share,StyleSheet,Text,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Feather,MaterialCommunityIcons} from '@expo/vector-icons';
import {router,useLocalSearchParams} from 'expo-router';
import Svg,{Defs,LinearGradient,Rect,Stop} from 'react-native-svg';
import {NAMAZ_DUALARI} from '@camideyiz/core';
import {ArabesqueCorner} from '@/components/LuxuryArtwork';
import {useAppTheme} from '@/theme/ThemeProvider';

/**
 * Namaz Duaları (owner, 04.12.2026): the prayers read inside the salah,
 * in their order: where each is read, its Arabic on the verse's deep
 * paper, its reading and its meaning, all as Diyanet prints them.
 */
export default function NamazDualariScreen(){
  const {colors}=useAppTheme();
  const dark=colors.isDark;
  const params=useLocalSearchParams<{dua?:string}>();
  const initial=Math.max(0,NAMAZ_DUALARI.findIndex(dua=>dua.id===params.dua));
  const [index,setIndex]=useState(initial);
  const page=useRef<ComponentRef<typeof ScrollView>>(null);
  const rail=useRef<ComponentRef<typeof ScrollView>>(null);
  const chipX=useRef<number[]>([]);
  const dua=NAMAZ_DUALARI[index];
  useEffect(()=>{setIndex(initial);},[initial]);
  useEffect(()=>{
    page.current?.scrollTo({y:0,animated:false});
    const x=chipX.current[index];
    if(x!==undefined)rail.current?.scrollTo({x:Math.max(0,x-24),animated:true});
  },[index]);
  const share=()=>{
    Share.share({message:dua.name+'\n\n'+dua.arabic+'\n\n'+dua.reading+'\n\n'+dua.meaning+'\n\nCamideyiz Biz'})
      .catch(()=>undefined);
  };
  const previous=index>0?NAMAZ_DUALARI[index-1]:null;
  const next=index<NAMAZ_DUALARI.length-1?NAMAZ_DUALARI[index+1]:null;

  return <SafeAreaView edges={['top','bottom']} style={[styles.screen,{backgroundColor:colors.canvas}]}>
    <View style={styles.top}>
      <Pressable onPress={()=>router.back()} accessibilityRole="button" accessibilityLabel="Geri dön"
        style={[styles.square,{borderColor:colors.border,backgroundColor:colors.surface}]}>
        <Feather name="arrow-left" color={colors.text} size={21}/>
      </Pressable>
      <View style={{flex:1}}>
        <Text style={[styles.title,{color:colors.text}]}>Namaz Duaları</Text>
        <Text style={[styles.subtitle,{color:colors.muted}]}>Namazda okunan dualar</Text>
      </View>
      <Pressable onPress={share} accessibilityRole="button" accessibilityLabel={dua.name+' duasını paylaş'}
        style={[styles.square,{borderColor:colors.border,backgroundColor:colors.surface}]}>
        <Feather name="share-2" color={colors.gold} size={19}/>
      </Pressable>
    </View>

    <ScrollView ref={rail} horizontal showsHorizontalScrollIndicator={false} style={{flexGrow:0}}
      contentContainerStyle={styles.rail}>
      {NAMAZ_DUALARI.map((item,i)=>{
        const active=i===index;
        return <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{selected:active}}
          onLayout={event=>{chipX.current[i]=event.nativeEvent.layout.x;}}
          onPress={()=>setIndex(i)}
          style={[styles.chip,{borderColor:active?colors.gold:colors.border,
            backgroundColor:active?(dark?'rgba(216,191,141,.14)':'#FBF2DE'):colors.surface}]}>
          <Text style={[styles.chipNumber,{color:active?colors.gold:colors.muted}]}>{i+1}</Text>
          <Text style={{color:active?colors.text:colors.muted,fontWeight:active?'800':'600',fontSize:13}}>
            {item.name}
          </Text>
        </Pressable>;
      })}
    </ScrollView>

    <ScrollView ref={page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={[styles.when,{backgroundColor:dark?'rgba(32,182,235,.10)':colors.soft,
        borderColor:dark?'rgba(32,182,235,.28)':colors.border}]}>
        <MaterialCommunityIcons name="hands-pray" size={18} color={colors.gold}/>
        <Text style={{flex:1,color:colors.text,fontSize:13.5,lineHeight:19,fontWeight:'600'}}>{dua.when}</Text>
      </View>

      <View style={[styles.paper,{borderColor:dark?'#587F9E':'#D1B979'}]}
        accessible accessibilityLabel={dua.name+', Arapça metin'}>
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="duaPaper" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={dark?'#176E9A':'#116F5E'}/>
              <Stop offset="1" stopColor={dark?'#082E50':'#063529'}/>
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#duaPaper)"/>
        </Svg>
        <ArabesqueCorner dark width={92}/>
        <Text style={styles.paperName}>{dua.name}</Text>
        <Text selectable style={styles.arabic}>{dua.arabic}</Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.label,{color:colors.gold}]}>OKUNUŞU</Text>
        <Text selectable style={[styles.reading,{color:colors.text}]}>{dua.reading}</Text>
      </View>
      <View style={[styles.rule,{backgroundColor:colors.border}]}/>
      <View style={styles.section}>
        <Text style={[styles.label,{color:colors.gold}]}>ANLAMI</Text>
        {dua.meaning.split('\n\n').map((paragraph,i)=><Text key={i} selectable
          style={[styles.meaning,{color:colors.text}]}>{paragraph}</Text>)}
      </View>
      {dua.note?<View style={[styles.note,{borderColor:colors.border}]}>
        <Feather name="info" size={14} color={colors.gold}/>
        <Text style={{flex:1,color:colors.muted,fontSize:12.5,lineHeight:18}}>{dua.note}</Text>
      </View>:null}

      <View style={styles.pager}>
        {previous?<Pressable accessibilityRole="button" accessibilityLabel={'Önceki dua: '+previous.name}
          onPress={()=>setIndex(index-1)}
          style={[styles.pageButton,{borderColor:colors.border,backgroundColor:colors.surface}]}>
          <Feather name="chevron-left" size={18} color={colors.gold}/>
          <Text numberOfLines={1} style={[styles.pageText,{color:colors.text}]}>{previous.name}</Text>
        </Pressable>:<View style={{flex:1}}/>}
        {next?<Pressable accessibilityRole="button" accessibilityLabel={'Sonraki dua: '+next.name}
          onPress={()=>setIndex(index+1)}
          style={[styles.pageButton,{borderColor:colors.border,backgroundColor:colors.surface,justifyContent:'flex-end'}]}>
          <Text numberOfLines={1} style={[styles.pageText,{color:colors.text,textAlign:'right'}]}>{next.name}</Text>
          <Feather name="chevron-right" size={18} color={colors.gold}/>
        </Pressable>:<View style={{flex:1}}/>}
      </View>
    </ScrollView>
  </SafeAreaView>;
}

const styles=StyleSheet.create({
  screen:{flex:1},
  top:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16,paddingTop:8,paddingBottom:4},
  square:{width:42,height:42,borderRadius:14,borderWidth:1,alignItems:'center',justifyContent:'center'},
  title:{fontSize:21,fontWeight:'700',fontFamily:'serif'},
  subtitle:{fontSize:12,marginTop:1},
  rail:{gap:7,paddingHorizontal:16,paddingVertical:12},
  chip:{flexDirection:'row',alignItems:'center',gap:7,height:36,paddingHorizontal:13,borderRadius:18,borderWidth:1},
  chipNumber:{fontSize:11,fontWeight:'800',fontVariant:['tabular-nums']},
  content:{paddingHorizontal:16,paddingBottom:30,gap:16},
  when:{flexDirection:'row',alignItems:'center',gap:10,borderRadius:14,borderWidth:1,paddingHorizontal:14,paddingVertical:11},
  paper:{borderRadius:22,borderWidth:1,overflow:'hidden',paddingHorizontal:20,paddingTop:18,paddingBottom:24,gap:12},
  paperName:{color:'#F3D69D',fontFamily:'serif',fontSize:14,fontWeight:'700',letterSpacing:.3},
  arabic:{color:'#FFF9EA',fontSize:26,lineHeight:54,textAlign:'center',writingDirection:'rtl'},
  section:{gap:8,paddingHorizontal:4},
  label:{fontSize:11.5,fontWeight:'800',letterSpacing:1.4},
  reading:{fontSize:17,lineHeight:27,fontStyle:'italic',fontFamily:'serif',fontWeight:'600'},
  meaning:{fontSize:16,lineHeight:25},
  rule:{height:StyleSheet.hairlineWidth,marginHorizontal:4},
  note:{flexDirection:'row',gap:9,alignItems:'flex-start',borderTopWidth:StyleSheet.hairlineWidth,paddingTop:12,paddingHorizontal:4},
  pager:{flexDirection:'row',gap:10,marginTop:6},
  pageButton:{flex:1,flexDirection:'row',alignItems:'center',gap:6,height:48,paddingHorizontal:12,borderRadius:14,borderWidth:1},
  pageText:{flex:1,fontSize:13.5,fontWeight:'700'},
});
