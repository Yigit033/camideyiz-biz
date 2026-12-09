/**
 * The in-app Qur'an (Notlar-2, 08.12.2026): Tanzil's text and the Diyanet
 * İşleri meal, verbatim. Recomputes the source digests recorded in
 * SOURCE.md from the generated modules, so no verse can change unnoticed;
 * checks every sura's verse count against core QURAN_SURAS, the notice in
 * every derived file, the loader, and Âyetü'l-Kürsî against the tesbihat's.
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const read=p=>readFileSync(resolve(root,p),'utf8').replace(/\r\n/g,'\n');
const dir='apps/mobile/src/features/quran/data/';
const {QURAN_SURAS}=await import('../packages/core/src/quranSuras.ts');
const {TESBIHAT}=await import('../packages/core/src/prayerDevotions.ts');
const {splitBesmele,mealGroups,arabicLetters}=await import('../packages/core/src/quranReader.ts');
const {QURAN_DUAS,quranDuaVerses}=await import('../packages/core/src/quranDuas.ts');
const {POST_PRAYER_ZIKIRS}=await import('../packages/core/src/postPrayerZikirs.ts');
const {REMINDER_VERSES,reminderVerseFor,reminderVerseMeal}=
  await import('../packages/core/src/quranReminderVerses.ts');
const meals={};

assert.equal(QURAN_SURAS.length,114);
assert.equal(QURAN_SURAS.reduce((sum,sura)=>sum+sura.ayahs,0),6236);
const files=readdirSync(resolve(root,dir)).filter(name=>/^s\d{3}\.ts$/.test(name)).sort();
assert.equal(files.length,114);
const arabic=[],meal=[];
let besmeles=0,grouped=0,suras=0,duas=0;
for(const sura of QURAN_SURAS){
  const name='s'+String(sura.n).padStart(3,'0')+'.ts';
  const source=read(dir+name);
  assert.match(source,/Tanzil Quran Text \(Simple Plain, Version 1\.1\)/,name+': Tanzil\'s notice');
  assert.match(source,/CHANGING IT IS NOT ALLOWED/,name);
  assert.match(source,/ID: tr\.diyanet/,name+': the meal\'s notice');
  const ar=JSON.parse(source.match(/export const ar:readonly string\[\]=(\[.*\]);\n/)[1]);
  const tr=JSON.parse(source.match(/export const tr:readonly string\[\]=(\[.*\]);\n/)[1]);
  assert.equal(ar.length,sura.ayahs,name+': verses');
  assert.equal(tr.length,sura.ayahs,name+': meal');
  ar.forEach((text,i)=>{assert.ok(text.trim().length>0);arabic.push(sura.n+'|'+(i+1)+'|'+text);});
  tr.forEach((text,i)=>{assert.ok(text.trim().length>0);meal.push(sura.n+'|'+(i+1)+'|'+text);});
  meals[sura.n]=tr;
  // The besmele that opens verse 1 (all but el-Fâtiha and et-Tevbe) stands
  // above the sura; the two parts are the verse's own letters, in order.
  const split=splitBesmele(sura.n,ar[0]);
  if(split.besmele){besmeles++;assert.equal(split.besmele+' '+split.verse,ar[0]);}
  else assert.ok(sura.n===1||sura.n===9,name+': besmele');
  grouped+=mealGroups(tr).filter(group=>group.to>group.from).length;
  // The muavvizât in the Zikirler (Notlar-2 §6) are the reader's own text.
  const zikir=POST_PRAYER_ZIKIRS.find(item=>item.sura===sura.n);
  if(zikir){
    assert.equal(zikir.arabic,[split.verse,...ar.slice(1)].join(' '),zikir.id+': Tanzil\'s Arabic');
    assert.equal(zikir.meaning,mealGroups(tr).map(group=>group.text).join(' '),zikir.id+': the Diyanet meal');
    suras++;
  }
  // Kur'an'daki Dualar (Notlar-2 §7): each cut on a word boundary of the
  // verbatim verses, starting on the dua's own first word.
  for(const dua of QURAN_DUAS.filter(item=>item.sura===sura.n)){
    assert.ok(dua.ayahFrom>=1&&dua.ayahTo>=dua.ayahFrom&&dua.ayahTo<=sura.ayahs,dua.id+': verses');
    const verses=ar.slice(dua.ayahFrom-1,dua.ayahTo);
    const cut=quranDuaVerses(dua,verses);
    assert.equal(arabicLetters(cut[0].split(' ')[0]),dua.starts,dua.id+': starts on its first word');
    cut.forEach((part,i)=>{assert.ok(part.length>0&&verses[i].includes(part),dua.id+': a piece of the verse');});
    duas++;
  }
  if(sura.n===2)assert.equal(ar[254],TESBIHAT.find(step=>step.id==='ayetel-kursi').arabic,'Âyetü\'l-Kürsî as in the tesbihat');
  // Notlar-3 §9 (09.12.2026): its meaning in the tesbihat is the Diyanet
  // İşleri meal, word for word, with no source line of its own.
  if(sura.n===2)assert.equal(TESBIHAT.find(step=>step.id==='ayetel-kursi').meaning,tr[254],'Âyetü\'l-Kürsî: the Diyanet meal');
}
assert.equal(duas,QURAN_DUAS.length,'every dua found in its sura');
assert.equal(new Set(QURAN_DUAS.map(dua=>dua.id)).size,40,'forty duas');
assert.equal(suras,3,'İhlâs, Felak and Nâs in the Zikirler');
assert.equal(besmeles,112,'a besmele above all suras but el-Fâtiha and et-Tevbe');
assert.ok(grouped>500,'the shared renderings of the meal are grouped');
const sha=text=>createHash('sha256').update(text,'utf8').digest('hex');
const manifest=read(dir+'SOURCE.md');
assert.ok(manifest.includes('`'+sha(arabic.join('\n'))+'`'),'the Arabic, verbatim (SOURCE.md digest)');
assert.ok(manifest.includes('`'+sha(meal.join('\n'))+'`'),'the meal, verbatim (SOURCE.md digest)');
const loader=read(dir+'index.ts');
assert.equal((loader.match(/case \d+:return require\('\.\/s\d{3}'\) as SuraText;/g)??[]).length,114);
// The reader: the suras' list with search, a sura's Arabic with its meal
// (a shared rendering once, with its range), opened at the asked verse.
const reader=read('apps/mobile/src/app/kuran.tsx');
for(const part of ['const text=useMemo(()=>loadSura(sura.n),[sura.n]);','mealGroups(text.tr)',
  'splitBesmele(sura.n,text.ar[0])','list.current?.scrollToIndex({index:target','onScrollToIndexFailed={onScrollToIndexFailed}',
  'marked={place.ayah>0&&item.group.to>=place.ayah&&item.group.from<=place.ayahTo}','searchSuras(query)',
  'quranPlaceFromQuery(query)','{range(group)}. </Text>{group.text}'])
  assert.ok(reader.includes(part),'Kur\'an reader: '+part);
assert.match(read('apps/mobile/src/app/_layout.tsx'),/<Stack\.Screen name="kuran" options=\{\{presentation:'card'\}\}\/>/);
// The source is named at the foot of the Kur'an list (Notlar-3 §9: no
// source notes in Ayarlar), linked to tanzil.net as its terms ask.
const more=read('apps/mobile/src/app/(tabs)/more.tsx');
assert.doesNotMatch(more,/Tanzil/,'Ayarlar carries no source note');
assert.match(reader,/ListFooterComponent=/);
assert.match(reader,/Arapça metin: Tanzil Projesi \(tanzil\.net\)/);
assert.match(reader,/Linking\.openURL\(TANZIL_URL\)/);
// Ayet-i Kerime reminders (Notlar-2 §11): a curated pool of verses that
// stand on their own. Each range is real, never cuts one Diyanet rendering
// in half, fits a notification, ends a sentence, and appears once.
{
  assert.ok(REMINDER_VERSES.length>=100,'a pool wide enough to vary');
  const seen=new Set();
  for(const verse of REMINDER_VERSES){
    const ref=verse.sura+':'+verse.ayah+'-'+verse.ayahTo;
    assert.ok(!seen.has(ref),ref+': once');seen.add(ref);
    const tr=meals[verse.sura];
    assert.ok(tr&&verse.ayah>=1&&verse.ayahTo>=verse.ayah&&verse.ayahTo<=tr.length,ref+': a real range');
    if(verse.ayah>1)assert.notEqual(tr[verse.ayah-2],tr[verse.ayah-1],ref+': starts where its meal starts');
    if(verse.ayahTo<tr.length)assert.notEqual(tr[verse.ayahTo],tr[verse.ayahTo-1],ref+': ends where its meal ends');
    const text=reminderVerseMeal(verse,tr);
    assert.ok(text.length<=300,ref+': fits a notification ('+text.length+')');
    assert.match(text,/[.!?"”’»)]$/,ref+': ends a sentence');
  }
  // The same reminder always carries the same verse.
  assert.deepEqual(reminderVerseFor('ayet:2026-12-09:ogle:before:10'),
    reminderVerseFor('ayet:2026-12-09:ogle:before:10'));
  const spread=new Set(Array.from({length:60},(_,i)=>{
    const prayer=['imsak','gunes','ogle','ikindi','aksam','yatsi'][i%6];
    const v=reminderVerseFor('ayet:2026-12-'+String(Math.floor(i/6)+1).padStart(2,'0')+':'+prayer+':before:10');
    return v.sura+':'+v.ayah;
  }));
  assert.ok(spread.size>=40,'different reminders spread over the pool ('+spread.size+'/60)');
}
console.log('Quran data: '+REMINDER_VERSES.length+' reminder verses whole and in range; 114 suras, 6236 verses and their meal, verbatim from Tanzil (digests match), notices in every file; the reader opens a verse with its meal');
