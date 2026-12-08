import {useEffect,useState,type ReactNode} from 'react';
import {Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Feather} from '@expo/vector-icons';
import {router,useLocalSearchParams} from 'expo-router';
import {activateKeepAwakeAsync,deactivateKeepAwake} from 'expo-keep-awake';
import Svg,{Circle,Defs,LinearGradient,Stop} from 'react-native-svg';
import {
  POST_PRAYER_ZIKIRS,TESBIHAT,ZIKIRLER,ZIKIR_SECTIONS,ZIKIR_TARGETS,tesbihatFraction,
  type DevotionText,type PostPrayerZikir,
} from '@camideyiz/core';
import {ArabesqueCorner} from '@/components/LuxuryArtwork';
import {TesbihMark} from '@/features/devotion/TesbihMark';
import {TESBIHAT_TOTAL,devotion,useDevotion} from '@/features/devotion/devotionStore';
import {useAppTheme} from '@/theme/ThemeProvider';

/**
 * Zikir (owner, 04.12.2026): the tesbihat after the prayers, step by step
 * as Din İşleri Yüksek Kurulu describes it, and a free zikirmatik. A tap
 * anywhere on the ring counts, with a light tick; a finished step and a
 * finished tesbihat are felt too. The screen stays awake while open.
 * Zikirler (Notlar-2 §6, 08.12.2026): what is read after the prayers, in
 * the order of sahihhadisler.com's "Namazdan Sonra Yapılacak Dualar",
 * each with its Arabic, reading, meaning, count and time.
 */
const GOLD='#E9C77E';
const KEEP_AWAKE_TAG='camideyiz-zikir';
type Tab='tesbihat'|'zikirler'|'zikirmatik';
const TABS:readonly {key:Tab;title:string}[]=[
  {key:'tesbihat',title:'Tesbihat'},{key:'zikirler',title:'Zikirler'},{key:'zikirmatik',title:'Zikirmatik'},
];

function Ring({size,fraction,onPress,label,children}:{size:number;fraction:number;onPress:()=>void;
  label:string;children:ReactNode}){
  const {colors}=useAppTheme();
  const dark=colors.isDark;
  const stroke=9,r=size/2-stroke;
  const length=2*Math.PI*r;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({pressed})=>[{width:size,height:size,alignItems:'center',justifyContent:'center',
      transform:[{scale:pressed?.975:1}]}]}>
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id="ringFace" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={dark?'#14466B':'#0E7A5F'}/>
          <Stop offset="1" stopColor={dark?'#0A2A45':'#06402F'}/>
        </LinearGradient>
      </Defs>
      <Circle cx={size/2} cy={size/2} r={r-stroke*1.2} fill="url(#ringFace)"/>
      <Circle cx={size/2} cy={size/2} r={r} stroke={dark?'rgba(233,199,126,.18)':'rgba(168,138,92,.22)'}
        strokeWidth={stroke} fill="none"/>
      {fraction>0?<Circle cx={size/2} cy={size/2} r={r} stroke={GOLD} strokeWidth={stroke} fill="none"
        strokeLinecap="round" strokeDasharray={[length*Math.min(1,fraction),length]}
        transform={`rotate(-90 ${size/2} ${size/2})`}/>:null}
    </Svg>
    {children}
  </Pressable>;
}

function Words({text,compact}:{text:DevotionText;compact:boolean}){
  const {colors}=useAppTheme();
  const long=text.arabic.length>120;
  return <View style={{gap:12}}>
    <Text selectable style={[styles.arabic,{color:colors.text,
      fontSize:long?(compact?19:21):(compact?30:34),lineHeight:long?(compact?40:44):(compact?56:62)}]}>
      {text.arabic}
    </Text>
    <Text selectable style={[styles.reading,{color:colors.text}]}>{text.reading}</Text>
    {text.meaning.split('\n\n').map((paragraph,i)=><Text key={i} selectable
      style={[styles.meaning,{color:colors.muted}]}>{paragraph}</Text>)}
  </View>;
}

