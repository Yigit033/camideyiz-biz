import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseDiyanetCountries,fixedOffsetZone,fixedOffsetMinutes,publishedOffsetZone,
  isPrayerTimezone,prettyWorldPlace,findWorldPlace,worldPlaceKey,TURKIYE_COUNTRY_ID,
} from './worldPlaces.ts';
import {parseEmushafTriplet,parseBackupDiyanetStates,parseBackupDiyanetCities,
  validateCachedMirrorTriplet,calculateMirrorPhase} from './mirrorCalendar.ts';
import {zonedClock} from './prayer.ts';
import {prayerInstant,buildPrayerWidgetSnapshot,createPrayerAlertPlan,
  DEFAULT_ALERT_SETTINGS} from './prayerCompanion.ts';

const countries=[
  {UlkeAdi:'KUZEY KIBRIS',UlkeAdiEn:'NORTHERN CYPRUS',UlkeID:'1'},
  {UlkeAdi:'TÜRKİYE',UlkeAdiEn:'TÜRKİYE',UlkeID:'2'},
  {UlkeAdi:'ALMANYA',UlkeAdiEn:'GERMANY',UlkeID:'13'},
  {UlkeAdi:'BİRLE�İK KRALLIK',UlkeAdiEn:'UNITED KINGDOM',UlkeID:'15'},
  ...Array.from({length:20},(_,i)=>({UlkeAdi:'ÜLKE '+i,UlkeAdiEn:'COUNTRY '+i,UlkeID:String(100+i)})),
];

test('Notlar-3 §1: every Diyanet country, Türkiye first, mangled names in English',()=>{
  const list=parseDiyanetCountries(countries);
  assert.equal(list[0]!.id,TURKIYE_COUNTRY_ID);
  assert.equal(list.find(c=>c.id===15)!.name,'UNITED KINGDOM');
  assert.deepEqual(list.find(c=>c.id===13),{id:13,name:'ALMANYA',nameEn:'GERMANY'});
  assert.throws(()=>parseDiyanetCountries(countries.filter(c=>c.UlkeID!=='2')),/without Türkiye/);
  assert.throws(()=>parseDiyanetCountries([...countries,countries[2]]),/Duplicate/);
  assert.throws(()=>parseDiyanetCountries(countries.slice(0,5)));
});

test('Notlar-3 §1: a published offset is the zone, never a guess',()=>{
  assert.equal(fixedOffsetZone(60),'UTC+01:00');
  assert.equal(fixedOffsetZone(-420),'UTC-07:00');
  assert.equal(fixedOffsetZone(630),'UTC+10:30');
  assert.equal(fixedOffsetMinutes('UTC+05:45'),345);
  assert.equal(fixedOffsetMinutes('Europe/Berlin'),null);
  assert.equal(publishedOffsetZone('2026-12-05T00:00:00.0000000+10:30'),'UTC+10:30');
  assert.equal(publishedOffsetZone('2026-12-08T00:00:00.0000000-07:00'),'UTC-07:00');
  assert.throws(()=>publishedOffsetZone(null));
  assert.throws(()=>publishedOffsetZone('2026-12-05'));
  assert.equal(isPrayerTimezone('Europe/Istanbul'),true);
  assert.equal(isPrayerTimezone('UTC+01:00'),true);
  assert.equal(isPrayerTimezone('UTC+15:00'),false);
  assert.equal(isPrayerTimezone('Europe/Berlin'),false);
  // 23:30 UTC is already the next day in Adelaide (+10:30), still today in Alberta.
  const at=new Date(Date.UTC(2026,11,9,23,30));
  assert.deepEqual(zonedClock(at,'UTC+10:30'),{dateISO:'2026-12-10',secondsOfDay:10*3600});
  assert.deepEqual(zonedClock(at,'UTC-07:00'),{dateISO:'2026-12-09',secondsOfDay:16*3600+30*60});
});

function berlinRows(start:number,count:number,offset='+01:00'){
  return Array.from({length:count},(_,i)=>{
    const day=String(start+i).padStart(2,'0');
    return {MiladiTarihKisa:day+'.12.2026',
      MiladiTarihUzunIso8601:'2026-12-'+day+'T00:00:00.0000000'+offset,
      HicriTarihUzun:'30 Cemaziyelahir 1448',GreenwichOrtalamaZamani:3.0,
      Imsak:'05:58',Gunes:'07:58',Ogle:'12:04',Ikindi:'13:40',Aksam:'16:00',Yatsi:'17:46'};
  });
}
const fetchTime='2026-12-09T08:00:00.000Z';

