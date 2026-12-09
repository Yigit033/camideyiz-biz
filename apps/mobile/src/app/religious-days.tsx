import {memo,useCallback,useMemo,useState} from 'react';
import {Pressable,ScrollView,Text,View,useWindowDimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Feather,MaterialCommunityIcons} from '@expo/vector-icons';
import {router} from 'expo-router';
import Animated,{FadeIn,FadeOut,LinearTransition} from 'react-native-reanimated';
import {religiousDaysFrom,RELIGIOUS_DAYS,threeMonthsSeasonFor,TURKISH_MONTHS,zonedClock,
  type ReligiousDay,type ReligiousDayKind} from '@camideyiz/core';
import {ThreeMonthsCard} from '@/features/calendar/ThreeMonthsCard';
import {useAppTheme} from '@/theme/ThemeProvider';
import type {ColorTokens} from '@/theme/tokens';

/**
 * Dini Günler ve Geceler 2.0 (owner, 04.12.2026: "aşağıya doğru kaydırarak
 * değil de … kartlar 3 kolon şeklinde"): every day and night of the list
 * on one page, three to a row as in the 30-day calendar. Each card names
 * its kind by colour and mark and counts the days to it; the next one wears
 * a gold frame. A tap opens its details right under its row, joined to the card
 * by a tab, with the share card one tap away.
 *
 * Notlar-2 §8 (owner, 08.12.2026): each card reads top to bottom as the
 * day's name, its Hijri date, then its Gregorian date; a fourth tab, Üç
 * Aylar, shows the season's ready-made share template, Hijri date first.
 */
type Filter='yaklasan'|'2026'|'2027'|'ucaylar';
type Kind='hepsi'|'kandil'|'bayram'|'diger';
const PER_ROW=3;
const GAP=7;
const EDGE=1.5;
const WEEKDAY=new Intl.DateTimeFormat('tr-TR',{weekday:'long',timeZone:'UTC'});
const noon=(iso:string)=>new Date(iso+'T12:00:00Z');
const daysBetween=(from:string,to:string)=>Math.round((noon(to).getTime()-noon(from).getTime())/86400000);
const cap=(text:string)=>text.charAt(0).toLocaleUpperCase('tr-TR')+text.slice(1);
/** "10 Aralık 2026" from the ISO date itself, the same on every phone. */
const gregorian=(iso:string)=>Number(iso.slice(8,10))+' '+TURKISH_MONTHS[Number(iso.slice(5,7))-1]+' '+iso.slice(0,4);

type Look={icon:keyof typeof MaterialCommunityIcons.glyphMap;name:string;accent:string};
function kindLook(kind:ReligiousDayKind,colors:ColorTokens):Look{
  const dark=colors.isDark;
  switch(kind){
    case 'kandil':return {icon:'star-crescent',name:'Kandil',accent:dark?'#E9C77E':'#A8792B'};
    case 'bayram':return {icon:'star-four-points',name:'Bayram',accent:dark?'#20B6EB':'#0F6E55'};
    case 'arefe':return {icon:'weather-sunset',name:'Arefe',accent:dark?'#F0A85A':'#B7651B'};
    case 'baslangic':return {icon:'moon-waxing-crescent',name:'Başlangıç',accent:dark?'#8DB8F2':'#2F5FA8'};
    default:return {icon:'calendar-star',name:'Özel Gün',accent:dark?'#E39A7A':'#A4502F'};
  }
}
function countdown(days:number):string{
  return days===0?'Bugün':days===1?'Yarın':days>1?days+' gün':'Geçti';
}

