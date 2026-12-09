import test from 'node:test';
import assert from 'node:assert/strict';
import {EZAN_DUALARI} from './ezanDualari.ts';

test('the three ezan duas of the page (hadiths 3, 4 and 5), whole and mended',()=>{
  assert.deepEqual(EZAN_DUALARI.map(dua=>dua.id),['vesile','sehadet','aksam']);
  assert.deepEqual(EZAN_DUALARI.map(dua=>dua.source),['Buhârî, Ezân 8','Müslim, Salât 13; Ebû Dâvûd, 525','Ebû Dâvûd, 530']);
  for(const dua of EZAN_DUALARI){
    for(const field of [dua.name,dua.when,dua.hadith,dua.arabic,dua.reading,dua.meaning])
      assert.ok(field.trim().length>3,dua.id);
    assert.doesNotMatch(dua.arabic,/مَحْمُدًانِ|وَبَمُحَمَّدٍ|ۤ/,dua.id+': the page\'s slips mended');
    assert.doesNotMatch(dua.reading,/fağfîr/,dua.id);
  }
  assert.match(EZAN_DUALARI[0].arabic,/مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ$/);
});
