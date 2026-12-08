package biz.camideyiz.app.widget;

import android.content.Context;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.util.DisplayMetrics;
import android.util.SizeF;
import android.util.TypedValue;

/**
 * One text size for a whole group of sibling texts (owner, 26.11.2026: "all
 * fonts the same size"). Android's per-view autosize gives every TextView its
 * own size, so in a narrow widget "Öğle" grew larger than "İkindi" and "1448"
 * larger than "17 Cemaziyelahir". Here the group's widest text is measured in
 * the system face and the one size that fits EVERY member into its (identical)
 * box is applied to all of them.
 *
 * The box sizes come from the row and column layouts: the constants below
 * mirror their paddings, margins and weights, and verify-widget-designs.mjs
 * recomputes each one from the dark layout XML, so the two cannot drift.
 */
final class WidgetTypeScale{
  private WidgetTypeScale(){}

  /** Share of a box's width a line may use: launcher rounding, glyph overhang. */
  static final float WIDTH_SAFETY=0.94f;
  /** Nominal 1-cell height (dp) when the launcher reports no size. */
  static final float NOMINAL_ROW_HEIGHT=72f;
  /** Nominal 1-cell width (dp) when the launcher reports no size. */
  static final float NOMINAL_COLUMN_WIDTH=76f;

  // Six-prayer row (widget_prayer_row.xml), dp and layout weights: 6dp
  // padding; a header (.9) over the six prayers (1), 4dp apart. Header:
  // the district and two dates (2dp apart) over a 1dp rule (4dp above),
  // weight 1.6 after 2dp; the mark (.9) and the countdown box (1.4), each
  // 4dp after the last. The box: 6/2dp insets, the title over the
  // countdown. A prayer cell: 2dp padding, icon, name and clock evenly
  // spaced (the home prayer card's three lines); cells 4dp apart.
  static final float ROW_PAD=6f,ROW_GAP=4f,ROW_CELL_PAD=2f;
  static final float ROW_HEADER=0.9f,ROW_INFO=1.6f,ROW_INFO_START=2f,ROW_LOGO=0.9f,ROW_REMAINING=1.4f;
  static final float ROW_LINE_GAP=2f,ROW_RULE=5f;
  static final float ROW_BOX_PAD_X=6f,ROW_BOX_PAD_Y=2f,ROW_BOX_STROKE=2f;
  /** A cell's three lines share ROW_STACK of its height: icon .28, name
   * .32, clock .40; the icon at most 18/13 of the name, as on the home card. */
  static final float ROW_STACK=0.7f,ROW_ICON_SHARE=0.28f,ROW_LABEL_SHARE=0.32f,ROW_TIME_SHARE=0.40f;
  static final float ROW_ICON=18f/13f;

  // Six-prayer column (widget_prayer_column.xml): 6dp padding; the mark
  // (weight 1.1), a fading rule (1dp + 3/3dp), the district (.42), from 1×4
  // the dates (2.4: seven lines and two 7dp rules), six prayer boxes (1 each)
  // and the countdown box (1.1), each box 4dp below the last (6dp from 1×5).
  static final float COL_PAD=6f,COL_GAP=4f,COL_GAP_TALL=6f,COL_RULE=7f;
  static final float COL_LOGO=1.1f,COL_CITY=0.42f,COL_DATES=2.4f,COL_REMAINING=1.1f;
  static final int COL_DATE_LINES=7;
  /** Prayer box: 3dp side padding; the name after an icon as tall as the
   * name, 3dp apart, centred as one group over the centred clock (owner,
   * 02.12.2026: names as large as the phone allows, never pushed to a side);
   * name and clock take these shares of the box height and three equal
   * spacers the rest (above, between, below). */
  static final float COL_CELL_PAD=3f,COL_ICON_GAP=3f,COL_NAME_SHARE=0.36f,COL_TIME_SHARE=0.42f;
  static final float COL_NAME_MAX=24f,COL_TIME_MAX=26f;
  /** Countdown box: 3dp padding inside a 2dp outline; up to three lines
   * (.2 each) and the countdown (.4) evenly spaced in .7 of its height. */
  static final float COL_BOX_PAD=3f,COL_BOX_STROKE=2f,COL_BOX_STACK=0.7f,COL_BOX_LINE=0.2f,COL_BOX_COUNTDOWN=0.4f;

  // Evenly spaced boxes (owner, 04.12.2026: "alan içindeki yükseklik
  // yönündeki bütün aralar eşit olacak"): a box's lines stand between equal
  // spacers and WidgetEvenStack evens out their gaps. Two lines share
  // STACK_LINES of the box's height, the gaps the rest; a name and its clock
  // split the lines' share .8 : 1. A single line is fitted to the whole box
  // and the stack shrinks it by the little its two gaps need.
  static final float STACK_LINES=0.76f;
  static final float NAME_SHARE=0.8f/1.8f,TIME_SHARE=1f/1.8f;
  /** A caption over its countdown split the lines' share .3 : .7. */
  static final float CAPTION_SHARE=0.3f,COUNTDOWN_SHARE=0.7f;

