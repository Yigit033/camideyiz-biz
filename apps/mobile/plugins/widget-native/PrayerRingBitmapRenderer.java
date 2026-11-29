package biz.camideyiz.app.widget;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import biz.camideyiz.app.R;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.os.SystemClock;
import android.util.LruCache;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/**
 * Native circular prayer clock for RemoteViews, drawn like the app's home
 * dial: six true-length sectors in the prayer colours, turned so the CURRENT
 * time sits at the top under a gold marker, with a gold rim and hour ticks.
 * Sectors come exclusively from published clock boundaries. No astronomical
 * calculation, JS timer or network; the scheduler re-renders it on a
 * non-wakeup tick so it turns with the clock while the screen is on.
 */
public final class PrayerRingBitmapRenderer {
  // The home dial's PRAYER_COLORS: İmsak, Güneş, Öğle, İkindi, Akşam, Yatsı
  // (the logo's blues for night and sky, gold for the sun's path).
  private static final int[] COLORS={
      0xFF4A86D1,0xFFE6C478,0xFF22B4E8,0xFFD8933B,0xFFC06A3E,0xFF2F4E96
  };
  // Every turn is a new bitmap; the cache only shares one pass between the
  // mini and square rings (same SMALL size), so it holds a few bitmaps.
  private static final LruCache<String,Bitmap> CACHE=new LruCache<String,Bitmap>(5*1024*1024){
    @Override protected int sizeOf(String key,Bitmap bitmap){return bitmap.getByteCount();}
  };
  private static volatile long lastBitmapMs=0;
  private static volatile long maxBitmapMs=0;
  private static volatile long cacheHits=0;
  private static volatile long cacheMisses=0;
  private PrayerRingBitmapRenderer(){}

  /** Pure in-memory timing counters. Never force an extra ring render for QA. */
  public static synchronized void appendMetrics(JSONObject output)throws JSONException{
    output.put("nativeRingBitmapMs",lastBitmapMs);
    output.put("nativeRingMaxBitmapMs",maxBitmapMs);
    output.put("nativeRingCacheHits",cacheHits);
    output.put("nativeRingCacheMisses",cacheMisses);
  }

  private static int minutesOfDay(String clock)throws JSONException{
    if(clock==null||!clock.matches("([01]\\d|2[0-3]):[0-5]\\d"))
      throw new JSONException("Invalid published prayer boundary");
    return Integer.parseInt(clock.substring(0,2))*60+
        Integer.parseInt(clock.substring(3,5));
  }
  private static int localMinute(long millis){
    SimpleDateFormat f=new SimpleDateFormat("HH:mm",Locale.US);
    f.setTimeZone(TimeZone.getTimeZone("Europe/Istanbul"));
    String t=f.format(new Date(millis));
    return Integer.parseInt(t.substring(0,2))*60+Integer.parseInt(t.substring(3,5));
  }
  private static int alpha(int color,int a){return (color&0x00FFFFFF)|(a<<24);}
  private static int shade(int color,float factor){
    int r=Math.min(255,Math.round(((color>>16)&0xFF)*factor));
    int g=Math.min(255,Math.round(((color>>8)&0xFF)*factor));
    int b=Math.min(255,Math.round((color&0xFF)*factor));
    return (color&0xFF000000)|(r<<16)|(g<<8)|b;
  }
  /** Clock angle of a minute of the day, with "now" at 12 o'clock. */
  private static float angle(int minute,int now){return -90f+(minute-now)*.25f;}

  // Geometry as fractions of the bitmap side; everything stays inside it.
  static final float RADIUS=.41f;     // centre line of the coloured band
  static final float BAND=.064f;      // band thickness
  static final float MARKER=.034f;    // "now" marker height above the band
  // Gold that reads on BOTH the navy and the ivory card (one theme-neutral bitmap).
  private static final int GOLD=0xFFC9A462;
  private static final int TRACK=0x4D8FB3C8;

