import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseDiyanetDailyContent,kuranVerseUrl,verseUrlFromReference,isDiyanetUrl,
  isWisdomItem,isDailyWisdom,DIYANET_DAILY_CONTENT_URL,HADISLERLE_ISLAM_URL,KURAN_PORTAL_URL,
  dayOfYearISO,isDiyanetContentForDate,
} from './dailyWisdom.ts';

/** diyanet.gov.tr's answer on 3 December 2026 (dayOfYear 337), verbatim. */
const DIYANET_3_DECEMBER_2026={
  dayOfYear:337,language:'tr-TR',items:[
    {contentTypeCode:'ayet',contentTypeName:'Ayet-i Kerime',
      title:'Ey iman edenler! Kendinizi ve ailenizi, yakıtı insanlar ve taşlar olan ateşten koruyun…',
      arTitle:null,description:null,source:'(Tahrim, 66/6)',sourceUrl:null},
    {contentTypeCode:'hadis',contentTypeName:'Hadis-i Şerif',
      title:'Müminin işi tuhaftır, her işi hayırdır. Bu, yalnız mümine özgü bir şeydir. Sevindirici bir işle karşılaşsa şükreder, o iş kendisi hakkında hayırlı olur.\nÜzücü bir işle karşılaşsa sabreder, kendisi için hayırlı olur.',
      arTitle:null,description:null,source:'(Müslim, “Zühd”, 64)',sourceUrl:null},
    {contentTypeCode:'dua',contentTypeName:'Dua',
      title:'"Kur’an’ı; kalplerimizin gıdası, ruhlarımızın şifası, kabirlerimizin ziyası, maddî ve manevî dertlerimizin devası eyle Allah’ım.',
      arTitle:null,description:null,source:null,sourceUrl:null},
  ],
};

test('reads the day\'s verse and hadith from diyanet.gov.tr with links to read more',()=>{
  assert.equal(DIYANET_DAILY_CONTENT_URL,'https://www.diyanet.gov.tr/proxy/home/daily-content?lang=tr-TR');
  const day=parseDiyanetDailyContent(DIYANET_3_DECEMBER_2026,'2026-12-03');
  assert.equal(day.dateISO,'2026-12-03');
  assert.equal(day.verse.kind,'verse');
  assert.equal(day.verse.text,'Ey iman edenler! Kendinizi ve ailenizi, yakıtı insanlar ve taşlar olan ateşten koruyun…');
  assert.equal(day.verse.reference,'Tahrim, 66/6');
  // Diyanet sends no link: the verse opens in its Kur'an portal with its meal.
  assert.equal(day.verse.sourceUrl,'https://kuran.diyanet.gov.tr/kuran?sure=66&ayet=6&mode=kuran-meal');
  assert.equal(day.hadith.kind,'hadith');
  assert.equal(day.hadith.reference,'Müslim, “Zühd”, 64');
  assert.ok(day.hadith.text.includes('\nÜzücü bir işle'),'line breaks kept');
  assert.equal(day.hadith.sourceUrl,HADISLERLE_ISLAM_URL);
  assert.ok(isDailyWisdom(day));
  // Same content, same ids (favourites stay saved); verse and hadith differ.
  assert.equal(parseDiyanetDailyContent(DIYANET_3_DECEMBER_2026,'2026-12-03').verse.id,day.verse.id);
  assert.notEqual(day.verse.id,day.hadith.id);
  assert.match(day.verse.id,/^verse-[0-9a-z]+$/);
});

test('a link Diyanet sends is used when it is on diyanet.gov.tr, never otherwise',()=>{
  const withLinks=structuredClone(DIYANET_3_DECEMBER_2026);
  withLinks.items[0].sourceUrl="https://kuran.diyanet.gov.tr/mushaf/kuran-meal-2/En'%C3%A2m-suresi-6/ayet-164/diyanet-isleri-baskanligi-meali-1" as never;
  withLinks.items[1].sourceUrl='https://evil.example/diyanet.gov.tr' as never;
  const day=parseDiyanetDailyContent(withLinks,'2026-12-03');
  assert.equal(day.verse.sourceUrl,withLinks.items[0].sourceUrl);
  assert.equal(day.hadith.sourceUrl,HADISLERLE_ISLAM_URL);
  assert.ok(isDiyanetUrl('https://www.diyanet.gov.tr/tr-TR/'));
  assert.ok(!isDiyanetUrl('http://kuran.diyanet.gov.tr/kuran'),'https only');
  assert.ok(!isDiyanetUrl('https://diyanet.gov.tr.evil.example/'));
  assert.ok(!isDiyanetUrl('javascript:alert(1)'));
});