  // Six-prayer strip (widget_prayer_strip.xml): header 36dp, rule 1dp with
  // 4/2dp margins, cells (weight 1, 5dp bottom margin) and a 40dp footer
  // that also takes weight .2; cells pad 2dp sideways and 3dp vertically.
  // The footer chip pads 12dp sideways and 2dp vertically.
  static final float STRIP_PAD=8f,STRIP_HEADER=36f,STRIP_RULE=7f,STRIP_CELLS_BOTTOM=5f;
  static final float STRIP_FOOTER=40f,STRIP_FOOTER_WEIGHT=0.2f;
  static final float STRIP_CELL_PAD_X=2f,STRIP_CELL_PAD_Y=3f;
  static final float CHIP_PAD_X=12f,CHIP_PAD_Y=2f;
  static final float NOMINAL_STRIP_WIDTH=300f,NOMINAL_STRIP_HEIGHT=160f;
  // Premium ring footer (widget_ring_premium.xml): 10dp card padding, a 50dp
  // chip with 3dp side padding, cells padding 1dp sideways and 4dp vertically.
  static final float PREMIUM_PAD=10f,PREMIUM_CHIP=50f,PREMIUM_CHIP_PAD=3f;
  static final float PREMIUM_CELL_PAD_X=1f,PREMIUM_CELL_PAD_Y=4f;
  static final float PREMIUM_CELL_GAP=1.5f;
  static final float NOMINAL_PREMIUM_WIDTH=300f;

  /** A box's width and height (dp) inside its paddings. */
  static final class Box{
    final float width,height;
    Box(float width,float height){this.width=Math.max(0f,width);this.height=Math.max(0f,height);}
  }
  /** Name and clock sizes (px) of a two-line prayer box. */
  static final class Pair{
    final float name,clock;
    Pair(float name,float clock){this.name=name;this.clock=clock;}
  }
  /** Caption and countdown sizes (px) of a countdown box. */
  static Pair countdownBox(Context context,Box box,float maxCaptionSp,float maxSp,
      String countdown,String... captions){
    float lines=box.height*STACK_LINES;
    float clock=fit(context,box.width,lines*COUNTDOWN_SHARE,8f,maxSp,true,countdown);
    float caption=fit(context,box.width,lines*CAPTION_SHARE,6f,maxCaptionSp,true,captions);
    return new Pair(Math.min(caption,clock),clock);
  }

  /** Strip: a prayer box (dp, inside its paddings). */
  static Box stripCell(SizeF size){
    float width=size==null?NOMINAL_STRIP_WIDTH:size.getWidth();
    float height=size==null?NOMINAL_STRIP_HEIGHT:size.getHeight();
    float leftover=height-2*STRIP_PAD-STRIP_HEADER-STRIP_RULE-STRIP_CELLS_BOTTOM-STRIP_FOOTER;
    float cells=Math.max(0f,leftover)/(1f+STRIP_FOOTER_WEIGHT);
    return new Box((width-2*STRIP_PAD)/6f-2*STRIP_CELL_PAD_X,cells-2*STRIP_CELL_PAD_Y);
  }
  /** Strip: the countdown chip (dp, inside its paddings). */
  static Box stripFooter(SizeF size){
    float width=size==null?NOMINAL_STRIP_WIDTH:size.getWidth();
    float height=size==null?NOMINAL_STRIP_HEIGHT:size.getHeight();
    float leftover=height-2*STRIP_PAD-STRIP_HEADER-STRIP_RULE-STRIP_CELLS_BOTTOM-STRIP_FOOTER;
    float cells=Math.max(0f,leftover)/(1f+STRIP_FOOTER_WEIGHT);
    return new Box(width-2*STRIP_PAD-2*CHIP_PAD_X,STRIP_FOOTER+STRIP_FOOTER_WEIGHT*cells-2*CHIP_PAD_Y);
  }
  /** Strip: one size for the six prayer names (regular face). */
  static float strip(Context context,SizeF size,String... names){
    Box cell=stripCell(size);
    return fit(context,cell.width,cell.height*STACK_LINES*NAME_SHARE,8f,15f,false,names);
  }
  /** Strip: one size for the six clocks. */
  static float stripClock(Context context,SizeF size,String... clocks){
    Box cell=stripCell(size);
    return fit(context,cell.width,cell.height*STACK_LINES*TIME_SHARE,8f,21f,true,clocks);
  }