function SmallButton({icon,label,onPress,disabled=false}:{icon:keyof typeof Feather.glyphMap;label:string;
  onPress:()=>void;disabled?:boolean}){
  const {colors}=useAppTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled}
    style={({pressed})=>[styles.small,{borderColor:colors.border,backgroundColor:colors.surface,
      opacity:disabled?.4:pressed?.8:1}]}>
    <Feather name={icon} size={15} color={colors.gold}/>
    <Text style={{color:colors.text,fontSize:12.5,fontWeight:'700'}}>{label}</Text>
  </Pressable>;
}

function Tesbihat({ring,compact}:{ring:number;compact:boolean}){
  const {colors}=useAppTheme();
  const {tesbihat,completedToday}=useDevotion();
  const step=TESBIHAT[tesbihat.step];
  const said=TESBIHAT.slice(0,tesbihat.step).reduce((sum,s)=>sum+s.count,0)+tesbihat.count;
  if(tesbihat.done)return <View style={styles.done}>
    <View style={[styles.medal,{borderColor:GOLD}]}>
      <Feather name="check" size={44} color={GOLD}/>
    </View>
    <Text style={[styles.doneTitle,{color:colors.text}]}>Tesbihat tamamlandı</Text>
    <Text style={[styles.doneText,{color:colors.muted}]}>Allah kabul etsin.</Text>
    <Text style={[styles.doneText,{color:colors.muted}]}>{'Bugün '+completedToday+' kez tamamladın.'}</Text>
    <View style={{flexDirection:'row',gap:10,marginTop:8}}>
      <SmallButton icon="corner-up-left" label="Geri al" onPress={devotion.undo}/>
      <SmallButton icon="rotate-ccw" label="Yeniden başla" onPress={devotion.restart}/>
    </View>
  </View>;
  return <View style={{flex:1}}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{flexGrow:0}}
      contentContainerStyle={styles.rail}>
      {TESBIHAT.map((item,index)=>{
        const done=index<tesbihat.step,current=index===tesbihat.step;
        return <View key={item.id} style={[styles.railItem,{
          borderColor:current?GOLD:colors.border,
          backgroundColor:current?(colors.isDark?'rgba(233,199,126,.12)':'rgba(168,138,92,.10)'):colors.surface,
        }]}>
          {done?<Feather name="check-circle" size={13} color={GOLD}/>
            :<Text style={{color:current?colors.text:colors.muted,fontSize:11,fontWeight:'800'}}>{item.count}</Text>}
          <Text style={{color:current||done?colors.text:colors.muted,fontSize:12,fontWeight:current?'800':'600'}}>
            {item.name}
          </Text>
        </View>;
      })}
    </ScrollView>
    <ScrollView style={{flex:1}} contentContainerStyle={styles.words} showsVerticalScrollIndicator={false}>
      <Text style={[styles.stepName,{color:colors.gold}]}>{step.name.toLocaleUpperCase('tr-TR')}</Text>
      <Words text={step} compact={compact}/>
    </ScrollView>
    <View style={styles.counterArea}>
      <Ring size={ring} fraction={step.count>1?tesbihat.count/step.count:0}
        onPress={devotion.tap}
        label={step.count>1?step.name+', '+tesbihat.count+' / '+step.count+'. Saymak için dokun'
          :step.name+'. Okuduysan devam etmek için dokun'}>
        {step.count>1?<>
          <Text style={styles.count}>{tesbihat.count}</Text>
          <Text style={styles.countOf}>{'/ '+step.count}</Text>
        </>:<>
          <Feather name="check" size={30} color={GOLD}/>
          <Text style={styles.countOf}>Okudum</Text>
        </>}
      </Ring>
      <Text style={[styles.total,{color:colors.muted}]}>{'Toplam '+said+' / '+TESBIHAT_TOTAL}</Text>
      <View style={styles.actions}>
        <SmallButton icon="corner-up-left" label="Geri al" onPress={devotion.undo}
          disabled={tesbihat.step===0&&tesbihat.count===0}/>
        <SmallButton icon="skip-forward" label="Atla" onPress={devotion.skip}/>
        <SmallButton icon="rotate-ccw" label="Baştan" onPress={devotion.restart}
          disabled={tesbihatFraction(tesbihat)===0}/>
      </View>
    </View>
  </View>;
}

