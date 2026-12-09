import {TURKEY_DISTRICT_POINTS,TURKEY_PROVINCE_POINTS} from './turkeyPlacePoints.ts';
import {TURKIYE_COUNTRY_ID,fixedOffsetMinutes} from './worldPlaces.ts';

/**
 * Hava durumu (owner, 04.12.2026: "en premium, en iyi ve en ücretsiz
 * kaynak"): MET Norway's Locationforecast 2.0, free for any use including
 * apps with ads or payments (CC BY 4.0, credited on the app's licences
 * page). Its terms ask every client to:
 * - name itself in the User-Agent;
 * - send at most 4 coordinate decimals (we send 2, about 1 km, a district
 *   centre in any case);
 * - never ask again before the Expires header, and send If-Modified-Since;
 * - fetch only while the app is in use.
 *
 * Everything here is pure: parse the answer once into a compact series,
 * keep that, and derive the screen (now, the next 24 hours, the days)
 * from it at any later moment.
 */
export const METNO_FORECAST_URL='https://api.met.no/weatherapi/locationforecast/2.0/complete';
export const METNO_LICENSE_URL='https://creativecommons.org/licenses/by/4.0/';
export const METNO_HOME_URL='https://www.met.no/en';

/** Never sooner than this after a fetch, whatever Expires says … */
export const WEATHER_MIN_REFRESH_MS=10*60*1000;
/** … and never later (MET's own Expires is about half an hour). */
export const WEATHER_MAX_REFRESH_MS=3*60*60*1000;
/** A forecast whose nearest hour is further than this is not shown as now. */
export const WEATHER_STALE_MS=3*60*60*1000;

export type WeatherPoint={latitude:number;longitude:number};

/**
 * Where the weather of a chosen place is asked for: its district's seat
 * (bundled, from Wikidata, so no geocoding, permission or extra request),
 * else its province's capital. Auto-located places use the same seat, so
 * the phone's own position never leaves it for the weather.
 */
export function weatherPointForPlace(
  place:{id:number;stateId:number;countryId?:number}|null,
):WeatherPoint|null{
  // Abroad (Notlar-3 §1) the IDs belong to another country's directory.
  if(!place||(place.countryId!==undefined&&place.countryId!==TURKIYE_COUNTRY_ID))return null;
  const found=TURKEY_DISTRICT_POINTS[place.id]??TURKEY_PROVINCE_POINTS[place.stateId];
  return found?{latitude:found[0],longitude:found[1]}:null;
}

/** The request URL: 2 decimals (about 1 km), well inside MET's 4. */
export function metnoForecastUrl(point:WeatherPoint):string{
  const {latitude,longitude}=point;
  if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||
     Math.abs(latitude)>90||Math.abs(longitude)>180)
    throw new RangeError('Invalid weather coordinates');
  const fixed=(value:number)=>String(Number(value.toFixed(2)));
  return METNO_FORECAST_URL+'?lat='+fixed(latitude)+'&lon='+fixed(longitude);
}
/** MET's User-Agent rule: the application's name and a way to reach it. */
export function metnoUserAgent(version:string):string{
  const clean=/^\d+(\.\d+){0,3}$/.test(version)?version:'1';
  return 'Camideyiz/'+clean+' +https://camideyiz.biz';
}
/** When to ask again: MET's Expires, kept between 10 minutes and 3 hours. */
export function nextWeatherRefresh(fetchedAt:number,expires:string|null|undefined):number{
  const parsed=expires?Date.parse(expires):Number.NaN;
  const wanted=Number.isFinite(parsed)?parsed:fetchedAt+30*60*1000;
  return Math.min(fetchedAt+WEATHER_MAX_REFRESH_MS,Math.max(fetchedAt+WEATHER_MIN_REFRESH_MS,wanted));
}

// ---------------------------------------------------------------- series

/** One forecast step, as kept on the phone (MET units: °C, m/s, mm, hPa). */
export type WeatherStep={
  /** Epoch milliseconds (UTC). */
  t:number;
  temp:number;
  /** MET's apparent temperature, or computed from wind and humidity. */
  feels:number;
  humidity:number|null;
  wind:number|null;
  windFrom:number|null;
  pressure:number|null;
  cloud:number|null;
  uv:number|null;
  /** The next hour (about the first 60 hours only). */
  h1:{symbol:string;precip:number}|null;
  /** The next six hours, with their low and high. */
  h6:{symbol:string;precip:number;min:number|null;max:number|null}|null;
};
export type WeatherSeries={
  point:WeatherPoint;
  /** When MET's model run was made (epoch ms). */
  updatedAt:number;
  steps:WeatherStep[];
};

