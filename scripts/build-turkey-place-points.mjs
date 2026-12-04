#!/usr/bin/env node
/**
 * Builds packages/core/src/turkeyPlacePoints.ts: one point (the district's
 * seat) for every Diyanet district of Türkiye, so the weather needs no
 * geocoding service, no location permission and no request beyond MET's.
 *
 * Sources:
 * - Diyanet's district directory (the same numeric ids the prayer times
 *   use), as republished by ezanvakti.emushaf.net.
 * - Wikidata (CC0): every "district of Turkey" (Q1147395) with its
 *   coordinates and province, and each province's capital for the
 *   province-named entries ("İl merkezi").
 * - Where Wikidata's district label differs from Diyanet's spelling,
 *   OVERRIDES name the Wikidata item; the script still checks that the
 *   item lies in that province.
 *
 * Run again when Diyanet adds districts:
 *   node scripts/build-turkey-place-points.mjs
 * then `npm test` (core checks every point lies in Türkiye, near its
 * province).
 */
import {writeFileSync} from 'node:fs';

const DIRECTORY='https://ezanvakti.emushaf.net';
const SPARQL='https://query.wikidata.org/sparql';
const UA='camideyiz-build/1.0 (district points script)';
const OUT=new URL('../packages/core/src/turkeyPlacePoints.ts',import.meta.url);

/** Diyanet id → Wikidata item, where the two spell the district apart. */
const OVERRIDES={
  9186:'Q932913',   // DİYADİN
  9187:'Q849535',   // DOĞUBEYAZIT (Doğubayazıt)
  9195:'Q1958579',  // GÜLAĞAÇ
  9196:'Q1004503',  // GÜZELYURT
  9217:'Q2738332',  // KAHRAMANKAZAN
  9233:'Q217047',   // KEMER (Antalya)
  9304:'Q1023304',  // KARLIOVA
  9305:'Q1023262',  // KİGI (Kiğı)
  9308:'Q1023328',  // YEDİSU
  9361:'Q1947503',  // ILGAZ
  9381:'Q1027171',  // GÜNEY (Denizli)
  9449:'Q15195666', // AZİZİYE
  20067:'Q1199986', // DERECİK
  9539:'Q122320',   // ÇEKMEKÖY
  9547:'Q241631',   // ŞİLE
  9579:'Q1004653',  // PAZARCIK
  9626:'Q1011961',  // YAHYALI
  17871:'Q2674097', // SELÇUKLU
  9714:'Q3056055',  // KÖPRÜBAŞI (Manisa)
  9721:'Q13124930', // SOMA
  9727:'Q1004646',  // MAZIDAĞI
  9738:'Q94637',    // MUT
  9809:'Q644699',   // 19 MAYIS (Ondokuzmayıs)
  9836:'Q132385',   // ERUH
  9837:'Q1004659',  // KURTALAN
  9838:'Q921953',   // PERVARİ
  17888:'Q172902',  // ŞIRVAN
  9875:'Q985638',   // M.EREĞLİSİ (Marmaraereğlisi)
  9911:'Q963947',   // OVACIK (Tunceli)
};
/** Diyanet's older province names. */
const PROVINCE_ALIAS={afyon:'afyonkarahisar',icel:'mersin',kmaras:'kahramanmaras'};

const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function json(url,init={}){
  for(let attempt=0;;attempt++){
    try{
      const response=await fetch(url,{...init,headers:{'User-Agent':UA,Accept:'application/json',...init.headers}});
      if(response.ok)return await response.json();
      if(attempt>=6)throw new Error(url+' HTTP '+response.status);
    }catch(error){if(attempt>=6)throw error;}
    await sleep(2000*(attempt+1));
  }
}
const sparql=query=>json(SPARQL+'?query='+encodeURIComponent(query),
  {headers:{Accept:'application/sparql-results+json'}}).then(r=>r.results.bindings);