  /** Premium ring footer: a prayer box (dp, inside its paddings). */
  static Box premiumCell(SizeF size){
    float width=size==null?NOMINAL_PREMIUM_WIDTH:size.getWidth();
    float cell=(width-2*PREMIUM_PAD-2*PREMIUM_CHIP_PAD)/6f-2*PREMIUM_CELL_GAP;
    return new Box(cell-2*PREMIUM_CELL_PAD_X,PREMIUM_CHIP-2*PREMIUM_CELL_PAD_Y);
  }
  /** Premium ring footer: one size for the six prayer names (regular face). */
  static float premium(Context context,SizeF size,String... names){
    Box cell=premiumCell(size);
    return fit(context,cell.width,cell.height*STACK_LINES*NAME_SHARE,8f,13f,false,names);
  }
  /** Premium ring footer: one size for the six clocks. */
  static float premiumClock(Context context,SizeF size,String... clocks){
    Box cell=premiumCell(size);
    return fit(context,cell.width,cell.height*STACK_LINES*TIME_SHARE,8f,17f,true,clocks);
  }

  // 1×1 (widget_compact_prayer.xml): 5dp padding; the mark (.32), the prayer
  // box (.26) and the "Kalan" box (.42), each box 3dp below the last. The
  // prayer box pads 4dp sideways and 1dp vertically, the "Kalan" box 8 and 2.
  static final float COMPACT_PAD=5f,COMPACT_GAP=3f,COMPACT_MARK=0.32f,COMPACT_NEXT=0.26f,COMPACT_REST=0.42f;
  static final float COMPACT_NEXT_PAD_X=4f,COMPACT_NEXT_PAD_Y=1f,COMPACT_REST_PAD_X=8f,COMPACT_REST_PAD_Y=2f;
  static final float NOMINAL_COMPACT=64f;
  static Box compactNext(SizeF size){
    float width=size==null?NOMINAL_COMPACT:size.getWidth(),height=size==null?NOMINAL_COMPACT:size.getHeight();
    float unit=(height-2*COMPACT_PAD-2*COMPACT_GAP)/(COMPACT_MARK+COMPACT_NEXT+COMPACT_REST);
    return new Box(width-2*COMPACT_PAD-2*COMPACT_NEXT_PAD_X,unit*COMPACT_NEXT-2*COMPACT_NEXT_PAD_Y);
  }
  static Box compactRest(SizeF size){
    float width=size==null?NOMINAL_COMPACT:size.getWidth(),height=size==null?NOMINAL_COMPACT:size.getHeight();
    float unit=(height-2*COMPACT_PAD-2*COMPACT_GAP)/(COMPACT_MARK+COMPACT_NEXT+COMPACT_REST);
    return new Box(width-2*COMPACT_PAD-2*COMPACT_REST_PAD_X,unit*COMPACT_REST-2*COMPACT_REST_PAD_Y);
  }

  // Notlar-2 §12 (owner, 08.12.2026): more 1×1s, 5dp padding like the
  // Tekli Vakit. Kalan Süre (widget_tile_countdown.xml): the prayer's icon
  // and name (.32) over the countdown box (.68), 3dp apart; the box pads 5dp
  // sideways and 2dp vertically. The icon is as tall as the name, 3dp before it.
  static final float TILE_PAD=5f,TILE_GAP=3f,TILE_ICON_GAP=3f,TILE_HEAD=0.32f,TILE_BOX=0.68f;
  static final float TILE_BOX_PAD_X=5f,TILE_BOX_PAD_Y=2f;
  static final float TILE_NAME_MAX=18f,TILE_COUNTDOWN_MAX=44f;
  /** Kalan Süre: the icon and name's row (dp). */
  static Box tileHead(SizeF size){
    float width=size==null?NOMINAL_COMPACT:size.getWidth(),height=size==null?NOMINAL_COMPACT:size.getHeight();
    float unit=(height-2*TILE_PAD-TILE_GAP)/(TILE_HEAD+TILE_BOX);
    return new Box(width-2*TILE_PAD,unit*TILE_HEAD);
  }
  /** Kalan Süre: the countdown box (dp, inside its paddings). */
  static Box tileBox(SizeF size){
    float width=size==null?NOMINAL_COMPACT:size.getWidth(),height=size==null?NOMINAL_COMPACT:size.getHeight();
    float unit=(height-2*TILE_PAD-TILE_GAP)/(TILE_HEAD+TILE_BOX);
    return new Box(width-2*TILE_PAD-2*TILE_BOX_PAD_X,unit*TILE_BOX-2*TILE_BOX_PAD_Y);
  }
  /** A name after an icon as tall as the name, the two on one line of
   * {@code row}: the name's size (px). Without the icon it takes the width. */
  static float tileName(Context context,Box row,boolean icon,String name){
    float density=context.getResources().getDisplayMetrics().density;
    if(!icon)return fit(context,row.width,row.height,7f,TILE_NAME_MAX,true,name);
    float px=fit(context,row.width-TILE_ICON_GAP-12f,row.height,7f,TILE_NAME_MAX,true,name);
    for(int pass=0;pass<2;pass++)
      px=fit(context,row.width-TILE_ICON_GAP-px/density,row.height,7f,TILE_NAME_MAX,true,name);
    return px;
  }
  // Vakit Saati (widget_tile_time.xml): the card is one even stack inside
  // its 5dp padding; the icon, the gold name and the clock share
  // STACK_LINES of the height .22 : .26 : .52, the clock the largest text.
  static final float TIME_ICON=0.22f,TIME_NAME=0.26f,TIME_CLOCK=0.52f;
  static final float TIME_NAME_MAX=20f,TIME_CLOCK_MAX=40f;
  /** Vakit Saati's sizes (px) at one launcher size, and the card's height inside its padding (dp). */
  static final class TimeTile{
    final float icon,name,clock,height;
    TimeTile(float icon,float name,float clock,float height){
      this.icon=icon;this.name=name;this.clock=clock;this.height=height;
    }
  }
  static TimeTile tileTime(Context context,SizeF size,String name,String clock){
    float density=context.getResources().getDisplayMetrics().density;
    float width=(size==null?NOMINAL_COMPACT:size.getWidth())-2*TILE_PAD;
    float height=(size==null?NOMINAL_COMPACT:size.getHeight())-2*TILE_PAD;
    float lines=height*STACK_LINES;
    float clockPx=fit(context,width,lines*TIME_CLOCK,10f,TIME_CLOCK_MAX,true,clock);
    float namePx=Math.min(clockPx,fit(context,width,lines*TIME_NAME,7f,TIME_NAME_MAX,true,name));
    // The icon a little taller than the name, never more than its share.
    float iconPx=Math.min(lines*TIME_ICON*density,namePx*ROW_ICON);
    return new TimeTile(iconPx,namePx,clockPx,height);
  }

