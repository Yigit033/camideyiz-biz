/**
 * Geometry of the dial's stationary centre medallion, as plain numbers.
 * PrayerWheel renders it and scripts/verify-home-visual-contracts.mjs
 * measures it, so the drawing and its contract share one source.
 *
 * Lengths are design px on a 366pt dial (× `unit`); ring radii are in the
 * medallion's 220-unit viewBox. Both scale with the dial, so the layout is
 * identical at every dial size.
 *
 * Owner (04.12.2026), top to bottom:
 * - the widgets only: the day's two dates along an arc under the gold dot
 *   ring. On the home screen they sit in their row above the dial (owner,
 *   05.12.2026: "sadece widgetlerde uygulayalım, ana sayfamız eskisi gibi
 *   çemberin üstünde"), so the crown rises to one breath under the dots;
 * - the crown: the Ottoman minaret, or the camideyiz logo while a kerahet
 *   window lasts;
 * - "<vakit>a kalan" and its blue countdown, the countdown's top on the
 *   medallion's centre line, its widest place ("kırmızı çizgi"). These
 *   never move;
 * - under the countdown: an ornament, or one kerahet line ("Kerahet
 *   vakti"), or two ("Kerahetin çıkmasına" / "Kerahete kalan" over its
 *   countdown);
 * - the location. It stays put for none or one line, steps down for two,
 *   and comes back when they go.
 */

/** The centre is specified in px on a 366pt dial and scales with it. */
export const CENTER_DESIGN_DIAL=366;
/** The medallion is this fraction of the dial, drawn in a 220-unit viewBox. */
export const MEDALLION_FRACTION=.585;
export const MEDALLION_VIEWBOX=220;
/** Gold rings of the medallion (viewBox radii and stroke widths). The dot
 * ring is the innermost gold element: nothing in the centre may reach it. */
export const MEDALLION_RINGS={
  outer:108,inner:104,innerStroke:.8,dots:101,dotRadius:.68,
} as const;

/** Ottoman minaret artwork: its viewBox and where the gold starts (alem
 * tip) and ends (base) vertically. */
export const MINARET_VIEWBOX={width:40,height:96,top:3.2,bottom:95.8} as const;
/** The camideyiz logo (home-logo.png, 800×689) and its share of the crown's
 * height: a little shorter than the minaret, so its wide top clears the
 * dates' arc, or the dot ring where there is none. */
export const LOGO_ASPECT=800/689;
export const LOGO_HEIGHT_SHARE=.8;
/** One even breath between the dot ring, the dates (if any), the crown. */
export const CENTER_BREATH=3;
/** From the crown's base to the title. */
export const CROWN_TO_TITLE=4;

/** The widgets' dates arc: one line of the medallion's serif, no larger
 * than `fontSize`, shrunk (never below `minFontSize`) to sweep at most
 * `maxSweep` degrees, so its ends stay above the title row. Ascent and
 * descent in em; `charWidth` is the serif's average advance in em. */
export const DATE_ARC={fontSize:9.5,minFontSize:7.5,maxSweep:140,ascent:.76,descent:.24,charWidth:.56} as const;

/** Rows (design px). */
export const CENTER_ROWS={
  title:21,countdownGap:1,countdown:36,ornament:10,location:16,
  kerahetLine:15,kerahetLabel:13,kerahetClock:15,
} as const;
/** The gap above and below what sits under the countdown. */
export const CENTER_GAP={normal:6.5,oneLine:4,twoLines:3} as const;
export const CENTER_STACK_WIDTH=180;

export type CenterKerahetLines=0|1|2;
/** Where the day's dates are: on an arc inside the medallion (the dial
 * widgets) or in the home screen's row above the dial. */
export type CenterDates='arc'|'above';
type Box={left:number;top:number;width:number;height:number};
type Row={top:number;height:number};
export type CenterMedallionLayout={
  unit:number;
  /** Side of the square medallion, and its centre. */
  medallion:number;centre:number;
  /** The box the rows are laid out in: the medallion, or Elips's canvas. */
  box:{width:number;height:number};
  /** Baseline radius of the dates' arc, and its largest font size (null
   * when the dates sit above the dial). */
  dateArc:{radius:number;fontSize:number}|null;
  /** The crown's gold, top to base; the minaret's and the logo's boxes. */
  crown:{top:number;base:number};
  minaret:Box;logo:Box;
  /** All rows share this horizontal band, centred. */
  stack:{left:number;width:number};
  title:Row;countdown:Row;
  /** The ornament under the countdown (no kerahet line only). */
  ornament:Row|null;
  /** The kerahet lines, and how wide they may be (the chord one breath
   * inside the dot ring at their lowest edge). `inline`: the label and its
   * clock on one line (Elips). */
  kerahet:{top:number;rows:number[];maxWidth:number;inline:boolean}|null;
  /** The location row, as wide as the inner gold ring allows at its
   * lowest edge. */
  location:Row&{maxWidth:number};
};