  private static void sector(Canvas canvas,Paint pen,RectF ring,int from,int to,
      int color,boolean active,float size,int now){
    if(to<=from)return;
    float mid=size*.5f,r=size*RADIUS,band=size*BAND;
    float inner=r-band*.5f,outer=r+band*.5f;
    pen.setStyle(Paint.Style.STROKE);
    pen.setStrokeCap(Paint.Cap.BUTT);
    if(active){
      // Soft corona: the running prayer glows like the home dial's live sector.
      pen.setShader(null);
      pen.setColor(alpha(color,70));
      pen.setStrokeWidth(band*1.42f);
      canvas.drawArc(ring,angle(from,now),(to-from)*.25f,false,pen);
    }
    // Depth: darker at the inner edge, full colour mid-band, lit outer edge.
    pen.setShader(new RadialGradient(mid,mid,outer,
        new int[]{shade(color,.78f),color,shade(color,1.16f)},
        new float[]{inner/outer,r/outer,1f},Shader.TileMode.CLAMP));
    pen.setAlpha(active?255:214);
    pen.setStrokeWidth(band);
    canvas.drawArc(ring,angle(from,now),(to-from)*.25f,false,pen);
    pen.setShader(null);
    pen.setAlpha(255);
  }

  /** Ring bitmaps are drawn at about the size the launcher shows them
   * (2×2 ≈ 150dp, 4×4 ≈ 240dp on a 3× screen), so arcs stay crisp instead of
   * being upscaled 2-3× from a small bitmap. */
  public static final int SMALL=448,LARGE=720;

  /** A single theme-neutral SMALL / LARGE bitmap per installed ring host,
   * turned to the current minute. */
  public static synchronized Bitmap render(JSONArray times,long nowMs,int size)
      throws JSONException{
    if(size!=SMALL&&size!=LARGE)throw new IllegalArgumentException("Invalid ring size");
    int[] boundaries=new int[6];
    boolean ready=times!=null&&times.length()==6;
    if(ready){
      int previous=-1;
      for(int i=0;i<6;i++){
        JSONObject row=times.getJSONObject(i);
        int minute=minutesOfDay(row.getString("time"));
        if(minute<=previous)throw new JSONException("Unordered published prayer boundaries");
        boundaries[i]=minute;
        previous=minute;
      }
    }
    int minuteNow=localMinute(nowMs),current=5;
    if(ready){
      for(int i=0;i<6;i++)if(minuteNow>=boundaries[i])current=i;
    }
    String key=size+"|"+ready+"|"+current+"|"+minuteNow+"|"+Arrays.toString(boundaries);
    Bitmap cached=CACHE.get(key);
    if(cached!=null&&!cached.isRecycled()){
      cacheHits++;
      lastBitmapMs=0;
      return cached;
    }
    cacheMisses++;
    long renderAt=SystemClock.elapsedRealtime();
    Bitmap bitmap=Bitmap.createBitmap(size,size,Bitmap.Config.ARGB_8888);
    Canvas canvas=new Canvas(bitmap);
    float mid=size*.5f,radius=size*RADIUS,band=size*BAND;
    float inner=radius-band*.5f,outer=radius+band*.5f;
    RectF ring=new RectF(mid-radius,mid-radius,mid+radius,mid+radius);
    Paint pen=new Paint(Paint.ANTI_ALIAS_FLAG);

    // Hour ticks on a fine gold rim, turning with the dial: long every 6 h.
    pen.setStyle(Paint.Style.STROKE);
    pen.setStrokeCap(Paint.Cap.ROUND);
    for(int hour=0;hour<24;hour++){
      boolean major=hour%6==0;
      double a=Math.toRadians(angle(hour*60,minuteNow));
      float from=outer+size*.010f,to=from+size*(major?.024f:.012f);
      pen.setStrokeWidth(size*(major?.0055f:.0035f));
      pen.setColor(alpha(GOLD,major?210:120));
      canvas.drawLine(mid+(float)Math.cos(a)*from,mid+(float)Math.sin(a)*from,
          mid+(float)Math.cos(a)*to,mid+(float)Math.sin(a)*to,pen);
    }
    pen.setStrokeWidth(size*.004f);
    pen.setColor(alpha(GOLD,150));
    canvas.drawCircle(mid,mid,outer+size*.006f,pen);

    if(ready){
      // Yatsı runs across midnight into the next İmsak: one continuous arc.
      sector(canvas,pen,ring,0,boundaries[0],COLORS[5],current==5,size,minuteNow);
      for(int i=0;i<5;i++)
        sector(canvas,pen,ring,boundaries[i],boundaries[i+1],COLORS[i],current==i,size,minuteNow);
      sector(canvas,pen,ring,boundaries[5],1440,COLORS[5],current==5,size,minuteNow);
      // Crisp ivory separators at every published prayer boundary.
      pen.setStrokeCap(Paint.Cap.BUTT);
      pen.setStrokeWidth(size*.006f);
      pen.setColor(0xF2FFFDF7);
      for(int boundary:boundaries){
        double a=Math.toRadians(angle(boundary,minuteNow));
        canvas.drawLine(mid+(float)Math.cos(a)*inner,mid+(float)Math.sin(a)*inner,
            mid+(float)Math.cos(a)*outer,mid+(float)Math.sin(a)*outer,pen);
      }
    }else{
      pen.setStrokeCap(Paint.Cap.BUTT);
      pen.setStrokeWidth(band);
      pen.setColor(TRACK);
      canvas.drawCircle(mid,mid,radius,pen);
    }

    // Gold inner rim framing the centre text, as around the home medallion.
    pen.setStyle(Paint.Style.STROKE);
    pen.setStrokeWidth(size*.0065f);
    pen.setColor(alpha(GOLD,235));
    canvas.drawCircle(mid,mid,inner-size*.010f,pen);
    pen.setStrokeWidth(size*.0025f);
    pen.setColor(alpha(GOLD,110));
    canvas.drawCircle(mid,mid,inner-size*.024f,pen);

    // "Now" at 12 o'clock: an ivory hairline across the band and a gold
    // pointer above it.
    pen.setStrokeCap(Paint.Cap.ROUND);
    pen.setStrokeWidth(size*.008f);
    pen.setColor(0xFFFFFDF7);
    canvas.drawLine(mid,mid-inner+size*.004f,mid,mid-outer-size*.004f,pen);
    Path pointer=new Path();
    float tip=mid-outer-size*.006f,base=tip-size*MARKER,half=size*.021f;
    pointer.moveTo(mid,tip);
    pointer.lineTo(mid-half,base);
    pointer.lineTo(mid+half,base);
    pointer.close();
    pen.setStyle(Paint.Style.FILL);
    pen.setColor(GOLD);
    canvas.drawPath(pointer,pen);
    pen.setStyle(Paint.Style.STROKE);
    pen.setStrokeWidth(size*.003f);
    pen.setColor(0xFF8C6B33);
    canvas.drawPath(pointer,pen);

    CACHE.put(key,bitmap);
    lastBitmapMs=SystemClock.elapsedRealtime()-renderAt;
    maxBitmapMs=Math.max(maxBitmapMs,lastBitmapMs);
    return bitmap;
  }