  // 2×2 (widget_next_prayer.xml): 9dp padding; a 36dp header, the date
  // line (12dp, weight .18, 4dp above), the prayer (20dp, weight .5) and the
  // countdown chip (36dp, weight .8, 6dp above) padding 10dp sideways, 2dp
  // vertically.
  static final float NEXT_PAD=9f,NEXT_HEADER=36f,NEXT_LABEL=12f,NEXT_LABEL_GAP=4f,NEXT_NAME=20f;
  static final float NEXT_CHIP=36f,NEXT_CHIP_GAP=6f,NEXT_LABEL_WEIGHT=0.18f,NEXT_NAME_WEIGHT=0.5f,NEXT_CHIP_WEIGHT=0.8f;
  static final float NEXT_CHIP_PAD_X=10f;
  static final float NOMINAL_NEXT=150f;
  static Box nextChip(SizeF size){
    float width=size==null?NOMINAL_NEXT:size.getWidth(),height=size==null?NOMINAL_NEXT:size.getHeight();
    float leftover=Math.max(0f,height-2*NEXT_PAD-NEXT_HEADER-NEXT_LABEL_GAP-NEXT_LABEL-NEXT_NAME-NEXT_CHIP_GAP-NEXT_CHIP);
    float chip=NEXT_CHIP+leftover*NEXT_CHIP_WEIGHT/(NEXT_LABEL_WEIGHT+NEXT_NAME_WEIGHT+NEXT_CHIP_WEIGHT);
    return new Box(width-2*NEXT_PAD-2*NEXT_CHIP_PAD_X,chip-2*CHIP_PAD_Y);
  }

  // Mini ring (widget_ring_mini.xml): 6dp padding, a 40dp countdown chip.
  static final float MINI_PAD=6f,MINI_CHIP=40f;
  static final float NOMINAL_MINI=150f;
  static Box miniChip(SizeF size){
    float width=size==null?NOMINAL_MINI:size.getWidth();
    return new Box(width-2*MINI_PAD-2*CHIP_PAD_X,MINI_CHIP-2*CHIP_PAD_Y);
  }

  // 1×2 (widget_slim_prayer.xml): 6dp padding; two halves (weight 1 each)
  // around a 1dp rule with 4dp margins. The lower half: "KALAN SÜRE" (weight
  // .45) over the countdown chip (30dp, weight 1.6, 4dp above, 3dp side pad).
  static final float SLIM_PAD=6f,SLIM_RULE=9f,SLIM_CAPTION=0.45f,SLIM_CHIP=30f,SLIM_CHIP_WEIGHT=1.6f;
  static final float SLIM_CHIP_GAP=4f,SLIM_CHIP_PAD_X=3f;
  static final float NOMINAL_SLIM_WIDTH=64f,NOMINAL_SLIM_HEIGHT=140f;
  static Box slimChip(SizeF size){
    float width=size==null?NOMINAL_SLIM_WIDTH:size.getWidth();
    float height=size==null?NOMINAL_SLIM_HEIGHT:size.getHeight();
    float half=(height-2*SLIM_PAD-SLIM_RULE)/2f;
    float leftover=Math.max(0f,half-SLIM_CHIP-SLIM_CHIP_GAP);
    return new Box(width-2*SLIM_PAD-2*SLIM_CHIP_PAD_X,
        SLIM_CHIP+leftover*SLIM_CHIP_WEIGHT/(SLIM_CAPTION+SLIM_CHIP_WEIGHT));
  }

