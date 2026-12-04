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
  // 4dp after the last. The box: 6/2dp insets, title .3 and countdown .52
  // between three .06 spacers. A prayer cell: 2dp padding, icon .28, name
  // .32, clock .40; cells 4dp apart.
  static final float ROW_PAD=6f,ROW_GAP=4f,ROW_CELL_PAD=2f;
  static final float ROW_HEADER=0.9f,ROW_INFO=1.6f,ROW_INFO_START=2f,ROW_LOGO=0.9f,ROW_REMAINING=1.4f;
  static final float ROW_LINE_GAP=2f,ROW_RULE=5f;
  static final float ROW_BOX_PAD_X=6f,ROW_BOX_PAD_Y=2f,ROW_BOX_STROKE=2f;
  static final float ROW_BOX_TITLE=0.3f,ROW_BOX_SPACE=0.06f,ROW_BOX_COUNTDOWN=0.52f;
  /** Label share of a cell: icon .28, label .32, clock .40. */
  static final float ROW_LABEL_SHARE=0.32f;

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
  /** Countdown box: 3dp padding inside a 2dp outline; three text lines of
   * .25 and the countdown .5. */
  static final float COL_BOX_PAD=3f,COL_BOX_STROKE=2f,COL_BOX_LINE=0.25f;

  // Six-prayer strip (widget_prayer_strip.xml): header 36dp, rule 1dp with
  // 4/2dp margins, cells (weight 1, 5dp bottom margin) and a 40dp footer
  // that also takes weight .2; cells pad 2dp sideways and 3dp vertically,
  // and the clock sits 3dp under the name (name .8 : clock 1).
  static final float STRIP_PAD=8f,STRIP_HEADER=36f,STRIP_RULE=7f,STRIP_CELLS_BOTTOM=5f;
  static final float STRIP_FOOTER=40f,STRIP_FOOTER_WEIGHT=0.2f;
  static final float STRIP_CELL_PAD_X=2f,STRIP_CELL_PAD_Y=3f,STRIP_TIME_GAP=3f;
  static final float NAME_SHARE=0.8f/1.8f;
  static final float NOMINAL_STRIP_WIDTH=300f,NOMINAL_STRIP_HEIGHT=160f;
  // Premium ring footer (widget_ring_premium.xml): 10dp card padding, a 50dp
  // chip with 3dp side padding, cells padding 1dp sideways and 4dp vertically.
  static final float PREMIUM_PAD=10f,PREMIUM_CHIP=50f,PREMIUM_CHIP_PAD=3f;
  static final float PREMIUM_CELL_PAD_X=1f,PREMIUM_CELL_PAD_Y=4f,PREMIUM_TIME_GAP=3f;
  static final float PREMIUM_CELL_GAP=1.5f;
  static final float NOMINAL_PREMIUM_WIDTH=300f;

  /** Strip: one size for the six prayer names (regular face). */
  static float strip(Context context,SizeF size,String... names){
    float width=size==null?NOMINAL_STRIP_WIDTH:size.getWidth();
    float height=size==null?NOMINAL_STRIP_HEIGHT:size.getHeight();
    float leftover=height-2*STRIP_PAD-STRIP_HEADER-STRIP_RULE-STRIP_CELLS_BOTTOM-STRIP_FOOTER;
    float cells=Math.max(0f,leftover)/(1f+STRIP_FOOTER_WEIGHT);
    float cell=(width-2*STRIP_PAD)/6f;
    return fit(context,cell-2*STRIP_CELL_PAD_X,
        (cells-2*STRIP_CELL_PAD_Y-STRIP_TIME_GAP)*NAME_SHARE,8f,15f,false,names);
  }

  /** Premium ring footer: one size for the six prayer names (regular face). */
  static float premium(Context context,SizeF size,String... names){
    float width=size==null?NOMINAL_PREMIUM_WIDTH:size.getWidth();
    float cell=(width-2*PREMIUM_PAD-2*PREMIUM_CHIP_PAD)/6f-2*PREMIUM_CELL_GAP;
    return fit(context,cell-2*PREMIUM_CELL_PAD_X,
        (PREMIUM_CHIP-2*PREMIUM_CELL_PAD_Y-PREMIUM_TIME_GAP)*NAME_SHARE,8f,13f,false,names);
  }

  // 2×1 (widget_next_wide.xml): 6dp padding; the top (1) over the dates
  // (.36), 4dp apart. Left (1): the mark (.32) over the prayer box (.68),
  // 4dp apart; right (1.3, 4dp after): the district (.32) over the "Kalan"
  // box (.68). Boxes: 4dp (prayer) or 6dp (Kalan) side insets, 2dp above
  // and below, a 2dp outline; blocks .44/.44 (prayer) and .34/.54 (title,
  // countdown) between three .04 spacers. The countdown is the largest
  // text; the district never outgrows the prayer.
  static final float WIDE_PAD=6f,WIDE_GAP=4f,WIDE_DATES=0.36f,WIDE_LEFT=1f,WIDE_RIGHT=1.3f;
  static final float WIDE_HEAD=0.32f,WIDE_BOX=0.68f,WIDE_BOX_STROKE=2f,WIDE_BOX_PAD_Y=2f;
  static final float WIDE_PRAYER_PAD=4f,WIDE_KALAN_PAD=6f;
  static final float WIDE_PRAYER_LINE=0.44f,WIDE_KALAN_LINE=0.34f;
  static final float NOMINAL_WIDE_WIDTH=150f,NOMINAL_WIDE_HEIGHT=80f;
  /** Text sizes (px) for one 2×1 card at one launcher size. */
  static final class WideType{
    final float prayer,city,kalan,date;
    WideType(float prayer,float city,float kalan,float date){
      this.prayer=prayer;this.city=city;this.kalan=kalan;this.date=date;
    }
  }
  static WideType wide(Context context,SizeF size,String name,String clock,String city,
      String hijri,String civil){
    float width=(size==null?NOMINAL_WIDE_WIDTH:size.getWidth())-2*WIDE_PAD;
    float height=(size==null?NOMINAL_WIDE_HEIGHT:size.getHeight())-2*WIDE_PAD;
    boolean dated=!(hijri.isEmpty()&&civil.isEmpty());
    float top=dated?(height-WIDE_GAP)/(1f+WIDE_DATES):height;
    float dates=dated?(height-WIDE_GAP)*WIDE_DATES/(1f+WIDE_DATES):0f;
    float left=(width-WIDE_GAP)*WIDE_LEFT/(WIDE_LEFT+WIDE_RIGHT);
    float right=(width-WIDE_GAP)*WIDE_RIGHT/(WIDE_LEFT+WIDE_RIGHT);
    float column=top-WIDE_GAP;
    float box=column*WIDE_BOX-2*WIDE_BOX_PAD_Y-2*WIDE_BOX_STROKE;
    float prayer=fit(context,left-2*WIDE_PRAYER_PAD-2*WIDE_BOX_STROKE,box*WIDE_PRAYER_LINE,
        7f,22f,true,name,clock);
    float place=Math.min(prayer,fit(context,right,column*WIDE_HEAD,7f,16f,false,city));
    float kalan=fit(context,right-2*WIDE_KALAN_PAD-2*WIDE_BOX_STROKE,box*WIDE_KALAN_LINE,
        7f,18f,true,"Kalan");
    float date=dated?fit(context,width,dates/2f,7f,15f,true,hijri,civil):prayer;
    return new WideType(prayer,place,kalan,date);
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
  /** The list's names (one size, icon as tall as the name) and clocks (one size). */
  static float[] dialList(Context context,SizeF size,String[] names,String[] clocks){
    float density=context.getResources().getDisplayMetrics().density;
    float width=(size.getWidth()-2*LIST_PAD-LIST_GAP)*LIST/(1f+LIST);
    float unit=Math.max(0f,size.getHeight()-2*LIST_PAD-6*LIST_CELL_GAP)/(LIST_MARK+6f);
    float inner=width-2*COL_CELL_PAD;
    float timePx=fit(context,inner,unit*COL_TIME_SHARE,8f,COL_TIME_MAX,true,clocks);
    float labelPx=fit(context,inner-COL_ICON_GAP-12f,unit*COL_NAME_SHARE,7f,COL_NAME_MAX,true,names);
    for(int pass=0;pass<2;pass++)
      labelPx=fit(context,inner-COL_ICON_GAP-labelPx/density,unit*COL_NAME_SHARE,7f,COL_NAME_MAX,true,names);
    return new float[]{labelPx,timePx};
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
  static final float DIAL_CITY_TOP=58.033f,DIAL_CITY_TOP_TWO=68.852f,DIAL_CITY=15.738f,DIAL_PIN_GAP=3f;
  /** The crown (minaret or logo), and the logo's share of its height. */
  static final float DIAL_CROWN=55.214f,DIAL_LOGO_SHARE=.8f;
  /** Text stays inside the gold dot ring; the district may reach the inner
   * gold ring, as the home medallion lets it (centerMedallionLayout). */
  static final float DIAL_SAFE=94f,DIAL_SAFE_CITY=99f;
  /** Centre text sizes (px) of the dial at one frame side (dp); the pin's side (dp). */
  static final class DialType{
    final float title,line,label,clock,city,pin;
    DialType(float title,float line,float label,float clock,float city,float pin){
      this.title=title;this.line=line;this.label=label;this.clock=clock;this.city=city;this.pin=pin;
    }
  }
  /** Width (dp) a line from {@code top} to {@code top+height} (units from
   * the centre) has inside a circle of {@code radius} units. */
  private static float chord(float side,float radius,float top,float height){
    float edge=Math.min(Math.max(Math.abs(top),Math.abs(top+height)),radius);
    return Math.min(DIAL_COLUMN,2f*(float)Math.sqrt(radius*radius-edge*edge))*side/360f;
  }
  static DialType dial(Context context,float side,int lines,String title,String label,String city){
    float density=context.getResources().getDisplayMetrics().density;
    float unit=side/360f;
    float heading=row(context,chord(side,DIAL_SAFE,DIAL_TITLE_TOP,DIAL_TITLE),unit*DIAL_TITLE,8f,22f,true,title);
    float line=row(context,chord(side,DIAL_SAFE,DIAL_LINE_TOP,DIAL_LINE),unit*DIAL_LINE,7f,16f,true,
        "Kerahet vakti");
    // The longest label sets one size for both, so the line never jumps.
    float labelSize=row(context,chord(side,DIAL_SAFE,DIAL_LABEL_TOP,DIAL_LABEL),unit*DIAL_LABEL,7f,14f,true,
        label,"Kerahetin çıkmasına","Kerahete kalan");
    float clock=row(context,chord(side,DIAL_SAFE,DIAL_LABEL_TOP+DIAL_LABEL,DIAL_CLOCK),unit*DIAL_CLOCK,7f,16f,true,
        "0:00:00");
    // The pin is as tall as the district's letters, 3dp before them, with an
    // unseen twin after them so the district itself is centred.
    float y=lines==2?DIAL_CITY_TOP_TWO:DIAL_CITY_TOP;
    float room=chord(side,DIAL_SAFE_CITY,y,DIAL_CITY),height=unit*DIAL_CITY;
    float district=row(context,room-2f*(DIAL_PIN_GAP+height),height,7f,15f,false,city);
    for(int pass=0;pass<2;pass++)
      district=row(context,room-2f*(DIAL_PIN_GAP+district/density),height,7f,15f,false,city);
    return new DialType(heading,line,labelSize,clock,district,district/density);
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
  /** Daily list: one size for the six prayer names (regular face). */
  static float dayNames(Context context,SizeF size,String... names){
    float width=size==null?NOMINAL_STRIP_WIDTH:size.getWidth();
    float height=size==null?NOMINAL_STRIP_HEIGHT:size.getHeight();
    float column=(width-2*DAY_PAD-DAY_COLUMN_GAP)/2f;
    float body=Math.max(0f,height-2*DAY_PAD-DAY_HEADER-DAY_RULE-DAY_FOOTER-DAY_FOOTER_GAP)
        /(1f+DAY_FOOTER_WEIGHT);
    return fit(context,(column-DAY_ROW_PAD-DAY_BULLET)*DAY_NAME_SHARE,body/3f,9f,16f,false,names);
  }

  /** Text sizes (px) for one row card at one launcher size. */
  static final class RowType{
    final float caption,info,title,kerahet;
    RowType(float caption,float info,float title,float kerahet){
      this.caption=caption;this.info=info;this.title=title;this.kerahet=kerahet;
    }
  }
  /** Text sizes (px) for one column card at one launcher size. */
  static final class ColumnType{
    final float city,date,label,icon,time,box;
    ColumnType(float city,float date,float label,float icon,float time,float box){
      this.city=city;this.date=date;this.label=label;this.icon=icon;this.time=time;this.box=box;
    }
  }

  /**
   * Row: the six names share one size; the district and both dates share
   * another (the widest line decides); the box title and the mark's
   * "Kerahet" fit their rooms.
   */
  static RowType row(Context context,SizeF size,String[] labels,String title,
      String city,String hijri,String civil){
    float width=size.getWidth()-2*ROW_PAD,height=size.getHeight()-2*ROW_PAD;
    float header=(height-ROW_GAP)*ROW_HEADER/(ROW_HEADER+1f);
    float prayers=(height-ROW_GAP)/(ROW_HEADER+1f);
    float cell=(width-5*ROW_GAP)/6f;
    float caption=fit(context,cell-2*ROW_CELL_PAD,
        (prayers-2*ROW_CELL_PAD)*ROW_LABEL_SHARE,7f,15f,true,labels);
    float unit=(width-ROW_INFO_START-2*ROW_GAP)/(ROW_INFO+ROW_LOGO+ROW_REMAINING);
    float line=(header-2*ROW_LINE_GAP-ROW_RULE)/3f;
    // The rule's 14dp end inset is optical; text keeps 4% more room still.
    float room=unit*ROW_INFO*.96f;
    float info=Math.min(fit(context,room,line,6.5f,15f,true,hijri,civil),
        fit(context,room,line,6.5f,15f,false,city));
    float box=header-2*ROW_BOX_PAD_Y-2*ROW_BOX_STROKE;
    float heading=fit(context,unit*ROW_REMAINING-2*ROW_BOX_PAD_X-2*ROW_BOX_STROKE,
        box*ROW_BOX_TITLE,6.5f,16f,true,title);
    float kerahet=fit(context,unit*ROW_LOGO,header*.24f,6f,13f,true,"Kerahet");
    return new RowType(caption,info,heading,kerahet);
  }

  /**
   * Column: the district; the seven date lines (one size); the six names (one
   * size, after an icon as tall as the name, fitted so "Akşam" fills its
   * room); the six clocks (one size); the countdown box's texts (one size).
   */
  static ColumnType column(Context context,SizeF size,boolean dates,boolean remaining,
      float gap,String city,String[] dateLines,String[] labels,String[] clocks,
      String... boxTexts){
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
    float boxInner=width-2*(COL_BOX_PAD+COL_BOX_STROKE);
    float boxPx=fit(context,boxInner,unit*COL_REMAINING*COL_BOX_LINE-2f,6f,13f,true,boxTexts);
    return new ColumnType(cityPx,datePx,labelPx,labelPx,timePx,boxPx);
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