const num=(value:unknown):number|null=>typeof value==='number'&&Number.isFinite(value)?value:null;
const record=(value:unknown):Record<string,unknown>|null=>
  value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;
const SYMBOL=/^[a-z]+(_(day|night|polartwilight))?$/;
function period(value:unknown):{symbol:string;details:Record<string,unknown>}|null{
  const block=record(value);
  const summary=record(block?.summary);
  const symbol=summary?.symbol_code;
  if(typeof symbol!=='string'||!SYMBOL.test(symbol)||!weatherConditionKnown(symbol))return null;
  return {symbol,details:record(block?.details)??{}};
}

/**
 * Apparent temperature (Steadman, as the Australian Bureau of Meteorology
 * publishes it), for steps where MET sends none: °C, %, m/s.
 */
export function apparentTemperature(temp:number,humidity:number,wind:number):number{
  const vapour=humidity/100*6.105*Math.exp(17.27*temp/(237.7+temp));
  return temp+.33*vapour-.7*wind-4;
}

/** Reads MET's GeoJSON answer. Anything malformed throws; the app then
 * keeps the forecast it had. */
export function parseMetnoForecast(payload:unknown):WeatherSeries{
  const root=record(payload);
  const geometry=record(root?.geometry);
  const coordinates=Array.isArray(geometry?.coordinates)?geometry.coordinates:null;
  const properties=record(root?.properties);
  const meta=record(properties?.meta);
  const timeseries=Array.isArray(properties?.timeseries)?properties.timeseries:null;
  const longitude=num(coordinates?.[0]),latitude=num(coordinates?.[1]);
  const updatedAt=typeof meta?.updated_at==='string'?Date.parse(meta.updated_at):Number.NaN;
  if(latitude===null||longitude===null||!timeseries||!Number.isFinite(updatedAt))
    throw new TypeError('MET forecast without position, time or series');
  const steps:WeatherStep[]=[];
  for(const entry of timeseries.slice(0,200)){
    const step=record(entry);
    const t=typeof step?.time==='string'?Date.parse(step.time):Number.NaN;
    const data=record(step?.data);
    const details=record(record(data?.instant)?.details);
    const temp=num(details?.air_temperature);
    if(!Number.isFinite(t)||!details||temp===null||temp<-80||temp>65)continue;
    const humidity=num(details.relative_humidity),wind=num(details.wind_speed);
    const feels=num(details.apparent_air_temperature)??
      (humidity!==null&&wind!==null?apparentTemperature(temp,humidity,wind):temp);
    const one=period(data?.next_1_hours),six=period(data?.next_6_hours);
    steps.push({
      t,temp,feels,humidity,wind,windFrom:num(details.wind_from_direction),
      pressure:num(details.air_pressure_at_sea_level),cloud:num(details.cloud_area_fraction),
      uv:num(details.ultraviolet_index_clear_sky),
      h1:one?{symbol:one.symbol,precip:Math.max(0,num(one.details.precipitation_amount)??0)}:null,
      h6:six?{symbol:six.symbol,precip:Math.max(0,num(six.details.precipitation_amount)??0),
        min:num(six.details.air_temperature_min),max:num(six.details.air_temperature_max)}:null,
    });
  }
  steps.sort((a,b)=>a.t-b.t);
  if(steps.length<6||!steps.some(step=>step.h1))throw new TypeError('MET forecast too short');
  return {point:{latitude,longitude},updatedAt,steps};
}

/** A kept series is used only while whole. */
export function isWeatherSeries(value:unknown):value is WeatherSeries{
  const v=record(value);
  const point=record(v?.point);
  if(!v||!point||num(point.latitude)===null||num(point.longitude)===null||
     num(v.updatedAt)===null||!Array.isArray(v.steps)||v.steps.length<6)return false;
  return v.steps.every(entry=>{
    const step=record(entry);
    return step!==null&&num(step.t)!==null&&num(step.temp)!==null&&num(step.feels)!==null&&
      (step.h1===null||typeof record(step.h1)?.symbol==='string')&&
      (step.h6===null||typeof record(step.h6)?.symbol==='string');
  });
}

// ------------------------------------------------------------ conditions

