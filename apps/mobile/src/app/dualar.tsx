import {useEffect,useMemo,useRef,useState,type ComponentRef} from 'react';
import {Pressable,ScrollView,Share,StyleSheet,Text,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Feather} from '@expo/vector-icons';
import {router,useLocalSearchParams} from 'expo-router';
import Svg,{Defs,LinearGradient,Rect,Stop} from 'react-native-svg';
import {
  EZAN_DUALARI,NAMAZ_DUALARI,QURAN_DUAS,mealGroups,quranDuaVerses,quranSura,
  type QuranDua,
} from '@camideyiz/core';
import {ArabesqueCorner} from '@/components/LuxuryArtwork';
import {OpenHandsIcon} from '@/components/OpenHandsIcon';
import {loadSura} from '@/features/quran/data';
import {useAppTheme} from '@/theme/ThemeProvider';

/**
 * Dualar (owner, Notlar-2 §7, 08.12.2026): three headings, as the home's
 * Dualar panel lists them. Ezan Duaları (resulullah.org's hadiths 3-5),
 * Namaz Duaları (Diyanet, read inside the salah) and Kur'an-ı Kerim'deki
 * Dualar (the app's own Qur'an: Tanzil's Arabic cut on word boundaries,
 * the Diyanet İşleri meal of its verses). /dualar?tab=ezan|namaz|kuran&dua=id.
 */
export type DualarTab='ezan'|'namaz'|'kuran';
const TABS:readonly {key:DualarTab;title:string;subtitle:string}[]=[
  {key:'ezan',title:'Ezan Duaları',subtitle:'Ezan okunurken ve ardından'},
  {key:'namaz',title:'Namaz Duaları',subtitle:'Namazda okunan dualar'},
  {key:'kuran',title:'Kur’an’daki Dualar',subtitle:'Kur’an-ı Kerim’den dualar'},
];

/** One dua as the screen shows it, whichever its heading. */
type Shown={
  id:string;name:string;arabic:string;reading:string;meaning:string;meaningLabel:string;
  when?:string;note?:string;hadith?:string;source?:string;dua?:QuranDua;
};

const ezan=():Shown[]=>EZAN_DUALARI.map(item=>({...item,meaningLabel:'ANLAMI'}));
const namaz=():Shown[]=>NAMAZ_DUALARI.map(item=>({id:item.id,name:item.name,arabic:item.arabic,
  reading:item.reading,meaning:item.meaning,meaningLabel:'ANLAMI',when:item.when,note:item.note}));
/** A Qur'an dua's Arabic and meal, from its sura, loaded when shown. */
function kuran(dua:QuranDua):Shown{
  const text=loadSura(dua.sura);
  const arabic=quranDuaVerses(dua,text.ar.slice(dua.ayahFrom-1,dua.ayahTo)).join(' ');
  const meaning=mealGroups(text.tr.slice(dua.ayahFrom-1,dua.ayahTo)).map(group=>group.text).join('\n\n');
  return {id:dua.id,name:dua.name,arabic,reading:dua.reading,meaning,meaningLabel:'MEALİ',
    note:dua.note,source:reference(dua),dua};
}
function reference(dua:QuranDua){
  const sura=quranSura(dua.sura);
  return (sura?.name??'')+', '+dua.sura+'/'+dua.ayahFrom+(dua.ayahTo>dua.ayahFrom?'-'+dua.ayahTo:'');
}
const names=(tab:DualarTab)=>tab==='ezan'?EZAN_DUALARI:tab==='namaz'?NAMAZ_DUALARI:QURAN_DUAS;