test('verse links come from the reference',()=>{
  assert.equal(kuranVerseUrl(2,255),KURAN_PORTAL_URL+'?sure=2&ayet=255&mode=kuran-meal');
  assert.equal(verseUrlFromReference('Bakara, 2/45-46'),KURAN_PORTAL_URL+'?sure=2&ayet=45&mode=kuran-meal');
  assert.equal(verseUrlFromReference("En'âm, 6 / 164"),KURAN_PORTAL_URL+'?sure=6&ayet=164&mode=kuran-meal');
  assert.equal(verseUrlFromReference('Tahrim'),null);
  assert.equal(verseUrlFromReference('Sure 115/1'),null);
  assert.throws(()=>kuranVerseUrl(0,1));
  assert.throws(()=>kuranVerseUrl(1,0));
  // A verse whose reference carries no numbers still links to the portal.
  const vague=structuredClone(DIYANET_3_DECEMBER_2026);
  vague.items[0].source='(Tahrim Suresi)';
  assert.equal(parseDiyanetDailyContent(vague,'2026-12-03').verse.sourceUrl,KURAN_PORTAL_URL);
});

test('text reads as Diyanet wrote it',()=>{
  const quoted=structuredClone(DIYANET_3_DECEMBER_2026);
  quoted.items[0].title='  "Sabredin; Allah sabredenlerle beraberdir.\r\n\r\n\r\n  ';
  quoted.items[1].title='“Kolaylaştırın, zorlaştırmayın.”';
  const day=parseDiyanetDailyContent(quoted,'2026-12-03');
  assert.equal(day.verse.text,'Sabredin; Allah sabredenlerle beraberdir.','a stray opening quote goes');
  assert.equal(day.hadith.text,'“Kolaylaştırın, zorlaştırmayın.”','a closed quotation stays');
});

test('a malformed answer throws, so the app keeps what it had',()=>{
  for(const bad of [null,[],'html',{},{items:{}},{items:[]},
    {items:[DIYANET_3_DECEMBER_2026.items[0]]},
    {items:[{...DIYANET_3_DECEMBER_2026.items[0],title:42},DIYANET_3_DECEMBER_2026.items[1]]},
    {items:[DIYANET_3_DECEMBER_2026.items[0],{...DIYANET_3_DECEMBER_2026.items[1],source:null}]},
    {items:[{...DIYANET_3_DECEMBER_2026.items[0],title:'x'.repeat(4001)},DIYANET_3_DECEMBER_2026.items[1]]},
  ])assert.throws(()=>parseDiyanetDailyContent(bad,'2026-12-03'));
  assert.throws(()=>parseDiyanetDailyContent(DIYANET_3_DECEMBER_2026,'2026-14-40'));
});

test('stored items are used only while whole',()=>{
  const day=parseDiyanetDailyContent(DIYANET_3_DECEMBER_2026,'2026-12-03');
  assert.ok(isWisdomItem(day.verse));
  assert.ok(!isWisdomItem({...day.verse,sourceUrl:'https://example.com/'}));
  assert.ok(!isWisdomItem({...day.verse,kind:'dua'}));
  assert.ok(!isWisdomItem({...day.verse,text:''}));
  assert.ok(!isDailyWisdom({...day,verse:day.hadith}),'a hadith never stands in for the verse');
  assert.ok(!isDailyWisdom({...day,dateISO:'yesterday'}));
  assert.ok(!isDailyWisdom(null));
});

test('content Diyanet labels for another day is not kept as the current day',()=>{
  assert.equal(dayOfYearISO('2026-12-03'),337,'Diyanet answered 337 on 3 December 2026');
  assert.equal(dayOfYearISO('2026-01-01'),1);
  assert.equal(dayOfYearISO('2028-12-31'),366);
  const day=parseDiyanetDailyContent(DIYANET_3_DECEMBER_2026,'2026-12-03');
  assert.equal(day.dayOfYear,337);
  assert.ok(isDiyanetContentForDate(day,'2026-12-03'));
  // Just after midnight Diyanet may still serve yesterday's pair.
  const late=parseDiyanetDailyContent(DIYANET_3_DECEMBER_2026,'2026-12-04');
  assert.ok(!isDiyanetContentForDate(late,'2026-12-04'));
  // Without a day number the content is taken as today's.
  const {dayOfYear,...undated}=DIYANET_3_DECEMBER_2026;
  assert.equal(dayOfYear,337);
  assert.ok(isDiyanetContentForDate(parseDiyanetDailyContent(undated,'2026-12-04'),'2026-12-04'));
  assert.equal(parseDiyanetDailyContent({...DIYANET_3_DECEMBER_2026,dayOfYear:'x'},'2026-12-03').dayOfYear,null);
});