function Zikirmatik({ring,compact}:{ring:number;compact:boolean}){
  const {colors}=useAppTheme();
  const {zikir}=useDevotion();
  const selected=ZIKIRLER.find(item=>item.id===zikir.id)??ZIKIRLER[0];
  const inRound=zikir.target>0?zikir.count%zikir.target:zikir.count;
  const fraction=zikir.target>0?(inRound===0&&zikir.count>0?1:inRound/zikir.target):0;
  return <View style={{flex:1}}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{flexGrow:0}}
      contentContainerStyle={styles.rail}>
      {ZIKIRLER.map(item=>{
        const active=item.id===selected.id;
        return <Pressable key={item.id} accessibilityRole="button" accessibilityState={{selected:active}}
          onPress={()=>devotion.chooseZikir(item.id)}
          style={[styles.railItem,{borderColor:active?GOLD:colors.border,
            backgroundColor:active?(colors.isDark?'rgba(233,199,126,.12)':'rgba(168,138,92,.10)'):colors.surface}]}>
          <Text style={{color:active?colors.text:colors.muted,fontSize:12,fontWeight:active?'800':'600'}}>{item.name}</Text>
        </Pressable>;
      })}
    </ScrollView>
    <ScrollView style={{flex:1}} contentContainerStyle={styles.words} showsVerticalScrollIndicator={false}>
      <Words text={selected} compact={compact}/>
    </ScrollView>
    <View style={styles.counterArea}>
      <View style={styles.targets} accessibilityRole="radiogroup">
        {ZIKIR_TARGETS.map(target=>{
          const active=zikir.target===target;
          return <Pressable key={target} accessibilityRole="radio" accessibilityState={{selected:active}}
            onPress={()=>devotion.chooseTarget(target)}
            style={[styles.target,{borderColor:active?GOLD:colors.border,
              backgroundColor:active?(colors.isDark?'rgba(233,199,126,.14)':'rgba(168,138,92,.12)'):'transparent'}]}>
            <Text style={{color:active?colors.text:colors.muted,fontSize:12,fontWeight:'800'}}>
              {target===0?'Sınırsız':target}
            </Text>
          </Pressable>;
        })}
      </View>
      <Ring size={ring} fraction={fraction} onPress={devotion.zikirTap}
        label={selected.name+', '+zikir.count+(zikir.target>0?' / '+zikir.target:'')+'. Saymak için dokun'}>
        <Text style={styles.count}>{zikir.target>0&&zikir.count>0&&inRound===0?zikir.target:inRound}</Text>
        <Text style={styles.countOf}>{zikir.target>0?'/ '+zikir.target:'zikir'}</Text>
      </Ring>
      <Text style={[styles.total,{color:colors.muted}]}>
        {zikir.target>0?'Toplam '+zikir.count+(zikir.rounds?' · '+zikir.rounds+' tur':''):'Toplam '+zikir.count}
      </Text>
      <View style={styles.actions}>
        <SmallButton icon="corner-up-left" label="Geri al" onPress={devotion.zikirUndo} disabled={zikir.count===0}/>
        <SmallButton icon="rotate-ccw" label="Sıfırla" onPress={devotion.zikirReset} disabled={zikir.count===0}/>
      </View>
    </View>
  </View>;
}

