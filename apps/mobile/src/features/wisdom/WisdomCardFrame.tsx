import {useId,type ReactNode} from 'react';
import {StyleSheet,View} from 'react-native';
import Svg,{Circle,Defs,LinearGradient,Path,Stop} from 'react-native-svg';
import {ArabesqueCorner} from '@/components/LuxuryArtwork';
import type {WisdomKind} from '@camideyiz/core';

/** One paper for the home's Seçki cards. The left column (Ayet-i Celile,
 * Zikir) on the deep green/blue paper of the verse, the right column
 * (Hadis-i Şerif, Namaz Duaları) on the hadith's ivory/navy. */
export function CardFrame({kind,isDark,children}:{kind:WisdomKind;isDark:boolean;children:ReactNode}){
  const verse=kind==='verse';
  const gradient='wisdomGreen'+useId().replace(/[^a-zA-Z0-9]/g,'');
  const paperColor=verse?(isDark?'#104263':'#0A6E55'):(isDark?'#142F44':'#FFF9EE');
  return <View style={[styles.card,{
      backgroundColor:paperColor,
      borderColor:verse?(isDark?'#587F9E':'#D1B979'):(isDark?'#806B4D':'#E1C79B'),
    }]}>
    {verse?<Svg width="100%" height="100%" viewBox="0 0 230 170"
      preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={gradient} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={isDark?'#176E9A':'#116F5E'}/>
          <Stop offset="100%" stopColor={isDark?'#082E50':'#063529'}/>
        </LinearGradient>
      </Defs>
      <Path d="M0 0H230V170H0Z" fill={'url(#'+gradient+')'}/>
      <Circle cx="16" cy="140" r="100" fill="none" stroke="#DBC189" strokeWidth=".6" strokeOpacity=".23"/>
      <Circle cx="16" cy="140" r="83" fill="none" stroke="#DBC189" strokeWidth=".6" strokeOpacity=".18"/>
      </Svg>:null}
    <ArabesqueCorner dark width={78}/>
    {children}
  </View>;
}

const styles=StyleSheet.create({
  card:{flex:1,minWidth:0,minHeight:204,borderWidth:1,borderRadius:19,padding:13,overflow:'hidden',
    shadowColor:'#0A2236',shadowOpacity:.09,shadowRadius:7,elevation:2},
});