  // ---------------------------------------------------------------------
  // The home dial as a widget (owner, 29.11.2026): the premium ring draws
  // the app's dial: a wide band in the prayer colours, clock-and-name
  // badges a quarter into the band, icons three quarters in, ivory
  // separators, gold rims, the current prayer wider with a cream edge and
  // the next prayer's badge outlined in white. The same geometry as
  // PrayerWheel.tsx / core prayerDialBadge on a 360-unit canvas.
  // ---------------------------------------------------------------------
  static final float DIAL_RADIUS=139f,DIAL_BAND=58f,DIAL_BAND_ACTIVE=63f;
  static final float DIAL_BADGE_RADIUS=106.5f+.25f*65f,DIAL_ICON_RADIUS=106.5f+.75f*65f;
  static final float DIAL_ICON=24f;
  private static final String[] NAMES={"İmsak","Güneş","Öğle","İkindi","Akşam","Yatsı"};
  /** core prayerBadgeInk for each prayer colour. */
  private static final int[] BADGE_INK={
      0xFF081A26,0xFF343C36,0xFF0D394D,0xFF32322A,0xFF081A26,0xFFD5DCEA
  };
  private static final int[] ICONS={R.drawable.widget_ic_imsak,R.drawable.widget_ic_gunes,
      R.drawable.widget_ic_ogle,R.drawable.widget_ic_ikindi,R.drawable.widget_ic_aksam,
      R.drawable.widget_ic_yatsi};

