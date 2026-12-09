import {useEffect,useMemo,useState,type ReactNode} from 'react';
import {Linking,Pressable,RefreshControl,ScrollView,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Feather,MaterialCommunityIcons} from '@expo/vector-icons';
import {router} from 'expo-router';
import Svg,{Circle,Defs,LinearGradient,Path,RadialGradient,Rect,Stop} from 'react-native-svg';
import {
  METNO_LICENSE_URL,formatPrecipitation,formatTemperature,uvLevel,weatherCondition,
  weatherPrayerMarks,weatherView,windFromPhrase,zonedInstant,
  type PrayerKey,type WeatherCondition,type WeatherDay,type WeatherHour,type WeatherPrayerMark,
} from '@camideyiz/core';
import {useSharedPrayerSource} from '@/features/prayer/PrayerSourceProvider';
import {PRAYER_ICONS} from '@/features/prayer/PrayerWheel';
import {usePrayerPalette} from '@/features/prayer/prayerPaletteStore';
import {WeatherGlyph} from '@/features/weather/WeatherGlyph';
import {useWeather} from '@/features/weather/weatherStore';
import {usePlaceWeatherPoint} from '@/features/weather/usePlaceWeatherPoint';
import {useAppTheme} from '@/theme/ThemeProvider';

/**
 * Hava Durumu (owner, 04.12.2026: "en ama en premium"): the district's sky
 * now, the next 24 hours with the day's prayers set among them, ten days,
 * the details of the hour and the day's light from Güneş to Akşam. MET
 * Norway's forecast, kept on the phone (works offline once loaded).
 */
const COOL='#46C8F2',WARM='#F5B53D';
const weekdays=new Intl.DateTimeFormat('tr-TR',{weekday:'long',timeZone:'UTC'});
const hourFormats=new Map<string,Intl.DateTimeFormat>();
function clock(t:number,timeZone:string){
  let format=hourFormats.get(timeZone);
  if(!format){
    format=new Intl.DateTimeFormat('tr-TR',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone});
    hourFormats.set(timeZone,format);
  }
  return format.format(new Date(t));
}
function dayName(dateISO:string,index:number){
  if(index===0)return 'Bugün';
  if(index===1)return 'Yarın';
  const name=weekdays.format(new Date(dateISO+'T12:00:00Z'));
  return name.charAt(0).toLocaleUpperCase('tr-TR')+name.slice(1);
}
const percent=(value:number)=>'%'+Math.round(value);

/** The page's light follows the sky: gold for sun, cyan for rain, silver for cloud. */
function glow(condition:WeatherCondition|null,dark:boolean){
  if(!condition)return dark?'rgba(32,182,235,.10)':'rgba(87,158,182,.10)';
  if(condition.precipitation!=='none')return dark?'rgba(70,200,242,.17)':'rgba(28,147,201,.12)';
  if(condition.sky==='cloudy'||condition.sky==='fog')return dark?'rgba(169,189,205,.13)':'rgba(135,160,178,.14)';
  if(condition.night)return dark?'rgba(221,191,119,.13)':'rgba(168,138,92,.12)';
  return dark?'rgba(245,181,61,.20)':'rgba(245,181,61,.20)';
}

function Backdrop({condition,dark}:{condition:WeatherCondition|null;dark:boolean}){
  const {width,height}=useWindowDimensions();
  return <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={width} height={height}>
    <Defs>
      <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={dark?'#0B2D4A':'#E8F2EE'}/>
        <Stop offset=".55" stopColor={dark?'#081E31':'#F3F2EA'}/>
        <Stop offset="1" stopColor={dark?'#071725':'#F7F4ED'}/>
      </LinearGradient>
      <RadialGradient id="glow" cx="50%" cy="0%" r="70%">
        <Stop offset="0" stopColor={glow(condition,dark)} stopOpacity={1}/>
        <Stop offset="1" stopColor={glow(condition,dark)} stopOpacity={0}/>
      </RadialGradient>
    </Defs>
    <Rect x={0} y={0} width={width} height={height} fill="url(#sky)"/>
    <Rect x={0} y={0} width={width} height={height*.62} fill="url(#glow)"/>
  </Svg>;
}