export function norm(value){
  return value.replace(/\s*\(.*?\)/g,'').replace(/\s+([iİ]lçesi|[iİ]lçe|district)$/i,'')
    .replace(/İ/g,'i').replace(/I/g,'ı').toLocaleLowerCase('tr-TR').replace(/ı/g,'i')
    .normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^a-z]/g,'');
}
const point=wkt=>{
  const match=/Point\(([-\d.]+) ([-\d.]+)\)/.exec(wkt);
  return [Number(match[2]),Number(match[1])];
};
const round=([lat,lon])=>[Math.round(lat*1000)/1000,Math.round(lon*1000)/1000];

const states=await json(DIRECTORY+'/sehirler/2');
const wikiDistricts=await sparql(`SELECT ?item ?itemLabel ?coord ?provLabel WHERE {
  ?item wdt:P31 wd:Q1147395; wdt:P625 ?coord; wdt:P131 ?prov. ?prov wdt:P31 wd:Q48336.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en". } }`);
const wikiProvinces=await sparql(`SELECT ?prov ?provLabel ?coord ?capCoord WHERE {
  ?prov wdt:P31 wd:Q48336. OPTIONAL { ?prov wdt:P625 ?coord. }
  OPTIONAL { ?prov wdt:P36 ?cap. ?cap wdt:P625 ?capCoord. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en". } }`);

const provinces=new Map();
for(const row of wikiProvinces){
  const key=norm(row.provLabel.value),coord=row.capCoord??row.coord;
  if(coord&&!provinces.has(key))provinces.set(key,{qid:row.prov.value.split('/').pop(),point:point(coord.value)});
}
const districts=new Map();
for(const row of wikiDistricts){
  const key=norm(row.provLabel.value)+'/'+norm(row.itemLabel.value);
  if(!districts.has(key))districts.set(key,point(row.coord.value));
}
const overrideItems=(await json('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids='+
  Object.values(OVERRIDES).join('|'))).entities;

const statePoints={},districtPoints={},missing=[];
for(const state of states){
  const stateKey=PROVINCE_ALIAS[norm(state.SehirAdi)]??norm(state.SehirAdi);
  const province=provinces.get(stateKey);
  if(!province)throw new Error('No Wikidata province for '+state.SehirAdi);
  statePoints[state.SehirID]=round(province.point);
  await sleep(700);
  for(const city of await json(DIRECTORY+'/ilceler/'+state.SehirID)){
    const id=Number(city.IlceID),cityKey=norm(city.IlceAdi);
    if(cityKey===stateKey||cityKey===norm(state.SehirAdi)){districtPoints[id]=round(province.point);continue;}
    const found=districts.get(stateKey+'/'+cityKey);
    if(found){districtPoints[id]=round(found);continue;}
    const item=OVERRIDES[id]&&overrideItems[OVERRIDES[id]];
    const coord=item?.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
    const within=item?.claims?.P131?.some(claim=>claim.mainsnak?.datavalue?.value?.id===province.qid);
    if(coord&&within){districtPoints[id]=round([coord.latitude,coord.longitude]);continue;}
    missing.push(state.SehirAdi+' / '+city.IlceAdi+' ('+id+')');
  }
}
if(missing.length)throw new Error('No point for:\n'+missing.join('\n'));

const lines=obj=>Object.entries(obj).sort(([a],[b])=>Number(a)-Number(b))
  .map(([id,[lat,lon]])=>id+':['+lat+','+lon+']').join(',');
writeFileSync(OUT,`// Generated by scripts/build-turkey-place-points.mjs: do not edit by hand.
// Diyanet district ids → [latitude, longitude] of the district seat, from
// Wikidata (CC0). Provinces → their capital.

export const TURKEY_DISTRICT_POINTS:Readonly<Record<number,readonly [number,number]>>={${lines(districtPoints)}};
export const TURKEY_PROVINCE_POINTS:Readonly<Record<number,readonly [number,number]>>={${lines(statePoints)}};
`);
console.log('Wrote',Object.keys(districtPoints).length,'districts and',Object.keys(statePoints).length,'provinces');
