import {memo,useCallback,useEffect,useMemo,useRef,useState,type ComponentRef} from 'react';
import {FlatList,Linking,Pressable,Share,StyleSheet,Text,TextInput,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Feather} from '@expo/vector-icons';
import {router,useLocalSearchParams} from 'expo-router';
import Svg,{Defs,LinearGradient,Rect,Stop} from 'react-native-svg';
import {
  TANZIL_URL,mealGroups,quranPlace,quranPlaceFromQuery,quranSura,searchSuras,splitBesmele,
  type MealGroup,type QuranPlace,type QuranSura,
} from '@camideyiz/core';
import {ArabesqueCorner} from '@/components/LuxuryArtwork';
import {loadSura} from '@/features/quran/data';
import {useAppTheme} from '@/theme/ThemeProvider';

/**
 * Kur'an-ı Kerim (owner, Notlar-2, 08.12.2026: "Ayete git dediğimizde ...
 * uygulamada yüklü Kur'an içindeki ayete gitsin. Arapça ve meal birlikte
 * olsun. Diyanet meali olsun"). /kuran lists the 114 suras; /kuran?sure=2
 * opens a sura; &ayet=255 (and &son=257) opens it at those verses, marked.
 * The text is Tanzil's, verbatim, with the Diyanet İşleri meal; a meal the
 * translation renders once for several verses is shown once, numbered as
 * their range, under all of their Arabic.
 */
type Params={sure?:string;ayet?:string;son?:string};

export default function KuranScreen(){
  const params=useLocalSearchParams<Params>();
  const opened=useMemo(()=>{
    const sura=Number(params.sure);
    if(!quranSura(sura))return null;
    return quranPlace(sura,Number(params.ayet),Number(params.son))??{sura,ayah:0,ayahTo:0};
  },[params.sure,params.ayet,params.son]);
  const [place,setPlace]=useState<QuranPlace|null>(opened);
  useEffect(()=>{setPlace(opened);},[opened]);
  const back=()=>{
    if(place&&!opened){setPlace(null);return;}
    router.back();
  };
  return place
    ?<SuraView key={place.sura+':'+place.ayah} place={place} onBack={back}
      onList={()=>setPlace(null)} onOpen={setPlace}/>
    :<SuraList onBack={()=>router.back()} onOpen={setPlace}/>;
}

/** Arabic-Indic digits, for the number in a verse's medallion. */
const ARABIC_DIGITS='٠١٢٣٤٥٦٧٨٩';
const arabicNumber=(n:number)=>String(n).replace(/\d/g,digit=>ARABIC_DIGITS[Number(digit)]);
const range=(group:MealGroup)=>group.from===group.to?String(group.from):group.from+'–'+group.to;

function TopBar({title,subtitle,onBack,action}:{
  title:string;subtitle:string;onBack:()=>void;
  action?:{icon:'list'|'share-2';label:string;onPress:()=>void};
}){
  const {colors}=useAppTheme();
  return <View style={styles.top}>
    <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Geri dön"
      style={[styles.square,{borderColor:colors.border,backgroundColor:colors.surface}]}>
      <Feather name="arrow-left" color={colors.text} size={21}/>
    </Pressable>
    <View style={{flex:1}}>
      <Text numberOfLines={1} style={[styles.title,{color:colors.text}]}>{title}</Text>
      <Text numberOfLines={1} style={[styles.subtitle,{color:colors.muted}]}>{subtitle}</Text>
    </View>
    {action?<Pressable onPress={action.onPress} accessibilityRole="button" accessibilityLabel={action.label}
      style={[styles.square,{borderColor:colors.border,backgroundColor:colors.surface}]}>
      <Feather name={action.icon} color={colors.gold} size={19}/>
    </Pressable>:null}
  </View>;
}