function Card({title,icon,children,dark}:{title?:string;icon?:keyof typeof Feather.glyphMap;
  children:ReactNode;dark:boolean}){
  const {colors}=useAppTheme();
  return <View style={[styles.card,{
    backgroundColor:dark?'rgba(16,43,64,.80)':'rgba(255,255,255,.86)',
    borderColor:dark?'rgba(73,124,155,.42)':colors.border,
  }]}>
    {title?<View style={styles.cardTitle}>
      {icon?<Feather name={icon} size={13} color={colors.gold}/>:null}
      <Text style={[styles.cardTitleText,{color:colors.muted}]}>{title.toLocaleUpperCase('tr-TR')}</Text>
    </View>:null}
    {children}
  </View>;
}

type Slot={kind:'hour';hour:WeatherHour;first:boolean}|{kind:'prayer';mark:WeatherPrayerMark};

function HourStrip({hours,marks,timeZone,dark}:{hours:WeatherHour[];marks:WeatherPrayerMark[];
  timeZone:string;dark:boolean}){
  const {colors}=useAppTheme();
  const prayerPalette=usePrayerPalette();
  const slots=useMemo(()=>{
    const list:Slot[]=hours.map((hour,i)=>({kind:'hour',hour,first:i===0}));
    for(const mark of marks)list.push({kind:'prayer',mark});
    const at=(slot:Slot)=>slot.kind==='hour'?slot.hour.t:slot.mark.t;
    return list.sort((a,b)=>at(a)-at(b));
  },[hours,marks]);
  return <ScrollView horizontal showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.strip}>
    {slots.map(slot=>{
      if(slot.kind==='prayer'){
        const {mark}=slot;
        const tint=prayerPalette[mark.key as PrayerKey]??colors.gold;
        return <View key={'p'+mark.t} accessible
          accessibilityLabel={mark.label+' '+mark.time+', '+formatTemperature(mark.temp).replace('°',' derece')+
            ', '+mark.condition.label.toLocaleLowerCase('tr-TR')}
          style={[styles.prayerSlot,{borderColor:tint,backgroundColor:tint+(dark?'26':'1F')}]}>
          <MaterialCommunityIcons name={PRAYER_ICONS[mark.key as PrayerKey]??'clock-outline'} size={17} color={tint}/>
          <Text style={[styles.slotName,{color:colors.text}]} numberOfLines={1}>{mark.label}</Text>
          <Text style={[styles.slotClock,{color:colors.muted}]}>{mark.time}</Text>
          <Text style={[styles.slotTemp,{color:colors.text}]}>{formatTemperature(mark.temp)}</Text>
        </View>;
      }
      const {hour,first}=slot;
      const label=first?'Şimdi':clock(hour.t,timeZone);
      return <View key={'h'+hour.t} accessible
        accessibilityLabel={label+', '+formatTemperature(hour.temp).replace('°',' derece')+', '+
          hour.condition.label.toLocaleLowerCase('tr-TR')+(hour.precip>0?', '+formatPrecipitation(hour.precip):'')}
        style={[styles.hourSlot,first?{backgroundColor:dark?'rgba(32,182,235,.13)':'rgba(87,158,182,.12)'}:null]}>
        <Text style={[styles.slotClock,{color:first?colors.text:colors.muted,fontWeight:first?'800':'600'}]}>{label}</Text>
        <WeatherGlyph condition={hour.condition} size={34} dark={dark}/>
        <Text style={[styles.slotTemp,{color:colors.text}]}>{formatTemperature(hour.temp)}</Text>
        <Text style={[styles.slotRain,{color:dark?COOL:'#1C93C9',opacity:hour.precip>0?1:0}]}>
          {hour.precip>0?formatPrecipitation(hour.precip).replace(' mm',''):'0'}
        </Text>
      </View>;
    })}
  </ScrollView>;
}

