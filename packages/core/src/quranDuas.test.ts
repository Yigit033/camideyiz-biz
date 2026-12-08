import test from 'node:test';
import assert from 'node:assert/strict';
import {QURAN_DUAS,quranDuaVerses,type QuranDua} from './quranDuas.ts';

const dua=(over:Partial<QuranDua>):QuranDua=>({id:'t',name:'T',sura:1,ayahFrom:1,ayahTo:1,skip:0,starts:'',reading:'',...over});

test('a dua is cut from its verses on word boundaries only',()=>{
  assert.deepEqual(quranDuaVerses(dua({skip:2}),['a b c d']),['c d']);
  assert.deepEqual(quranDuaVerses(dua({skip:1,keep:2}),['a b c d e']),['b c']);
  assert.deepEqual(quranDuaVerses(dua({ayahTo:3,skip:1,keep:1}),['a b','c d','e f']),['b','c d','e']);
  assert.throws(()=>quranDuaVerses(dua({ayahTo:2}),['a']));
});

test('forty duas, each with its reading, in the order of the mushaf',()=>{
  assert.equal(QURAN_DUAS.length,40);
  const order=QURAN_DUAS.map(item=>item.sura*1000+item.ayahFrom);
  assert.deepEqual(order,[...order].sort((a,b)=>a-b));
  for(const item of QURAN_DUAS){
    assert.ok(item.reading.length>8&&item.name.length>2,item.id);
    assert.doesNotMatch(item.note??'',/[A-Z_]{4,}/,item.id+': no code words in the note');
  }
  const zalemtu=QURAN_DUAS.find(item=>item.id==='rabbi-inni-zalemtu-nefsi')!;
  assert.deepEqual([zalemtu.skip,zalemtu.keep],[1,6],'28/16 ends on "fağfir lî"');
});