export type WeatherSky='clear'|'fair'|'partly'|'cloudy'|'fog';
export type WeatherPrecipitation='none'|'rain'|'sleet'|'snow';
export type WeatherCondition={
  symbol:string;
  /** Turkish, as the screen shows it: "Parçalı bulutlu", "Hafif yağmurlu". */
  label:string;
  sky:WeatherSky;
  precipitation:WeatherPrecipitation;
  intensity:'light'|'normal'|'heavy';
  showers:boolean;
  thunder:boolean;
  night:boolean;
};

const SKY:Record<string,WeatherSky>={clearsky:'clear',fair:'fair',partlycloudy:'partly',cloudy:'cloudy',fog:'fog'};
/** MET's precipitation symbols: light|heavy, rain|sleet|snow, showers, thunder
 * ("lightssleet…"/"lightssnow…" are MET's own spellings). */
const PRECIPITATION=/^(lights?|heavy)?(rain|sleet|snow)(showers)?(andthunder)?$/;

function parseSymbol(symbol:string){
  const night=/_night$/.test(symbol);
  const base=symbol.replace(/_(day|night|polartwilight)$/,'');
  if(SKY[base])return {sky:SKY[base],precipitation:'none' as const,intensity:'normal' as const,
    showers:false,thunder:false,night};
  const match=PRECIPITATION.exec(base);
  if(!match)return null;
  return {
    sky:match[3]?'partly' as const:'cloudy' as const,
    precipitation:match[2] as 'rain'|'sleet'|'snow',
    intensity:match[1]?.startsWith('light')?'light' as const:match[1]==='heavy'?'heavy' as const:'normal' as const,
    showers:Boolean(match[3]),thunder:Boolean(match[4]),night,
  };
}
export function weatherConditionKnown(symbol:string):boolean{
  return parseSymbol(symbol)!==null;
}

const SKY_LABEL:Record<WeatherSky,string>={
  clear:'Açık',fair:'Az bulutlu',partly:'Parçalı bulutlu',cloudy:'Kapalı',fog:'Sisli',
};
function precipitationLabel(c:Omit<WeatherCondition,'symbol'|'label'>):string{
  const light=c.intensity==='light',heavy=c.intensity==='heavy';
  if(c.thunder){
    if(c.precipitation==='snow')return 'Gök gürültülü kar';
    if(c.precipitation==='sleet')return 'Gök gürültülü karla karışık yağmur';
    return heavy?'Kuvvetli gök gürültülü sağanak':'Gök gürültülü sağanak';
  }
  if(c.precipitation==='sleet')return light?'Hafif karla karışık yağmur'
    :heavy?'Yoğun karla karışık yağmur':'Karla karışık yağmur';
  if(c.precipitation==='snow')return c.showers
    ?light?'Hafif kar sağanağı':heavy?'Yoğun kar sağanağı':'Kar sağanağı'
    :light?'Hafif kar yağışlı':heavy?'Yoğun kar yağışlı':'Kar yağışlı';
  return c.showers
    ?light?'Hafif sağanak':heavy?'Kuvvetli sağanak':'Sağanak yağışlı'
    :light?'Hafif yağmurlu':heavy?'Kuvvetli yağmurlu':'Yağmurlu';
}
export function weatherCondition(symbol:string):WeatherCondition{
  const parsed=parseSymbol(symbol);
  if(!parsed)throw new RangeError('Unknown MET symbol '+symbol);
  return {symbol,...parsed,
    label:parsed.precipitation==='none'?SKY_LABEL[parsed.sky]:precipitationLabel(parsed)};
}

// ----------------------------------------------------------------- views

export type WeatherNow={
  t:number;
  temp:number;
  feels:number;
  condition:WeatherCondition;
  humidity:number|null;
  /** km/h. */
  wind:number|null;
  windFrom:number|null;
  pressure:number|null;
  uv:number|null;
  /** mm in the coming hour. */
  precipHour:number|null;
};
export type WeatherHour={t:number;temp:number;condition:WeatherCondition;precip:number};
export type WeatherDay={
  dateISO:string;
  min:number;max:number;
  condition:WeatherCondition;
  /** mm over the day's forecast periods. */
  precip:number;
  /** Strongest wind of the day, km/h. */
  windMax:number|null;
  uvMax:number|null;
};
export type WeatherView={now:WeatherNow;hours:WeatherHour[];days:WeatherDay[];updatedAt:number};

const KMH=3.6;
const HOUR=3600*1000;

