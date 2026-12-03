import {memo} from 'react';
import {Image} from 'react-native';

/**
 * Home header brand: the owner's camideyiz.biz logo (03.12.2026), the
 * symbol over the wordmark in one flat blue, cropped to its outline from the
 * supplied PNG with every pixel unchanged (home-logo.png, 800×689, a
 * transparent 3px frame). The same artwork on both themes.
 *
 * Small on purpose: the header gives the dial and the six prayer cards
 * the first screen on every phone.
 */
const HOME_LOGO=require('../../assets/home-logo.png') as number;
const LOGO_ASPECT=800/689;

export const CamideyizBrandLogo=memo(function CamideyizBrandLogo({
  compact=false,
}:{compact?:boolean}){
  const height=compact?50:60;
  return <Image source={HOME_LOGO}
    accessible accessibilityRole="image" accessibilityLabel="camideyiz.biz"
    accessibilityIgnoresInvertColors resizeMode="contain"
    style={{height,width:Math.round(height*LOGO_ASPECT)}}/>;
});
