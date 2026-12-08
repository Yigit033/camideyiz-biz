/** Share Gallery 2.0 has no user accounts, social feed or server uploads.
 * Only owner-approved, bundled photographs can be published to the catalogue.
 */
export const GALLERY_TEXT_MAX_LENGTH=160;
export type GalleryCategory='cuma'|'dua'|'kandil'|'ramazan'|'bayram'|'gunaydin'|'genel';
export type GalleryFormat='story'|'post';
/** The shape of a shared Atölye picture. Owner (05.12.2026): what is shared
 * is the photograph itself with the text on it, never the app's mat, frame
 * or bars around it. 'original' (the default) keeps the photograph's own
 * shape; 'story' (9:16) and 'post' (4:5) fill it edge to edge. */
export type GalleryShape='original'|GalleryFormat;
export const GALLERY_EXPORT_WIDTH=1080;
/** Width ÷ height of the shared picture. The photograph's own shape is kept
 * between 9:16 and 16:9, so no odd panorama becomes a sliver. */
export function galleryAspect(shape:GalleryShape,photoAspect:number|null):number{
  if(shape==='story')return 9/16;
  if(shape==='post')return 4/5;
  return photoAspect!==null&&Number.isFinite(photoAspect)&&photoAspect>0
    ?Math.min(16/9,Math.max(9/16,photoAspect)):4/5;
}
/** Where the photograph lies on a canvas `width` × `height`: filling it,
 * centred, any overflow cropped evenly on the long side (CSS "cover"). The
 * canvas lays the photograph out with these exact numbers: Android draws a
 * WebP given only absoluteFill from its top-left at its pixel size, 2.75×
 * too large on a 2.75× phone (05.12.2026, as the gallery tiles once did on
 * 18.11.2026). An unknown shape fills the canvas exactly. */
export function galleryCoverRect(width:number,height:number,photoAspect:number|null):{left:number;top:number;width:number;height:number}{
  if(photoAspect===null||!Number.isFinite(photoAspect)||photoAspect<=0||!(width>0)||!(height>0))
    return {left:0,top:0,width,height};
  if(photoAspect>width/height){
    const w=height*photoAspect;
    return {left:(width-w)/2,top:0,width:w,height};
  }
  const h=width/photoAspect;
  return {left:0,top:(height-h)/2,width,height:h};
}
/** The shared PNG's pixels: 1080 wide, as tall as its shape. */
export function galleryExportDimensions(shape:GalleryShape,photoAspect:number|null):{width:number;height:number}{
  return {width:GALLERY_EXPORT_WIDTH,height:Math.round(GALLERY_EXPORT_WIDTH/galleryAspect(shape,photoAspect))};
}

export type GalleryFont='serif'|'modern'|'handwriting'|'condensed';
export type GalleryTextPosition='top'|'center'|'bottom';
export type GalleryTextTone='ivory'|'white'|'gold'|'dark';

export const GALLERY_CATEGORIES=[
  {id:'all',label:'Tümü'},
  {id:'cuma',label:'Cuma'},
  {id:'dua',label:'Dua'},
  {id:'kandil',label:'Kandil'},
  {id:'ramazan',label:'Ramazan'},
  {id:'bayram',label:'Bayram'},
  {id:'gunaydin',label:'Günlük'},
  {id:'genel',label:'Diğer'},
] as const;

export const GALLERY_PRESETS=[
  {id:'cuma-1',category:'cuma',text:'Hayırlı Cumalar'},
  {id:'cuma-2',category:'cuma',text:'Cumanız mübarek olsun. Dualarınız kabul olsun.'},
  {id:'cuma-3',category:'cuma',text:'Huzur, sağlık ve bereket dolu bir cuma diliyorum.'},
  {id:'dua-1',category:'dua',text:'Rabbim gönlünüzden geçen hayırlı duaları kabul etsin.'},
  {id:'dua-2',category:'dua',text:'Huzur ve bereket gönlünüzden eksik olmasın.'},
  {id:'kandil-1',category:'kandil',text:'Kandiliniz mübarek olsun.'},
  {id:'kandil-2',category:'kandil',text:'Bu mübarek gecenin hayırlara vesile olmasını dilerim.'},
  {id:'ramazan-1',category:'ramazan',text:'Hayırlı Ramazanlar'},
  {id:'ramazan-2',category:'ramazan',text:'Ramazan ayınız bereketli olsun.'},
  {id:'bayram-1',category:'bayram',text:'Bayramınız mübarek olsun.'},
  {id:'bayram-2',category:'bayram',text:'Sevdiklerinizle huzurlu ve güzel bir bayram dilerim.'},
  {id:'gunaydin-1',category:'gunaydin',text:'Hayırlı Sabahlar'},
  {id:'gunaydin-2',category:'gunaydin',text:'Hayırlı Akşamlar'},
  {id:'genel-1',category:'genel',text:'Güzellikler ve hayırlar sizinle olsun.'},
] as const;

export function cleanGalleryText(input:string):string{
  return input.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'')
    .slice(0,GALLERY_TEXT_MAX_LENGTH);
}
export function canExportGalleryDesign(hasOwnerPhoto:boolean,text:string):boolean{
  return hasOwnerPhoto&&cleanGalleryText(text).trim().length>0;
}
export function galleryFormatDimensions(format:GalleryFormat):{width:number;height:number}{
  return galleryExportDimensions(format,null);
}
export function galleryTextRelativeTop(position:GalleryTextPosition):number{
  // Keep captions inside the safe visual band of WhatsApp Story chrome.
  return position==='top'?0.27:position==='center'?0.5:0.73;
}
/** Large text is premium for greetings; longer personal messages must fit
 * without silently dropping their final lines from the output image.
 */