const dayFormats=new Map<string,Intl.DateTimeFormat>();
/** The local calendar date and hour of an instant in a time zone. */
export function zonedDateHour(t:number,timeZone:string):{dateISO:string;hour:number}{
  // A place abroad keeps its published fixed offset ("UTC+01:00").
  const offset=fixedOffsetMinutes(timeZone);
  if(offset!==null){
    const shifted=new Date(t+offset*60_000);
    return {dateISO:shifted.toISOString().slice(0,10),hour:shifted.getUTCHours()};
  }
  let format=dayFormats.get(timeZone);
  if(!format){
    format=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',
      day:'2-digit',hour:'2-digit',hourCycle:'h23'});
    dayFormats.set(timeZone,format);
  }
  const parts=Object.fromEntries(format.formatToParts(new Date(t)).map(part=>[part.type,part.value]));
  return {dateISO:parts.year+'-'+parts.month+'-'+parts.day,hour:Number(parts.hour)%24};
}

/**
 * What the screen shows at `now`: the step of the current hour, the next
 * 24 hourly steps, and one line per local day (today first). Null when the
 * kept forecast no longer covers the present (more than 3 hours away).
 */
export function weatherView(series:WeatherSeries,now:number,timeZone:string,maxDays=10):WeatherView|null{
  const steps=series.steps;
  let index=-1;
  for(let i=0;i<steps.length;i++)if(steps[i].t<=now)index=i;
  const current=index<0?steps[0]:steps[index];
  if(!current||Math.abs(now-current.t)>WEATHER_STALE_MS)return null;
  const currentSymbol=current.h1?.symbol??current.h6?.symbol;
  if(!currentSymbol)return null;
  const start=Math.max(0,index);
  const hours:WeatherHour[]=[];
  for(let i=start;i<steps.length&&hours.length<25;i++){
    const step=steps[i];
    if(!step.h1)break;
    hours.push({t:step.t,temp:step.temp,condition:weatherCondition(step.h1.symbol),precip:step.h1.precip});
  }

  // Days: every step from the current hour on, by local date. Rain is
  // summed over hourly periods, then six-hour ones where hourly ones end.
  type Acc={min:number;max:number;precip:number;wind:number|null;uv:number|null;
    symbol:{distance:number;symbol:string}|null;anyPeriod:boolean};
  const days=new Map<string,Acc>();
  let coveredUntil=-Infinity;
  for(let i=start;i<steps.length;i++){
    const step=steps[i];
    const {dateISO,hour}=zonedDateHour(step.t,timeZone);
    let day=days.get(dateISO);
    if(!day){
      if(days.size>=maxDays)break;
      day={min:Infinity,max:-Infinity,precip:0,wind:null,uv:null,symbol:null,anyPeriod:false};
      days.set(dateISO,day);
    }
    day.min=Math.min(day.min,step.temp);day.max=Math.max(day.max,step.temp);
    if(step.h6?.min!==null&&step.h6?.min!==undefined)day.min=Math.min(day.min,step.h6.min);
    if(step.h6?.max!==null&&step.h6?.max!==undefined)day.max=Math.max(day.max,step.h6.max);
    if(step.wind!==null)day.wind=Math.max(day.wind??0,step.wind);
    if(step.uv!==null)day.uv=Math.max(day.uv??0,step.uv);
    if(step.h1){
      if(step.t>=coveredUntil){day.precip+=step.h1.precip;coveredUntil=step.t+HOUR;}
      day.anyPeriod=true;
    }else if(step.h6){
      if(step.t>=coveredUntil){day.precip+=step.h6.precip;coveredUntil=step.t+6*HOUR;}
      day.anyPeriod=true;
    }
    // The day's look: the six hours that start closest to noon, earlier
    // first on a tie (09–15 over 15–21); today keeps what is left of it.
    const symbol=step.h6?.symbol;
    if(symbol){
      const distance=Math.abs(hour-12)+(hour<12?0:.1);
      if(!day.symbol||distance<day.symbol.distance)day.symbol={distance,symbol};
    }
  }
  const dayList:WeatherDay[]=[];
  for(const [dateISO,day] of days){
    if(!day.anyPeriod||!day.symbol)continue;
    dayList.push({dateISO,min:day.min,max:day.max,condition:weatherCondition(day.symbol.symbol),
      precip:Math.round(day.precip*10)/10,
      windMax:day.wind===null?null:day.wind*KMH,uvMax:day.uv});
  }
  return {
    updatedAt:series.updatedAt,
    now:{
      t:current.t,temp:current.temp,feels:current.feels,condition:weatherCondition(currentSymbol),
      humidity:current.humidity,wind:current.wind===null?null:current.wind*KMH,
      windFrom:current.windFrom,pressure:current.pressure,uv:current.uv,
      precipHour:current.h1?current.h1.precip:null,
    },
    hours,days:dayList,
  };
}