test('Notlar-3 §1: a place abroad keeps each published day in its own offset',()=>{
  const berlin=parseEmushafTriplet(berlinRows(5,20),11002,'2026-12-09','Berlin',fetchTime,'emushaf',true);
  assert.equal(berlin.today.timezone,'UTC+01:00');
  assert.equal(berlin.upcoming.every(day=>day.timezone==='UTC+01:00'),true);
  // Türkiye is untouched: without the flag the rows stay on Europe/Istanbul.
  const turkish=parseEmushafTriplet(berlinRows(5,20,'+03:00'),9541,'2026-12-09','İstanbul',fetchTime);
  assert.equal(turkish.today.timezone,'Europe/Istanbul');
  // A row abroad without its offset is refused: its hours would be unanchored.
  const missing=berlinRows(5,20).map(({MiladiTarihUzunIso8601:_,...row})=>row);
  assert.throws(()=>parseEmushafTriplet(missing,11002,'2026-12-09','Berlin',fetchTime,'emushaf',true));
  // The cached triplet and the home phase accept it.
  assert.ok(validateCachedMirrorTriplet(JSON.parse(JSON.stringify(berlin)),11002,'2026-12-09',
    Date.parse(fetchTime)+60_000));
  const phase=calculateMirrorPhase(berlin.previous,berlin.today,berlin.next,12*3600);
  assert.equal(phase.next.key,'ogle','12:00 in Berlin: Öğle at 12:04 is next');
});

test('Notlar-3 §1: Berlin\'s Öğle, alerts and widgets fire at Berlin\'s 12:04',()=>{
  assert.equal(prayerInstant('2026-12-09','12:04','UTC+01:00'),Date.UTC(2026,11,9,11,4));
  assert.equal(prayerInstant('2026-12-09','12:04'),Date.UTC(2026,11,9,9,4),'Türkiye as before');
  assert.throws(()=>prayerInstant('2026-12-09','12:04','Mars/Olympus'));
  const berlin=parseEmushafTriplet(berlinRows(5,20),11002,'2026-12-09','Berlin',fetchTime,'emushaf',true);
  const now=Date.UTC(2026,11,9,10,0); // 11:00 in Berlin
  const widget=buildPrayerWidgetSnapshot(berlin.upcoming,now);
  assert.equal(widget.status,'ready');
  assert.equal(widget.zone,'UTC+01:00');
  assert.equal(widget.dateISO,'2026-12-09');
  assert.equal(widget.nextName,'Öğle');
  assert.equal(widget.nextAt,Date.UTC(2026,11,9,11,4));
  assert.equal(widget.remainingMinutes,64);
  const alerts=createPrayerAlertPlan(berlin.upcoming,{...DEFAULT_ALERT_SETTINGS,enabled:true},now);
  assert.ok(alerts.length>0,'abroad days are plannable');
  assert.equal(alerts[0]!.fireAt,Date.UTC(2026,11,9,11,4));
  assert.equal(alerts[0]!.localTime,'12:04');
});

test('Notlar-3 §1: states and cities abroad, matched on either spelling',()=>{
  const states=parseBackupDiyanetStates([
    {SehirID:'851',SehirAdi:'BAYERN',SehirAdiEn:'BAVARIA'},
    {SehirID:'852',SehirAdi:'BERLIN',SehirAdiEn:'BERLIN'},
  ],13);
  assert.equal(states[0]!.country_id,13);
  assert.equal(findWorldPlace(['Bavaria'],states)?.id,851);
  assert.equal(findWorldPlace(['Bayern'],states)?.id,851);
  const cities=parseBackupDiyanetCities([
    {IlceID:'11010',IlceAdi:'MUNCHEN',IlceAdiEn:'MUNICH'},
    {IlceID:'11011',IlceAdi:'NURNBERG',IlceAdiEn:'NUREMBERG'},
  ],851);
  assert.equal(findWorldPlace(['München'],cities)?.id,11010);
  assert.equal(findWorldPlace(['Nürnberg'],cities)?.id,11011);
  assert.equal(findWorldPlace(['Augsburg'],cities),null,'no guess');
  assert.equal(worldPlaceKey('Straße'),'strasse');
  assert.equal(prettyWorldPlace('BERLIN'),'Berlin');
  assert.equal(prettyWorldPlace('BADEN WURTTEMBERG'),'Baden Wurttemberg');
  assert.equal(prettyWorldPlace('BAKÜ'),'Bakü');
  assert.equal(prettyWorldPlace('İSTANBUL'),'İstanbul');
});
