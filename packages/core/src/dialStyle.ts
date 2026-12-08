import type {PrayerKey} from './prayer.ts';
import {
  PRAYER_COLOR_SWATCHES,isHexColor,type PrayerInks,type PrayerPalette,
} from './prayerColors.ts';
import {
  DIAL_BADGE_HALO,dialLook,prayerBadgeInk,prayerDialBadgeHalo,type DialMode,
} from './prayerWheelPresentation.ts';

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
 *
 * Four dials (owner, 06.12.2026, 07.12.2026; Notlar-2, 08.12.2026): Halka
 * (the coloured band) or Çember (the band gone, the cards round the rim),
 * each on a Daire or an Elips, one tap apart on the home screen. The two
 * Halka dials share the band's cards, the two Çember dials theirs (the same
 * card on a round or an oval rim), so neither look repaints the other. The centre (countdown, kerahet lines, minaret, rings) is the
 * same in all three and is styled once.
 */
const KEYS:readonly PrayerKey[]=['imsak','gunes','ogle','ikindi','aksam','yatsi'];

export type DialBadgePart='card'|'text'|'outline'|'border'|'icon';
export const DIAL_BADGE_PARTS:readonly DialBadgePart[]=['card','text','outline','border','icon'];
export type DialBadgeStyle=Partial<Record<DialBadgePart,string>>;

/** The centre's pieces. Owner (08.12.2026, Notlar-2 §3): the location
 * line under the countdown ("Merkezde ne boyansın? Altında Konum"). */
export type DialCenterPart='countdown'|'kerahet'|'location'|'minaret'|'ring'|'kerahetRing';
export const DIAL_CENTER_PARTS:readonly DialCenterPart[]=['countdown','kerahet','location','minaret','ring','kerahetRing'];

/** The text lines of the centre that take a font of one's own. */
export type DialTextPart='countdown'|'kerahet'|'location';
export const DIAL_TEXT_PARTS:readonly DialTextPart[]=['countdown','kerahet','location'];
export type DialFont='classic'|'modern'|'condensed'|'light';
/** Klasik is the app's own (serif); the others are the phone's own faces,
 * so nothing is downloaded. */
export const DIAL_FONTS:readonly {id:DialFont;name:string}[]=[
  {id:'classic',name:'Klasik'},{id:'modern',name:'Modern'},
  {id:'condensed',name:'Dar'},{id:'light',name:'İnce'},
];

type DialBadges=Partial<Record<PrayerKey,DialBadgeStyle>>;
export type DialStyle={
  /** The dial shown on the home screen. */
  mode:DialMode;
  /** Halka's cards, and Çember's (round and oval alike). */
  badges:DialBadges;
  plain:DialBadges;
  colors:Partial<Record<DialCenterPart,string>>;
  fonts:Partial<Record<DialTextPart,DialFont>>;
};
export const DEFAULT_DIAL_STYLE:DialStyle=Object.freeze({mode:'full',badges:{},plain:{},colors:{},fonts:{}}) as DialStyle;
/** The badge pieces each dial has: Çember has no band and no icons. */
export const DIAL_MODE_BADGE_PARTS:Readonly<Record<DialMode,readonly DialBadgePart[]>>={
  full:DIAL_BADGE_PARTS,bandOval:DIAL_BADGE_PARTS,
  plain:['card','text','outline','border'],oval:['card','text','outline','border'],
};
/** The four dials, in the order the home switch steps through them: the
 * look first (Halka, Çember), then the shape (Daire, Elips). */
export const DIAL_MODES:readonly {id:DialMode;name:string}[]=[
  {id:'full',name:'Halka · Daire'},{id:'plain',name:'Çember · Daire'},
  {id:'oval',name:'Çember · Elips'},{id:'bandOval',name:'Halka · Elips'},
];
/** The two looks and the two shapes, as Çember Ayarları offers them. */
export const DIAL_LOOKS:readonly {id:'band'|'line';name:string}[]=[
  {id:'band',name:'Halka'},{id:'line',name:'Çember'},
];
export const DIAL_SHAPES:readonly {id:'circle'|'oval';name:string}[]=[
  {id:'circle',name:'Daire'},{id:'oval',name:'Elips'},
];
/** The dial after this one on the home switch, round the four. */
export function nextDialMode(mode:DialMode):DialMode{
  const index=DIAL_MODES.findIndex(item=>item.id===mode);
  if(index<0)throw new RangeError('Unknown dial');
  return DIAL_MODES[(index+1)%DIAL_MODES.length].id;
}
/** Sade's cards (owner, 06.12.2026: "Sade seçildiğinde default olarak
 * okyanustaki güneş renginde olsun hepsi"): Okyanus's Güneş on all six,
 * on Elips too. */
