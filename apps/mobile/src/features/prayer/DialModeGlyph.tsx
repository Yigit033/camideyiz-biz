import Svg,{Circle,G,Line} from 'react-native-svg';

/** The two dials in little (owner, 06.12.2026): the full one, a thick
 * band round the centre, and Sade, the rim with its six badges outside.
 * The home switch and Vakit Renkleri show the same two. */
export function DialModeGlyph({plain,color,size=18}:{plain:boolean;color:string;size?:number}){
  return <Svg width={size} height={size} viewBox="0 0 18 18">
    {plain?<>
      <Circle cx={9} cy={9} r={3.8} stroke={color} strokeWidth={1.4} fill="none"/>
      {Array.from({length:6},(_,i)=>{
        const a=(i*60-90)*Math.PI/180,at=(r:number)=>[9+r*Math.cos(a),9+r*Math.sin(a)] as const;
        const [x1,y1]=at(4.5),[x2,y2]=at(6),[cx,cy]=at(7.2);
        return <G key={i}>
          <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={.9}/>
          <Circle cx={cx} cy={cy} r={1.6} fill={color}/>
        </G>;
      })}
    </>:<>
      <Circle cx={9} cy={9} r={6.2} stroke={color} strokeWidth={3.6} fill="none"/>
      <Circle cx={9} cy={9} r={2.2} fill={color}/>
    </>}
  </Svg>;
}