const DayCard=memo(function DayCard({item,current,open,next,height,onToggle}:{
  item:ReligiousDay;current:string;open:boolean;next:boolean;height:number;onToggle:(id:string)=>void;
}){
  const {colors}=useAppTheme();
  const look=kindLook(item.kind,colors);
  const day=noon(item.dateISO);
  const left=daysBetween(current,item.dateISO);
  const past=left<0;
  return <Pressable onPress={()=>onToggle(item.id)}
    accessibilityRole="button" accessibilityState={{expanded:open}}
    accessibilityLabel={item.title+', '+item.hijri+', '+gregorian(item.dateISO)+' '+WEEKDAY.format(day)+', '+look.name+', '+
      (left===0?'bugün':left===1?'yarın':left>1?left+' gün kaldı':'geçti')+(open?'. Ayrıntıları kapat':'. Ayrıntıları göster')}
    style={({pressed})=>({
      flex:1,height,borderWidth:EDGE,borderRadius:16,padding:9,gap:4,overflow:'hidden',
      backgroundColor:open?(colors.isDark?colors.elevated:'#FBF2DE'):colors.surface,
      borderColor:open?(colors.isDark?'rgba(216,191,141,.72)':'#D6B97E'):next?colors.gold:colors.border,
      ...(open?{borderBottomColor:'transparent',borderBottomLeftRadius:0,borderBottomRightRadius:0}:null),
      opacity:pressed?.86:past&&!open?.55:1,
    })}>
    {/* A wash of the kind's colour from the top corner. */}
    <View pointerEvents="none" style={{position:'absolute',right:-22,top:-22,width:70,height:70,
      borderRadius:35,backgroundColor:look.accent,opacity:colors.isDark?.13:.1}}/>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
      <MaterialCommunityIcons name={look.icon} size={17} color={look.accent}/>
      <View style={{paddingHorizontal:6,paddingVertical:2,borderRadius:8,
        backgroundColor:left===0?look.accent:colors.soft}}>
        <Text allowFontScaling={false} style={{fontSize:9.5,fontWeight:'800',fontVariant:['tabular-nums'],
          color:left===0?(colors.isDark?'#071725':'#FFFFFF'):past?colors.muted:colors.text}}>
          {countdown(left)}
        </Text>
      </View>
    </View>
    {/* Name, then the Hijri date, then the Gregorian date (Notlar-2 §8). */}
    <Text allowFontScaling={false} numberOfLines={2} style={{fontSize:12.5,lineHeight:15.5,minHeight:31,
      fontWeight:'800',color:colors.text,fontFamily:'serif'}}>{item.title}</Text>
    <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.78}
      style={{fontSize:11,fontWeight:'800',color:look.accent}}>{item.hijri}</Text>
    <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.78}
      style={{fontSize:10.5,fontWeight:'700',color:colors.text,fontVariant:['tabular-nums']}}>
      {gregorian(item.dateISO)}
    </Text>
    <Text allowFontScaling={false} numberOfLines={1} style={{fontSize:10,color:colors.muted,marginTop:'auto'}}>
      {cap(WEEKDAY.format(day))}
    </Text>
    {next?<View pointerEvents="none" style={{position:'absolute',left:0,right:0,bottom:0,height:3,
      backgroundColor:colors.gold}}/>:null}
  </Pressable>;
});

function DayPanel({item,column,cellWidth,current}:{item:ReligiousDay;column:number;cellWidth:number;current:string}){
  const {colors}=useAppTheme();
  const look=kindLook(item.kind,colors);
  const day=noon(item.dateISO);
  const left=daysBetween(current,item.dateISO);
  const fill=colors.isDark?colors.elevated:'#FBF2DE';
  const edge=colors.isDark?'rgba(216,191,141,.72)':'#D6B97E';
  const date=gregorian(item.dateISO);
  return <Animated.View entering={FadeIn.duration(190)} exiting={FadeOut.duration(110)}
    style={{borderWidth:EDGE,borderColor:edge,backgroundColor:fill,borderRadius:16,
      borderTopLeftRadius:column===0?0:16,borderTopRightRadius:column===PER_ROW-1?0:16,
      padding:14,gap:12,marginTop:-GAP}}>
    {/* The tab: joins the open card to its panel, hiding the panel's top edge under it. */}
    <View pointerEvents="none" style={{position:'absolute',top:-EDGE,
      left:column*(cellWidth+GAP),width:cellWidth-2*EDGE,height:EDGE*2,backgroundColor:fill}}/>
    <View style={{flexDirection:'row',alignItems:'center',gap:10}}>
      <View style={{width:44,height:44,borderRadius:14,alignItems:'center',justifyContent:'center',
        backgroundColor:colors.isDark?'rgba(255,255,255,.06)':'#FFFFFF'}}>
        <MaterialCommunityIcons name={look.icon} size={24} color={look.accent}/>
      </View>
      <View style={{flex:1,gap:2}}>
        <Text style={{fontSize:18,fontFamily:'serif',fontWeight:'800',color:colors.text}}>{item.title}</Text>
        <Text style={{fontSize:11.5,fontWeight:'800',color:look.accent}}>{look.name.toLocaleUpperCase('tr-TR')}</Text>
      </View>
      <View style={{alignItems:'center',minWidth:58}}>
        <Text style={{fontSize:left>1?24:16,fontWeight:'800',color:colors.gold,fontVariant:['tabular-nums']}}>
          {left>1?left:countdown(left)}
        </Text>
        {left>1?<Text style={{fontSize:10,fontWeight:'700',color:colors.muted}}>gün kaldı</Text>:null}
      </View>
    </View>
    <View style={{gap:8}}>
      <View style={{flexDirection:'row',gap:8,alignItems:'center'}}>
        <MaterialCommunityIcons name="moon-waning-crescent" size={14} color={colors.gold}/>
        <Text style={{flex:1,fontSize:13,color:colors.text,fontWeight:'700'}}>{item.hijri}</Text>
      </View>
      <View style={{flexDirection:'row',gap:8,alignItems:'center'}}>
        <Feather name="calendar" size={14} color={colors.gold}/>
        <Text style={{flex:1,fontSize:13,color:colors.text}}>{date+' '+cap(WEEKDAY.format(day))}</Text>
      </View>
      {item.night?<View style={{flexDirection:'row',gap:8,alignItems:'center'}}>
        <MaterialCommunityIcons name="weather-night" size={14} color={colors.gold}/>
        <Text style={{flex:1,fontSize:13,color:colors.text}}>
          {cap(WEEKDAY.format(day))+' akşamı idrak edilir'}
        </Text>
      </View>:null}
    </View>
    <Text style={{fontSize:13,lineHeight:20,color:colors.text}}>{item.note}</Text>
    {/* Sibling of the cards, not nested in them: TalkBack reaches it as its own button. */}
    <Pressable accessibilityRole="button"
      accessibilityLabel={item.title+' için paylaşım kartı hazırla'}
      onPress={()=>router.push({pathname:'/religious-day-share',params:{id:item.id}})}
      style={({pressed})=>({minHeight:46,borderRadius:14,borderWidth:1,borderColor:colors.gold,
        backgroundColor:pressed?colors.elevated:colors.soft,
        flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8})}>
      <Feather name="share-2" size={17} color={colors.gold}/>
      <Text style={{fontSize:13.5,fontWeight:'800',color:colors.text}}>Paylaşım kartı hazırla</Text>
    </Pressable>
  </Animated.View>;
}

