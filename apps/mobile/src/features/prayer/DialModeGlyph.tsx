import Svg,{Circle,Ellipse,G,Line} from 'react-native-svg';
import type {DialMode} from '@camideyiz/core';

/** Six little leaders and cards round a rim of radii rx, ry (18-unit box). */
function marks(color:string,rx:number,ry:number,from:number){
  return Array.from({length:6},(_,i)=>{
    const a=(from+i*60)*Math.PI/180;
    const at=(grow:number)=>[9+(rx+grow)*Math.sin(a),9-(ry+grow)*Math.cos(a)] as const;
    const [x1,y1]=at(.7),[x2,y2]=at(2.2),[cx,cy]=at(3.4);
    return <G key={i}>
      <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={.9}/>
      <Circle cx={cx} cy={cy} r={1.6} fill={color}/>
    </G>;
  });
}

/** The four dials in little (owner, 06.12.2026, 07.12.2026; Notlar-2,
 * 08.12.2026): Halka, a thick band round the centre; Çember, the rim with
 * its six cards outside; each on a circle or an oval. The home switch and
 * Çember Ayarları show the same four. */
export function DialModeGlyph({mode,color,size=18}:{mode:DialMode;color:string;size?:number}){
  return <Svg width={size} height={size} viewBox="0 0 18 18">
    {mode==='full'?<>
      <Circle cx={9} cy={9} r={6.2} stroke={color} strokeWidth={3.6} fill="none"/>
      <Circle cx={9} cy={9} r={2.2} fill={color}/>
    </>:mode==='bandOval'?<>
      <Ellipse cx={9} cy={9} rx={6.9} ry={4.6} stroke={color} strokeWidth={3} fill="none"/>
      <Ellipse cx={9} cy={9} rx={2.4} ry={1.3} fill={color}/>
    </>:mode==='plain'?<>
      <Circle cx={9} cy={9} r={3.8} stroke={color} strokeWidth={1.4} fill="none"/>
      {marks(color,3.8,3.8,0)}
    </>:<>
      <Ellipse cx={9} cy={9} rx={4.4} ry={2.2} stroke={color} strokeWidth={1.4} fill="none"/>
      {marks(color,4.4,2.2,30)}
    </>}
  </Svg>;
}