function ZikirCard({item,number}:{item:PostPrayerZikir;number:number}){
  const {colors}=useAppTheme();
  const long=item.arabic.length>120;
  return <View style={[styles.zikirCard,{borderColor:colors.border,backgroundColor:colors.surface}]}>
    <View style={styles.zikirHead}>
      <View style={[styles.zikirNumber,{borderColor:colors.gold}]}>
        <Text style={{color:colors.gold,fontSize:11.5,fontWeight:'800',fontVariant:['tabular-nums']}}>{number}</Text>
      </View>
      <Text style={[styles.zikirName,{color:colors.text}]}>{item.name}</Text>
      <View style={[styles.zikirCount,{backgroundColor:colors.isDark?'rgba(233,199,126,.14)':'rgba(168,138,92,.12)'}]}>
        <Text style={{color:colors.text,fontSize:11.5,fontWeight:'800'}}>{item.count}</Text>
      </View>
    </View>
    {item.when?<View style={styles.zikirWhen}>
      <Feather name="clock" size={13} color={colors.gold}/>
      <Text style={{flex:1,color:colors.muted,fontSize:12.5,fontWeight:'600'}}>{item.when}</Text>
    </View>:null}
    <Text selectable style={[styles.arabic,{color:colors.text,fontSize:long?21:25,lineHeight:long?44:50}]}>
      {item.arabic}
    </Text>
    <Text selectable style={[styles.reading,{color:colors.text,fontSize:15,lineHeight:23}]}>{item.reading}</Text>
    {item.meaning.split('\n\n').map((paragraph,i)=><Text key={i} selectable
      style={[styles.meaning,{color:colors.muted}]}>{paragraph}</Text>)}
    {item.sura?<Pressable accessibilityRole="link" accessibilityLabel={item.name+', Kur’an-ı Kerim’de aç'}
      onPress={()=>router.push({pathname:'/kuran',params:{sure:String(item.sura)}})}
      style={[styles.zikirLink,{borderColor:colors.border}]}>
      <Feather name="book-open" size={15} color={colors.gold}/>
      <Text style={{color:colors.text,fontSize:13,fontWeight:'700'}}>Kur’an-ı Kerim’de aç</Text>
    </Pressable>:null}
  </View>;
}

function Zikirler(){
  const {colors}=useAppTheme();
  let number=0;
  return <ScrollView style={{flex:1}} contentContainerStyle={styles.zikirList} showsVerticalScrollIndicator={false}>
    {ZIKIR_SECTIONS.map(section=><View key={section.key} style={{gap:10}}>
      <Text style={[styles.sectionTitle,{color:colors.gold}]}>{section.title.toLocaleUpperCase('tr-TR')}</Text>
      {POST_PRAYER_ZIKIRS.filter(item=>item.section===section.key).map(item=>{
        number++;
        return <ZikirCard key={item.id} item={item} number={number}/>;
      })}
    </View>)}
  </ScrollView>;
}

export default function ZikirScreen(){
  const {colors}=useAppTheme();
  const {height,width}=useWindowDimensions();
  const params=useLocalSearchParams<{tab?:string}>();
  const [tab,setTab]=useState<Tab>(TABS.some(item=>item.key===params.tab)?params.tab as Tab:'tesbihat');
  const compact=height<720||width<360;
  const ring=Math.round(Math.min(width*.52,compact?176:212));
  useEffect(()=>{
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(()=>undefined);
    return ()=>{deactivateKeepAwake(KEEP_AWAKE_TAG).catch(()=>undefined);};
  },[]);
  return <SafeAreaView edges={['top','bottom']} style={[styles.screen,{backgroundColor:colors.canvas}]}>
    <View style={styles.top}>
      <Pressable onPress={()=>router.back()} accessibilityRole="button" accessibilityLabel="Geri dön"
        style={[styles.back,{borderColor:colors.border,backgroundColor:colors.surface}]}>
        <Feather name="arrow-left" color={colors.text} size={21}/>
      </Pressable>
      <View style={{flex:1}}>
        <Text style={[styles.title,{color:colors.text}]}>Zikir</Text>
        <Text style={[styles.subtitle,{color:colors.muted}]}>Namaz sonrası tesbihat, zikirler ve zikirmatik</Text>
      </View>
      <View style={[styles.mark,{backgroundColor:colors.isDark?'#104263':'#0A6E55'}]}>
        <ArabesqueCorner dark width={40}/>
        <TesbihMark size={24} color="#F1D292"/>
      </View>
    </View>
    <View accessibilityRole="tablist" style={[styles.tabs,{backgroundColor:colors.surface,borderColor:colors.border}]}>
      {TABS.map(item=>{
        const active=tab===item.key;
        return <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{selected:active}}
          onPress={()=>setTab(item.key)}
          style={[styles.tab,active?{backgroundColor:colors.accentStrong}:null]}>
          <Text style={{color:active?'#FFFFFF':colors.muted,fontWeight:'800',fontSize:13}}>
            {item.title}
          </Text>
        </Pressable>;
      })}
    </View>
    {tab==='tesbihat'?<Tesbihat ring={ring} compact={compact}/>
      :tab==='zikirler'?<Zikirler/>
      :<Zikirmatik ring={ring} compact={compact}/>}
  </SafeAreaView>;
}

