import test from 'node:test';
import assert from 'node:assert/strict';
import {POST_PRAYER_ZIKIRS,ZIKIR_SECTIONS} from './postPrayerZikirs.ts';
import {TESBIHAT} from './prayerDevotions.ts';

const byId=(id:string)=>POST_PRAYER_ZIKIRS.find(item=>item.id===id)!;

test('the page\'s 21 steps, in its order, each with its Arabic, reading and meaning',()=>{
  assert.deepEqual(POST_PRAYER_ZIKIRS.map(item=>item.id),[
    'tekbir','istigfar','selam','la-mania','la-havle','einni','subhanallah','elhamdulillah','allahu-ekber',
    'tevhid','ayetel-kursi','ihlas','felak','nas','kelimatillah','ilmen-nafia','istigfar-yuz','tevhid-yuz',
    'subhanallahi-ve-bihamdihi','adede-halkihi','seyyidul-istigfar','ya-hayyu','bike-asbahna','bike-emseyna','afini',
  ]);
  for(const item of POST_PRAYER_ZIKIRS){
    assert.ok(/[؀-ۿ]/.test(item.arabic),item.id+': Arabic');
    assert.ok(item.reading.trim().length>3,item.id+': reading');
    assert.ok(item.meaning.trim().length>3,item.id+': meaning');
    assert.match(item.count,/^\d+( ya da \d+)? kere$/,item.id+': count');
    assert.ok(ZIKIR_SECTIONS.some(section=>section.key===item.section));
    assert.doesNotMatch(item.arabic,/لاَ إِلَهِ|[^ل]اَ|الْمَصِيرَ$/,item.id+': the page\'s slips mended');
  }
  assert.equal(new Set(POST_PRAYER_ZIKIRS.map(item=>item.id)).size,POST_PRAYER_ZIKIRS.length);
});

test('a step the tesbihat has reads exactly as the tesbihat',()=>{
  for(const [id,step] of [['istigfar','istigfar'],['selam','selam'],['subhanallah','subhanallah'],
    ['elhamdulillah','elhamdulillah'],['allahu-ekber','allahu-ekber'],['tevhid','tevhid'],
    ['ayetel-kursi','ayetel-kursi'],['istigfar-yuz','istigfar'],['tevhid-yuz','tevhid']]){
    const source=TESBIHAT.find(item=>item.id===step)!;
    assert.equal(byId(id).arabic,source.arabic,id);
    assert.equal(byId(id).reading,source.reading,id);
    assert.equal(byId(id).meaning,source.meaning,id);
  }
});

test('counts and times as the page gives them',()=>{
  assert.equal(byId('istigfar').count,'3 kere');
  for(const id of ['subhanallah','elhamdulillah','allahu-ekber'])assert.equal(byId(id).count,'33 kere');
  for(const id of ['ihlas','felak','nas','kelimatillah'])
    assert.deepEqual([byId(id).count,byId(id).section],['3 kere','morningEvening']);
  assert.deepEqual([byId('ihlas').sura,byId('felak').sura,byId('nas').sura],[112,113,114]);
  assert.equal(byId('bike-asbahna').when,'Sabah namazından sonra');
  assert.equal(byId('bike-emseyna').when,'Akşam namazından sonra');
  assert.equal(POST_PRAYER_ZIKIRS.filter(item=>item.section==='every').length,11);
});
