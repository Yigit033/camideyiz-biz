import test from 'node:test';
import assert from 'node:assert/strict';
import {RELIGIOUS_DAYS} from './religiousDays.ts';
import {
  THREE_MONTHS_PARTS,gregorianSpan,hijriParts,threeMonthsSeasonFor,threeMonthsSeasons,
} from './threeMonths.ts';

test('the 1448 season: eight rows, Hijri then Gregorian, straight from the Diyanet rows',()=>{
  const season=threeMonthsSeasonFor('2026-12-08');
  assert.ok(season);
  assert.equal(season.hijriYear,1448);
  assert.equal(season.years,'2026–2027');
  assert.deepEqual(season.rows.map(r=>r.title),[...THREE_MONTHS_PARTS]);
  assert.deepEqual(season.rows.map(r=>[r.hijri,r.gregorian]),[
    ['1 Receb 1448','10 Aralık 2026 Perşembe'],
    ['1 Receb 1448','10 Aralık 2026 Perşembe'],
    ['26 Receb 1448','4 Ocak 2027 Pazartesi'],
    ['14 Şaban 1448','22 Ocak 2027 Cuma'],
    ['1 Ramazan 1448','8 Şubat 2027 Pazartesi'],
    ['26 Ramazan 1448','5 Mart 2027 Cuma'],
    ['29 Ramazan 1448','8 Mart 2027 Pazartesi'],
    ['1–3 Şevval 1448','9–11 Mart 2027'],
  ]);
  for(let i=1;i<season.rows.length;i++)
    assert.ok(season.rows[i].dateISO>=season.rows[i-1].dateISO,'chronological');
  assert.equal(season.startISO,'2026-12-10');
  assert.equal(season.endISO,'2027-03-11');
  assert.equal(new Set(season.rows.map(r=>r.id)).size,8);
});

test('only complete seasons: 1447 lacks its December 2025 days, 1449 its 2028 days',()=>{
  assert.deepEqual(threeMonthsSeasons().map(s=>s.hijriYear),[1448]);
  // Every row of a season comes from a published row of the same Hijri year.
  for(const row of threeMonthsSeasons()[0].rows.filter(r=>r.kind!=='bayram'))
    assert.ok(RELIGIOUS_DAYS.some(d=>d.id===row.id&&d.hijri===row.hijri));
  // A season missing one day is never shown.
  const withoutBerat=RELIGIOUS_DAYS.filter(d=>!(d.title==='Berat Kandili'&&d.hijri.endsWith('1448')));
  assert.deepEqual(threeMonthsSeasons(withoutBerat),[]);
  assert.equal(threeMonthsSeasonFor('2026-12-08',withoutBerat),null);
});

test('the running season stays until its bayram ends, then the last one stays',()=>{
  assert.equal(threeMonthsSeasonFor('2027-03-11')?.hijriYear,1448);
  assert.equal(threeMonthsSeasonFor('2027-06-01')?.hijriYear,1448);
});

test('Hijri parts and Gregorian spans',()=>{
  assert.deepEqual(hijriParts('26 Receb 1448'),{day:26,month:'Receb',year:1448});
  assert.equal(hijriParts('Receb'),null);
  assert.equal(gregorianSpan('2027-03-09','2027-03-11'),'9–11 Mart 2027');
  assert.equal(gregorianSpan('2027-03-30','2027-04-01'),'30 Mart – 1 Nisan 2027');
  assert.equal(gregorianSpan('2027-12-31','2028-01-02'),'31 Aralık 2027 – 2 Ocak 2028');
});