  // 2×1 (widget_next_wide.xml): 6dp padding; the top (1) over the dates
  // (.36), 4dp apart. Left (1): the mark (.32) over the prayer box (.68),
  // 4dp apart; right (1.3, 4dp after): the district (.32) over the "Kalan"
  // box (.68). Boxes: 4dp (prayer) or 6dp (Kalan) side insets, 2dp above
  // and below, a 2dp outline; two evenly spaced lines each (name and
  // clock of one size; "Kalan" over the countdown). The countdown is the
  // largest text; the district never outgrows the prayer.
  static final float WIDE_PAD=6f,WIDE_GAP=4f,WIDE_DATES=0.36f,WIDE_LEFT=1f,WIDE_RIGHT=1.3f;
  static final float WIDE_HEAD=0.32f,WIDE_BOX=0.68f,WIDE_BOX_STROKE=2f,WIDE_BOX_PAD_Y=2f;
  static final float WIDE_PRAYER_PAD=4f,WIDE_KALAN_PAD=6f;
  static final float NOMINAL_WIDE_WIDTH=150f,NOMINAL_WIDE_HEIGHT=80f;
  /** Text sizes (px) for one 2×1 card at one launcher size; the boxes' height (dp). */
  static final class WideType{
    final float prayer,city,kalan,countdown,date,box;
    WideType(float prayer,float city,float kalan,float countdown,float date,float box){
      this.prayer=prayer;this.city=city;this.kalan=kalan;this.countdown=countdown;this.date=date;this.box=box;
    }
  }
  static WideType wide(Context context,SizeF size,String name,String clock,String city,
      String hijri,String civil,String countdown){
    float width=(size==null?NOMINAL_WIDE_WIDTH:size.getWidth())-2*WIDE_PAD;
    float height=(size==null?NOMINAL_WIDE_HEIGHT:size.getHeight())-2*WIDE_PAD;
    boolean dated=!(hijri.isEmpty()&&civil.isEmpty());
    float top=dated?(height-WIDE_GAP)/(1f+WIDE_DATES):height;
    float dates=dated?(height-WIDE_GAP)*WIDE_DATES/(1f+WIDE_DATES):0f;
    float left=(width-WIDE_GAP)*WIDE_LEFT/(WIDE_LEFT+WIDE_RIGHT);
    float right=(width-WIDE_GAP)*WIDE_RIGHT/(WIDE_LEFT+WIDE_RIGHT);
    float column=top-WIDE_GAP;
    float box=column*WIDE_BOX-2*WIDE_BOX_PAD_Y-2*WIDE_BOX_STROKE;
    float prayer=fit(context,left-2*WIDE_PRAYER_PAD-2*WIDE_BOX_STROKE,box*STACK_LINES/2f,
        7f,22f,true,name,clock);
    float place=Math.min(prayer,fit(context,right,column*WIDE_HEAD,7f,16f,false,city));
    Pair kalan=countdownBox(context,new Box(right-2*WIDE_KALAN_PAD-2*WIDE_BOX_STROKE,box),18f,40f,
        countdown,"Kalan");
    float date=dated?fit(context,width,dates/2f,7f,15f,true,hijri,civil):prayer;
    return new WideType(prayer,place,kalan.name,kalan.clock,date,box);
  }

  // The dial with its prayers listed on the left (widget_ring_premium_wide.xml:
  // the "Vakit Çemberi Listeli" widget, and the 4×4 once widened): 8dp
  // padding; the list (.3) beside the dial stage (1, 8dp after). The list is
  // the mark (1.1) over six boxes (1 each, 4dp apart), each the column's box:
  // 3dp side padding, the name after an icon as tall as the name, centred
  // over the centred clock.
  static final float PREMIUM_WIDE_RATIO=1.3f,LIST_PAD=8f,LIST=0.3f,LIST_GAP=8f;
  static final float LIST_MARK=1.1f,LIST_CELL_GAP=4f;
  /** Dial side (dp) of the listed layout: the stage's width or height. */
  static float premiumWideSide(SizeF size){
    float stage=(size.getWidth()-2*LIST_PAD-LIST_GAP)/(1f+LIST);
    return Math.min(stage,size.getHeight()-2*LIST_PAD);
  }
  /** The list's names (one size, icon as tall as the name) and clocks (one
   * size), and a box's height (dp). */
  static float[] dialList(Context context,SizeF size,String[] names,String[] clocks){
    float density=context.getResources().getDisplayMetrics().density;
    float width=(size.getWidth()-2*LIST_PAD-LIST_GAP)*LIST/(1f+LIST);
    float unit=Math.max(0f,size.getHeight()-2*LIST_PAD-6*LIST_CELL_GAP)/(LIST_MARK+6f);
    float inner=width-2*COL_CELL_PAD;
    float timePx=fit(context,inner,unit*COL_TIME_SHARE,8f,COL_TIME_MAX,true,clocks);
    float labelPx=fit(context,inner-COL_ICON_GAP-12f,unit*COL_NAME_SHARE,7f,COL_NAME_MAX,true,names);
    for(int pass=0;pass<2;pass++)
      labelPx=fit(context,inner-COL_ICON_GAP-labelPx/density,unit*COL_NAME_SHARE,7f,COL_NAME_MAX,true,names);
    return new float[]{labelPx,timePx,unit};
  }