function RangeBar({day,low,high,current,dark}:{day:WeatherDay;low:number;high:number;current:number|null;dark:boolean}){
  const [width,setWidth]=useState(0);
  const span=Math.max(1,high-low);
  const from=(day.min-low)/span*width,to=(day.max-low)/span*width;
  const dot=current===null?null:Math.min(to,Math.max(from,(current-low)/span*width));
  return <View style={styles.range} onLayout={event=>setWidth(event.nativeEvent.layout.width)}>
    {width>0?<Svg width={width} height={10}>
      <Defs>
        <LinearGradient id="scale" x1="0" y1="0" x2={width} y2="0" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={COOL}/><Stop offset=".5" stopColor="#ECE6D3"/><Stop offset="1" stopColor={WARM}/>
        </LinearGradient>
      </Defs>
      <Rect x={0} y={2.5} width={width} height={5} rx={2.5}
        fill={dark?'rgba(178,198,214,.16)':'rgba(21,40,33,.08)'}/>
      <Rect x={from} y={2.5} width={Math.max(5,to-from)} height={5} rx={2.5} fill="url(#scale)"/>
      {dot!==null?<Circle cx={Math.max(5,Math.min(width-5,dot))} cy={5} r={4}
        fill="#FFFFFF" stroke={dark?'#071725':'#152821'} strokeWidth={1.6}/>:null}
    </Svg>:null}
  </View>;
}

function DayLight({sunrise,sunset,riseClock,setClock,now,dark}:{sunrise:number;sunset:number;
  riseClock:string;setClock:string;now:number;dark:boolean}){
  const {colors}=useAppTheme();
  const [width,setWidth]=useState(0);
  const length=sunset-sunrise;
  const progress=Math.min(1,Math.max(0,(now-sunrise)/length));
  const minutes=Math.round(length/60000);
  const h=Math.max(1,width),r=Math.min(h/2-14,92),cx=h/2,cy=r+12;
  const angle=Math.PI*(1-progress);
  const sun={x:cx+r*Math.cos(angle),y:cy-r*Math.sin(angle)};
  const up=now>=sunrise&&now<=sunset;
  return <View onLayout={event=>setWidth(event.nativeEvent.layout.width)}>
    {width>0?<Svg width={width} height={cy+6}>
      <Path d={`M ${cx-r} ${cy} A ${r} ${r} 0 0 1 ${cx+r} ${cy}`} stroke={dark?'rgba(216,191,141,.30)':'rgba(168,138,92,.30)'}
        strokeWidth={2} strokeDasharray="4 6" fill="none"/>
      {progress>0?<Path d={`M ${cx-r} ${cy} A ${r} ${r} 0 0 1 ${sun.x} ${sun.y}`} stroke={WARM} strokeWidth={3}
        strokeLinecap="round" fill="none"/>:null}
      <Path d={`M ${cx-r-10} ${cy} H ${cx+r+10}`} stroke={dark?'rgba(178,198,214,.28)':'rgba(21,40,33,.16)'} strokeWidth={1}/>
      {up?<Circle cx={sun.x} cy={sun.y} r={8} fill={WARM} stroke={dark?'#0B2D4A':'#FFFFFF'} strokeWidth={2.5}/>:null}
    </Svg>:null}
    <View style={styles.dayLightRow}>
      <View><Text style={[styles.detailSub,{color:colors.muted}]}>Güneş</Text>
        <Text style={[styles.dayLightClock,{color:colors.text}]}>{riseClock}</Text></View>
      <Text style={[styles.detailSub,{color:colors.muted,alignSelf:'flex-end'}]}>
        {Math.floor(minutes/60)+' sa '+minutes%60+' dk gün ışığı'}
      </Text>
      <View style={{alignItems:'flex-end'}}><Text style={[styles.detailSub,{color:colors.muted}]}>Akşam</Text>
        <Text style={[styles.dayLightClock,{color:colors.text}]}>{setClock}</Text></View>
    </View>
  </View>;
}