function SuraList({onBack,onOpen}:{onBack:()=>void;onOpen:(place:QuranPlace)=>void}){
  const {colors}=useAppTheme();
  const [query,setQuery]=useState('');
  const suras=useMemo(()=>searchSuras(query),[query]);
  const verse=quranPlaceFromQuery(query);
  const verseSura=verse?quranSura(verse.sura):null;
  return <SafeAreaView edges={['top','bottom']} style={[styles.screen,{backgroundColor:colors.canvas}]}>
    <TopBar title="Kur’an-ı Kerim" subtitle="Arapça metin ve Diyanet İşleri meali" onBack={onBack}/>
    <View style={[styles.search,{borderColor:colors.border,backgroundColor:colors.surface}]}>
      <Feather name="search" size={17} color={colors.muted}/>
      <TextInput value={query} onChangeText={setQuery} placeholder="Sure adı, numarası ya da 2:255"
        placeholderTextColor={colors.muted} autoCorrect={false} returnKeyType="search"
        accessibilityLabel="Sure ya da ayet ara"
        onSubmitEditing={()=>{if(verse)onOpen(verse);}}
        style={[styles.searchInput,{color:colors.text}]}/>
      {query?<Pressable onPress={()=>setQuery('')} accessibilityRole="button" accessibilityLabel="Aramayı temizle"
        hitSlop={10}>
        <Feather name="x" size={17} color={colors.muted}/>
      </Pressable>:null}
    </View>
    <FlatList data={suras} keyExtractor={sura=>String(sura.n)} keyboardShouldPersistTaps="handled"
      initialNumToRender={16} contentContainerStyle={styles.listContent}
      ListHeaderComponent={verse&&verseSura?<Pressable accessibilityRole="button"
        accessibilityLabel={verseSura.name+' suresi, '+verse.ayah+'. ayete git'}
        onPress={()=>onOpen(verse)}
        style={[styles.jump,{borderColor:colors.gold,backgroundColor:colors.soft}]}>
        <Feather name="corner-down-right" size={18} color={colors.gold}/>
        <Text style={{flex:1,color:colors.text,fontSize:14.5,fontWeight:'800'}}>
          {verseSura.name} {verse.ayah}. ayete git
        </Text>
        <Feather name="chevron-right" size={18} color={colors.gold}/>
      </Pressable>:undefined}
      renderItem={({item})=><SuraRow sura={item} onPress={()=>onOpen({sura:item.n,ayah:0,ayahTo:0})}/>}
      ListFooterComponent={<Pressable accessibilityRole="link"
        accessibilityLabel="Arapça metin Tanzil Projesi'nden. Siteyi açmak için dokun."
        onPress={()=>{void Linking.openURL(TANZIL_URL).catch(()=>undefined);}}
        style={styles.credit}>
        {/* Tanzil's terms (Notlar-3 §9: not in Ayarlar): the source named
            and linked, at the foot of the list. */}
        <Text style={[styles.creditText,{color:colors.muted}]}>Arapça metin: Tanzil Projesi (tanzil.net)</Text>
      </Pressable>}/>
  </SafeAreaView>;
}

const SuraRow=memo(function SuraRow({sura,onPress}:{sura:QuranSura;onPress:()=>void}){
  const {colors}=useAppTheme();
  return <Pressable onPress={onPress} accessibilityRole="button"
    accessibilityLabel={sura.n+'. sure, '+sura.name+', '+sura.ayahs+' ayet'}
    style={({pressed})=>[styles.suraRow,{borderColor:colors.border,
      backgroundColor:pressed?colors.elevated:colors.surface}]}>
    <View style={[styles.suraNumber,{borderColor:colors.gold}]}>
      <Text style={[styles.suraNumberText,{color:colors.gold}]}>{sura.n}</Text>
    </View>
    <View style={{flex:1,gap:2}}>
      <Text numberOfLines={1} style={{color:colors.text,fontSize:15.5,fontWeight:'800'}}>{sura.name}</Text>
      <Text style={{color:colors.muted,fontSize:12}}>{sura.revealed} · {sura.ayahs} ayet</Text>
    </View>
    <Text style={[styles.suraArabic,{color:colors.text}]}>{sura.arabic}</Text>
  </Pressable>;
});

type Row={kind:'head'}|{kind:'group';group:MealGroup};