export function centerMedallionLayout(size:number,lines:CenterKerahetLines,dates:CenterDates):CenterMedallionLayout{
  const unit=size/CENTER_DESIGN_DIAL;
  const medallion=size*MEDALLION_FRACTION;
  const ring=medallion/MEDALLION_VIEWBOX;
  const centre=medallion/2;
  const dotRing=(MEDALLION_RINGS.dots-MEDALLION_RINGS.dotRadius)*ring;
  const innerRing=(MEDALLION_RINGS.inner-MEDALLION_RINGS.innerStroke/2)*ring;
  const breath=CENTER_BREATH*unit;

  // The red line: the countdown's top on the centre, the title above it.
  const countdown={top:centre,height:CENTER_ROWS.countdown*unit};
  const title={top:centre-(CENTER_ROWS.title+CENTER_ROWS.countdownGap)*unit,height:CENTER_ROWS.title*unit};

  // The dates' arc one breath under the dot ring; the crown one breath
  // under the arc's descenders (or the dots, without an arc), down to
  // CROWN_TO_TITLE above the title.
  const fontSize=DATE_ARC.fontSize*unit;
  const radius=dotRing-breath-DATE_ARC.ascent*fontSize;
  const crownTop=dates==='arc'?centre-(radius-DATE_ARC.descent*fontSize)+breath
    :centre-dotRing+breath;
  const crownBase=title.top-CROWN_TO_TITLE*unit;
  const gold=crownBase-crownTop;
  const goldShare=(MINARET_VIEWBOX.bottom-MINARET_VIEWBOX.top)/MINARET_VIEWBOX.height;
  const minaretHeight=gold/goldShare;
  const minaretWidth=minaretHeight*MINARET_VIEWBOX.width/MINARET_VIEWBOX.height;
  const logoHeight=gold*LOGO_HEIGHT_SHARE,logoWidth=logoHeight*LOGO_ASPECT;

  // Under the countdown.
  const below=countdown.top+countdown.height;
  let ornament:Row|null=null;
  let kerahet:CenterMedallionLayout['kerahet']=null;
  let locationTop:number;
  if(lines===0){
    const gap=CENTER_GAP.normal*unit;
    ornament={top:below+gap,height:CENTER_ROWS.ornament*unit};
    locationTop=ornament.top+ornament.height+gap;
  }else{
    const gap=(lines===1?CENTER_GAP.oneLine:CENTER_GAP.twoLines)*unit;
    const rows=lines===1?[CENTER_ROWS.kerahetLine*unit]
      :[CENTER_ROWS.kerahetLabel*unit,CENTER_ROWS.kerahetClock*unit];
    const top=below+gap,bottom=top+rows.reduce((a,b)=>a+b,0);
    const depth=bottom-centre,room=dotRing-breath;
    kerahet={top,rows,maxWidth:Math.min(CENTER_STACK_WIDTH*unit,2*Math.sqrt(Math.max(0,room**2-depth**2))),inline:false};
    locationTop=bottom+gap;
  }
  const locationHeight=CENTER_ROWS.location*unit;
  const depth=locationTop+locationHeight-centre;
  return {
    unit,medallion,centre,box:{width:medallion,height:medallion},
    dateArc:dates==='arc'?{radius,fontSize}:null,
    crown:{top:crownTop,base:crownBase},
    minaret:{left:(medallion-minaretWidth)/2,
      top:crownTop-minaretHeight*MINARET_VIEWBOX.top/MINARET_VIEWBOX.height,
      width:minaretWidth,height:minaretHeight},
    logo:{left:(medallion-logoWidth)/2,top:crownTop+(gold-logoHeight)/2,width:logoWidth,height:logoHeight},
    stack:{left:(medallion-CENTER_STACK_WIDTH*unit)/2,width:CENTER_STACK_WIDTH*unit},
    title,countdown,ornament,kerahet,
    location:{top:locationTop,height:locationHeight,
      maxWidth:Math.min(CENTER_STACK_WIDTH*unit,2*Math.sqrt(Math.max(0,innerRing**2-depth**2)))},
  };
}