  public static synchronized Bitmap renderDial(Context context,JSONArray times,long nowMs,int size)
      throws JSONException{
    if(size!=SMALL&&size!=LARGE)throw new IllegalArgumentException("Invalid ring size");
    int[] boundaries=new int[6];
    boolean ready=times!=null&&times.length()==6;
    if(ready){
      int previous=-1;
      for(int i=0;i<6;i++){
        int minute=minutesOfDay(times.getJSONObject(i).getString("time"));
        if(minute<=previous)throw new JSONException("Unordered published prayer boundaries");
        boundaries[i]=minute;previous=minute;
      }
    }
    int minuteNow=localMinute(nowMs),current=5,next=0;
    if(ready){
      for(int i=0;i<6;i++)if(minuteNow>=boundaries[i])current=i;
      next=(current+1)%6;
    }
    String key="dial|"+size+"|"+ready+"|"+current+"|"+minuteNow+"|"+Arrays.toString(boundaries);
    Bitmap cached=CACHE.get(key);
    if(cached!=null&&!cached.isRecycled()){cacheHits++;lastBitmapMs=0;return cached;}
    cacheMisses++;
    long renderAt=SystemClock.elapsedRealtime();
    Bitmap bitmap=Bitmap.createBitmap(size,size,Bitmap.Config.ARGB_8888);
    Canvas canvas=new Canvas(bitmap);
    float u=size/360f,mid=size*.5f;
    Paint pen=new Paint(Paint.ANTI_ALIAS_FLAG);
    pen.setStyle(Paint.Style.STROKE);
    // Gold rims and civil-hour ticks outside the band.
    pen.setStrokeWidth(.8f*u);pen.setColor(alpha(GOLD,140));
    canvas.drawCircle(mid,mid,176f*u,pen);
    pen.setStrokeWidth(1f*u);pen.setColor(alpha(GOLD,92));
    canvas.drawCircle(mid,mid,169f*u,pen);
    pen.setStrokeCap(Paint.Cap.ROUND);
    for(int hour=0;hour<24;hour++){
      boolean major=hour%3==0;
      double a=Math.toRadians(angle(hour*60,minuteNow));
      float from=(major?169.5f:171f)*u,to=(major?177f:175f)*u;
      pen.setStrokeWidth((major?1.75f:1.05f)*u);
      pen.setColor(alpha(GOLD,major?235:180));
      canvas.drawLine(mid+(float)Math.cos(a)*from,mid+(float)Math.sin(a)*from,
          mid+(float)Math.cos(a)*to,mid+(float)Math.sin(a)*to,pen);
    }
    RectF ring=new RectF(mid-DIAL_RADIUS*u,mid-DIAL_RADIUS*u,mid+DIAL_RADIUS*u,mid+DIAL_RADIUS*u);
    if(!ready){
      pen.setStrokeCap(Paint.Cap.BUTT);pen.setStrokeWidth(DIAL_BAND*u);pen.setColor(TRACK);
      canvas.drawCircle(mid,mid,DIAL_RADIUS*u,pen);
    }else{
      int[] from=new int[7],to=new int[7],colour=new int[7];
      // Yatsı crosses midnight: draw it as two arcs of one colour.
      from[0]=0;to[0]=boundaries[0];colour[0]=5;
      for(int i=0;i<5;i++){from[i+1]=boundaries[i];to[i+1]=boundaries[i+1];colour[i+1]=i;}
      from[6]=boundaries[5];to[6]=1440;colour[6]=5;
      for(int s=0;s<7;s++){
        if(to[s]<=from[s])continue;
        boolean active=colour[s]==current;
        float band=(active?DIAL_BAND_ACTIVE:DIAL_BAND)*u;
        float inner=DIAL_RADIUS*u-band/2,outer=DIAL_RADIUS*u+band/2;
        int c=COLORS[colour[s]];
        pen.setStrokeCap(Paint.Cap.BUTT);
        pen.setShader(new RadialGradient(mid,mid,outer,
            new int[]{shade(c,.8f),c,shade(c,1.14f)},
            new float[]{inner/outer,DIAL_RADIUS*u/outer,1f},Shader.TileMode.CLAMP));
        pen.setStrokeWidth(band);
        canvas.drawArc(ring,angle(from[s],minuteNow),(to[s]-from[s])*.25f,false,pen);
        pen.setShader(null);
        // Cream edge along the outside: bright on the current prayer.
        RectF edge=new RectF(mid-169f*u,mid-169f*u,mid+169f*u,mid+169f*u);
        pen.setStrokeWidth((active?4.3f:1.8f)*u);
        pen.setColor(active?0xF0FFE9B7:0x5EF9F2DC);
        canvas.drawArc(edge,angle(from[s],minuteNow)+.5f,(to[s]-from[s])*.25f-1f,false,pen);
      }
      // Separators at every published boundary.
      pen.setStrokeWidth(2.7f*u);pen.setColor(0xDE071E2D);
      for(int boundary:boundaries){
        double a=Math.toRadians(angle(boundary,minuteNow));
        canvas.drawLine(mid+(float)Math.cos(a)*108f*u,mid+(float)Math.sin(a)*108f*u,
            mid+(float)Math.cos(a)*169f*u,mid+(float)Math.sin(a)*169f*u,pen);
      }
    }
    // Inner gold rim around the centre text.
    pen.setStrokeWidth(2.2f*u);pen.setColor(alpha(GOLD,180));
    canvas.drawCircle(mid,mid,106f*u,pen);
    if(ready){
      // Icons three quarters into the band, at each prayer's centre angle.
      for(int i=0;i<6;i++){
        int start=boundaries[i],end=i<5?boundaries[i+1]:boundaries[0]+1440;
        double a=Math.toRadians(angle(start,minuteNow)+(end-start)*.125f);
        float cx=mid+(float)Math.cos(a)*DIAL_ICON_RADIUS*u,cy=mid+(float)Math.sin(a)*DIAL_ICON_RADIUS*u;
        Drawable icon=context.getDrawable(ICONS[i]);
        if(icon==null)continue;
        icon=icon.mutate();
        icon.setTint(BADGE_INK[i]);
        float half=DIAL_ICON*u/2;
        icon.setBounds(Math.round(cx-half),Math.round(cy-half),Math.round(cx+half),Math.round(cy+half));
        icon.draw(canvas);
      }
      // Badges: one size for all six, from the closest pair of prayers.
      int narrowest=1440;
      for(int i=0;i<6;i++){
        int length=(i<5?boundaries[i+1]:boundaries[0]+1440)-boundaries[i];
        narrowest=Math.min(narrowest,length);
      }
      float chord=2f*DIAL_BADGE_RADIUS*(float)Math.sin(Math.toRadians(Math.min(narrowest*.25f,120f)/2f));
      float h=Math.max(22f,Math.min(29f,(chord-1f)/1.408f)),bw=h*1.32f,gap=h*.1f;
      float timeFont=h*.358f,nameFont=timeFont*.87f;
      Paint fill=new Paint(Paint.ANTI_ALIAS_FLAG);
      Paint text=new Paint(Paint.ANTI_ALIAS_FLAG);
      text.setTextAlign(Paint.Align.CENTER);
      Typeface serif=Typeface.create(Typeface.SERIF,Typeface.BOLD);
      for(int i=0;i<6;i++){
        double a=Math.toRadians(angle(boundaries[i],minuteNow));
        float cx=mid+(float)Math.cos(a)*DIAL_BADGE_RADIUS*u,cy=mid+(float)Math.sin(a)*DIAL_BADGE_RADIUS*u;
        RectF box=new RectF(cx-bw*u/2,cy-h*u/2,cx+bw*u/2,cy+h*u/2);
        fill.setStyle(Paint.Style.FILL);fill.setColor(COLORS[i]);
        canvas.drawRoundRect(box,h*.3f*u,h*.3f*u,fill);
        fill.setStyle(Paint.Style.STROKE);
        fill.setStrokeWidth((i==next?1.7f:.8f)*u);
        fill.setColor(i==next?0xFFFFFFFF:BADGE_INK[i]==0xFFD5DCEA?0x66FFFFFF:0x8F081A26);
        canvas.drawRoundRect(box,h*.3f*u,h*.3f*u,fill);
        text.setColor(BADGE_INK[i]);
        text.setTypeface(Typeface.DEFAULT_BOLD);
        text.setTextSize(timeFont*u);
        float top=box.top+gap*u;
        Paint.FontMetrics m=text.getFontMetrics();
        canvas.drawText(times.getJSONObject(i).optString("time","--:--"),cx,
            top+timeFont*1.05f*u/2-(m.ascent+m.descent)/2,text);
        text.setTypeface(serif);
        text.setTextSize(nameFont*u);
        m=text.getFontMetrics();
        float second=top+timeFont*1.05f*u+gap*u;
        canvas.drawText(times.getJSONObject(i).optString("label",NAMES[i]),cx,
            second+nameFont*1.05f*u/2-(m.ascent+m.descent)/2,text);
      }
    }
    // "Now" at 12 o'clock: a gold pointer resting on the band's outer edge.
    Path now=new Path();
    float tip=mid-168.5f*u,base=mid-180f*u,half=7f*u;
    now.moveTo(mid,tip);now.lineTo(mid-half,base);now.lineTo(mid+half,base);now.close();
    Paint mark=new Paint(Paint.ANTI_ALIAS_FLAG);
    mark.setStyle(Paint.Style.FILL);mark.setColor(GOLD);
    canvas.drawPath(now,mark);
    mark.setStyle(Paint.Style.STROKE);mark.setStrokeWidth(1f*u);mark.setColor(0xCC071E2D);
    canvas.drawPath(now,mark);
    CACHE.put(key,bitmap);
    lastBitmapMs=SystemClock.elapsedRealtime()-renderAt;
    maxBitmapMs=Math.max(maxBitmapMs,lastBitmapMs);
    return bitmap;
  }
}