function Detail({icon,label,value,sub,dark,children}:{icon:keyof typeof Feather.glyphMap;label:string;
  value:string;sub?:string;dark:boolean;children?:ReactNode}){
  const {colors}=useAppTheme();
  return <View accessible accessibilityLabel={label+': '+value+(sub?', '+sub:'')}
    style={[styles.detail,{backgroundColor:dark?'rgba(16,43,64,.80)':'rgba(255,255,255,.86)',
      borderColor:dark?'rgba(73,124,155,.42)':colors.border}]}>
    <View style={styles.cardTitle}>
      <Feather name={icon} size={13} color={colors.gold}/>
      <Text style={[styles.cardTitleText,{color:colors.muted}]}>{label.toLocaleUpperCase('tr-TR')}</Text>
    </View>
    <View style={styles.detailValueRow}>
      <Text style={[styles.detailValue,{color:colors.text}]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {children}
    </View>
    {sub?<Text style={[styles.detailSub,{color:colors.muted}]} numberOfLines={2}>{sub}</Text>:null}
  </View>;
}

export default function WeatherScreen(){
  const {colors}=useAppTheme();
  const dark=colors.isDark;
  const source=useSharedPrayerSource();
  const place=source.place;
  const point=usePlaceWeatherPoint(place);
  const {series,status,refreshing,fetching,refresh}=useWeather(point);
  const [now,setNow]=useState(()=>Date.now());
  useEffect(()=>{
    const timer=setInterval(()=>setNow(Date.now()),60_000);
    return ()=>clearInterval(timer);
  },[]);
  const today=source.days?.today??null,tomorrow=source.days?.next??null;
  const timeZone=today?.timezone??'Europe/Istanbul';
  const view=useMemo(()=>series?weatherView(series,now,timeZone):null,[series,now,timeZone]);
  const marks=useMemo(()=>view?weatherPrayerMarks(view.hours,
    [today,tomorrow].filter((day):day is NonNullable<typeof day>=>day!==null),timeZone):[],
  [view,today,tomorrow,timeZone]);
  const light=useMemo(()=>{
    const rise=today?.times.find(time=>time.key==='gunes'),set=today?.times.find(time=>time.key==='aksam');
    if(!today||!rise||!set)return null;
    try{return {sunrise:zonedInstant(today.dateISO,rise.time,timeZone),sunset:zonedInstant(today.dateISO,set.time,timeZone),
      riseClock:rise.time,setClock:set.time};}
    catch{return null;}
  },[today,timeZone]);
  const placeLine=place
    ?(place.name.toLocaleLowerCase('tr-TR')===place.stateName.toLocaleLowerCase('tr-TR')
      ?place.stateName:place.name+' · '+place.stateName):'';
  const days=view?.days??[];
  const low=Math.min(...days.map(day=>day.min)),high=Math.max(...days.map(day=>day.max));
  const todayDay=days[0]??null;

  return <View style={{flex:1,backgroundColor:colors.canvas}}>
    <Backdrop condition={view?.now.condition??null} dark={dark}/>
    <SafeAreaView edges={['top','bottom']} style={{flex:1}}>
      <View style={styles.top}>
        <Pressable onPress={()=>router.back()} accessibilityRole="button" accessibilityLabel="Geri dön"
          style={[styles.back,{borderColor:dark?'rgba(73,124,155,.5)':colors.border,
            backgroundColor:dark?'rgba(16,43,64,.7)':'rgba(255,255,255,.8)'}]}>
          <Feather name="arrow-left" color={colors.text} size={21}/>
        </Pressable>
        <View style={{flex:1,minWidth:0}}>
          <Text style={[styles.title,{color:colors.text}]}>Hava Durumu</Text>
          {placeLine?<View style={styles.placeRow}>
            <Feather name="map-pin" size={11} color={colors.gold}/>
            <Text style={[styles.subtitle,{color:colors.muted}]} numberOfLines={1}>{placeLine}</Text>
          </View>:null}
        </View>
      </View>

      {!point?<Empty dark={dark} icon="map-pin"
        text="Hava durumunu görmek için ana sayfadan il ve ilçeni seç."
        action="Ana sayfaya dön" onAction={()=>router.back()}/>
      :!view?status==='loading'||status==='idle'||fetching?<Loading dark={dark}/>
        :<Empty dark={dark} icon="wifi-off"
          text="İnternete bağlanınca hava durumunu burada görebilirsin."
          action="Tekrar dene" onAction={refresh}/>
      :<ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh}
          tintColor={colors.gold} colors={[dark?'#20B6EB':'#152821']}
          progressBackgroundColor={dark?'#102B40':'#FFFFFF'}/>}>
        <View style={styles.hero} accessible
          accessibilityLabel={'Şu an '+formatTemperature(view.now.temp).replace('°',' derece')+', '+
            view.now.condition.label.toLocaleLowerCase('tr-TR')+'. Hissedilen '+
            formatTemperature(view.now.feels).replace('°',' derece')+
            (todayDay?'. En yüksek '+formatTemperature(todayDay.max).replace('°',' derece')+
              ', en düşük '+formatTemperature(todayDay.min).replace('°',' derece'):'')}>
          <WeatherGlyph condition={view.now.condition} size={124} dark={dark}/>
          <Text style={[styles.heroTemp,{color:colors.text}]}>{formatTemperature(view.now.temp)}</Text>
          <Text style={[styles.heroLabel,{color:colors.text}]}>{view.now.condition.label}</Text>
          <View style={styles.heroChips}>
            <Text style={[styles.heroChip,{color:colors.muted}]}>
              Hissedilen <Text style={{color:colors.text,fontWeight:'800'}}>{formatTemperature(view.now.feels)}</Text>
            </Text>
            {todayDay?<>
              <View style={[styles.heroDot,{backgroundColor:colors.gold}]}/>
              <Feather name="arrow-up" size={13} color={WARM}/>
              <Text style={[styles.heroChip,{color:colors.text,fontWeight:'800'}]}>{formatTemperature(todayDay.max)}</Text>
              <Feather name="arrow-down" size={13} color={COOL}/>
              <Text style={[styles.heroChip,{color:colors.text,fontWeight:'800'}]}>{formatTemperature(todayDay.min)}</Text>
            </>:null}
          </View>
        </View>

        <Card title="Saatlik tahmin" icon="clock" dark={dark}>
          <HourStrip hours={view.hours} marks={marks} timeZone={timeZone} dark={dark}/>
        </Card>

        <Card title={days.length+' günlük tahmin'} icon="calendar" dark={dark}>
          {days.map((day,index)=><View key={day.dateISO} accessible
            accessibilityLabel={dayName(day.dateISO,index)+': '+day.condition.label.toLocaleLowerCase('tr-TR')+
              ', en düşük '+formatTemperature(day.min).replace('°',' derece')+
              ', en yüksek '+formatTemperature(day.max).replace('°',' derece')+
              (day.precip>=.1?', '+formatPrecipitation(day.precip)+' yağış':'')}
            style={[styles.dayRow,index>0?{borderTopColor:dark?'rgba(73,124,155,.26)':colors.border,
              borderTopWidth:StyleSheet.hairlineWidth}:null]}>
            <Text style={[styles.dayName,{color:colors.text,fontWeight:index===0?'800':'700'}]}
              numberOfLines={1}>{dayName(day.dateISO,index)}</Text>
            <View style={styles.dayGlyph}>
              <WeatherGlyph condition={day.condition} size={30} dark={dark}/>
              <Text style={[styles.dayRain,{color:dark?COOL:'#1C93C9',opacity:day.precip>=.1?1:0}]}>
                {day.precip>=.1?formatPrecipitation(day.precip).replace(' mm',''):'0'}
              </Text>
            </View>
            <Text style={[styles.dayLow,{color:colors.muted}]}>{formatTemperature(day.min)}</Text>
            <RangeBar day={day} low={low} high={high} current={index===0?view.now.temp:null} dark={dark}/>
            <Text style={[styles.dayHigh,{color:colors.text}]}>{formatTemperature(day.max)}</Text>
          </View>)}
        </Card>

        <View style={styles.grid}>
          <Detail icon="thermometer" label="Hissedilen" value={formatTemperature(view.now.feels)} dark={dark}
            sub={view.now.feels<view.now.temp-1.5?'Rüzgârla daha serin':
              view.now.feels>view.now.temp+1.5?'Nemle daha sıcak':'Gerçek sıcaklığa yakın'}/>
          {view.now.humidity!==null?<Detail icon="droplet" label="Nem" value={percent(view.now.humidity)} dark={dark}
            sub={view.now.humidity>=80?'Çok nemli':view.now.humidity>=60?'Nemli':
              view.now.humidity>=30?'Dengeli':'Kuru'}/>:null}
          {view.now.wind!==null?<Detail icon="wind" label="Rüzgâr" value={Math.round(view.now.wind)+' km/sa'} dark={dark}
            sub={view.now.windFrom!==null?windFromPhrase(view.now.windFrom)+' esiyor':undefined}>
            {view.now.windFrom!==null?<View style={{transform:[{rotate:(view.now.windFrom+180)+'deg'}]}}>
              <Feather name="arrow-up" size={18} color={colors.gold}/></View>:null}
          </Detail>:null}
          {todayDay?.uvMax!==null&&todayDay?.uvMax!==undefined?<Detail icon="sun" label="En yüksek UV"
            value={String(Math.round(todayDay.uvMax))} sub={uvLevel(todayDay.uvMax)} dark={dark}/>:null}
          {todayDay?<Detail icon="cloud-rain" label="Yağış" value={formatPrecipitation(todayDay.precip)} dark={dark}
            sub={view.now.precipHour?'Önümüzdeki saat '+formatPrecipitation(view.now.precipHour):'Bugün'}/>:null}
          {view.now.pressure!==null?<Detail icon="activity" label="Basınç" value={Math.round(view.now.pressure)+' hPa'}
            dark={dark} sub={view.now.pressure>1020?'Yüksek basınç':view.now.pressure<1005?'Alçak basınç':'Normal'}/>:null}
        </View>

        {light?<Card title="Gün ışığı" icon="sunrise" dark={dark}>
          <DayLight {...light} now={now} dark={dark}/>
        </Card>:null}
        {/* Notlar-3 §9 (owner, 09.12.2026): the CC BY 4.0 credit MET Norway
            asks for, at the very bottom of the weather screen. */}
        <Pressable accessibilityRole="link"
          accessibilityLabel="Hava durumu verileri MET Norway'den, CC BY 4.0. Lisansı açmak için dokun."
          onPress={()=>{void Linking.openURL(METNO_LICENSE_URL).catch(()=>undefined);}}
          style={styles.credit}>
          <Text style={[styles.creditText,{color:colors.muted}]}>Veriler: MET Norway · CC BY 4.0</Text>
        </Pressable>
      </ScrollView>}
    </SafeAreaView>
  </View>;
}