function SuraView({place,onBack,onList,onOpen}:{
  place:QuranPlace;onBack:()=>void;onList:()=>void;onOpen:(place:QuranPlace)=>void;
}){
  const {colors}=useAppTheme();
  const sura=quranSura(place.sura) as QuranSura;
  const text=useMemo(()=>loadSura(sura.n),[sura.n]);
  const opening=useMemo(()=>splitBesmele(sura.n,text.ar[0]),[sura.n,text]);
  const rows=useMemo<Row[]>(()=>[{kind:'head'},
    ...mealGroups(text.tr).map(group=>({kind:'group' as const,group}))],[text]);
  const target=place.ayah>0
    ?rows.findIndex(row=>row.kind==='group'&&row.group.to>=place.ayah&&row.group.from<=place.ayah):-1;
  const list=useRef<ComponentRef<typeof FlatList<Row>>>(null);
  const tries=useRef(0);
  useEffect(()=>{
    if(target<1)return;
    const timer=setTimeout(()=>list.current?.scrollToIndex({index:target,animated:false,viewPosition:.08}),60);
    return ()=>clearTimeout(timer);
  },[target]);
  const onScrollToIndexFailed=useCallback((info:{index:number;averageItemLength:number})=>{
    // Verses differ in length: go near it, let the rows lay out, try again.
    if(tries.current++>10)return;
    list.current?.scrollToOffset({offset:info.averageItemLength*info.index,animated:false});
    setTimeout(()=>list.current?.scrollToIndex({index:info.index,animated:false,viewPosition:.08}),80);
  },[]);
  const previous=quranSura(sura.n-1),next=quranSura(sura.n+1);
  const share=(group:MealGroup)=>{
    const arabic=text.ar.slice(group.from-1,group.to)
      .map((verse,i)=>(group.from+i===1&&opening.besmele?opening.verse:verse)).join(' ');
    Share.share({message:arabic+'\n\n'+group.text+'\n\n('+sura.name+', '+sura.n+'/'+range(group)+')\n\nCamideyiz Biz'})
      .catch(()=>undefined);
  };

  return <SafeAreaView edges={['top','bottom']} style={[styles.screen,{backgroundColor:colors.canvas}]}>
    <TopBar title={sura.name+' Suresi'} subtitle={sura.n+'. sure · '+sura.revealed+' · '+sura.ayahs+' ayet'}
      onBack={onBack} action={{icon:'list',label:'Sure listesi',onPress:onList}}/>
    <FlatList ref={list} data={rows} keyExtractor={row=>row.kind==='head'?'head':'g'+row.group.from}
      initialNumToRender={10} windowSize={11} maxToRenderPerBatch={10}
      onScrollToIndexFailed={onScrollToIndexFailed}
      contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}
      renderItem={({item})=>item.kind==='head'
        ?<SuraHead sura={sura} besmele={opening.besmele}/>
        :<VerseCard group={item.group} arabic={text.ar} opening={opening}
          marked={place.ayah>0&&item.group.to>=place.ayah&&item.group.from<=place.ayahTo}
          onShare={share}/>}
      ListFooterComponent={<View style={styles.pager}>
        {previous?<Pressable accessibilityRole="button" accessibilityLabel={'Önceki sure: '+previous.name}
          onPress={()=>onOpen({sura:previous.n,ayah:0,ayahTo:0})}
          style={[styles.pageButton,{borderColor:colors.border,backgroundColor:colors.surface}]}>
          <Feather name="chevron-left" size={18} color={colors.gold}/>
          <Text numberOfLines={1} style={[styles.pageText,{color:colors.text}]}>{previous.name}</Text>
        </Pressable>:<View style={{flex:1}}/>}
        {next?<Pressable accessibilityRole="button" accessibilityLabel={'Sonraki sure: '+next.name}
          onPress={()=>onOpen({sura:next.n,ayah:0,ayahTo:0})}
          style={[styles.pageButton,{borderColor:colors.border,backgroundColor:colors.surface,justifyContent:'flex-end'}]}>
          <Text numberOfLines={1} style={[styles.pageText,{color:colors.text,textAlign:'right'}]}>{next.name}</Text>
          <Feather name="chevron-right" size={18} color={colors.gold}/>
        </Pressable>:<View style={{flex:1}}/>}
      </View>}/>
  </SafeAreaView>;
}

function SuraHead({sura,besmele}:{sura:QuranSura;besmele:string|null}){
  const {colors}=useAppTheme();
  const dark=colors.isDark;
  return <View style={[styles.paper,{borderColor:dark?'#587F9E':'#D1B979'}]}>
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="suraPaper" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={dark?'#176E9A':'#116F5E'}/>
          <Stop offset="1" stopColor={dark?'#082E50':'#063529'}/>
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#suraPaper)"/>
    </Svg>
    <ArabesqueCorner dark width={92}/>
    <Text style={styles.paperArabic}>{'سورة '+sura.arabic}</Text>
    <Text style={styles.paperName}>{sura.name} Suresi</Text>
    {besmele?<Text selectable style={styles.besmele}>{besmele}</Text>:null}
  </View>;
}