export function galleryTextFitScale(text:string):number{
  const len=Array.from(text).length;
  return len>130?.48:len>95?.62:len>60?.8:1;
}
export type GalleryTextSize='small'|'normal'|'large';
export type GalleryShade='light'|'medium'|'deep';
/** The camideyiz.biz band at the bottom centre of every shared picture
 * (owner, 08.12.2026, Notlar-2 §13): grey unless blue or black is chosen. */
export type GalleryBand='gray'|'blue'|'black';
export const GALLERY_BANDS:readonly GalleryBand[]=['gray','blue','black'];
/** The band artwork's width ÷ height (1200 × 223 px). */
export const GALLERY_BAND_ASPECT=1200/223;
/**
 * Where the band sits: centred, flush with the bottom edge, half the
 * picture's width, and never taller than 9% of it (a wide photograph keeps
 * its picture). Exact numbers in the canvas's own units, which the editor
 * lays out at the export's 1080 px: rounding there (dp) would bend the
 * band's shape.
 */
export function galleryBandRect(width:number,height:number):{left:number;top:number;width:number;height:number}{
  if(!(width>0)||!(height>0))throw new RangeError('Invalid canvas');
  const w=Math.min(width*.5,height*.09*GALLERY_BAND_ASPECT);
  const h=w/GALLERY_BAND_ASPECT;
  return {left:(width-w)/2,top:height-h,width:w,height:h};
}
export type GalleryDraft={
  text:string;font:GalleryFont;position:GalleryTextPosition;tone:GalleryTextTone;
  format:GalleryShape;textSize:GalleryTextSize;shade:GalleryShade;band:GalleryBand;
  /** Where the text was dragged to (0 top … 1 bottom of the canvas); null
   * keeps the chosen top/center/bottom. */
  textY:number|null;
};
export const DEFAULT_GALLERY_DRAFT:GalleryDraft={
  text:'Hayırlı Cumalar',font:'serif',position:'center',tone:'ivory',format:'original',
  textSize:'normal',shade:'medium',band:'gray',textY:null,
};
export function parseGalleryDraft(value:unknown):GalleryDraft|null{
  if(!value||typeof value!=='object'||Array.isArray(value))return null;
  // Drafts saved before 05.12.2026 also carry photoFit: 'contain' (the
  // whole photograph on a mat) opens as the photograph's own shape now.
  const d=value as Partial<GalleryDraft>&{photoFit?:unknown};
  if(typeof d.text!=='string'||d.text.length>GALLERY_TEXT_MAX_LENGTH*3||
    !(['serif','modern','handwriting','condensed'] as unknown[]).includes(d.font)||
    !(['top','center','bottom'] as unknown[]).includes(d.position)||
    !(['ivory','white','gold','dark'] as unknown[]).includes(d.tone)||
    !(['original','story','post'] as unknown[]).includes(d.format)||
    !(['small','normal','large'] as unknown[]).includes(d.textSize)||
    !(['light','medium','deep'] as unknown[]).includes(d.shade)||
    (d.band!==undefined&&!(GALLERY_BANDS as unknown[]).includes(d.band))||
    (d.photoFit!==undefined&&!(['contain','cover'] as unknown[]).includes(d.photoFit)))return null;
  return {text:cleanGalleryText(d.text),font:d.font!,position:d.position!,
    tone:d.tone!,format:d.photoFit==='contain'?'original':d.format!,textSize:d.textSize!,shade:d.shade!,
    // Drafts from before the band open with the grey one.
    band:d.band??'gray',
    // Drafts from before dragging have no textY; an odd one is dropped.
    textY:typeof d.textY==='number'&&d.textY>=GALLERY_TEXT_Y_MIN&&d.textY<=GALLERY_TEXT_Y_MAX?d.textY:null};
}

/**
 * Owner (04.12.2026, "WhatsApp'ta paylaşırken olduğu gibi"): the text is
 * dragged straight on the picture. It stays inside the band WhatsApp's
 * own Story chrome leaves clear, and it settles on the three classic
 * places when it passes close to them.
 */
export const GALLERY_TEXT_Y_MIN=.2;
export const GALLERY_TEXT_Y_MAX=.8;
const GALLERY_TEXT_SNAP=.02;
export function galleryTextTop(draft:Pick<GalleryDraft,'position'|'textY'>):number{
  return draft.textY??galleryTextRelativeTop(draft.position);
}
/** The text after a drag of `delta` (a fraction of the canvas height). */
export function galleryTextDrag(startY:number,delta:number):{textY:number;position:GalleryTextPosition;snapped:boolean}{
  const y=Math.min(GALLERY_TEXT_Y_MAX,Math.max(GALLERY_TEXT_Y_MIN,startY+delta));
  const places:readonly GalleryTextPosition[]=['top','center','bottom'];
  const nearest=places.reduce((best,place)=>
    Math.abs(galleryTextRelativeTop(place)-y)<Math.abs(galleryTextRelativeTop(best)-y)?place:best);
  const snapped=Math.abs(galleryTextRelativeTop(nearest)-y)<=GALLERY_TEXT_SNAP;
  return {textY:snapped?galleryTextRelativeTop(nearest):y,position:nearest,snapped};
}
