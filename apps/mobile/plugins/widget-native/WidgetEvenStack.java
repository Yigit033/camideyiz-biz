package biz.camideyiz.app.widget;

import android.content.Context;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.Typeface;
import android.util.TypedValue;
import android.widget.RemoteViews;
import java.text.Normalizer;

/**
 * Owner (04.12.2026): "Genel prensip alan içindeki yükseklik yönündeki bütün
 * aralar eşit olacak. Tek satır ise alt ve üst. İki satır ise alt, orta ve
 * üst. … Bu prensip widgetlarda da geçerli olacak."
 *
 * In a box the lines stand between equal-weight spacers (spacer, line,
 * spacer, …, spacer), each line as tall as its text. A text's own box holds
 * empty room above the letters (the font's ascent over the cap or ascender
 * height) and under the baseline (the descent), and that room differs from
 * line to line with size and face. It is measured here in the face and size
 * the TextView draws with and evened out with paddings, so the space above
 * the first line's letters, from each baseline to the next line's letters
 * and under the last baseline is one and the same, on every phone and system
 * font. As in the app's prayer cards (core prayerCardLayout), accents (the
 * dot of İ, the breve of ğ) and descenders do not count.
 */
final class WidgetEvenStack{
  private WidgetEvenStack(){}

  /** The stack never shrinks its texts below this share to fit its box. */
  static final float MIN_SCALE=.6f;
  /** Countdown glyphs: digits and colons ("9:59:59", "59:59"). */
  static final String COUNTDOWN="0:00:00";

  /** One line of a stack. */
  static final class Line{
    final int view;
    final String sample;
    final float px,icon;
    final boolean bold,iconScales,padded;
    private Line(int view,String sample,float px,boolean bold,float icon,boolean iconScales,boolean padded){
      this.view=view;this.sample=sample;this.px=px;this.bold=bold;
      this.icon=icon;this.iconScales=iconScales;this.padded=padded;
    }
    /** A TextView or Chronometer of {@code px}; {@code texts} are what it may show. */
    static Line text(int view,float px,boolean bold,String... texts){
      return new Line(view,String.join("",texts),px,bold,0f,false,true);
    }
    /** A text after an icon of {@code icon} px, the two centred on each other in
     * an unpadded row; {@code scales}: the icon is sized with the text. */
    static Line row(int view,float px,boolean bold,float icon,boolean scales,String... texts){
      return new Line(view,String.join("",texts),px,bold,icon,scales,false);
    }
    /** An icon {@code px} tall ({@code scales}: sized with the texts). */
    static Line icon(int view,float px,boolean scales){
      return new Line(view,null,0f,false,px,scales,false);
    }
  }

  /** Empty room (px) above the letters and under the baseline, and the line's height. */
  private static final class Room{
    final float top,bottom,height;
    Room(float top,float bottom,float height){this.top=top;this.bottom=bottom;this.height=height;}
  }

  /** Dotless i and j: their dots, like accents, are not the letters' height. */
  private static final char DOTLESS_I=(char)0x0131,DOTLESS_J=(char)0x0237;
  /** The letters without accents or the dots of i and j: what the eye lines up. */
  static String letters(String text){
    String base=Normalizer.normalize(text==null?"":text,Normalizer.Form.NFD)
        .replaceAll("\\p{M}+","").replace('i',DOTLESS_I).replace('j',DOTLESS_J).replaceAll("\\s+","");
    return base.isEmpty()?"0":base;
  }

  private static Room measure(Line line,float scale){
    float icon=line.iconScales?line.icon*scale:line.icon;
    if(line.sample==null)return new Room(0f,0f,icon);
    Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG);
    paint.setTypeface(line.bold?Typeface.DEFAULT_BOLD:Typeface.DEFAULT);
    paint.setTextSize(line.px*scale);
    Paint.FontMetricsInt font=paint.getFontMetricsInt();
    Rect bounds=new Rect();
    String glyphs=letters(line.sample);
    paint.getTextBounds(glyphs,0,glyphs.length(),bounds);
    // includeFontPadding="false": the line box runs from ascent to descent.
    float box=font.descent-font.ascent;
    float top=Math.max(0f,-font.ascent+bounds.top),bottom=font.descent;
    if(icon<=0f)return new Room(top,bottom,box);
    // A row centres the text's box and the icon on each other.
    float height=Math.max(box,icon),textAt=(height-box)/2f,iconAt=(height-icon)/2f;
    return new Room(Math.min(textAt+top,iconAt),Math.min(textAt+bottom,iconAt),height);
  }

  /** Room shared by every gap: the largest room any gap already has. */
  private static float gap(Room[] rooms){
    int n=rooms.length;
    float gap=Math.max(rooms[0].top,rooms[n-1].bottom);
    for(int i=0;i+1<n;i++)gap=Math.max(gap,rooms[i].bottom+rooms[i+1].top);
    return gap;
  }

  /** Height (px) the stack takes when its spacers are empty. */
  private static float need(Room[] rooms){
    float sum=(rooms.length+1)*gap(rooms);
    for(Room room:rooms)sum+=room.height-room.top-room.bottom;
    return sum;
  }

  private static Room[] measure(Line[] lines,float scale){
    Room[] rooms=new Room[lines.length];
    for(int i=0;i<lines.length;i++)rooms[i]=measure(lines[i],scale);
    return rooms;
  }

  /**
   * Gives the box's lines their sizes and the paddings that make every
   * vertical gap of the box equal.
   * @param pad the box's own paddings (dp: start, top, end, bottom)
   * @param heightDp the box's height inside those paddings, or 0 if unknown:
   *     a stack taller than that shrinks its texts together to fit
   * @return the scale the texts took (1 = as given)
   */
  static float apply(Context context,RemoteViews card,int box,float[] pad,float heightDp,Line... lines){
    float density=context.getResources().getDisplayMetrics().density;
    float scale=1f;
    Room[] rooms=measure(lines,scale);
    float room=heightDp*density;
    for(int pass=0;room>0f&&pass<4;pass++){
      float need=need(rooms);
      if(need<=room||scale<=MIN_SCALE)break;
      scale=Math.max(MIN_SCALE,scale*room/need);
      rooms=measure(lines,scale);
    }
    int n=lines.length;
    float gap=gap(rooms);
    int[] above=new int[n],below=new int[n];
    for(int i=0;i+1<n;i++){
      int extra=Math.round(gap-rooms[i].bottom-rooms[i+1].top);
      if(lines[i+1].padded)above[i+1]+=extra;
      else if(lines[i].padded)below[i]+=extra;
    }
    card.setViewPadding(box,Math.round(pad[0]*density),
        Math.round(pad[1]*density+gap-rooms[0].top),Math.round(pad[2]*density),
        Math.round(pad[3]*density+gap-rooms[n-1].bottom));
    for(int i=0;i<n;i++){
      Line line=lines[i];
      if(line.sample!=null)card.setTextViewTextSize(line.view,TypedValue.COMPLEX_UNIT_PX,line.px*scale);
      if(line.padded)card.setViewPadding(line.view,0,above[i],0,below[i]);
    }
    return scale;
  }

  /** {@link #apply} for a box whose four paddings are {@code pad} dp. */
  static float apply(Context context,RemoteViews card,int box,float pad,float heightDp,Line... lines){
    return apply(context,card,box,new float[]{pad,pad,pad,pad},heightDp,lines);
  }
}
