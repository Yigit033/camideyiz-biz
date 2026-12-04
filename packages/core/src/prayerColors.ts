import type {PrayerKey} from './prayer.ts';
import {prayerBadgeInk,prayerDialBadgeInk} from './prayerWheelPresentation.ts';

/**
 * Vakit Renkleri (owner, 04.12.2026): each person paints the six prayer
 * bands of the home dial in the colours they like. Their choice covers the
 * dial, the prayer cards under it and every place that shows a prayer's
 * colour in the app; anything not chosen keeps the app's own colour.
 */
export type PrayerPalette=Readonly<Record<PrayerKey,string>>;
export type PrayerColorChoice=Partial<Record<PrayerKey,string>>;
const KEYS:readonly PrayerKey[]=['imsak','gunes','ogle','ikindi','aksam','yatsi'];

/** The app's own six colours (the widgets keep these). */
export const DEFAULT_PRAYER_PALETTE:PrayerPalette={
  imsak:'#4A86D1',gunes:'#E6C478',ogle:'#22B4E8',ikindi:'#D8933B',aksam:'#C06A3E',yatsi:'#2F4E96',
};

export function isHexColor(value:unknown):value is string{
  return typeof value==='string'&&/^#[0-9A-F]{6}$/.test(value);
}

/** A curated palette: each family in a few tones, every one tested on the
 * dial in both themes. */
export const PRAYER_COLOR_SWATCHES:readonly {hex:string;name:string}[]=[
  {hex:'#1F2F5C',name:'Lacivert'},{hex:'#2F4E96',name:'Gece Mavisi'},{hex:'#3D6FD6',name:'Safir'},
  {hex:'#4A86D1',name:'Gök'},{hex:'#22B4E8',name:'Camgöbeği'},{hex:'#9CC9EE',name:'Buz Mavisi'},
  {hex:'#1FA7A8',name:'Turkuaz'},{hex:'#1E9E77',name:'Zümrüt'},{hex:'#2F7D5B',name:'Çam'},
  {hex:'#8DBF5A',name:'Fıstık'},{hex:'#A6DCC4',name:'Nane'},{hex:'#8A8F4A',name:'Zeytin'},
  {hex:'#E6C478',name:'Altın'},{hex:'#F2D36B',name:'Limon'},{hex:'#E0A83B',name:'Kehribar'},
  {hex:'#D8933B',name:'Bal'},{hex:'#F5C08E',name:'Şeftali'},{hex:'#E07B39',name:'Turuncu'},
  {hex:'#C06A3E',name:'Kiremit'},{hex:'#B8434E',name:'Nar'},{hex:'#D8698A',name:'Gül'},
  {hex:'#F0B8B0',name:'Pudra'},{hex:'#C7A6E0',name:'Leylak'},{hex:'#8C7BD1',name:'Lavanta'},
  {hex:'#7A4E9C',name:'Erguvan'},{hex:'#5B3F8C',name:'Mor'},{hex:'#E9DFC8',name:'Fildişi'},
  {hex:'#C9AE85',name:'Kum'},{hex:'#A8B5C2',name:'Gümüş'},{hex:'#3E4A56',name:'Antrasit'},
];

/** Ready palettes for all six at once. */
export const PRAYER_PALETTE_PRESETS:readonly {id:string;name:string;colors:PrayerPalette}[]=[
  {id:'klasik',name:'Klasik',colors:DEFAULT_PRAYER_PALETTE},
  {id:'altin-saat',name:'Altın Saat',colors:{
    imsak:'#5B3F8C',gunes:'#E0A83B',ogle:'#E6C478',ikindi:'#E07B39',aksam:'#B8434E',yatsi:'#1F2F5C'}},
  {id:'okyanus',name:'Okyanus',colors:{
    imsak:'#1F2F5C',gunes:'#9CC9EE',ogle:'#22B4E8',ikindi:'#1FA7A8',aksam:'#3D6FD6',yatsi:'#2F4E96'}},
  {id:'zumrut',name:'Zümrüt',colors:{
    imsak:'#2F7D5B',gunes:'#E6C478',ogle:'#8DBF5A',ikindi:'#1E9E77',aksam:'#C9AE85',yatsi:'#1F2F5C'}},
  {id:'pastel',name:'Pastel',colors:{
    imsak:'#9CC9EE',gunes:'#F5C08E',ogle:'#A6DCC4',ikindi:'#F0B8B0',aksam:'#C7A6E0',yatsi:'#8C7BD1'}},
];

/** The six colours shown: the person's choice over the app's own. */
export function resolvePrayerPalette(choice:PrayerColorChoice|null|undefined):PrayerPalette{
  const palette={...DEFAULT_PRAYER_PALETTE};
  for(const key of KEYS){
    const hex=choice?.[key];
    if(isHexColor(hex))palette[key]=hex;
  }
  return palette;
}
/** A stored choice is kept only for known prayers with valid colours; the
 * app's own colour is never stored as a choice. */
