import {memo} from 'react';
import Svg,{G,Path} from 'react-native-svg';

/**
 * Dualar (owner, Notlar-2 §7: "Dualar ikonu Hristiyanların amen ikonu
 * olmasın, elleri açık ikon olsun"): two open palms raised side by side,
 * a little apart, palms up and thumbs outward, as one holds them in dua; never
 * the joined praying hands.
 */
const HAND='M13.7 11.4V15.2C13.7 18.1 15.5 19.8 17.6 19.8C19.6 19.8 20.8 18.6 21.4 16.8L22.5 13'+
  'M13.7 11.4V8.4M15.6 11V5.9M17.5 10.9V5.2M19.4 11.2V6.3M19.4 11.2V14.2';

export const OpenHandsIcon=memo(function OpenHandsIcon({size=20,color}:{size?:number;color:string}){
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants">
    <G fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <Path d={HAND}/>
      <Path d={HAND} transform="matrix(-1 0 0 1 24 0)"/>
    </G>
  </Svg>;
});
