import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  metnoForecastUrl,metnoUserAgent,nextWeatherRefresh,parseMetnoForecast,isWeatherSeries,
  weatherView,weatherCondition,weatherConditionKnown,apparentTemperature,zonedDateHour,
  formatTemperature,formatPrecipitation,windDirectionName,uvLevel,weatherPrayerMarks,zonedInstant,
  WEATHER_MIN_REFRESH_MS,WEATHER_MAX_REFRESH_MS,
  weatherPointForPlace,windFromPhrase,
} from './weather.ts';
import {TURKEY_DISTRICT_POINTS,TURKEY_PROVINCE_POINTS} from './turkeyPlacePoints.ts';

/** api.met.no's answer for Pendik (40.88, 29.25) on 4 December 2026, 17:08 UTC, verbatim. */
const PENDIK=JSON.parse(readFileSync(new URL('./fixtures/metno-pendik-2026-12-04.json',import.meta.url),'utf8'));
const ISTANBUL='Europe/Istanbul';
const at=(iso:string)=>Date.parse(iso);

test('asks MET for the district with 2 decimals and names the app',()=>{
  assert.equal(metnoForecastUrl({latitude:40.87912,longitude:29.2581}),
    'https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=40.88&lon=29.26');
  assert.equal(metnoForecastUrl({latitude:41.1,longitude:29}),
    'https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=41.1&lon=29');
  assert.throws(()=>metnoForecastUrl({latitude:91,longitude:0}));
  assert.throws(()=>metnoForecastUrl({latitude:Number.NaN,longitude:0}));
  assert.equal(metnoUserAgent('0.1.0'),'Camideyiz/0.1.0 +https://camideyiz.biz');
  assert.equal(metnoUserAgent('evil\r\nX: y'),'Camideyiz/1 +https://camideyiz.biz','no header injection');
});

test('asks again only after Expires, between 10 minutes and 3 hours',()=>{
  const fetched=at('2026-12-04T17:08:45Z');
  assert.equal(nextWeatherRefresh(fetched,'Fri, 04 Dec 2026 17:39:50 GMT'),at('2026-12-04T17:39:50Z'));
  assert.equal(nextWeatherRefresh(fetched,'Fri, 04 Dec 2026 17:09:00 GMT'),fetched+WEATHER_MIN_REFRESH_MS);
  assert.equal(nextWeatherRefresh(fetched,'Sat, 05 Dec 2026 17:00:00 GMT'),fetched+WEATHER_MAX_REFRESH_MS);
  assert.equal(nextWeatherRefresh(fetched,null),fetched+30*60*1000);
  assert.equal(nextWeatherRefresh(fetched,'garbage'),fetched+30*60*1000);
});

test('reads the real MET answer into a compact series',()=>{
  const series=parseMetnoForecast(PENDIK);
  assert.deepEqual(series.point,{latitude:40.88,longitude:29.25});
  assert.equal(series.updatedAt,at('2026-12-04T13:17:15Z'));
  assert.equal(series.steps.length,89);
  const first=series.steps[0];
  assert.equal(first.t,at('2026-12-04T17:00:00Z'));
  assert.equal(first.temp,6.8);
  assert.equal(first.feels,3.5,"MET's own apparent temperature");
  assert.equal(first.humidity,86);
  assert.equal(first.wind,5.1);
  assert.deepEqual(first.h1,{symbol:'lightrain',precip:.1});
  assert.deepEqual(first.h6,{symbol:'lightrainshowers_night',precip:.7,min:6.7,max:7});
  assert.equal(series.steps.filter(step=>step.h1).length,61,'about 60 hourly steps');
  assert.ok(isWeatherSeries(JSON.parse(JSON.stringify(series))),'survives being stored');
  assert.ok(!isWeatherSeries({...series,steps:[]}));
  assert.ok(!isWeatherSeries(null));
});

test('a malformed answer throws, so the app keeps what it had',()=>{
  for(const bad of [null,'<html>',{},{geometry:{coordinates:[29,40]}},
    {...PENDIK,properties:{...PENDIK.properties,timeseries:[]}},
    {...PENDIK,properties:{...PENDIK.properties,meta:{}}},
  ])assert.throws(()=>parseMetnoForecast(bad));
  // An unknown symbol drops that period, not the forecast.
  const odd=structuredClone(PENDIK);
  odd.properties.timeseries[0].data.next_1_hours.summary.symbol_code='meteorshower';
  assert.equal(parseMetnoForecast(odd).steps[0].h1,null);
});