export function parsePrayerColorChoice(value:unknown):PrayerColorChoice{
  const choice:PrayerColorChoice={};
  if(!value||typeof value!=='object'||Array.isArray(value))return choice;
  for(const key of KEYS){
    const hex=(value as Record<string,unknown>)[key];
    if(isHexColor(hex)&&hex!==DEFAULT_PRAYER_PALETTE[key])choice[key]=hex;
  }
  return choice;
}
export function choosePrayerColor(choice:PrayerColorChoice,key:PrayerKey,hex:string):PrayerColorChoice{
  if(!isHexColor(hex))throw new RangeError('Invalid colour');
  const next={...choice};
  if(hex===DEFAULT_PRAYER_PALETTE[key])delete next[key];else next[key]=hex;
  return next;
}

/**
 * The badge text on a prayer colour. The app's own colours keep the owner's
 * rule (03.12.2026: a dark ink on all six, Yatsı's too). A chosen colour
 * takes whichever ink of its own family reads best, so a dark colour
 * someone picks gets a light ink instead of black on navy.
 */
export function prayerDialBadgeInkFor(key:PrayerKey,hex:string):string{
  return hex===DEFAULT_PRAYER_PALETTE[key]?prayerDialBadgeInk(hex):prayerBadgeInk(hex);
}

// ------------------------------------------------- a colour of one's own

/** Custom colours run on two sliders: hue (0–360) and tone (0 deep … 1
 * light), at one rich saturation, so every pick sits well on the dial. */
const CUSTOM_SATURATION=.62;
const TONE_DARKEST=.28,TONE_LIGHTEST=.74;
export function prayerColorFromHueTone(hue:number,tone:number):string{
  const h=((hue%360)+360)%360,t=Math.min(1,Math.max(0,tone));
  const l=TONE_DARKEST+(TONE_LIGHTEST-TONE_DARKEST)*t,s=CUSTOM_SATURATION;
  const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
  const [r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return '#'+[r,g,b].map(v=>Math.round((v+m)*255).toString(16).padStart(2,'0')).join('').toUpperCase();
}
/** Where a colour sits on the two sliders (to start them at the current one). */
export function prayerColorHueTone(hex:string):{hue:number;tone:number}{
  if(!isHexColor(hex))throw new RangeError('Invalid colour');
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
  let hue=0;
  if(d>0)hue=max===r?60*(((g-b)/d)%6):max===g?60*((b-r)/d+2):60*((r-g)/d+4);
  return {hue:(hue+360)%360,tone:Math.min(1,Math.max(0,(l-TONE_DARKEST)/(TONE_LIGHTEST-TONE_DARKEST)))};
}

// ---------------------------------------------------------- the widgets

/** The widgets' shades of a prayer colour: brighter on their navy cards,
 * deeper on ivory (the boxes' outlines and icons). */
function mixHex(hex:string,target:number,t:number):string{
  return '#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-t)+target*t)
    .toString(16).padStart(2,'0')).join('').toUpperCase();
}
export function prayerWidgetAccent(hex:string,card:'dark'|'light'):string{
  if(!isHexColor(hex))throw new RangeError('Invalid colour');
  return card==='dark'?mixHex(hex,255,.35):mixHex(hex,0,.25);
}
/**
 * Everything the Android widgets paint with, worked out here once (owner,
 * 04.12.2026: the widgets follow the person's colours too). In prayer
 * order: the colour, the ink on it (icons and filled boxes), the dial
 * badge's text, and the outline/icon shades on navy and ivory cards.
 * `custom` marks the prayers whose colour differs from the app's own, the
 * only ones the widgets repaint from this; the rest keep their drawn art.
 */
export type WidgetPrayerPalette={
  v:1;colors:string[];inks:string[];badgeInks:string[];
  accentDark:string[];accentLight:string[];custom:boolean[];
};
export function widgetPrayerPalette(palette:PrayerPalette):WidgetPrayerPalette{
  return {
    v:1,
    colors:KEYS.map(key=>palette[key]),
    inks:KEYS.map(key=>prayerBadgeInk(palette[key])),
    badgeInks:KEYS.map(key=>prayerDialBadgeInkFor(key,palette[key])),
    accentDark:KEYS.map(key=>prayerWidgetAccent(palette[key],'dark')),
    accentLight:KEYS.map(key=>prayerWidgetAccent(palette[key],'light')),
    custom:KEYS.map(key=>palette[key]!==DEFAULT_PRAYER_PALETTE[key]),
  };
}