// --------------------------------------------------- prayers in the hours

/** The instant of a local wall-clock time ("2026-12-04", "17:42") in a zone. */
export function zonedInstant(dateISO:string,time:string,timeZone:string):number{
  const date=/^(\d{4})-(\d{2})-(\d{2})$/.exec(dateISO),clock=/^(\d{2}):(\d{2})$/.exec(time);
  if(!date||!clock)throw new RangeError('Invalid local date or time');
  const wall=Date.UTC(Number(date[1]),Number(date[2])-1,Number(date[3]),Number(clock[1]),Number(clock[2]));
  // The zone's offset at that moment (twice, for a day the offset changes).
  let guess=wall;
  for(let i=0;i<2;i++){
    const local=zonedDateHour(guess,timeZone);
    const minutes=new Date(guess).getUTCMinutes();
    const shown=Date.parse(local.dateISO+'T'+String(local.hour).padStart(2,'0')+':'+
      String(minutes).padStart(2,'0')+':00Z');
    guess=wall-(shown-guess);
  }
  return guess;
}

export type WeatherPrayerMark={
  t:number;key:string;label:string;time:string;
  /** Interpolated between the two hours around it. */
  temp:number;
  condition:WeatherCondition;
};
/**
 * The prayers that fall inside the hourly strip (owner, 04.12.2026: "Akşam
 * namazına giderken hava nasıl?"), each with the weather of its hour.
 */
export function weatherPrayerMarks(
  hours:readonly WeatherHour[],
  days:readonly {dateISO:string;times:readonly {key:string;label:string;time:string}[]}[],
  timeZone:string,
):WeatherPrayerMark[]{
  if(hours.length<2)return [];
  const first=hours[0].t,last=hours[hours.length-1].t;
  const marks:WeatherPrayerMark[]=[];
  const seen=new Set<number>();
  for(const day of days)for(const prayer of day.times){
    let t:number;
    try{t=zonedInstant(day.dateISO,prayer.time,timeZone);}catch{continue;}
    if(t<=first||t>last||seen.has(t))continue;
    seen.add(t);
    const after=hours.findIndex(hour=>hour.t>=t);
    const a=hours[after-1],b=hours[after];
    const share=(t-a.t)/(b.t-a.t);
    marks.push({t,key:prayer.key,label:prayer.label,time:prayer.time,
      temp:a.temp+(b.temp-a.temp)*share,condition:a.condition});
  }
  return marks.sort((x,y)=>x.t-y.t);
}

// ------------------------------------------------------------ formatting

/** "7°", "-2°", never "-0°". */
export function formatTemperature(value:number):string{
  const rounded=Math.round(value);
  return (Object.is(rounded,-0)?0:rounded)+'°';
}
/** "0,4 mm", "12 mm". */
export function formatPrecipitation(mm:number):string{
  const value=mm<10?Math.round(mm*10)/10:Math.round(mm);
  return String(value).replace('.',',')+' mm';
}
const COMPASS=['Kuzey','Kuzeydoğu','Doğu','Güneydoğu','Güney','Güneybatı','Batı','Kuzeybatı'] as const;
/** Where the wind blows FROM, in eight Turkish directions. */
export function windDirectionName(degrees:number):string{
  const normalised=((degrees%360)+360)%360;
  return COMPASS[Math.round(normalised/45)%8];
}
const FROM=['Kuzeyden','Kuzeydoğudan','Doğudan','Güneydoğudan','Güneyden','Güneybatıdan','Batıdan','Kuzeybatıdan'] as const;
/** "Kuzeyden", "Güneybatıdan": where the wind comes from. */
export function windFromPhrase(degrees:number):string{
  const normalised=((degrees%360)+360)%360;
  return FROM[Math.round(normalised/45)%8];
}
/** WHO's UV categories in Turkish. */
export function uvLevel(index:number):string{
  if(index<3)return 'Düşük';
  if(index<6)return 'Orta';
  if(index<8)return 'Yüksek';
  if(index<11)return 'Çok yüksek';
  return 'Aşırı';
}