test('every MET symbol reads in Turkish',()=>{
  assert.equal(weatherCondition('clearsky_day').label,'Açık');
  assert.equal(weatherCondition('fair_night').label,'Az bulutlu');
  assert.equal(weatherCondition('partlycloudy_day').label,'Parçalı bulutlu');
  assert.equal(weatherCondition('cloudy').label,'Kapalı');
  assert.equal(weatherCondition('fog').label,'Sisli');
  assert.equal(weatherCondition('lightrain').label,'Hafif yağmurlu');
  assert.equal(weatherCondition('heavyrain').label,'Kuvvetli yağmurlu');
  assert.equal(weatherCondition('rainshowers_day').label,'Sağanak yağışlı');
  assert.equal(weatherCondition('lightrainshowers_night').label,'Hafif sağanak');
  assert.equal(weatherCondition('sleet').label,'Karla karışık yağmur');
  assert.equal(weatherCondition('heavysnowshowers_day').label,'Yoğun kar sağanağı');
  assert.equal(weatherCondition('lightsnow').label,'Hafif kar yağışlı');
  assert.equal(weatherCondition('rainandthunder').label,'Gök gürültülü sağanak');
  assert.equal(weatherCondition('heavyrainshowersandthunder_day').label,'Kuvvetli gök gürültülü sağanak');
  // MET's own spellings with "lights".
  assert.equal(weatherCondition('lightssnowshowersandthunder_night').label,'Gök gürültülü kar');
  assert.equal(weatherCondition('lightssleetshowersandthunder_day').precipitation,'sleet');
  const showers=weatherCondition('lightrainshowers_night');
  assert.deepEqual({...showers,label:''},{symbol:'lightrainshowers_night',label:'',sky:'partly',
    precipitation:'rain',intensity:'light',showers:true,thunder:false,night:true});
  assert.equal(weatherCondition('rain').sky,'cloudy');
  // Every symbol in the real answer is known.
  for(const entry of PENDIK.properties.timeseries)
    for(const key of ['next_1_hours','next_6_hours','next_12_hours']){
      const symbol=entry.data[key]?.summary?.symbol_code;
      if(symbol)assert.ok(weatherConditionKnown(symbol),symbol);
    }
  assert.throws(()=>weatherCondition('meteorshower'));
});

test('the screen at 20:15 in Pendik: now, 24 hours ahead, ten days',()=>{
  const series=parseMetnoForecast(PENDIK);
  const view=weatherView(series,at('2026-12-04T17:15:00Z'),ISTANBUL);
  assert.ok(view);
  assert.equal(view.now.t,at('2026-12-04T17:00:00Z'));
  assert.equal(formatTemperature(view.now.temp),'7°');
  assert.equal(formatTemperature(view.now.feels),'4°');
  assert.equal(view.now.condition.label,'Hafif yağmurlu');
  assert.ok(Math.abs((view.now.wind??0)-5.1*3.6)<1e-9,'km/h');
  assert.equal(windDirectionName(view.now.windFrom??0),'Kuzey');
  assert.equal(view.now.precipHour,.1);
  // The current hour and the next 24.
  assert.equal(view.hours.length,25);
  assert.equal(view.hours[0].t,view.now.t);
  assert.equal(view.hours[24].t-view.hours[0].t,24*3600*1000);
  // Days by Istanbul date, today first, each with a look, a low and a high.
  assert.equal(view.days[0].dateISO,'2026-12-04');
  assert.equal(view.days.length,10);
  assert.equal(view.days.at(-1)?.dateISO,'2026-12-13');
  for(const day of view.days){
    assert.ok(day.min<=day.max,day.dateISO);
    assert.ok(day.precip>=0);
    assert.ok(!day.condition.night||day.dateISO==='2026-12-04','later days show their daytime look');
  }
  // Tomorrow's low and high cover every step and every six-hour extreme.
  const tomorrow=series.steps.filter(step=>zonedDateHour(step.t,ISTANBUL).dateISO==='2026-12-05');
  const temps=tomorrow.flatMap(step=>[step.temp,step.h6?.min??step.temp,step.h6?.max??step.temp]);
  assert.equal(view.days[1].min,Math.min(...temps));
  assert.equal(view.days[1].max,Math.max(...temps));
});

test('a kept forecast moves with the clock and stops when too old',()=>{
  const series=parseMetnoForecast(PENDIK);
  const later=weatherView(series,at('2026-12-05T09:30:00Z'),ISTANBUL);
  assert.equal(later?.now.t,at('2026-12-05T09:00:00Z'));
  assert.equal(later?.days[0].dateISO,'2026-12-05','yesterday is gone');
  // Beyond the hourly range, more than 3 hours from any step: nothing shown.
  assert.equal(weatherView(series,at('2026-12-14T04:00:00Z'),ISTANBUL),null);
  // Before the first step (clock behind): the first step, within 3 hours.
  assert.equal(weatherView(series,at('2026-12-04T15:30:00Z'),ISTANBUL)?.now.t,at('2026-12-04T17:00:00Z'));
  assert.equal(weatherView(series,at('2026-12-04T13:30:00Z'),ISTANBUL),null);
});

