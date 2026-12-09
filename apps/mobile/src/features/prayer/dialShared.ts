import type {ComponentProps} from 'react';
import type {MaterialCommunityIcons} from '@expo/vector-icons';
import type {PrayerTime} from '@camideyiz/core';

/** What the full dial and Halka · Elips (BandOvalDial) share. */

/** `a` mixed toward `b` by `alpha` (six-digit hex). */
export function blendHex(a:string,b:string,alpha:number):string {
  const extract=(s:string,n:number)=>parseInt(s.slice(n,n+2),16);
  const mix=(x:number,y:number)=>Math.round(x*(1-alpha)+y*alpha).toString(16).padStart(2,'0');
  return '#'+[1,3,5].map(p=>mix(extract(a,p),extract(b,p))).join('');
}
export const PRAYER_ICONS: Record<PrayerTime['key'], ComponentProps<typeof MaterialCommunityIcons>['name']> = {
  imsak:'moon-waning-crescent',gunes:'weather-sunset-up',ogle:'white-balance-sunny',
  ikindi:'timer-sand',aksam:'weather-sunset-down',yatsi:'weather-night',
};
/** Dark edge under the kerahet marks, legible on every prayer colour. */
export const KERAHET_CONTOUR='#071E2D';