  // The home dial's centre (the premium frame) at 360 units: the app's
  // centerMedallionLayout (owner, 04.12.2026), as offsets from the dial's
  // centre. A 90 / 180 / 90 column: the title fixed above the centre line,
  // the countdown's top on it; under it an ornament, the one-line
  // "Kerahet vakti" or a label over its countdown; the district under them,
  // a step lower for two lines. The dates run along an arc in the art.
  static final float DIAL_SIDE=90f,DIAL_COLUMN=180f;
  static final float DIAL_TITLE_TOP=-21.639f,DIAL_TITLE=20.656f;
  static final float DIAL_LINE_TOP=39.344f,DIAL_LINE=14.754f;
  static final float DIAL_LABEL_TOP=38.361f,DIAL_LABEL=12.787f,DIAL_CLOCK=14.754f;
  static final float DIAL_CITY_TOP=58.033f,DIAL_CITY_TOP_TWO=68.852f,DIAL_CITY=15.738f;
  /** The crown (minaret or logo), and the logo's share of its height. */
  static final float DIAL_CROWN=55.214f,DIAL_LOGO_SHARE=.8f;
  /** Text stays inside the gold dot ring; the district may reach the inner
   * gold ring, as the home medallion lets it (centerMedallionLayout). */
  static final float DIAL_SAFE=94f,DIAL_SAFE_CITY=99f;
  /** Centre text sizes (px) of the dial at one frame side (dp). */
  static final class DialType{
    final float title,line,label,clock,city;
    DialType(float title,float line,float label,float clock,float city){
      this.title=title;this.line=line;this.label=label;this.clock=clock;this.city=city;
    }
  }
  /** Width (dp) a line from {@code top} to {@code top+height} (units from
   * the centre) has inside a circle of {@code radius} units. */
  private static float chord(float side,float radius,float top,float height){
    float edge=Math.min(Math.max(Math.abs(top),Math.abs(top+height)),radius);
    return Math.min(DIAL_COLUMN,2f*(float)Math.sqrt(radius*radius-edge*edge))*side/360f;
  }
  static DialType dial(Context context,float side,int lines,String title,String label,String city){
    float unit=side/360f;
    float heading=row(context,chord(side,DIAL_SAFE,DIAL_TITLE_TOP,DIAL_TITLE),unit*DIAL_TITLE,8f,22f,true,title);
    float line=row(context,chord(side,DIAL_SAFE,DIAL_LINE_TOP,DIAL_LINE),unit*DIAL_LINE,7f,16f,true,
        "Kerahet vakti");
    // The longest label sets one size for both, so the line never jumps.
    float labelSize=row(context,chord(side,DIAL_SAFE,DIAL_LABEL_TOP,DIAL_LABEL),unit*DIAL_LABEL,7f,14f,true,
        label,"Kerahetin çıkmasına","Kerahete kalan");
    float clock=row(context,chord(side,DIAL_SAFE,DIAL_LABEL_TOP+DIAL_LABEL,DIAL_CLOCK),unit*DIAL_CLOCK,7f,16f,true,
        "0:00:00");
    // Owner (06.12.2026): the district alone, no location icon, centred on
    // the whole width the inner gold ring allows, as on the home dial.
    float y=lines==2?DIAL_CITY_TOP_TWO:DIAL_CITY_TOP;
    float district=row(context,chord(side,DIAL_SAFE_CITY,y,DIAL_CITY),unit*DIAL_CITY,7f,15f,false,city);
    return new DialType(heading,line,labelSize,clock,district);
  }
  /**
   * A centre line of the dial: {@link #fit} that never outgrows its row.
   * On a small dial or a large system font the readability floor gives way
   * to the row's height, so neighbouring lines (the Hijri and the Gregorian
   * date) can never run into each other (owner, 03.12.2026).
   */
  private static float row(Context context,float widthDp,float heightDp,float minSp,float maxSp,
      boolean bold,String... texts){
    float fitted=fit(context,widthDp,heightDp,minSp,maxSp,bold,texts);
    float tallest=fit(context,1e6f,heightDp,0f,maxSp,bold,texts);
    return Math.min(fitted,tallest);
  }

  // Date headers (daily, focus, strip, premium ring): the mark, 8dp, the two
  // date lines (weight 1.7), 6dp, the district (weight 1).
  static final float HEADER_DATES=1.7f,HEADER_CITY=1f,HEADER_GAP_DATES=8f,HEADER_GAP_CITY=6f;
  /** One size for the Hijri and the Gregorian line of a date header. */
  static float header(Context context,SizeF size,float nominalWidth,float pad,float mark,
      float height,String... dates){
    float width=size==null?nominalWidth:size.getWidth();
    float flex=width-2*pad-mark-HEADER_GAP_DATES-HEADER_GAP_CITY;
    return fit(context,flex*HEADER_DATES/(HEADER_DATES+HEADER_CITY),height/2f,8f,14f,true,dates);
  }