export default function DualarScreen(){
  const {colors}=useAppTheme();
  const dark=colors.isDark;
  const params=useLocalSearchParams<{tab?:string;dua?:string}>();
  const asked=TABS.some(item=>item.key===params.tab)?params.tab as DualarTab:'ezan';
  const [tab,setTab]=useState<DualarTab>(asked);
  const list=names(tab);
  const start=Math.max(0,list.findIndex(item=>item.id===params.dua));
  const [index,setIndex]=useState(start);
  useEffect(()=>{setTab(asked);},[asked]);
  useEffect(()=>{setIndex(Math.max(0,names(asked).findIndex(item=>item.id===params.dua)));},[asked,params.dua]);
  const safe=Math.min(index,list.length-1);
  const shown=useMemo<Shown>(()=>tab==='ezan'?ezan()[safe]:tab==='namaz'?namaz()[safe]:kuran(QURAN_DUAS[safe]),
    [tab,safe]);
  const page=useRef<ComponentRef<typeof ScrollView>>(null);
  const rail=useRef<ComponentRef<typeof ScrollView>>(null);
  const chipX=useRef<number[]>([]);
  useEffect(()=>{
    page.current?.scrollTo({y:0,animated:false});
    const x=chipX.current[safe];
    if(x!==undefined)rail.current?.scrollTo({x:Math.max(0,x-24),animated:true});
  },[safe,tab]);
  const choose=(next:DualarTab)=>{
    if(next===tab)return;
    chipX.current=[];
    rail.current?.scrollTo({x:0,animated:false});
    setTab(next);setIndex(0);
  };
  const share=()=>{
    Share.share({message:shown.name+(shown.source&&shown.dua?' ('+shown.source+')':'')+'\n\n'+shown.arabic+
      '\n\n'+shown.reading+'\n\n'+shown.meaning+'\n\nCamideyiz Biz'}).catch(()=>undefined);
  };
  const heading=TABS.find(item=>item.key===tab)!;
  const previous=safe>0?list[safe-1]:null;
  const next=safe<list.length-1?list[safe+1]:null;

  return <SafeAreaView edges={['top','bottom']} style={[styles.screen,{backgroundColor:colors.canvas}]}>
    <View style={styles.top}>
      <Pressable onPress={()=>router.back()} accessibilityRole="button" accessibilityLabel="Geri dön"
        style={[styles.square,{borderColor:colors.border,backgroundColor:colors.surface}]}>
        <Feather name="arrow-left" color={colors.text} size={21}/>
      </Pressable>
      <View style={{flex:1}}>
        <Text style={[styles.title,{color:colors.text}]}>Dualar</Text>
        <Text style={[styles.subtitle,{color:colors.muted}]}>{heading.subtitle}</Text>
      </View>
      <Pressable onPress={share} accessibilityRole="button" accessibilityLabel={shown.name+' duasını paylaş'}
        style={[styles.square,{borderColor:colors.border,backgroundColor:colors.surface}]}>
        <Feather name="share-2" color={colors.gold} size={19}/>
      </Pressable>
    </View>

    <View accessibilityRole="tablist" style={[styles.tabs,{backgroundColor:colors.surface,borderColor:colors.border}]}>
      {TABS.map(item=>{
        const active=tab===item.key;
        return <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{selected:active}}
          onPress={()=>choose(item.key)}
          style={[styles.tab,active?{backgroundColor:colors.accentStrong}:null]}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.82}
            style={{color:active?'#FFFFFF':colors.muted,fontWeight:'800',fontSize:12.5}}>{item.title}</Text>
        </Pressable>;
      })}
    </View>

    <ScrollView ref={rail} horizontal showsHorizontalScrollIndicator={false} style={{flexGrow:0}}
      contentContainerStyle={styles.rail}>
      {list.map((item,i)=>{
        const active=i===safe;
        return <Pressable key={tab+item.id} accessibilityRole="tab" accessibilityState={{selected:active}}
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
      {shown.when||shown.note?<View style={[styles.when,{backgroundColor:dark?'rgba(32,182,235,.10)':colors.soft,
        borderColor:dark?'rgba(32,182,235,.28)':colors.border}]}>
        <OpenHandsIcon size={19} color={colors.gold}/>
        <Text style={{flex:1,color:colors.text,fontSize:13.5,lineHeight:19,fontWeight:'600'}}>
          {shown.when??shown.note}
        </Text>
      </View>:null}

      <View style={[styles.paper,{borderColor:dark?'#587F9E':'#D1B979'}]}
        accessible accessibilityLabel={shown.name+', Arapça metin'}>
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="dualarPaper" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={dark?'#176E9A':'#116F5E'}/>
              <Stop offset="1" stopColor={dark?'#082E50':'#063529'}/>
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#dualarPaper)"/>
        </Svg>
        <ArabesqueCorner dark width={92}/>
        <Text style={styles.paperName}>{shown.name}</Text>
        <Text selectable style={[styles.arabic,shown.arabic.length>260?styles.arabicLong:null]}>{shown.arabic}</Text>
        {shown.dua&&shown.source?<Text style={styles.paperSource}>{shown.source}</Text>:null}
      </View>

      <View style={styles.section}>
        <Text style={[styles.label,{color:colors.gold}]}>OKUNUŞU</Text>
        <Text selectable style={[styles.reading,{color:colors.text}]}>{shown.reading}</Text>
      </View>
      <View style={[styles.rule,{backgroundColor:colors.border}]}/>
      <View style={styles.section}>
        <Text style={[styles.label,{color:colors.gold}]}>{shown.meaningLabel}</Text>
        {shown.meaning.split('\n\n').map((paragraph,i)=><Text key={i} selectable
          style={[styles.meaning,{color:colors.text}]}>{paragraph}</Text>)}
      </View>
      {shown.hadith?<View style={[styles.hadith,{borderColor:colors.border,backgroundColor:colors.surface}]}>
        <Text style={{color:colors.text,fontSize:13.5,lineHeight:20,fontFamily:'serif'}}>{shown.hadith}</Text>
        {shown.source?<Text style={{color:colors.muted,fontSize:12,fontWeight:'700'}}>{shown.source}</Text>:null}
      </View>:null}
      {shown.when&&shown.note?<View style={[styles.note,{borderColor:colors.border}]}>
        <Feather name="info" size={14} color={colors.gold}/>
        <Text style={{flex:1,color:colors.muted,fontSize:12.5,lineHeight:18}}>{shown.note}</Text>
      </View>:null}
      {shown.dua?<Pressable accessibilityRole="link" accessibilityLabel={shown.source+', Kur’an-ı Kerim’de aç'}
        onPress={()=>router.push({pathname:'/kuran',params:{sure:String(shown.dua!.sura),
          ayet:String(shown.dua!.ayahFrom),son:String(shown.dua!.ayahTo)}})}
        style={[styles.open,{borderColor:colors.gold,backgroundColor:colors.surface}]}>
        <Feather name="book-open" size={18} color={colors.gold}/>
        <Text style={{flex:1,color:colors.text,fontWeight:'800',fontSize:14}}>Kur’an-ı Kerim’de aç</Text>
        <Feather name="chevron-right" size={18} color={colors.gold}/>
      </Pressable>:null}

      <View style={styles.pager}>
        {previous?<Pressable accessibilityRole="button" accessibilityLabel={'Önceki dua: '+previous.name}
          onPress={()=>setIndex(safe-1)}
          style={[styles.pageButton,{borderColor:colors.border,backgroundColor:colors.surface}]}>
          <Feather name="chevron-left" size={18} color={colors.gold}/>
          <Text numberOfLines={1} style={[styles.pageText,{color:colors.text}]}>{previous.name}</Text>
        </Pressable>:<View style={{flex:1}}/>}
        {next?<Pressable accessibilityRole="button" accessibilityLabel={'Sonraki dua: '+next.name}
          onPress={()=>setIndex(safe+1)}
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
  top:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16,paddingTop:8,paddingBottom:10},
  square:{width:42,height:42,borderRadius:14,borderWidth:1,alignItems:'center',justifyContent:'center'},
  title:{fontSize:21,fontWeight:'700',fontFamily:'serif'},
  subtitle:{fontSize:12,marginTop:1},
  tabs:{flexDirection:'row',marginHorizontal:16,borderRadius:14,borderWidth:1,padding:4,gap:4},
  tab:{flex:1,minWidth:0,height:38,borderRadius:11,alignItems:'center',justifyContent:'center',paddingHorizontal:4},
  rail:{gap:7,paddingHorizontal:16,paddingVertical:12},
  chip:{flexDirection:'row',alignItems:'center',gap:7,height:36,paddingHorizontal:13,borderRadius:18,borderWidth:1},
  chipNumber:{fontSize:11,fontWeight:'800',fontVariant:['tabular-nums']},
  content:{paddingHorizontal:16,paddingBottom:30,gap:16},
  when:{flexDirection:'row',alignItems:'center',gap:10,borderRadius:14,borderWidth:1,paddingHorizontal:14,paddingVertical:11},
  paper:{borderRadius:22,borderWidth:1,overflow:'hidden',paddingHorizontal:20,paddingTop:18,paddingBottom:22,gap:12},
  paperName:{color:'#F3D69D',fontFamily:'serif',fontSize:14,fontWeight:'700',letterSpacing:.3},
  paperSource:{color:'#E9D8B0',fontSize:12,fontWeight:'700',textAlign:'left'},
  arabic:{color:'#FFF9EA',fontSize:26,lineHeight:54,textAlign:'center',writingDirection:'rtl'},
  arabicLong:{fontSize:22,lineHeight:46},
  section:{gap:8,paddingHorizontal:4},
  label:{fontSize:11.5,fontWeight:'800',letterSpacing:1.4},
  reading:{fontSize:17,lineHeight:27,fontStyle:'italic',fontFamily:'serif',fontWeight:'600'},
  meaning:{fontSize:16,lineHeight:25},
  rule:{height:StyleSheet.hairlineWidth,marginHorizontal:4},
  hadith:{borderRadius:16,borderWidth:1,padding:14,gap:8},
  note:{flexDirection:'row',gap:9,alignItems:'flex-start',borderTopWidth:StyleSheet.hairlineWidth,paddingTop:12,paddingHorizontal:4},
  open:{flexDirection:'row',alignItems:'center',gap:10,minHeight:52,borderRadius:14,borderWidth:1.3,paddingHorizontal:14},
  pager:{flexDirection:'row',gap:10,marginTop:6},
  pageButton:{flex:1,flexDirection:'row',alignItems:'center',gap:6,height:48,paddingHorizontal:12,borderRadius:14,borderWidth:1},
  pageText:{flex:1,fontSize:13.5,fontWeight:'700'},
});