/**
 * Elips's centre (owner, 07.12.2026; Notlar-2, 08.12.2026: "fontlar ...
 * ortadaki İmsağa kalan, konum fontları ve büyüklükleri aynı kalacak.
 * Sadece minare kısalacak"): the round dial's rows at their own sizes,
 * inside the oval's gold dots, in the dial's units (`oval`, core DialRing),
 * laid out on the whole canvas.
 *
 * The countdown's top sits `oval.countdownTop` above the centre line, so
 * the location keeps its width low in the oval; the crown, one breath under
 * the dots, takes what is left above the title: a shorter minaret. A
 * kerahet countdown takes one line, its label and clock side by side
 * ("Kerahete kalan 24:18"), as tall as the ornament's place with its air,
 * so the location never moves.
 */
export type CenterOval={width:number;height:number;cx:number;cy:number;rx:number;ry:number;countdownTop:number;
  medallion:{outer:number;inner:number;dots:number}};
/** Half the width of an oval (radii rx, ry) at `depth` from its centre. */
function halfChord(rx:number,ry:number,depth:number):number{
  return rx*Math.sqrt(Math.max(0,1-(depth/ry)**2));
}
export function centerOvalLayout(size:number,kerahet:boolean,oval:CenterOval):CenterMedallionLayout{
  const scale=size/oval.width;
  const unit=size/CENTER_DESIGN_DIAL;
  const width=size,height=oval.height*scale;
  const centre=oval.cy*scale;
  const dots={rx:(oval.rx+oval.medallion.dots)*scale,ry:(oval.ry+oval.medallion.dots)*scale};
  const inner={rx:(oval.rx+oval.medallion.inner)*scale,ry:(oval.ry+oval.medallion.inner)*scale};
  const breath=CENTER_BREATH*unit;

  const countdown={top:centre-oval.countdownTop*scale,height:CENTER_ROWS.countdown*unit};
  const title={top:countdown.top-(CENTER_ROWS.title+CENTER_ROWS.countdownGap)*unit,height:CENTER_ROWS.title*unit};
  const crownTop=centre-dots.ry+breath;
  const crownBase=title.top-CROWN_TO_TITLE*unit;
  const gold=crownBase-crownTop;
  const goldShare=(MINARET_VIEWBOX.bottom-MINARET_VIEWBOX.top)/MINARET_VIEWBOX.height;
  const minaretHeight=gold/goldShare;
  const minaretWidth=minaretHeight*MINARET_VIEWBOX.width/MINARET_VIEWBOX.height;
  const logoHeight=gold*LOGO_HEIGHT_SHARE,logoWidth=logoHeight*LOGO_ASPECT;

  const below=countdown.top+countdown.height;
  let ornament:Row|null=null;
  let line:CenterMedallionLayout['kerahet']=null;
  let locationTop:number;
  if(!kerahet){
    const gap=CENTER_GAP.normal*unit;
    ornament={top:below+gap,height:CENTER_ROWS.ornament*unit};
    locationTop=ornament.top+ornament.height+gap;
  }else{
    const gap=CENTER_GAP.oneLine*unit;
    const rows=[CENTER_ROWS.kerahetLine*unit];
    const top=below+gap,bottom=top+rows[0];
    line={top,rows,inline:true,
      maxWidth:Math.min(CENTER_STACK_WIDTH*unit,2*halfChord(dots.rx-breath,dots.ry-breath,bottom-centre))};
    locationTop=bottom+gap;
  }
  const locationHeight=CENTER_ROWS.location*unit;
  return {
    unit,medallion:width,centre,box:{width,height},
    dateArc:null,
    crown:{top:crownTop,base:crownBase},
    minaret:{left:(width-minaretWidth)/2,
      top:crownTop-minaretHeight*MINARET_VIEWBOX.top/MINARET_VIEWBOX.height,
      width:minaretWidth,height:minaretHeight},
    logo:{left:(width-logoWidth)/2,top:crownTop+(gold-logoHeight)/2,width:logoWidth,height:logoHeight},
    stack:{left:(width-CENTER_STACK_WIDTH*unit)/2,width:CENTER_STACK_WIDTH*unit},
    title,countdown,ornament,kerahet:line,
    location:{top:locationTop,height:locationHeight,
      maxWidth:Math.min(CENTER_STACK_WIDTH*unit,2*halfChord(inner.rx,inner.ry,locationTop+locationHeight-centre))},
  };
}