  // Daily list (widget_prayer_day.xml): 8dp padding, 36dp header, 8dp rule,
  // the list (weight 1) and a 40dp footer (weight .2, 5dp above it). Two
  // columns parted by a 1dp rule with 5dp gap; rows pad 5/6dp around a 15dp
  // bullet, then name : clock = 1 : .9.
  static final float DAY_PAD=8f,DAY_HEADER=36f,DAY_RULE=8f;
  static final float DAY_FOOTER=40f,DAY_FOOTER_WEIGHT=0.2f,DAY_FOOTER_GAP=5f;
  static final float DAY_COLUMN_GAP=6f,DAY_ROW_PAD=11f,DAY_BULLET=15f,DAY_NAME_SHARE=1f/1.9f;
  /** Daily list: the countdown chip (dp, inside its paddings). */
  static Box dayFooter(SizeF size){
    float width=size==null?NOMINAL_STRIP_WIDTH:size.getWidth();
    float height=size==null?NOMINAL_STRIP_HEIGHT:size.getHeight();
    float body=Math.max(0f,height-2*DAY_PAD-DAY_HEADER-DAY_RULE-DAY_FOOTER-DAY_FOOTER_GAP)
        /(1f+DAY_FOOTER_WEIGHT);
    return new Box(width-2*DAY_PAD-2*CHIP_PAD_X,DAY_FOOTER+DAY_FOOTER_WEIGHT*body-2*CHIP_PAD_Y);
  }
  /** Daily list: one size for the six prayer names (regular face). */
  static float dayNames(Context context,SizeF size,String... names){
    float width=size==null?NOMINAL_STRIP_WIDTH:size.getWidth();
    float height=size==null?NOMINAL_STRIP_HEIGHT:size.getHeight();
    float column=(width-2*DAY_PAD-DAY_COLUMN_GAP)/2f;
    float body=Math.max(0f,height-2*DAY_PAD-DAY_HEADER-DAY_RULE-DAY_FOOTER-DAY_FOOTER_GAP)
        /(1f+DAY_FOOTER_WEIGHT);
    return fit(context,(column-DAY_ROW_PAD-DAY_BULLET)*DAY_NAME_SHARE,body/3f,9f,16f,false,names);
  }

  /** Text sizes (px) for one row card at one launcher size; the icon (px),
   * a prayer box and the countdown box (dp, inside their paddings). */
  static final class RowType{
    final float caption,clock,icon,info,title,countdown,kerahet;
    final Box cell,box;
    RowType(float caption,float clock,float icon,float info,float title,float countdown,float kerahet,
        Box cell,Box box){
      this.caption=caption;this.clock=clock;this.icon=icon;this.info=info;this.title=title;
      this.countdown=countdown;this.kerahet=kerahet;this.cell=cell;this.box=box;
    }
  }
  /** Text sizes (px) for one column card at one launcher size; a prayer box
   * and the countdown box (dp, inside their paddings). */
  static final class ColumnType{
    final float city,date,label,icon,time,box,countdown;
    final Box cell,remaining;
    ColumnType(float city,float date,float label,float icon,float time,float box,float countdown,
        Box cell,Box remaining){
      this.city=city;this.date=date;this.label=label;this.icon=icon;this.time=time;this.box=box;
      this.countdown=countdown;this.cell=cell;this.remaining=remaining;
    }
  }

  /**
   * Row: the six names share one size; the district and both dates share
   * another (the widest line decides); the box title and the mark's
   * "Kerahet" fit their rooms.
   */
  static RowType row(Context context,SizeF size,String[] labels,String[] clocks,String title,
      String city,String hijri,String civil,String countdown){
    float width=size.getWidth()-2*ROW_PAD,height=size.getHeight()-2*ROW_PAD;
    float header=(height-ROW_GAP)*ROW_HEADER/(ROW_HEADER+1f);
    float prayers=(height-ROW_GAP)/(ROW_HEADER+1f);
    float cell=(width-5*ROW_GAP)/6f;
    Box cellBox=new Box(cell-2*ROW_CELL_PAD,prayers-2*ROW_CELL_PAD);
    float caption=fit(context,cellBox.width,cellBox.height*ROW_STACK*ROW_LABEL_SHARE,7f,15f,true,labels);
    float clock=fit(context,cellBox.width,cellBox.height*ROW_STACK*ROW_TIME_SHARE,7f,18f,true,clocks);
    float icon=Math.min(caption*ROW_ICON,cellBox.height*ROW_STACK*ROW_ICON_SHARE*
        context.getResources().getDisplayMetrics().density);
    float unit=(width-ROW_INFO_START-2*ROW_GAP)/(ROW_INFO+ROW_LOGO+ROW_REMAINING);
    float line=(header-2*ROW_LINE_GAP-ROW_RULE)/3f;
    // The rule's 14dp end inset is optical; text keeps 4% more room still.
    float room=unit*ROW_INFO*.96f;
    float info=Math.min(fit(context,room,line,6.5f,15f,true,hijri,civil),
        fit(context,room,line,6.5f,15f,false,city));
    Box box=new Box(unit*ROW_REMAINING-2*ROW_BOX_PAD_X-2*ROW_BOX_STROKE,
        header-2*ROW_BOX_PAD_Y-2*ROW_BOX_STROKE);
    Pair heading=countdownBox(context,box,16f,30f,countdown,title);
    float kerahet=fit(context,unit*ROW_LOGO,header*.24f,6f,13f,true,"Kerahet");
    return new RowType(caption,clock,icon,info,heading.name,heading.clock,kerahet,cellBox,box);
  }

