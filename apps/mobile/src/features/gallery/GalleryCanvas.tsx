import {forwardRef,useMemo,type ComponentRef} from 'react';
import {
  Image,Platform,StyleSheet,Text,View,type ImageSourcePropType,
} from 'react-native';
import Svg,{Defs,LinearGradient,Stop,Rect,Path,Circle} from 'react-native-svg';
import type {GalleryBand,GalleryDraft,GalleryFont,GalleryTextTone} from '@camideyiz/core';
import {galleryBandRect,galleryCoverRect,galleryTextTop,galleryTextFitScale} from '@camideyiz/core';
import type {GallerySlot} from './galleryCatalog';

export const GALLERY_TONES:Record<GalleryTextTone,string>={
  ivory:'#FFF7E9',white:'#FFFFFF',gold:'#F7D99B',dark:'#152C29',
};
export const GALLERY_FONTS:Record<GalleryFont,string>=Platform.select({
  android:{serif:'serif',modern:'sans-serif',handwriting:'cursive',
    condensed:'sans-serif-condensed'},
  ios:{serif:'Georgia',modern:'AvenirNext-DemiBold',
    handwriting:'Snell Roundhand',condensed:'HelveticaNeue-CondensedBold'},
  default:{serif:'serif',modern:'sans-serif',handwriting:'cursive',
    condensed:'sans-serif-condensed'},
})!;

/** The owner's camideyiz.biz bands (Notlar-2 §13), 1200 × 223 px. */
export const GALLERY_BAND_ART:Record<GalleryBand,ImageSourcePropType>={
  gray:require('../../../assets/gallery-band/band-gray.png'),
  blue:require('../../../assets/gallery-band/band-blue.png'),
  black:require('../../../assets/gallery-band/band-black.png'),
};

type Props={
  /** Width, and width ÷ height of the shared picture (core galleryAspect). */
  width:number;aspect:number;
  /** The photograph's own width ÷ height (null when unknown). */
  photoAspect:number|null;
  slot:GallerySlot;source:ImageSourcePropType|null;
  draft:GalleryDraft;onImageLoaded?:(loaded:boolean)=>void;
  /** The band drawn (true) or failed (false): the picture is shared only with it. */
  onBandLoaded?:(loaded:boolean)=>void;
  /** While the text is being typed in the editor's own field. */
  hideText?:boolean;
};

/** The caption's look on a canvas of this width: the editor's typing field
 * uses the very same, so what is typed is what is shared. */
export function galleryTextStyle(draft:Pick<GalleryDraft,'font'|'tone'|'textSize'|'text'>,width:number){
  const scale=width/360;
  const fontSize=(draft.font==='condensed'?36:34)*scale*
    (draft.textSize==='small'?.8:draft.textSize==='large'?1.2:1)*
    galleryTextFitScale(draft.text);
  return {
    fontFamily:GALLERY_FONTS[draft.font],fontSize,
    lineHeight:fontSize*(draft.font==='handwriting'?1.36:1.2),
    color:GALLERY_TONES[draft.tone],
    fontWeight:(draft.font==='handwriting'?'500':'800') as '500'|'800',
    textShadowColor:draft.tone==='dark'?'rgba(255,255,255,.72)':'rgba(0,0,0,.8)',
    textShadowOffset:{width:0,height:2*scale},
    textShadowRadius:5*scale,
    textAlign:'center' as const,
    includeFontPadding:false,
  };
}

/** The very same full-resolution native scene is used for both preview
 * and PNG capture, and it is the picture itself (owner, 05.12.2026): the
 * photograph edge to edge, its shade and the text, nothing of the app
 * around it (no mat, frame, bars or rounded corners). In its own shape
 * ('original') nothing is cropped; 9:16 and 4:5 fill the shape.
 */
