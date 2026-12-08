import test from 'node:test';
import assert from 'node:assert/strict';
import {foldSuraName,mealGroups,quranPlace,quranPlaceFromQuery,quranPlaceFromReference,quranRoute,quranSura,searchSuras,splitBesmele} from './quranReader.ts';
import {QURAN_SURAS} from './quranSuras.ts';

test('the 114 suras and their 6236 verses, named as Diyanet writes them',()=>{
  assert.equal(QURAN_SURAS.length,114);
  assert.equal(QURAN_SURAS.reduce((sum,sura)=>sum+sura.ayahs,0),6236);
  assert.deepEqual(QURAN_SURAS.map(sura=>sura.n),Array.from({length:114},(_,i)=>i+1));
  assert.equal(quranSura(1)?.name,'Fâtiha');
  assert.equal(quranSura(2)?.ayahs,286);
  assert.equal(quranSura(114)?.name,'Nâs');
  assert.equal(quranSura(0),null);
  assert.equal(quranSura(115),null);
});

test('a reference from the daily verse opens its verse in the app',()=>{
  assert.deepEqual(quranPlaceFromReference('Tahrim, 66/6'),{sura:66,ayah:6,ayahTo:6});
  assert.deepEqual(quranPlaceFromReference('Bakara, 2/45-46'),{sura:2,ayah:45,ayahTo:46});
  assert.deepEqual(quranPlaceFromReference('Bakara 2 / 45 – 46'),{sura:2,ayah:45,ayahTo:46});
  assert.equal(quranPlaceFromReference('Fâtiha, 1/8'),null);
  assert.equal(quranPlaceFromReference('115/1'),null);
  assert.equal(quranPlaceFromReference('Hadis'),null);
  assert.deepEqual(quranPlace(1,5,99),{sura:1,ayah:5,ayahTo:7});
  assert.deepEqual(quranPlace(1,5,2),{sura:1,ayah:5,ayahTo:5});
  assert.equal(quranRoute({sura:66,ayah:6,ayahTo:6}),'/kuran?sure=66&ayet=6');
  assert.equal(quranRoute({sura:2,ayah:45,ayahTo:46}),'/kuran?sure=2&ayet=45&son=46');
});

test('the besmele stands once above a sura, from the text\'s own letters',()=>{
  const besmele='بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';
  assert.deepEqual(splitBesmele(114,besmele+' قُلْ أَعُوذُ بِرَبِّ النَّاسِ'),{besmele,verse:'قُلْ أَعُوذُ بِرَبِّ النَّاسِ'});
  const tin='بِّسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ وَالتِّينِ وَالزَّيْتُونِ';
  assert.equal(splitBesmele(95,tin).besmele+' '+splitBesmele(95,tin).verse,tin);
  assert.deepEqual(splitBesmele(1,besmele),{besmele:null,verse:besmele});
  assert.deepEqual(splitBesmele(9,'بَرَاءَةٌ'),{besmele:null,verse:'بَرَاءَةٌ'});
});

test('a meal repeated over consecutive verses is shown once, with its range',()=>{
  assert.deepEqual(mealGroups(['a','b','b','b','c','a']),[
    {from:1,to:1,text:'a'},{from:2,to:4,text:'b'},{from:5,to:5,text:'c'},{from:6,to:6,text:'a'},
  ]);
  assert.deepEqual(mealGroups([]),[]);
});

test('the sura list finds a sura by its number or any spelling of its name',()=>{
  assert.equal(searchSuras('').length,114);
  assert.deepEqual(searchSuras('fatiha').map(sura=>sura.n),[1]);
  assert.deepEqual(searchSuras('FÂTİHA').map(sura=>sura.n),[1]);
  assert.deepEqual(searchSuras('ali imran').map(sura=>sura.n),[3]);
  assert.deepEqual(searchSuras('yasin').map(sura=>sura.n),[36]);
  assert.deepEqual(searchSuras('mulk').map(sura=>sura.n),[67]);
  assert.deepEqual(searchSuras('ihlas').map(sura=>sura.n),[112]);
  assert.deepEqual(searchSuras('11').map(sura=>sura.n),[11,110,111,112,113,114]);
  assert.deepEqual(searchSuras('zzz'),[]);
  assert.equal(foldSuraName('Mü’minûn'),'muminun');
});

test('a verse typed as "2:255" opens straight at it',()=>{
  assert.deepEqual(quranPlaceFromQuery('2:255'),{sura:2,ayah:255,ayahTo:255});
  assert.deepEqual(quranPlaceFromQuery(' 36 / 1 '),{sura:36,ayah:1,ayahTo:1});
  assert.deepEqual(quranPlaceFromQuery('2 255'),{sura:2,ayah:255,ayahTo:255});
  assert.equal(quranPlaceFromQuery('2:300'),null);
  assert.equal(quranPlaceFromQuery('Bakara'),null);
});
