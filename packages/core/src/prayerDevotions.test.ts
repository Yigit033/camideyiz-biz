import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {
  NAMAZ_DUALARI,TESBIHAT,TESBIHAT_START,ZIKIRLER,ZIKIR_TARGETS,isTesbihatProgress,namazDuasiOfDay,
  tesbihatFraction,tesbihatSkip,tesbihatTap,tesbihatUndo,type TesbihatProgress,
} from './prayerDevotions.ts';

/** Arabic letters only: no vowels, no marks, one alef. */
const skeleton=(text:string)=>text.replace(/[ً-ٰٟـۖ-ۭ]/g,'')
  .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/[^ء-ي]/g,'');

test('the salah prayers are Diyanet’s, in the order they are read',()=>{
  assert.deepEqual(NAMAZ_DUALARI.map(dua=>dua.name),['Sübhâneke','Ettehiyyâtü','Allâhümme Salli',
    'Allâhümme Bârik','Rabbenâ Âtinâ','Rabbenağfirlî','Kunut Duası I','Kunut Duası II']);
  assert.equal(new Set(NAMAZ_DUALARI.map(dua=>dua.id)).size,NAMAZ_DUALARI.length);
  for(const dua of NAMAZ_DUALARI){
    assert.ok(dua.arabic.length>20&&/^[؀-ۿ\s،]+$/.test(dua.arabic),dua.id+' Arabic only');
    assert.ok(dua.reading.length>20&&!/[؀-ۿ]/.test(dua.reading),dua.id+' reading in Latin letters');
    assert.ok(dua.meaning.length>40,dua.id+' meaning');
    assert.match(dua.when,/okunur\.$/,dua.id+' where it is read');
  }
  // Spot checks against the Diyanet pocket book (pp. 67–72).
  const byId=Object.fromEntries(NAMAZ_DUALARI.map(dua=>[dua.id,dua]));
  assert.equal(skeleton(byId.subhaneke.arabic),skeleton('سبحانك اللهم وبحمدك وتبارك اسمك وتعالى جدك ولا اله غيرك'));
  assert.equal(skeleton(byId['rabbena-atina'].arabic),skeleton('ربنا اتنا في الدنيا حسنة وفي الاخرة حسنة وقنا عذاب النار'));
  assert.equal(skeleton(byId.rabbenagfirli.arabic),skeleton('ربنا اغفر لي ولوالدي وللمؤمنين يوم يقوم الحساب'));
  assert.match(byId.subhaneke.note??'',/sadece cenaze namazlarında/);
  assert.ok(!byId.subhaneke.arabic.includes('جل ثناؤك'),'"ve celle senâük" stays out of the salah text');
  assert.match(byId['kunut-1'].when,/^Vitir namazının son rekâtında/);
});

test('one salah prayer a day, in turn',()=>{
  const first=namazDuasiOfDay('2026-12-04');
  const seen=new Set<string>();
  for(let i=0;i<NAMAZ_DUALARI.length;i++){
    const date=new Date(Date.parse('2026-12-04T00:00:00Z')+i*86400000).toISOString().slice(0,10);
    seen.add(namazDuasiOfDay(date).id);
  }
  assert.equal(seen.size,NAMAZ_DUALARI.length,'all eight in eight days');
  assert.equal(namazDuasiOfDay('2026-12-12').id,first.id,'then again');
  assert.throws(()=>namazDuasiOfDay('soon'));
});