const styles=StyleSheet.create({
  screen:{flex:1},
  top:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16,paddingTop:8,paddingBottom:10},
  back:{width:42,height:42,borderRadius:14,borderWidth:1,alignItems:'center',justifyContent:'center'},
  title:{fontSize:21,fontWeight:'700',fontFamily:'serif'},
  subtitle:{fontSize:12,marginTop:1},
  mark:{width:42,height:42,borderRadius:14,alignItems:'center',justifyContent:'center',overflow:'hidden'},
  tabs:{flexDirection:'row',marginHorizontal:16,borderRadius:14,borderWidth:1,padding:4,gap:4},
  tab:{flex:1,height:38,borderRadius:11,alignItems:'center',justifyContent:'center'},
  rail:{gap:7,paddingHorizontal:16,paddingVertical:12},
  railItem:{flexDirection:'row',alignItems:'center',gap:6,height:34,paddingHorizontal:12,borderRadius:17,borderWidth:1},
  words:{paddingHorizontal:22,paddingBottom:12,gap:10},
  stepName:{fontSize:11.5,fontWeight:'800',letterSpacing:1.2,textAlign:'center'},
  arabic:{textAlign:'center',writingDirection:'rtl'},
  reading:{fontSize:16,lineHeight:24,fontStyle:'italic',fontFamily:'serif',textAlign:'center',fontWeight:'600'},
  meaning:{fontSize:14,lineHeight:21,textAlign:'center'},
  counterArea:{alignItems:'center',gap:8,paddingTop:6,paddingBottom:8},
  count:{color:'#FFF9EA',fontSize:52,lineHeight:60,fontWeight:'300',fontVariant:['tabular-nums']},
  countOf:{color:'#E9D8B0',fontSize:14,fontWeight:'700',marginTop:-2},
  total:{fontSize:12,fontWeight:'700',fontVariant:['tabular-nums']},
  actions:{flexDirection:'row',gap:8},
  small:{flexDirection:'row',alignItems:'center',gap:6,height:38,paddingHorizontal:13,borderRadius:12,borderWidth:1},
  targets:{flexDirection:'row',gap:7,marginBottom:4},
  target:{minWidth:54,height:32,paddingHorizontal:10,borderRadius:16,borderWidth:1,alignItems:'center',justifyContent:'center'},
  done:{flex:1,alignItems:'center',justifyContent:'center',gap:8,paddingHorizontal:30},
  medal:{width:104,height:104,borderRadius:52,borderWidth:2,alignItems:'center',justifyContent:'center',marginBottom:10},
  doneTitle:{fontSize:24,fontWeight:'700',fontFamily:'serif'},
  doneText:{fontSize:15,textAlign:'center'},
  zikirList:{paddingHorizontal:16,paddingTop:14,paddingBottom:28,gap:18},
  sectionTitle:{fontSize:11.5,fontWeight:'800',letterSpacing:1.2,paddingHorizontal:4},
  zikirCard:{borderRadius:18,borderWidth:1,paddingHorizontal:16,paddingTop:13,paddingBottom:15,gap:10},
  zikirHead:{flexDirection:'row',alignItems:'center',gap:10},
  zikirNumber:{width:26,height:26,borderRadius:13,borderWidth:1.2,alignItems:'center',justifyContent:'center'},
  zikirName:{flex:1,fontSize:15,fontWeight:'800',fontFamily:'serif'},
  zikirCount:{borderRadius:11,paddingHorizontal:9,paddingVertical:4},
  zikirWhen:{flexDirection:'row',alignItems:'center',gap:6,marginTop:-2},
  zikirLink:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7,height:40,borderRadius:12,borderWidth:1,marginTop:2},
});