function Loading({dark}:{dark:boolean}){
  const tone=dark?'rgba(178,198,214,.12)':'rgba(21,40,33,.07)';
  return <View style={[styles.content,{alignItems:'center',gap:14,paddingTop:30}]}
    accessible accessibilityLabel="Hava durumu yükleniyor">
    <View style={{width:124,height:124,borderRadius:62,backgroundColor:tone}}/>
    <View style={{width:120,height:62,borderRadius:16,backgroundColor:tone}}/>
    <View style={{width:150,height:18,borderRadius:9,backgroundColor:tone}}/>
    <View style={{alignSelf:'stretch',height:150,borderRadius:22,backgroundColor:tone,marginTop:16}}/>
    <View style={{alignSelf:'stretch',height:260,borderRadius:22,backgroundColor:tone}}/>
  </View>;
}

function Empty({dark,icon,text,action,onAction}:{dark:boolean;icon:keyof typeof Feather.glyphMap;
  text:string;action:string;onAction:()=>void}){
  const {colors}=useAppTheme();
  return <View style={styles.empty}>
    <WeatherGlyph condition={weatherCondition('partlycloudy_day')} size={96} dark={dark}/>
    <Text style={[styles.emptyText,{color:colors.text}]}>{text}</Text>
    <Pressable accessibilityRole="button" onPress={onAction}
      style={({pressed})=>[styles.emptyAction,{backgroundColor:colors.accentStrong,opacity:pressed?.85:1}]}>
      <Feather name={icon==='wifi-off'?'refresh-cw':'home'} size={16} color="#FFFFFF"/>
      <Text style={styles.emptyActionText}>{action}</Text>
    </Pressable>
  </View>;
}