export const GalleryCanvas=forwardRef<ComponentRef<typeof View>,Props>(function GalleryCanvas({
  width,aspect,photoAspect,slot,source,draft,onImageLoaded,onBandLoaded,hideText=false,
},ref){
  const height=Math.round(width/aspect);
  const photo=galleryCoverRect(width,height,photoAspect);
  const band=galleryBandRect(width,height);
  const scale=width/360;
  const y=galleryTextTop(draft);
  const textStyle=useMemo(()=>galleryTextStyle(draft,width),
    [draft.font,draft.tone,draft.textSize,draft.text,width]);

  return <View ref={ref} collapsable={false} accessible
    accessibilityLabel={source
      ?slot.title+' görseli üzerine '+draft.text
      :'Fotoğraf henüz eklenmemiş şablon önizlemesi'}
    style={[styles.canvas,{width,height,backgroundColor:slot.accent}]}>
    {source?<View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Exact numbers, never absoluteFill: Android drew the WebP from its
          top-left at its pixel size, 2.75× too large (05.12.2026). The box
          has the photograph's own shape, so stretch draws it 1:1; "scale"
          keeps Android from re-decoding it at a size of its own guessing. */}
      <Image key={'photo-'+slot.id} source={source} resizeMode="stretch" resizeMethod="scale"
        fadeDuration={0} style={{position:'absolute',left:photo.left,top:photo.top,
          width:photo.width,height:photo.height}}
        onLoad={()=>onImageLoaded?.(true)}
        onError={()=>onImageLoaded?.(false)}/>
    </View>:<Svg width="100%" height="100%"
      viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice"
      style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs><LinearGradient id="placeholderShade" x1="0%" y1="0%"
        x2="80%" y2="100%">
        <Stop offset="0%" stopColor="#063E42" stopOpacity=".88"/>
        <Stop offset="65%" stopColor={slot.accent} stopOpacity=".9"/>
        <Stop offset="100%" stopColor="#092D2F" stopOpacity=".95"/>
      </LinearGradient></Defs>
      <Rect width="360" height="640" fill="url(#placeholderShade)"/>
      <Circle cx="180" cy="290" r="175" stroke="#F0D8A0"
        strokeOpacity=".18" fill="none"/>
      <Circle cx="180" cy="290" r="157" stroke="#F0D8A0"
        strokeOpacity=".13" fill="none"/>
      <Path d="M-50 125Q170 -35 410 125M-50 535Q170 680 410 535"
        stroke="#F7DFA9" strokeOpacity=".15" fill="none" strokeWidth="2"/>
    </Svg>}
    {/* The chosen shade over the photograph, so the text reads. */}
    <View pointerEvents="none" style={[StyleSheet.absoluteFill,{
      backgroundColor:draft.shade==='light'?'rgba(0,0,0,.12)':
        draft.shade==='deep'?'rgba(0,0,0,.40)':'rgba(0,0,0,.25)',
    }]}/>
    <View pointerEvents="none" style={{
      position:'absolute',left:0,right:0,top:height*y,
      height:height*.45,transform:[{translateY:-height*.225}],
      justifyContent:'center',alignItems:'center',
      paddingHorizontal:width*.09,
    }}>
      <Text allowFontScaling={false} numberOfLines={9}
        adjustsFontSizeToFit minimumFontScale={.7}
        style={[textStyle,hideText?{opacity:0}:null]}>{draft.text}</Text>
    </View>
    {/* Owner (08.12.2026, Notlar-2 §13): the camideyiz.biz band, bottom
        centre, on every shared picture; grey unless blue or black is chosen. */}
    <Image key={'band-'+draft.band} source={GALLERY_BAND_ART[draft.band]} resizeMode="stretch"
      resizeMethod="scale" fadeDuration={0} pointerEvents="none"
      accessibilityIgnoresInvertColors
      style={{position:'absolute',left:band.left,top:band.top,width:band.width,height:band.height}}
      onLoad={()=>onBandLoaded?.(true)} onError={()=>onBandLoaded?.(false)}/>
    {!source?<View pointerEvents="none" style={[styles.pending,{
      bottom:height*.09+band.height,left:width*.08,right:width*.08,
      borderRadius:11*scale,padding:10*scale,
    }]}>
      <Text allowFontScaling={false} style={{
        fontSize:12*scale,textAlign:'center',color:'#FFF7E6',
        fontWeight:'700',
      }}>FOTOĞRAF BEKLENİYOR · TASARIM ÖNİZLEMESİ</Text>
    </View>:null}
  </View>;
});
const styles=StyleSheet.create({
  canvas:{overflow:'hidden',position:'relative'},
  pending:{position:'absolute',backgroundColor:'rgba(0,24,25,.68)',
    borderWidth:1,borderColor:'rgba(255,224,167,.4)'},
});