/** Üç Aylar: the season's share template as it will be shared, one tap from its share screen. */
function ThreeMonthsPanel({width,current}:{width:number;current:string}){
  const {colors}=useAppTheme();
  const season=useMemo(()=>threeMonthsSeasonFor(current),[current]);
  const open=()=>router.push({pathname:'/religious-day-share',params:{set:'uc-aylar'}});
  if(!season)return <View style={{padding:28,alignItems:'center',gap:9}}>
    <MaterialCommunityIcons name="moon-waxing-crescent" size={27} color={colors.gold}/>
    <Text style={{fontSize:13,color:colors.text,textAlign:'center'}}>
      Üç Aylar takvimi yakında burada.
    </Text>
  </View>;
  return <Animated.View entering={FadeIn.duration(190)} style={{gap:10}}>
    <Pressable onPress={open} accessibilityRole="button"
      accessibilityLabel={'Üç Aylar, Hicri '+season.hijriYear+'. Paylaşım kartını aç'}
      style={({pressed})=>({borderRadius:16,overflow:'hidden',borderWidth:1,
        borderColor:colors.border,opacity:pressed?.9:1})}>
      <ThreeMonthsCard season={season} format="story" tone={colors.isDark?'night':'ivory'}
        width={width-2}/>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Üç Aylar için paylaşım kartı hazırla"
      onPress={open}
      style={({pressed})=>({minHeight:48,borderRadius:14,borderWidth:1,borderColor:colors.gold,
        backgroundColor:pressed?colors.elevated:colors.soft,
        flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8})}>
      <Feather name="share-2" size={17} color={colors.gold}/>
      <Text style={{fontSize:13.5,fontWeight:'800',color:colors.text}}>Paylaşım kartı hazırla</Text>
    </Pressable>
  </Animated.View>;
}