const styles=StyleSheet.create({
  credit:{alignSelf:'center',paddingVertical:10,paddingHorizontal:14},
  creditText:{fontSize:11,letterSpacing:.2,textAlign:'center',opacity:.8},
  top:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16,paddingTop:8,paddingBottom:6},
  back:{width:42,height:42,borderRadius:14,borderWidth:1,alignItems:'center',justifyContent:'center'},
  title:{fontSize:21,fontWeight:'700',fontFamily:'serif'},
  placeRow:{flexDirection:'row',alignItems:'center',gap:5,marginTop:2},
  subtitle:{fontSize:12.5,fontWeight:'700'},
  content:{paddingHorizontal:16,paddingBottom:28,gap:14},
  hero:{alignItems:'center',paddingTop:6,paddingBottom:6},
  heroTemp:{fontSize:82,lineHeight:90,fontWeight:'300',letterSpacing:-2,fontVariant:['tabular-nums'],marginTop:-4},
  heroLabel:{fontSize:20,fontWeight:'700',fontFamily:'serif',marginTop:-2},
  heroChips:{flexDirection:'row',alignItems:'center',gap:5,marginTop:10},
  heroChip:{fontSize:14,fontWeight:'600',fontVariant:['tabular-nums']},
  heroDot:{width:4,height:4,borderRadius:2,marginHorizontal:6,opacity:.7},
  card:{borderRadius:22,borderWidth:1,paddingVertical:14,paddingHorizontal:14,gap:10},
  cardTitle:{flexDirection:'row',alignItems:'center',gap:6},
  cardTitleText:{fontSize:11,fontWeight:'800',letterSpacing:.7},
  strip:{gap:4,paddingRight:4},
  hourSlot:{width:56,alignItems:'center',gap:4,paddingVertical:8,borderRadius:16},
  prayerSlot:{width:70,alignItems:'center',gap:3,paddingVertical:8,borderRadius:16,borderWidth:1.2},
  slotName:{fontSize:12,fontWeight:'800',fontFamily:'serif'},
  slotClock:{fontSize:12,fontVariant:['tabular-nums']},
  slotTemp:{fontSize:16,fontWeight:'700',fontVariant:['tabular-nums']},
  slotRain:{fontSize:10.5,fontWeight:'700',fontVariant:['tabular-nums']},
  dayRow:{flexDirection:'row',alignItems:'center',gap:8,minHeight:50},
  dayName:{width:84,fontSize:14.5},
  dayGlyph:{width:44,alignItems:'center'},
  dayRain:{fontSize:10,fontWeight:'700',marginTop:-3,fontVariant:['tabular-nums']},
  dayLow:{width:34,textAlign:'right',fontSize:15,fontWeight:'600',fontVariant:['tabular-nums']},
  dayHigh:{width:34,fontSize:15,fontWeight:'800',fontVariant:['tabular-nums']},
  range:{flex:1,height:10,justifyContent:'center'},
  grid:{flexDirection:'row',flexWrap:'wrap',gap:12},
  detail:{flexGrow:1,flexBasis:'45%',minHeight:112,borderRadius:22,borderWidth:1,padding:14,gap:8},
  detailValueRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
  detailValue:{fontSize:26,fontWeight:'600',fontVariant:['tabular-nums'],flexShrink:1},
  detailSub:{fontSize:12.5,lineHeight:17,fontWeight:'600'},
  dayLightRow:{flexDirection:'row',justifyContent:'space-between',marginTop:6},
  dayLightClock:{fontSize:17,fontWeight:'800',fontVariant:['tabular-nums']},
  empty:{flex:1,alignItems:'center',justifyContent:'center',gap:16,paddingHorizontal:34,paddingBottom:60},
  emptyText:{fontSize:16,lineHeight:23,fontWeight:'700',textAlign:'center'},
  emptyAction:{flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:20,height:46,borderRadius:14},
  emptyActionText:{color:'#FFFFFF',fontWeight:'800',fontSize:14},
});