test('the tesbihat follows Din İşleri Yüksek Kurulu: 3, selam, 33 × 3, tevhid',()=>{
  assert.deepEqual(TESBIHAT.map(step=>step.id+':'+step.count),
    ['istigfar:3','selam:1','ayetel-kursi:1','subhanallah:33','elhamdulillah:33','allahu-ekber:33','tevhid:1']);
  const byId=Object.fromEntries(TESBIHAT.map(step=>[step.id,step]));
  // The Kurul's own Arabic, letter for letter.
  assert.equal(byId.selam.arabic,'اللَّهُمَّ أَنْتَ السَّلاَمُ وَمِنْكَ السَّلاَمُ تَبَارَكْتَ يَا ذَا الجَلاَلِ وَالإِكْرَامِ');
  assert.equal(byId.tevhid.arabic,'لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ');
  assert.equal(byId.tevhid.meaning,'Allah’tan başka ilâh yoktur; yalnız Allah vardır. O tektir, ortağı yoktur. Mülk O’nundur, hamd O’na mahsustur. O’nun gücü her şeye yeter.');
  // el-Bakara 2/255, Tanzil Simple, verbatim: its terms allow no change,
  // not even the order of a shadda and its vowel (hash of Tanzil's text).
  assert.equal(createHash('sha256').update(byId['ayetel-kursi'].arabic,'utf8').digest('hex'),
    '1acda7a45c408ed6695dd46394c6fed43764c15096972b186c1ec64c915c28c7');
  assert.equal(skeleton(byId['ayetel-kursi'].arabic),skeleton('الله لا اله الا هو الحي القيوم لا تاخذه سنة ولا نوم له ما في السماوات وما في الارض من ذا الذي يشفع عنده الا باذنه يعلم ما بين ايديهم وما خلفهم ولا يحيطون بشيء من علمه الا بما شاء وسع كرسيه السماوات والارض ولا يئوده حفظهما وهو العلي العظيم'));
  assert.equal(3+1+1+33*3+1,TESBIHAT.reduce((sum,step)=>sum+step.count,0));
});

test('a tap counts, finishes a step, moves on and completes the tesbihat',()=>{
  let progress:TesbihatProgress=TESBIHAT_START;
  progress=tesbihatTap(progress);
  assert.deepEqual(progress,{step:0,count:1,done:false});
  progress=tesbihatTap(tesbihatTap(progress));
  assert.deepEqual(progress,{step:1,count:0,done:false},'the third istiğfar moves on');
  progress=tesbihatTap(progress);
  assert.deepEqual(progress,{step:2,count:0,done:false},'a text read once moves on at once');
  for(let i=0;i<1+33*3;i++)progress=tesbihatTap(progress);
  assert.deepEqual(progress,{step:6,count:0,done:false},'at the tevhid');
  progress=tesbihatTap(progress);
  assert.deepEqual(progress,{step:6,count:1,done:true});
  assert.equal(tesbihatFraction(progress),1);
  assert.deepEqual(tesbihatTap(progress),progress,'done stays done');
  // Undo walks back across steps; never before the start.
  assert.deepEqual(tesbihatUndo(progress),{step:6,count:0,done:false});
  assert.deepEqual(tesbihatUndo({step:4,count:0,done:false}),{step:3,count:32,done:false});
  assert.deepEqual(tesbihatUndo(TESBIHAT_START),TESBIHAT_START);
  // Skip: straight to the next step; the last one completes.
  assert.deepEqual(tesbihatSkip({step:2,count:0,done:false}),{step:3,count:0,done:false});
  assert.equal(tesbihatSkip({step:6,count:0,done:false}).done,true);
  assert.equal(tesbihatFraction(TESBIHAT_START),0);
  assert.ok(Math.abs(tesbihatFraction({step:3,count:0,done:false})-5/105)<1e-12);
});

test('only whole progress is restored',()=>{
  assert.ok(isTesbihatProgress({step:3,count:12,done:false}));
  assert.ok(isTesbihatProgress({step:6,count:1,done:true}));
  assert.ok(!isTesbihatProgress({step:3,count:33,done:false}),'a finished step has moved on');
  assert.ok(!isTesbihatProgress({step:7,count:0,done:false}));
  assert.ok(!isTesbihatProgress({step:1.5,count:0,done:false}));
  assert.ok(!isTesbihatProgress(null));
});

test('the free counter: the tesbihat’s words and the salavat, with goals',()=>{
  assert.deepEqual(ZIKIRLER.map(zikir=>zikir.name),
    ['Sübhânallah','Elhamdülillâh','Allâhu Ekber','Lâ ilâhe illallah','Estağfirullah','Salavat']);
  assert.equal(ZIKIRLER[0].arabic,TESBIHAT[3].arabic);
  assert.ok(NAMAZ_DUALARI[2].arabic.startsWith(ZIKIRLER[5].arabic),'the salavat opens Allâhümme Salli');
  assert.deepEqual([...ZIKIR_TARGETS],[33,99,100,0]);
});