  /**
   * Column: the district; the seven date lines (one size); the six names (one
   * size, after an icon as tall as the name, fitted so "Akşam" fills its
   * room); the six clocks (one size); the countdown box's texts (one size).
   */
  static ColumnType column(Context context,SizeF size,boolean dates,boolean remaining,
      float gap,String city,String[] dateLines,String[] labels,String[] clocks,
      String countdown,String... boxTexts){
    float density=context.getResources().getDisplayMetrics().density;
    float width=size.getWidth()-2*COL_PAD,height=size.getHeight()-2*COL_PAD;
    float weights=COL_LOGO+COL_CITY+(dates?COL_DATES:0f)+6f+(remaining?COL_REMAINING:0f);
    float unit=Math.max(0f,height-COL_RULE-gap*(6+(remaining?1:0)))/weights;
    float cityPx=fit(context,width,unit*COL_CITY,7f,13f,true,city);
    float datePx=dates?fit(context,width,(unit*COL_DATES-2*COL_RULE)/COL_DATE_LINES,
        6f,12f,true,dateLines):0f;
    float inner=width-2*COL_CELL_PAD;
    float timePx=fit(context,inner,unit*COL_TIME_SHARE,8f,COL_TIME_MAX,true,clocks);
    // The icon is as tall as the name: settle both in two passes.
    float labelPx=fit(context,inner-COL_ICON_GAP-12f,unit*COL_NAME_SHARE,7f,COL_NAME_MAX,true,labels);
    for(int pass=0;pass<2;pass++)
      labelPx=fit(context,inner-COL_ICON_GAP-labelPx/density,unit*COL_NAME_SHARE,7f,COL_NAME_MAX,true,labels);
    Box remainingBox=new Box(width-2*(COL_BOX_PAD+COL_BOX_STROKE),unit*COL_REMAINING-2*COL_BOX_PAD);
    // Up to three lines and the countdown: each line a quarter of the lines' share.
    float lines=remainingBox.height*COL_BOX_STACK;
    float countdownPx=fit(context,remainingBox.width,lines*COL_BOX_COUNTDOWN,8f,22f,true,countdown);
    float boxPx=Math.min(countdownPx,
        fit(context,remainingBox.width,lines*COL_BOX_LINE,6f,13f,true,boxTexts));
    return new ColumnType(cityPx,datePx,labelPx,labelPx,timePx,boxPx,countdownPx,
        new Box(inner,unit),remainingBox);
  }

  /**
   * Largest size (px), between minSp and maxSp, at which every text fits one
   * line of a boxWidthDp × boxHeightDp box (no font padding). Empty texts
   * are ignored; a group with nothing to measure gets maxSp.
   */
  static float fit(Context context,float boxWidthDp,float boxHeightDp,
      float minSp,float maxSp,boolean bold,String... texts){
    return fit(context,boxWidthDp,boxHeightDp,minSp,maxSp,
        bold?Typeface.DEFAULT_BOLD:Typeface.DEFAULT,texts);
  }
  /** As {@link #fit(Context,float,float,float,float,boolean,String...)} in a given face. */
  static float fit(Context context,float boxWidthDp,float boxHeightDp,
      float minSp,float maxSp,Typeface face,String... texts){
    DisplayMetrics metrics=context.getResources().getDisplayMetrics();
    float min=TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP,minSp,metrics);
    float max=TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP,maxSp,metrics);
    Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG);
    paint.setTypeface(face);
    paint.setTextSize(100f);
    float widest=0f;
    for(String text:texts){
      if(text!=null&&!text.isEmpty())widest=Math.max(widest,paint.measureText(text));
    }
    Paint.FontMetrics font=paint.getFontMetrics();
    float lineAt100=font.descent-font.ascent;
    float byWidth=widest>0f
        ?100f*Math.max(0f,boxWidthDp)*metrics.density*WIDTH_SAFETY/widest:max;
    float byHeight=lineAt100>0f
        ?100f*Math.max(0f,boxHeightDp)*metrics.density/lineAt100:max;
    return Math.max(min,Math.min(max,Math.min(byWidth,byHeight)));
  }
}
