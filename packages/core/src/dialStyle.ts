import type {PrayerKey} from './prayer.ts';
import {
  PRAYER_COLOR_SWATCHES,isHexColor,type PrayerInks,type PrayerPalette,
} from './prayerColors.ts';
import {DIAL_BADGE_HALO,prayerBadgeInk,prayerDialBadgeHalo} from './prayerWheelPresentation.ts';

/**
 * The dial's own look (owner, 06.12.2026: "herkes kendine göre bir görsel
 * oluşturmuş olur"). Every piece follows the app ("Otomatik") until the
 * person picks a colour or a font of their own:
 * - per prayer: the name/clock card, its text, the text's outline, the
 *   card's border and the prayer's icon on the band;
 * - for the whole dial: the countdown ("Öğleye kalan" and its clock) and
 *   the kerahet lines, each a colour and a font; the minaret; the gold ring
 *   round it; the kerahet ring.
 * Only what differs from Otomatik is stored.
 */
const KEYS:readonly PrayerKey[]=['imsak','gunes','ogle','ikindi','aksam','yatsi'];

export type DialBadgePart='card'|'text'|'outline'|'border'|'icon';
export const DIAL_BADGE_PARTS:readonly DialBadgePart[]=['card','text','outline','border','icon'];
export type DialBadgeStyle=Partial<Record<DialBadgePart,string>>;

export type DialCenterPart='countdown'|'kerahet'|'minaret'|'ring'|'kerahetRing';
export const DIAL_CENTER_PARTS:readonly DialCenterPart[]=['countdown','kerahet','minaret','ring','kerahetRing'];

/** The two text lines of the centre that take a font of one's own. */
export type DialTextPart='countdown'|'kerahet';
export type DialFont='classic'|'modern'|'condensed'|'light';
/** Klasik is the app's own (serif); the others are the phone's own faces,
 * so nothing is downloaded. */
export const DIAL_FONTS:readonly {id:DialFont;name:string}[]=[
  {id:'classic',name:'Klasik'},{id:'modern',name:'Modern'},
  {id:'condensed',name:'Dar'},{id:'light',name:'İnce'},
];

export type DialStyle={
  badges:Partial<Record<PrayerKey,DialBadgeStyle>>;
  colors:Partial<Record<DialCenterPart,string>>;
  fonts:Partial<Record<DialTextPart,DialFont>>;
};
export const DEFAULT_DIAL_STYLE:DialStyle=Object.freeze({badges:{},colors:{},fonts:{}}) as DialStyle;

/** The colours offered for the dial's pieces: white and black first (the
 * outlines), then the prayer palette. */
export const DIAL_STYLE_SWATCHES:readonly {hex:string;name:string}[]=[
  {hex:'#FFFFFF',name:'Beyaz'},{hex:'#000000',name:'Siyah'},...PRAYER_COLOR_SWATCHES,
];

/** "Siyah üstüne beyaz kontur ya da beyaz üstüne siyah kontur": the two
 * text looks that read on any card. */
export const DIAL_TEXT_PRESETS:readonly {id:string;name:string;text:string;outline:string}[]=[
  {id:'black-white',name:'Siyah yazı · beyaz kontur',text:'#000000',outline:'#FFFFFF'},
  {id:'white-black',name:'Beyaz yazı · siyah kontur',text:'#FFFFFF',outline:'#000000'},
];

/** A chosen outline is opaque and a little wider than the app's own halo. */
export const DIAL_TEXT_OUTLINE=.2;
/** The app's card border, and a chosen one (wider, so its colour shows). */
export const DIAL_BADGE_BORDER={color:'rgba(8,26,38,.56)',width:.8,chosenWidth:1.2} as const;

function isFont(value:unknown):value is DialFont{
  return DIAL_FONTS.some(font=>font.id===value);
}
function record(value:unknown):Record<string,unknown>|null{
  return value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;
}

/** A stored style: anything unknown or malformed is dropped piece by piece,
 * never the whole style. */