export default function ReligiousDaysScreen(){
  const {colors}=useAppTheme();
  const {fontScale}=useWindowDimensions();
  const current=zonedClock(new Date(),'Europe/Istanbul').dateISO;
  const [filter,setFilter]=useState<Filter>('yaklasan');
  const [kind,setKind]=useState<Kind>('hepsi');
  const [open,setOpen]=useState<string|null>(null);
  const [gridWidth,setGridWidth]=useState(0);
  const events=useMemo(()=>{
    if(filter==='ucaylar')return [];
    const group=filter==='yaklasan'
      ?religiousDaysFrom(current)
      :RELIGIOUS_DAYS.filter(e=>e.dateISO.startsWith(filter+'-'));
    return group.filter(e=>kind==='hepsi'||(kind==='diger'
      ?e.kind!=='bayram'&&e.kind!=='kandil':e.kind===kind));
  },[filter,kind,current]);
  const nextId=useMemo(()=>religiousDaysFrom(current)[0]?.id??null,[current]);
  const rows=useMemo(()=>Array.from({length:Math.ceil(events.length/PER_ROW)},(_,r)=>
    events.slice(r*PER_ROW,r*PER_ROW+PER_ROW)),[events]);
  const onToggle=useCallback((id:string)=>setOpen(old=>old===id?null:id),[]);
  const cellWidth=gridWidth>0?(gridWidth-GAP*(PER_ROW-1))/PER_ROW:0;
  const cellHeight=Math.round(136*Math.min(Math.max(fontScale,1),1.15));

  return <SafeAreaView edges={['top','bottom']}
    style={{flex:1,backgroundColor:colors.canvas}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16,
      paddingTop:10,paddingBottom:10,borderBottomWidth:1,borderBottomColor:colors.border}}>
      <Pressable accessibilityRole="button" accessibilityLabel="Geri dön"
        onPress={()=>router.back()} style={{height:43,width:43,borderRadius:14,
          borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,
          alignItems:'center',justifyContent:'center'}}>
        <Feather name="arrow-left" size={20} color={colors.text}/>
      </Pressable>
      <View style={{flex:1,gap:3}}>
        <Text style={{fontSize:20,fontFamily:'serif',fontWeight:'800',color:colors.text}}>
          Dini Günler ve Geceler
        </Text>
        <Text style={{fontSize:11,color:colors.muted}}>Diyanet Vakit Hesaplama · 2026–2027</Text>
      </View>
      <MaterialCommunityIcons name="moon-waning-crescent" size={24} color={colors.gold}/>
    </View>

    <View style={{paddingHorizontal:10,paddingTop:10,gap:8}}>
      <View style={{flexDirection:'row',gap:6,padding:4,borderRadius:14,borderWidth:1,
        borderColor:colors.border,backgroundColor:colors.surface}} accessibilityRole="tablist">
        {([['yaklasan','Yaklaşan'],['2026','2026'],['2027','2027'],['ucaylar','Üç Aylar']] as const)
          .map(([id,label])=><Pressable key={id} accessibilityRole="tab"
            accessibilityState={{selected:filter===id}}
            onPress={()=>{setFilter(id);setOpen(null);}}
            style={{flex:1,height:36,justifyContent:'center',alignItems:'center',borderRadius:11,
              backgroundColor:filter===id?colors.accentStrong:'transparent'}}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.8} style={{fontWeight:'800',fontSize:12.5,
              color:filter===id?'#FFFFFF':colors.muted}}>{label}</Text>
          </Pressable>)}
      </View>
      {filter==='ucaylar'?null:<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:6}}>
        {([['hepsi','Tümü',null],['kandil','Kandiller','kandil'],['bayram','Bayramlar','bayram'],['diger','Diğer','ozel']] as const)
          .map(([id,label,look])=>{
            const active=kind===id;
            const accent=look?kindLook(look,colors).accent:colors.gold;
            return <Pressable key={id}
              accessibilityRole="button" accessibilityState={{selected:active}}
              onPress={()=>{setKind(id);setOpen(null);}}
              style={{flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:12,height:34,borderRadius:17,
                backgroundColor:active?colors.soft:colors.surface,
                borderWidth:1,borderColor:active?accent:colors.border}}>
              {look?<MaterialCommunityIcons name={kindLook(look,colors).icon} size={14} color={accent}/>:null}
              <Text style={{fontSize:12,fontWeight:'800',color:active?colors.text:colors.muted}}>{label}</Text>
            </Pressable>;
          })}
      </ScrollView>}
    </View>

    <ScrollView style={{flex:1}} showsVerticalScrollIndicator={false}
      contentContainerStyle={{padding:10,paddingBottom:30,gap:GAP}}
      onLayout={e=>setGridWidth(e.nativeEvent.layout.width-20)}>
      {filter==='ucaylar'?(gridWidth>0?<ThreeMonthsPanel width={gridWidth} current={current}/>:null)
      :!events.length?<View style={{padding:28,alignItems:'center',gap:9}}>
        <Feather name="calendar" size={27} color={colors.gold}/>
        <Text style={{fontSize:13,color:colors.text,textAlign:'center'}}>
          Bu filtrede dini gün bulunmuyor.
        </Text>
      </View>:null}
      {cellWidth>0?rows.map((row,r)=>{
        const column=row.findIndex(item=>item.id===open);
        const openItem=column>=0?row[column]:null;
        return [
          <Animated.View key={'row-'+r} layout={LinearTransition.duration(220)}
            style={{flexDirection:'row',gap:GAP}}>
            {row.map(item=><DayCard key={item.id} item={item} current={current}
              open={item.id===open} next={item.id===nextId} height={cellHeight} onToggle={onToggle}/>)}
            {/* A short last row keeps the three-column rhythm. */}
            {Array.from({length:PER_ROW-row.length},(_,i)=><View key={'gap-'+i} style={{flex:1}}/>)}
          </Animated.View>,
          openItem?<DayPanel key={'panel-'+openItem.id} item={openItem} column={column}
            cellWidth={cellWidth} current={current}/>:null,
        ];
      }):null}
    </ScrollView>
  </SafeAreaView>;
}
