import {memo} from 'react';
import Svg,{Circle,Path} from 'react-native-svg';

/** A tesbih: a ring of beads, its imame and tassel below. */
export const TesbihMark=memo(function TesbihMark({size,color}:{size:number;color:string}){
  const beads=Array.from({length:15},(_,i)=>{
    // The ring opens at the bottom where the imame hangs.
    const a=Math.PI/2+.42+i*(2*Math.PI-.84)/14;
    return {x:12+8*Math.cos(a),y:10.5+8*Math.sin(a)};
  });
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
    {beads.map((bead,i)=><Circle key={i} cx={bead.x} cy={bead.y} r={1.45} fill={color}/>)}
    <Path d="M12 18.2 L10.6 20.4 H13.4 Z" fill={color}/>
    <Path d="M11 20.6 L10.4 23.4 M12 20.6 V23.6 M13 20.6 L13.6 23.4" stroke={color}
      strokeWidth={.9} strokeLinecap="round"/>
  </Svg>;
});
