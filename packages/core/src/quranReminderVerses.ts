/**
 * Ayet-i Kerime reminders (owner, Notlar-2 §11: "Her vakit öncesi ya da
 * sonrası rastgele bir ayet gidecek isteyene"). A truly random verse is often
 * the middle of a story or of a sentence that reads wrongly on its own, so
 * the draw is made from these verses and passages: each reads whole by
 * itself in the Diyanet İşleri meal, none longer than a notification can
 * show, and none cut inside a meal the Diyanet gives for several verses
 * together. The text itself always comes from the app's Qur'an (Tanzil
 * Arabic, Diyanet meal); scripts/verify-quran-data.mjs checks every entry.
 */
const REFS=
  '1:1-7 2:21 2:43 2:45-46 2:110 2:115 2:152 2:153 2:163 2:186 2:238 2:245 2:261 2:263 2:269 '+
  '2:274 2:277 3:8 3:18 3:31 3:92 3:104 3:133 3:139 3:185 3:190 3:194 4:28 4:86 4:103 4:110 '+
  '4:147 6:17 6:103 6:160 7:23 7:31 7:55 7:56 7:199 7:204 7:205 8:2-3 8:28 8:46 9:51 9:105 '+
  '9:119 9:128 9:129 10:57 10:62 10:107 11:6 11:114 11:115 13:28 14:7 14:31 14:40 14:41 '+
  '15:98-99 16:18 16:53 16:90 16:97 16:114 16:125 16:128 17:36 17:37 17:44 17:53 17:78 17:79 '+
  '17:80 17:82 18:23-24 18:46 18:109 20:14 20:130 20:132 21:35 21:107 22:77 23:1 23:97-98 '+
  '23:118 25:58 25:63 29:2-3 29:45 29:57 30:17-18 30:21 31:13 31:17 31:18 31:19 33:21 '+
  '33:41-42 33:56 33:70-71 35:15 39:9 39:10 39:53 40:55 40:60 41:34 42:43 49:6 49:10 49:13 '+
  '50:16 50:39 51:56 55:60 57:4 59:18 59:19 59:22 61:2-3 62:9 62:10 63:9 64:11 64:15 64:16 '+
  '67:2 67:13-14 68:4 76:25 79:40-41 87:14-15 89:27-30 93:5 93:9-11 94:5-6 94:7-8 96:1-5 '+
  '99:7-8 103:1-3 108:1-3 110:1-3 112:1-4 113:1-5 114:1-6';

export type ReminderVerse={sura:number;ayah:number;ayahTo:number};
export const REMINDER_VERSES:readonly ReminderVerse[]=REFS.split(' ').map(ref=>{
  const [sura,range]=ref.split(':');
  const [from,to]=range.split('-');
  return {sura:Number(sura),ayah:Number(from),ayahTo:Number(to??from)};
});

/** FNV-1a of the reminder's key: the same reminder always carries the same
 * verse (rescheduling never reshuffles it), different ones spread evenly. */
export function reminderVerseFor(key:string):ReminderVerse{
  let hash=0x811c9dc5;
  for(const char of key){
    hash^=char.codePointAt(0)!;
    hash=Math.imul(hash,0x01000193)>>>0;
  }
  return REMINDER_VERSES[hash%REMINDER_VERSES.length];
}

/** The meal of a reminder verse from a sura's meal list, each Diyanet meal
 * once even where it covers several verses. */
export function reminderVerseMeal(verse:ReminderVerse,meal:readonly string[]):string{
  const parts:string[]=[];
  for(let i=verse.ayah;i<=verse.ayahTo;i++){
    const text=meal[i-1];
    if(text===undefined)throw new RangeError('Verse out of range: '+verse.sura+':'+i);
    if(parts[parts.length-1]!==text)parts.push(text);
  }
  return parts.join(' ');
}