export const PLAIN_DIAL_CARD='#9CC9EE';
/** The cards of the dial being styled. */
function cardsOf(style:DialStyle):DialBadges{
  return dialLook(style.mode)==='band'?style.badges:style.plain;
}
function withCards(style:DialStyle,cards:DialBadges):DialStyle{
  return dialLook(style.mode)==='band'?{...style,badges:cards}:{...style,plain:cards};
}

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
function parseCards(value:unknown,parts:readonly DialBadgePart[]):DialBadges{
  const cards:DialBadges={};
  const badges=record(value);
  for(const key of KEYS){
    const badge=record(badges?.[key]);
    if(!badge)continue;
    const kept:DialBadgeStyle={};
    for(const part of parts)if(isHexColor(badge[part]))kept[part]=badge[part] as string;
    if(Object.keys(kept).length)cards[key]=kept;
  }
  return cards;
}
export function parseDialStyle(value:unknown):DialStyle{
  const style:DialStyle={mode:'full',badges:{},plain:{},colors:{},fonts:{}};
  const o=record(value);
  if(!o)return style;
  // A style saved before Sade existed reads as the full dial.
  if(DIAL_MODES.some(item=>item.id===o.mode))style.mode=o.mode as DialMode;
  style.badges=parseCards(o.badges,DIAL_MODE_BADGE_PARTS.full);
  style.plain=parseCards(o.plain,DIAL_MODE_BADGE_PARTS.plain);
  const colors=record(o.colors);
  for(const part of DIAL_CENTER_PARTS)if(isHexColor(colors?.[part]))style.colors[part]=colors![part] as string;
  const fonts=record(o.fonts);
  for(const part of DIAL_TEXT_PARTS){
    const font=fonts?.[part];
    if(isFont(font)&&font!=='classic')style.fonts[part]=font;
  }
  return style;
}

/** The dial on the home screen, one of the four. */
export function setDialMode(style:DialStyle,mode:DialMode):DialStyle{
  if(!DIAL_MODES.some(item=>item.id===mode))throw new RangeError('Unknown dial');
  return {...style,mode};
}
/** One piece of one prayer's card on the dial shown: a colour, or null for
 * Otomatik. */
export function setDialBadgeColor(style:DialStyle,key:PrayerKey,part:DialBadgePart,hex:string|null):DialStyle{
  if(hex!==null&&!isHexColor(hex))throw new RangeError('Invalid colour');
  if(!DIAL_MODE_BADGE_PARTS[style.mode].includes(part))throw new RangeError('No such piece on this dial');
  const cards=cardsOf(style);
  const badge={...cards[key]};
  if(hex===null)delete badge[part];else badge[part]=hex;
  const next={...cards};
  if(Object.keys(badge).length)next[key]=badge;else delete next[key];
  return withCards(style,next);
}
/** One of the text looks that read on any card, on one prayer's card. */
export function applyDialTextPreset(style:DialStyle,key:PrayerKey,presetId:string):DialStyle{
  const preset=DIAL_TEXT_PRESETS.find(item=>item.id===presetId);
  if(!preset)throw new RangeError('Unknown text preset');
  return setDialBadgeColor(setDialBadgeColor(style,key,'text',preset.text),key,'outline',preset.outline);
}
/** The card of one prayer on all six (its Otomatik pieces too). */
export function copyDialBadgeToAll(style:DialStyle,key:PrayerKey):DialStyle{
  const source=cardsOf(style)[key];
  const cards:DialBadges={};
  if(source)for(const other of KEYS)cards[other]={...source};
  return withCards(style,cards);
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
  const cards={...cardsOf(style)};
  delete cards[key];
  return withCards(style,cards);
}
/** Every piece on Otomatik, on every dial (which dial is shown is not a
 * look of one's own). */
export function isDefaultDialStyle(style:DialStyle):boolean{
  return !Object.keys(style.badges).length&&!Object.keys(style.plain).length&&
    !Object.keys(style.colors).length&&!Object.keys(style.fonts).length;
}
/** Everything back to Otomatik, on the dial the person has chosen. */
export function resetDialStyle(style:DialStyle):DialStyle{
  return {...DEFAULT_DIAL_STYLE,mode:style.mode};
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
 * What one prayer's card is painted with, on the dial shown. Otomatik keeps
 * the app's rule: the card in the prayer's colour, the text in the ink
 * chosen for it (Kart yazısı), the thin halo, the one dark border, the icon
 * in the badge ink. Çember's cards (round and oval) are all PLAIN_DIAL_CARD with
 * the ink that reads on it. A card colour of one's own brings its own readable ink while
 * the text is Otomatik.
 */
export function resolveDialBadge(key:PrayerKey,palette:PrayerPalette,inks:PrayerInks,style:DialStyle):ResolvedDialBadge{
  const chosen=cardsOf(style)[key]??{};
  const plain=dialLook(style.mode)==='line';
  const card=chosen.card??(plain?PLAIN_DIAL_CARD:palette[key]);
  const text=chosen.text??(chosen.card||plain?prayerBadgeInk(card):inks[key].badge);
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
 * home dial's look): the full dial's cards. Per prayer, in prayer order:
 * the card, its text and the icon as painted, and a border or an outline
 * of one's own ("" for the app's own). Absent while every full-dial card is
 * Otomatik, so the widgets keep their palette as before.
 */
export type WidgetDialBadges={cards:string[];texts:string[];icons:string[];borders:string[];outlines:string[]};
export function widgetDialBadges(palette:PrayerPalette,inks:PrayerInks,style:DialStyle):WidgetDialBadges|undefined{
  if(!Object.keys(style.badges).length)return undefined;
  // The widgets draw the full dial, whichever the home screen shows.
  const full:DialStyle={...style,mode:'full'};
  const badges=KEYS.map(key=>resolveDialBadge(key,palette,inks,full));
  return {
    cards:badges.map(badge=>badge.card),
    texts:badges.map(badge=>badge.text),
    icons:badges.map(badge=>badge.icon),
    borders:KEYS.map(key=>style.badges[key]?.border??''),
    outlines:KEYS.map(key=>style.badges[key]?.outline??''),
  };
}