export function parseDialStyle(value:unknown):DialStyle{
  const style:DialStyle={badges:{},colors:{},fonts:{}};
  const o=record(value);
  if(!o)return style;
  const badges=record(o.badges);
  for(const key of KEYS){
    const badge=record(badges?.[key]);
    if(!badge)continue;
    const kept:DialBadgeStyle={};
    for(const part of DIAL_BADGE_PARTS)if(isHexColor(badge[part]))kept[part]=badge[part] as string;
    if(Object.keys(kept).length)style.badges[key]=kept;
  }
  const colors=record(o.colors);
  for(const part of DIAL_CENTER_PARTS)if(isHexColor(colors?.[part]))style.colors[part]=colors![part] as string;
  const fonts=record(o.fonts);
  for(const part of ['countdown','kerahet'] as const){
    const font=fonts?.[part];
    if(isFont(font)&&font!=='classic')style.fonts[part]=font;
  }
  return style;
}

/** One piece of one prayer's card: a colour, or null for Otomatik. */
export function setDialBadgeColor(style:DialStyle,key:PrayerKey,part:DialBadgePart,hex:string|null):DialStyle{
  if(hex!==null&&!isHexColor(hex))throw new RangeError('Invalid colour');
  const badge={...style.badges[key]};
  if(hex===null)delete badge[part];else badge[part]=hex;
  const badges={...style.badges};
  if(Object.keys(badge).length)badges[key]=badge;else delete badges[key];
  return {...style,badges};
}
/** One of the text looks that read on any card, on one prayer's card. */
export function applyDialTextPreset(style:DialStyle,key:PrayerKey,presetId:string):DialStyle{
  const preset=DIAL_TEXT_PRESETS.find(item=>item.id===presetId);
  if(!preset)throw new RangeError('Unknown text preset');
  return setDialBadgeColor(setDialBadgeColor(style,key,'text',preset.text),key,'outline',preset.outline);
}
/** The card of one prayer on all six (its Otomatik pieces too). */
export function copyDialBadgeToAll(style:DialStyle,key:PrayerKey):DialStyle{
  const source=style.badges[key];
  const badges:DialStyle['badges']={};
  if(source)for(const other of KEYS)badges[other]={...source};
  return {...style,badges};
}
export function setDialColor(style:DialStyle,part:DialCenterPart,hex:string|null):DialStyle{
  if(hex!==null&&!isHexColor(hex))throw new RangeError('Invalid colour');
  const colors={...style.colors};
  if(hex===null)delete colors[part];else colors[part]=hex;
  return {...style,colors};
}
export function setDialFont(style:DialStyle,part:DialTextPart,font:DialFont):DialStyle{
  if(!isFont(font))throw new RangeError('Unknown font');
  const fonts={...style.fonts};
  if(font==='classic')delete fonts[part];else fonts[part]=font;
  return {...style,fonts};
}
/** One prayer's card back to Otomatik. */
export function resetDialBadge(style:DialStyle,key:PrayerKey):DialStyle{
  const badges={...style.badges};
  delete badges[key];
  return {...style,badges};
}
export function isDefaultDialStyle(style:DialStyle):boolean{
  return !Object.keys(style.badges).length&&!Object.keys(style.colors).length&&!Object.keys(style.fonts).length;
}

export type ResolvedDialBadge={
  card:string;text:string;
  /** The outline round the letters and its width in em of the font. */
  outline:string;outlineWidth:number;
  border:string;borderWidth:number;
  /** The prayer's icon on the band. */
  icon:string;
};
/**
 * What one prayer's card is painted with. Otomatik keeps the app's rule:
 * the card in the prayer's colour, the text in the ink chosen for it (Kart
 * yazısı), the thin halo, the one dark border, the icon in the badge ink.
 * A card colour of one's own brings its own readable ink while the text is
 * Otomatik.
 */