test('the prayers of the next 24 hours sit in the hourly strip with their weather',()=>{
  const view=weatherView(parseMetnoForecast(PENDIK),at('2026-12-04T14:20:00Z'),ISTANBUL);
  assert.ok(view);
  const day=(dateISO:string,clocks:string[])=>({dateISO,times:clocks.map((time,i)=>
    ({key:['imsak','gunes','ogle','ikindi','aksam','yatsi'][i],
      label:['İmsak','Güneş','Öğle','İkindi','Akşam','Yatsı'][i],time}))});
  const marks=weatherPrayerMarks(view.hours,[
    day('2026-12-04',['06:33','08:04','12:58','15:21','17:42','19:08']),
    day('2026-12-05',['06:34','08:05','12:58','15:21','17:42','19:08']),
  ],ISTANBUL);
  // The kept forecast starts at 20:00 local (17:00Z): today's Akşam and
  // Yatsı are behind it; tomorrow's six all fall before 20:00 tomorrow.
  assert.equal(view.hours[0].t,at('2026-12-04T17:00:00Z'),'MET starts at 20:00 local');
  assert.deepEqual(marks.map(mark=>mark.label+' '+mark.time),
    ['İmsak 06:34','Güneş 08:05','Öğle 12:58','İkindi 15:21','Akşam 17:42','Yatsı 19:08']);
  const aksam=marks.find(mark=>mark.key==='aksam')!;
  assert.equal(aksam.t,at('2026-12-05T14:42:00Z'));
  const before=view.hours.find(hour=>hour.t===at('2026-12-05T14:00:00Z'))!;
  const after=view.hours.find(hour=>hour.t===at('2026-12-05T15:00:00Z'))!;
  assert.ok(Math.abs(aksam.temp-(before.temp+(after.temp-before.temp)*.7))<1e-9);
  assert.equal(aksam.condition,before.condition);
  assert.equal(zonedInstant('2026-12-04','17:42',ISTANBUL),at('2026-12-04T14:42:00Z'));
  assert.equal(zonedInstant('2026-03-29','03:30','Europe/Berlin'),at('2026-03-29T01:30:00Z'),'after a clock change');
  assert.throws(()=>zonedInstant('2026-12-04','5:42',ISTANBUL));
});

test('every Diyanet district has its seat for the weather',()=>{
  const districts=Object.entries(TURKEY_DISTRICT_POINTS),provinces=Object.entries(TURKEY_PROVINCE_POINTS);
  assert.ok(districts.length>=860,'all districts');
  assert.equal(provinces.length,81,'all provinces');
  for(const [id,[lat,lon]] of [...districts,...provinces]){
    assert.ok(lat>35.7&&lat<42.2&&lon>25.6&&lon<44.9,id+' lies in Türkiye');
    assert.equal(Math.round(lat*1000)/1000,lat,'3 decimals');
  }
  const near=(id:number,stateId:number,lat:number,lon:number)=>{
    const point=weatherPointForPlace({id,stateId});
    assert.ok(point&&Math.hypot(point.latitude-lat,point.longitude-lon)<.08,id+' '+JSON.stringify(point));
  };
  near(9545,539,40.877,29.235);   // Pendik
  near(9541,539,41.01,28.96);     // İstanbul (il merkezi)
  near(9148,500,37.03,35.82);     // Ceyhan
  near(9809,550,41.49,36.08);     // 19 Mayıs
  near(9206,506,39.93,32.86);     // Ankara (il merkezi)
  // An unknown district falls back to its province's capital, else nothing.
  near(999999,539,41.01,28.96);
  assert.equal(weatherPointForPlace({id:999999,stateId:999999}),null);
  assert.equal(weatherPointForPlace(null),null);
});

test('small helpers',()=>{
  assert.equal(formatTemperature(-.4),'0°');
  assert.equal(formatTemperature(-2.6),'-3°');
  assert.equal(formatPrecipitation(.44),'0,4 mm');
  assert.equal(formatPrecipitation(12.6),'13 mm');
  assert.equal(windDirectionName(350),'Kuzey');
  assert.equal(windDirectionName(225),'Güneybatı');
  assert.equal(windDirectionName(-90),'Batı');
  assert.equal(windFromPhrase(10),'Kuzeyden');
  assert.equal(windFromPhrase(225),'Güneybatıdan');
  assert.equal(windFromPhrase(135),'Güneydoğudan');
  assert.equal(uvLevel(0),'Düşük');
  assert.equal(uvLevel(6.5),'Yüksek');
  assert.equal(uvLevel(11),'Aşırı');
  assert.deepEqual(zonedDateHour(at('2026-12-04T21:30:00Z'),ISTANBUL),{dateISO:'2026-12-05',hour:0});
  // 20 °C, 50 %, 3 m/s: 20 + .33·11.66 hPa − .7·3 − 4 ≈ 17.75 °C.
  assert.ok(Math.abs(apparentTemperature(20,50,3)-17.75)<.05);
});