const VerseCard=memo(function VerseCard({group,arabic,opening,marked,onShare}:{
  group:MealGroup;arabic:readonly string[];opening:{besmele:string|null;verse:string};
  marked:boolean;onShare:(group:MealGroup)=>void;
}){
  const {colors}=useAppTheme();
  const verses=arabic.slice(group.from-1,group.to);
  return <View style={[styles.card,{borderColor:marked?colors.gold:colors.border,
    backgroundColor:marked?colors.soft:colors.surface,borderWidth:marked?1.6:1}]}>
    {verses.map((verse,i)=>{
      const n=group.from+i;
      return <View key={n} style={styles.verse}>
        <Text selectable style={[styles.arabic,{color:colors.text}]}>
          {n===1&&opening.besmele?opening.verse:verse}
        </Text>
        <View style={[styles.medallion,{borderColor:colors.gold}]}
          accessibilityLabel={n+'. ayet'}>
          <Text style={[styles.medallionText,{color:colors.gold}]}>{arabicNumber(n)}</Text>
        </View>
      </View>;
    })}
    <View style={[styles.rule,{backgroundColor:colors.border}]}/>
    <View style={styles.mealRow}>
      <Text selectable style={[styles.meal,{color:colors.text}]}>
        <Text style={{color:colors.gold,fontWeight:'800'}}>{range(group)}. </Text>{group.text}
      </Text>
      <Pressable onPress={()=>onShare(group)} hitSlop={10} accessibilityRole="button"
        accessibilityLabel={range(group)+'. ayeti paylaş'}>
        <Feather name="share-2" size={16} color={colors.muted}/>
      </Pressable>
    </View>
  </View>;
});

const styles=StyleSheet.create({
  screen:{flex:1},
  credit:{alignSelf:'center',paddingVertical:14,paddingHorizontal:14},
  creditText:{fontSize:11,letterSpacing:.2,textAlign:'center',opacity:.8},
  top:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16,paddingTop:8,paddingBottom:8},
  square:{width:42,height:42,borderRadius:14,borderWidth:1,alignItems:'center',justifyContent:'center'},
  title:{fontSize:21,fontWeight:'700',fontFamily:'serif'},
  subtitle:{fontSize:12,marginTop:1},
  search:{flexDirection:'row',alignItems:'center',gap:9,marginHorizontal:16,marginBottom:6,height:46,
    borderRadius:14,borderWidth:1,paddingHorizontal:13},
  searchInput:{flex:1,fontSize:15,paddingVertical:0},
  listContent:{paddingHorizontal:16,paddingTop:6,paddingBottom:30,gap:8},
  jump:{flexDirection:'row',alignItems:'center',gap:10,minHeight:52,borderRadius:14,borderWidth:1.3,
    paddingHorizontal:14,marginBottom:4},
  suraRow:{flexDirection:'row',alignItems:'center',gap:12,minHeight:64,borderRadius:16,borderWidth:1,
    paddingHorizontal:13,paddingVertical:10},
  suraNumber:{width:36,height:36,borderRadius:11,borderWidth:1.2,alignItems:'center',justifyContent:'center',
    transform:[{rotate:'45deg'}]},
  suraNumberText:{fontSize:12.5,fontWeight:'800',fontVariant:['tabular-nums'],transform:[{rotate:'-45deg'}]},
  suraArabic:{fontSize:20,writingDirection:'rtl'},
  content:{paddingHorizontal:16,paddingBottom:30,gap:12},
  paper:{borderRadius:22,borderWidth:1,overflow:'hidden',paddingHorizontal:20,paddingTop:20,paddingBottom:22,
    gap:6,alignItems:'center'},
  paperArabic:{color:'#F3D69D',fontSize:26,lineHeight:44,writingDirection:'rtl'},
  paperName:{color:'#FFF9EA',fontFamily:'serif',fontSize:15,fontWeight:'700',letterSpacing:.3},
  besmele:{color:'#FFF9EA',fontSize:25,lineHeight:50,textAlign:'center',writingDirection:'rtl',marginTop:8},
  card:{borderRadius:18,paddingHorizontal:16,paddingTop:14,paddingBottom:13,gap:10},
  verse:{flexDirection:'row',alignItems:'flex-start',gap:10},
  arabic:{flex:1,fontSize:24,lineHeight:48,textAlign:'right',writingDirection:'rtl'},
  medallion:{width:30,height:30,borderRadius:15,borderWidth:1.2,alignItems:'center',justifyContent:'center',marginTop:9},
  medallionText:{fontSize:13,fontWeight:'700'},
  rule:{height:StyleSheet.hairlineWidth},
  mealRow:{flexDirection:'row',alignItems:'flex-start',gap:12},
  meal:{flex:1,fontSize:15.5,lineHeight:24},
  pager:{flexDirection:'row',gap:10,marginTop:6},
  pageButton:{flex:1,flexDirection:'row',alignItems:'center',gap:6,height:48,paddingHorizontal:12,borderRadius:14,borderWidth:1},
  pageText:{flex:1,fontSize:13.5,fontWeight:'700'},
});