export function resolveDialBadge(key:PrayerKey,palette:PrayerPalette,inks:PrayerInks,style:DialStyle):ResolvedDialBadge{
  const chosen=style.badges[key]??{};
  const card=chosen.card??palette[key];
  const text=chosen.text??(chosen.card?prayerBadgeInk(chosen.card):inks[key].badge);
  return {
    card,text,
    outline:chosen.outline??prayerDialBadgeHalo(text),
    outlineWidth:chosen.outline?DIAL_TEXT_OUTLINE:DIAL_BADGE_HALO,
    border:chosen.border??DIAL_BADGE_BORDER.color,
    borderWidth:chosen.border?DIAL_BADGE_BORDER.chosenWidth:DIAL_BADGE_BORDER.width,
    icon:chosen.icon??inks[key].badge,
  };
}

function mix(hex:string,toward:string,t:number):string{
  return '#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-t)+
    parseInt(toward.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('').toUpperCase();
}

/** The kerahet ring's colours: the app's own, or the person's colour in
 * the same three states (deep while it lasts, lighter in the 20-minute
 * notice, quiet otherwise). */
export type KerahetRingColors={
  active:string;approaching:string;inactive:string;
  glowActive:string;glowApproaching:string;
  innerActive:string;innerApproaching:string;innerInactive:string;
  rimActive:string;rimApproaching:string;
};
export const DEFAULT_KERAHET_RING_COLORS:Readonly<KerahetRingColors>={
  active:'#B32E49',approaching:'#E3A34E',inactive:'#A15B5E',
  glowActive:'#8E2639',glowApproaching:'#B97032',
  innerActive:'#C0304F',innerApproaching:'#E3A94E',innerInactive:'#A74F58',
  rimActive:'#9B3546',rimApproaching:'#C78A38',
};
export function kerahetRingColors(hex:string|undefined):KerahetRingColors{
  if(hex===undefined)return {...DEFAULT_KERAHET_RING_COLORS};
  if(!isHexColor(hex))throw new RangeError('Invalid colour');
  const approaching=mix(hex,'#FFFFFF',.28),inactive=mix(hex,'#7A7A7A',.4);
  return {
    active:hex,approaching,inactive,
    glowActive:mix(hex,'#000000',.2),glowApproaching:mix(approaching,'#000000',.2),
    innerActive:hex,innerApproaching:approaching,innerInactive:inactive,
    rimActive:mix(hex,'#000000',.12),rimApproaching:approaching,
  };
}

/** A minaret of one's own colour: the stone in that colour, shaded as a
 * cylinder like the app's (dark edge, light, the colour, darker edge); the
 * gilded alem and the lead roofs stay as they are. */
export type MinaretTone={stone:[string,string,string,string];edge:string;niche:string;course:string};
export function minaretTone(hex:string):MinaretTone{
  if(!isHexColor(hex))throw new RangeError('Invalid colour');
  return {
    stone:[mix(hex,'#000000',.3),mix(hex,'#FFFFFF',.55),hex,mix(hex,'#000000',.42)],
    edge:mix(hex,'#000000',.55),niche:mix(hex,'#000000',.62),course:mix(hex,'#000000',.48),
  };
}

/**
 * The cards on the dial widgets (owner, 06.12.2026: the widgets keep the
 * home dial's look): per prayer, in prayer order, the card, its text and
 * the icon as painted, and a border or an outline of one's own ("" for the
 * app's own). Absent while every card is Otomatik, so the widgets keep
 * their palette as before.
 */
export type WidgetDialBadges={cards:string[];texts:string[];icons:string[];borders:string[];outlines:string[]};
export function widgetDialBadges(palette:PrayerPalette,inks:PrayerInks,style:DialStyle):WidgetDialBadges|undefined{
  if(!Object.keys(style.badges).length)return undefined;
  const badges=KEYS.map(key=>resolveDialBadge(key,palette,inks,style));
  return {
    cards:badges.map(badge=>badge.card),
    texts:badges.map(badge=>badge.text),
    icons:badges.map(badge=>badge.icon),
    borders:KEYS.map(key=>style.badges[key]?.border??''),
    outlines:KEYS.map(key=>style.badges[key]?.outline??''),
  };
}
