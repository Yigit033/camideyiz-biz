import test from 'node:test';
import assert from 'node:assert/strict';
import {QURAN_SURAS} from './quranSuras.ts';
import {REMINDER_VERSES,reminderVerseFor,reminderVerseMeal} from './quranReminderVerses.ts';

test('reminder verses are real, ordered ranges',()=>{
  for(const verse of REMINDER_VERSES){
    const sura=QURAN_SURAS[verse.sura-1];
    assert.ok(sura&&verse.ayah>=1&&verse.ayah<=verse.ayahTo&&verse.ayahTo<=sura.ayahs,
      verse.sura+':'+verse.ayah+'-'+verse.ayahTo);
  }
});
test('a reminder always carries the same verse',()=>{
  const key='ayet:2026-12-09:ikindi:after:15';
  assert.deepEqual(reminderVerseFor(key),reminderVerseFor(key));
  assert.ok(REMINDER_VERSES.includes(reminderVerseFor(key)));
});
test('a meal shared by several verses is read once',()=>{
  const meal=['A.','B ve C.','B ve C.','D.'];
  assert.equal(reminderVerseMeal({sura:1,ayah:2,ayahTo:4},meal),'B ve C. D.');
  assert.throws(()=>reminderVerseMeal({sura:1,ayah:4,ayahTo:5},meal));
});
