import {forwardRef,useMemo,type ComponentRef} from 'react';
import {Image,Text,View} from 'react-native';
import {turkishUpper,type GalleryFormat,type ThreeMonthsSeason} from '@camideyiz/core';
import {CardArtSvg,MARKS,SERIF} from './ReligiousDayCard';
import {
  CARD_PALETTE,CARD_WIDTH,LOGO_ASPECT,threeMonthsArt,threeMonthsLayout,type CardTone,
} from './religiousDayCardArt';

type Props={
  season:ThreeMonthsSeason;format:GalleryFormat;tone:CardTone;
  /** Layout width in dp; every measure scales from the 360-unit grid. */
  width:number;
  onLogoLoaded?:(loaded:boolean)=>void;
};

/**
 * Üç Aylar, the ready-made share template (owner, Notlar-2 §8): only the
 * season's eight days, each with its Hijri date first and the Gregorian date
 * under it, in the religious-day card's gold niche with the camideyiz.biz
 * mark. The same native tree is the on-screen preview and the captured PNG;
 * its text never follows the system font size.
 */
export const ThreeMonthsCard=forwardRef<ComponentRef<typeof View>,Props>(function ThreeMonthsCard({
  season,format,tone,width,onLogoLoaded,
},ref){
  const layout=useMemo(()=>threeMonthsLayout(format),[format]);
  const art=useMemo(()=>threeMonthsArt(format,tone),[format,tone]);
  const palette=CARD_PALETTE[tone];
  const s=width/CARD_WIDTH;
  const height=Math.round(width*layout.height/CARD_WIDTH);
  const R=layout.rows;
  const band=(box:{top:number;height:number;inset:number})=>({position:'absolute' as const,
    left:box.inset*s,right:box.inset*s,top:box.top*s,height:box.height*s,
    justifyContent:'center' as const,alignItems:'center' as const});
  const logoHeight=layout.logo.height*s;
  const logoWidth=logoHeight*LOGO_ASPECT;
  const sub='Hicri '+season.hijriYear+' · '+season.years;
  return <View ref={ref} collapsable={false} accessible accessibilityRole="image"
    accessibilityLabel={'Rahmet ve bereket mevsimi. Üç Aylar, '+sub+'. '+
      season.rows.map(row=>row.title+', '+row.hijri+', '+row.gregorian).join('. ')+'. camideyiz.biz'}
    style={{width,height,overflow:'hidden',backgroundColor:palette.bgMid}}>
    <CardArtSvg art={art} width={width} height={height}/>
    <View pointerEvents="none" style={band(layout.eyebrow)}>
      <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit
        minimumFontScale={.7} style={{fontSize:layout.eyebrow.fontSize*s,
          letterSpacing:1.8*s,fontWeight:'700',color:palette.goldText,
          includeFontPadding:false,textAlign:'center'}}>
        {turkishUpper('Rahmet ve bereket mevsimi')}
      </Text>
    </View>
    <View pointerEvents="none" style={band(layout.headline)}>
      <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit
        minimumFontScale={.75} style={{fontFamily:SERIF,fontWeight:'700',
          fontSize:layout.headline.fontSize*s,color:palette.headline,
          textAlign:'center',includeFontPadding:false}}>
        Üç Aylar
      </Text>
    </View>
    <View pointerEvents="none" style={band(layout.sub)}>
      <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit
        minimumFontScale={.75} style={{fontFamily:SERIF,fontStyle:'italic',
          fontSize:layout.sub.fontSize*s,color:palette.blessing,includeFontPadding:false}}>
        {sub}
      </Text>
    </View>
    {season.rows.map((row,i)=><View key={row.id} pointerEvents="none" style={{
      position:'absolute',top:(R.top+i*R.height)*s,left:R.left*s,width:(R.right-R.left)*s,
      height:R.height*s,flexDirection:'row',alignItems:'center'}}>
      <View style={{width:R.date*s,gap:1*s}}>
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit
          minimumFontScale={.75} style={{fontFamily:SERIF,fontWeight:'700',
            fontSize:layout.type.hijri*s,color:palette.goldText,includeFontPadding:false}}>
          {row.hijri}
        </Text>
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit
          minimumFontScale={.75} style={{fontSize:layout.type.gregorian*s,fontWeight:'600',
            color:palette.muted,includeFontPadding:false}}>
          {row.gregorian}
        </Text>
      </View>
      <View style={{flex:1,paddingLeft:16*s}}>
        <Text allowFontScaling={false} numberOfLines={2} adjustsFontSizeToFit
          minimumFontScale={.8} style={{fontFamily:SERIF,fontWeight:'700',
            fontSize:layout.type.title*s,lineHeight:layout.type.title*1.16*s,
            color:palette.headline,includeFontPadding:false}}>
          {row.title}
        </Text>
      </View>
    </View>)}
    <Image key={palette.logo} source={MARKS[palette.logo]} resizeMode="contain"
      fadeDuration={0} accessibilityIgnoresInvertColors
      onLoad={()=>onLogoLoaded?.(true)} onError={()=>onLogoLoaded?.(false)}
      style={{position:'absolute',top:layout.logo.top*s,left:(width-logoWidth)/2,
        width:logoWidth,height:logoHeight}}/>
  </View>;
});
