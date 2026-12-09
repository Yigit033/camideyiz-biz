package biz.camideyiz.app.widget;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import biz.camideyiz.app.R;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.LinearGradient;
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
  // (core DEFAULT_PRAYER_PALETTE, Okyanus since 06.12.2026).
  static final int[] COLORS={
      0xFF1F2F5C,0xFF9CC9EE,0xFF22B4E8,0xFF1FA7A8,0xFF3D6FD6,0xFF2F4E96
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
  /** Now on the place's own clock (Notlar-3 §1: Europe/Istanbul, or the
   * offset a place abroad publishes), the clock its HH:mm boundaries use. */
  private static int localMinute(long millis,TimeZone zone){
    SimpleDateFormat f=new SimpleDateFormat("HH:mm",Locale.US);
    f.setTimeZone(zone);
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
  public static synchronized Bitmap render(JSONArray times,long nowMs,TimeZone zone,int size,WidgetPalette palette)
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
    int minuteNow=localMinute(nowMs,zone),current=5;
    if(ready){
      for(int i=0;i<6;i++)if(minuteNow>=boundaries[i])current=i;
    }
    String key=size+"|"+ready+"|"+current+"|"+minuteNow+"|"+Arrays.toString(boundaries)+"|"+palette.key;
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
      sector(canvas,pen,ring,0,boundaries[0],palette.colors[5],current==5,size,minuteNow);
      for(int i=0;i<5;i++)
        sector(canvas,pen,ring,boundaries[i],boundaries[i+1],palette.colors[i],current==i,size,minuteNow);
      sector(canvas,pen,ring,boundaries[5],1440,palette.colors[5],current==5,size,minuteNow);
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
  // The home dial as a widget (owner, 02.12.2026: "the same colours and the
  // same shape as the dial on our home page"). PrayerWheel.tsx, layer by
  // layer, on its 360-unit canvas: the soft lighting, the gold rims and the
  // kerahet warning ring, the band in the prayer colours (each sector's own
  // diagonal gradient, the next prayer glowing by urgency, the current one
  // wider under a cream edge), hour ticks in their sector's colour, the inner
  // disc, ivory separators, the kerahet marks on the band, icons and
  // clock-and-name badges; then the stationary medallion (gradient disc, gold
  // rings and 36 gold dots) and the inner kerahet marks over it. The dial
  // turns so "now" sits at 12 o'clock, as the home dial does. The centre's
  // minaret, texts and ornaments are the card's own views.
  // ---------------------------------------------------------------------
  static final float DIAL_RADIUS=139f,DIAL_BAND=58f,DIAL_BAND_ACTIVE=63f,DIAL_TRACK=65f;
  /** core DIAL_INNER_RIM, DIAL_KERAHET_TRACK, DIAL_BADGE_AIR and
   * DIAL_BADGE_RADIUS (owner, 03.12.2026 and 06.12.2026): badges on their
   * divider's free stretch, grown a little toward the outer ring. */
  static final float DIAL_INNER_RIM=107.1f,DIAL_KERAHET_TRACK=155.25f;
  static final float DIAL_BADGE_AIR_INNER=2f,DIAL_BADGE_AIR_OUTER=.75f;
  static final float DIAL_BADGE_RADIUS=
      (DIAL_INNER_RIM+DIAL_BADGE_AIR_INNER+DIAL_KERAHET_TRACK-DIAL_BADGE_AIR_OUTER)/2f;
  /** core DIAL_BADGE_MAX_HEIGHT and a badge's reach per unit of height. */
  static final float DIAL_BADGE_MAX_HEIGHT=31.8f;
  static final float DIAL_BADGE_REACH=(float)Math.hypot(.66-.3,.5-.3)+.3f;
  /** core prayerDialBadge: one height for all six, from the closest pair of
   * prayers: the chord between their badges, and (06.12.2026) the room the
   * narrowest prayer's icon keeps from both; never under the old size. */
  static float dialBadgeHeight(float narrowest){
    float chord=2f*DIAL_BADGE_RADIUS*(float)Math.sin(Math.toRadians(Math.min(narrowest,120f)/2f));
    double half=Math.toRadians(Math.min(narrowest,180f)/2f);
    float iconRoom=(float)Math.hypot(DIAL_ICON_OUTERMOST*Math.cos(half)-DIAL_BADGE_RADIUS,
        DIAL_ICON_OUTERMOST*Math.sin(half))-DIAL_ICON/2f-DIAL_ICON_AIR;
    float byChord=(chord-1f)/1.408f;
    return Math.max(22f,Math.max(Math.min(29f,byChord),
        Math.min(DIAL_BADGE_MAX_HEIGHT,Math.min(byChord,iconRoom/DIAL_BADGE_REACH))));
  }
  /** core DIAL_BADGE_DIGIT_HEIGHT / NAME_HEIGHT / HALO (owner, 04.12.2026):
   * the clock's digits and the name (baseline to its capitals) in em of
   * their own font, three equal spaces round them; a thin halo round both. */
  static final float BADGE_DIGIT_HEIGHT=.711f,BADGE_NAME_HEIGHT=.75f,BADGE_HALO=.14f;
  /** core DIAL_TEXT_OUTLINE and DIAL_BADGE_BORDER: an outline or a border
   * of one's own is a little wider than the app's own. */
  static final float BADGE_OUTLINE=.2f,BADGE_BORDER=.8f,BADGE_BORDER_CHOSEN=1.2f;
  /** core prayerDialBadgeHalo: near-white round a dark ink, deep navy round a light one. */
  static int badgeHalo(int ink){
    float luma=.299f*Color.red(ink)+.587f*Color.green(ink)+.114f*Color.blue(ink);
    return luma<128f?Color.argb(209,255,250,238):Color.argb(153,8,26,38);
  }
  /** core DIAL_ICON: icons in the middle of the band, at most three quarters out. */
  static final float DIAL_ICON_RADIUS=106.5f+.5f*65f,DIAL_ICON_OUTERMOST=106.5f+.75f*65f;
  static final float DIAL_ICON=24f,DIAL_ICON_AIR=2f;
  /** core prayerSectorIconRadius: a narrow prayer's icon moves out just far
   * enough to clear the badges (height {@code h}) on its two dividers at
   * any rotation (core prayerDialBadgeReach), never past the outermost. */
  static float dialIconRadius(float sector,float h){
    float bw=h*1.32f,corner=h*.3f;
    float reach=(float)Math.hypot(bw/2f-corner,h/2f-corner)+corner;
    double half=Math.toRadians(Math.min(sector,180f)/2f);
    float clearance=reach+DIAL_ICON/2f+DIAL_ICON_AIR;
    float across=(float)(DIAL_BADGE_RADIUS*Math.sin(half));
    if(clearance<=across)return DIAL_ICON_RADIUS;
    float needed=(float)(DIAL_BADGE_RADIUS*Math.cos(half)+Math.sqrt(clearance*clearance-across*across));
    return Math.min(DIAL_ICON_OUTERMOST,Math.max(DIAL_ICON_RADIUS,needed));
  }
  /** centerMedallionLayout: the medallion is .585 of the dial, drawn in a
   * 220-unit viewBox (outer ring 108, inner 104, dots at 101). */
  static final float MEDALLION_FRACTION=.585f,MEDALLION_VIEWBOX=220f;
  /** core KERAHAT_APPROACH_SECONDS. */
  static final int KERAHAT_APPROACH_SECONDS=20*60;
  private static final String[] NAMES={"İmsak","Güneş","Öğle","İkindi","Akşam","Yatsı"};
  /** core prayerBadgeInk for each of the app's own colours (the icons);
   * a chosen palette brings its own (WidgetPalette). */
  static final int[] BADGE_INK={
      0xFFD2D5DE,0xFF263D4E,0xFF0D394D,0xFF0C313B,0xFFFFFFFF,0xFFD5DCEA
  };
  /** core prayerDialBadgeInkFor (the badges' text): dark wherever it reads,
   * Yatsı too; a pale ink on İmsak's deep navy. */
  static final int[] BADGE_TEXT_INK={
      0xFFD2D5DE,0xFF263D4E,0xFF0D394D,0xFF0C313B,0xFF081A26,0xFF081A26
  };
  private static final int[] ICONS={R.drawable.widget_ic_imsak,R.drawable.widget_ic_gunes,
      R.drawable.widget_ic_ogle,R.drawable.widget_ic_ikindi,R.drawable.widget_ic_aksam,
      R.drawable.widget_ic_yatsi};

  /** blendHex of PrayerWheel: a toward b by t. */
  private static int blend(int a,int b,float t){
    int r=Math.round(((a>>16)&0xFF)*(1-t)+((b>>16)&0xFF)*t);
    int g=Math.round(((a>>8)&0xFF)*(1-t)+((b>>8)&0xFF)*t);
    int bl=Math.round((a&0xFF)*(1-t)+(b&0xFF)*t);
    return 0xFF000000|(r<<16)|(g<<8)|bl;
  }
  private static int opacity(int color,float value){return alpha(color,Math.round(value*255));}
  /** A dial arc (degrees clockwise from 12 o'clock) on a circle of radius r. */
  private static void dialArc(Canvas canvas,float mid,float u,float from,float to,float r,
      Paint pen){
    if(to<=from)return;
    RectF ring=new RectF(mid-r*u,mid-r*u,mid+r*u,mid+r*u);
    canvas.drawArc(ring,from-90f,to-from,false,pen);
  }
  private static float px(float mid,float u,float degrees,float r){
    return mid+r*u*(float)Math.sin(Math.toRadians(degrees));
  }
  private static float py(float mid,float u,float degrees,float r){
    return mid-r*u*(float)Math.cos(Math.toRadians(degrees));
  }
  /** Bounding box of the arc's centre line, as SVG measures a stroked path
   * for its objectBoundingBox gradient. */
  private static RectF arcBounds(float mid,float u,float from,float to,float r){
    RectF box=new RectF(px(mid,u,from,r),py(mid,u,from,r),px(mid,u,from,r),py(mid,u,from,r));
    box.union(px(mid,u,to,r),py(mid,u,to,r));
    for(int k=(int)Math.ceil(from/90f);k*90f<to;k++)
      box.union(px(mid,u,k*90f,r),py(mid,u,k*90f,r));
    return box;
  }

  /** Clock seconds → dial degrees: İmsak at 0, one turn per day. */
  private static float dialAngle(int seconds,int imsakSeconds){
    return ((seconds-imsakSeconds)%86400+86400)%86400/240f;
  }
  private static int placeSeconds(long millis,TimeZone zone){
    java.util.Calendar clock=java.util.Calendar.getInstance(zone);
    clock.setTimeInMillis(millis);
    return clock.get(java.util.Calendar.HOUR_OF_DAY)*3600+clock.get(java.util.Calendar.MINUTE)*60+
        clock.get(java.util.Calendar.SECOND);
  }

  /** One badge line on its baseline: the halo stroke first, the ink over it. */
  private static void badgeLine(Canvas canvas,Paint text,Typeface face,float size,String value,
      float x,float baseline,int ink,int outline){
    text.setTypeface(face);
    text.setTextSize(size);
    text.setStyle(Paint.Style.STROKE);
    text.setStrokeJoin(Paint.Join.ROUND);
    // core resolveDialBadge: the thin halo, or an outline of one's own
    // (opaque, a little wider: DIAL_TEXT_OUTLINE).
    text.setStrokeWidth(size*(outline!=0?BADGE_OUTLINE:BADGE_HALO));
    text.setColor(outline!=0?outline:badgeHalo(ink));
    canvas.drawText(value,x,baseline,text);
    text.setStyle(Paint.Style.FILL);
    text.setColor(ink);
    canvas.drawText(value,x,baseline,text);
  }

  /** core centerMedallionLayout at 360 units: the dates' arc (baseline
   * radius, largest and smallest font, widest sweep in degrees) and core
   * DATE_ARC.charWidth is not needed here: the canvas measures the line. */
  static final float DATE_RADIUS=85.981f,DATE_FONT=9.344f,DATE_MIN_FONT=7.377f,DATE_SWEEP=140f;
  /** The most the line may ever sweep: the upper half-circle less 5° at
   * each end, so no letter is ever cut off where the path ends. */
  static final float DATE_SAFE_SWEEP=170f;

  /** The dates' font for a line `perPx` wide per px of font size: as large
   * as `max` while it sweeps at most DATE_SWEEP, not below `min` for that,
   * and never so large that it sweeps more than DATE_SAFE_SWEEP. */
  static float dateArcFont(float max,float min,float radius,float perPx){
    if(!(perPx>0f))return max;
    float fit=radius*(float)Math.toRadians(DATE_SWEEP)/perPx;
    float safe=radius*(float)Math.toRadians(DATE_SAFE_SWEEP)/perPx;
    return Math.min(Math.min(max,safe),Math.max(min,fit));
  }

  /** Where a line `width` long starts on the upper half-circle (length
   * π·radius, 9 o'clock to 3 o'clock) so that its middle sits at 12. */
  static float dateArcOffset(float radius,float width){
    return Math.max(0f,((float)Math.PI*radius-width)/2f);
  }

  public static synchronized Bitmap renderDial(Context context,JSONArray times,JSONArray kerahat,
      long nowMs,TimeZone zone,int size,boolean dark,WidgetPalette palette,String dateLine)throws JSONException{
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
    // The dial turns once a minute: the second hand would only churn bitmaps.
    int nowSeconds=placeSeconds(nowMs,zone)/60*60;
    int current=5,next=0;
    if(ready){
      for(int i=0;i<6;i++)if(nowSeconds>=boundaries[i]*60)current=i;
      next=(current+1)%6;
    }
    // Kerahet windows [start, end) and their state now (core kerahatRingWindows).
    int windows=kerahat==null?0:Math.min(kerahat.length(),6);
    int[][] window=new int[windows][];
    int[] state=new int[windows];          // 0 inactive, 1 approaching, 2 active
    boolean active=false,approaching=false;
    for(int w=0;w<windows;w++){
      JSONArray pair=kerahat.getJSONArray(w);
      window[w]=new int[]{pair.getInt(0),pair.getInt(1)};
      boolean inside=nowSeconds>=window[w][0]&&nowSeconds<window[w][1];
      boolean soon=!inside&&nowSeconds<window[w][0]&&window[w][0]-nowSeconds<=KERAHAT_APPROACH_SECONDS;
      state[w]=inside?2:soon?1:0;
      active|=inside;approaching|=soon;
    }
    StringBuilder key=new StringBuilder("dial|").append(size).append('|').append(dark).append('|')
        .append(ready).append('|').append(nowSeconds).append('|').append(Arrays.toString(boundaries))
        .append('|').append(palette.key).append('|').append(dateLine);
    for(int[] pair:window)key.append('|').append(pair[0]).append('-').append(pair[1]);
    Bitmap cached=CACHE.get(key.toString());
    if(cached!=null&&!cached.isRecycled()){cacheHits++;lastBitmapMs=0;return cached;}
    cacheMisses++;
    long renderAt=SystemClock.elapsedRealtime();
    Bitmap bitmap=Bitmap.createBitmap(size,size,Bitmap.Config.ARGB_8888);
    Canvas canvas=new Canvas(bitmap);
    float u=size/360f,mid=size*.5f;
    int rim=dark?0xFFECD19B:0xFFC39B55;
    int gold=dark?0xFFD8BF8D:0xFFA88A5C;
    Integer warning=active?Integer.valueOf(0xFF9B3546):approaching?Integer.valueOf(0xFFC78A38):null;

    // DialLighting: a soft cyan (ivory: gold) glow and a warm highlight.
    Paint glow=new Paint(Paint.ANTI_ALIAS_FLAG);
    glow.setShader(new RadialGradient(mid,mid,169.2f*u*1.08f,
        dark?new int[]{0x291A93D0,0x17135074,0x00000000}:new int[]{0x24D2B679,0x126DB29D,0x00FFFFFF},
        new float[]{0f,.5f,1f},Shader.TileMode.CLAMP));
    canvas.drawCircle(mid,mid,169.2f*u*1.08f,glow);
    glow.setShader(new RadialGradient(135f*u,115.2f*u,75.6f*u*1.1f,
        dark?new int[]{0x24CFB16F,0x000E2234}:new int[]{0x1FD9B676,0x00FFFFFF},null,Shader.TileMode.CLAMP));
    canvas.drawCircle(135f*u,115.2f*u,75.6f*u*1.1f,glow);

    Paint pen=new Paint(Paint.ANTI_ALIAS_FLAG);
    pen.setStyle(Paint.Style.STROKE);
    pen.setStrokeCap(Paint.Cap.BUTT);
    // Rims: the kerahet warning glow, the outer rim (the warning colour while
    // kerahet is near or on) and the inner hairline.
    if(warning!=null){
      pen.setColor(opacity(warning,active?.42f:.30f));pen.setStrokeWidth((active?9f:6f)*u);
      canvas.drawCircle(mid,mid,173f*u,pen);
    }
    pen.setColor(warning!=null?warning:opacity(rim,.55f));
    pen.setStrokeWidth((active?3.5f:approaching?2.6f:.8f)*u);
    canvas.drawCircle(mid,mid,176f*u,pen);
    pen.setColor(opacity(rim,.36f));pen.setStrokeWidth(1f*u);
    canvas.drawCircle(mid,mid,169f*u,pen);
    // The band's track.
    pen.setColor(dark?0xFF0D304C:0xFFE9E3D2);pen.setStrokeWidth(DIAL_TRACK*u);
    canvas.drawCircle(mid,mid,DIAL_RADIUS*u,pen);

    float[] from=new float[6],to=new float[6];
    float turn=0f;
    if(ready){
      int imsak=boundaries[0]*60;
      for(int i=0;i<6;i++){
        from[i]=dialAngle(boundaries[i]*60,imsak);
        to[i]=i<5?dialAngle(boundaries[i+1]*60,imsak):360f;
      }
      // "Now" at 12 o'clock: the whole dial turns back by now's angle.
      turn=-dialAngle(nowSeconds,imsak);
      canvas.save();
      canvas.rotate(turn,mid,mid);
      int remaining=boundaries[next]*60-nowSeconds;
      if(remaining<=0)remaining+=86400;
      boolean normal=remaining>45*60;
      float boost=normal?.12f:remaining>15*60?.45f:.8f;
      float strength=.12f+.5f*boost;
      for(int i=0;i<6;i++){
        int c=palette.colors[i];
        if(i==next){
          pen.setColor(opacity(warning!=null?warning:c,strength*.46f));
          pen.setStrokeWidth((normal?80f:88f)*u);
          dialArc(canvas,mid,u,from[i]+.6f,to[i]-.6f,DIAL_RADIUS,pen);
          pen.setColor(opacity(warning!=null?warning:blend(c,0xFFFCECCB,.25f),strength));
          pen.setStrokeWidth((normal?71f:77f)*u);
          dialArc(canvas,mid,u,from[i]+.6f,to[i]-.6f,DIAL_RADIUS,pen);
        }
        RectF box=arcBounds(mid,u,from[i]+.9f,to[i]-.9f,DIAL_RADIUS);
        int shadow=dark?0xFF061A2C:0xFF061B1C;
        pen.setColor(0xFFFFFFFF);
        pen.setShader(new LinearGradient(
            box.left+.12f*box.width(),box.top+.05f*box.height(),
            box.left+.92f*box.width(),box.top+.98f*box.height(),
            new int[]{blend(c,0xFFFFFFFF,dark?.29f:.44f),c,blend(c,shadow,dark?.29f:.12f),
                blend(c,shadow,dark?.48f:.26f)},
            new float[]{0f,.28f,.72f,1f},Shader.TileMode.CLAMP));
        pen.setStrokeWidth((i==current?DIAL_BAND_ACTIVE:DIAL_BAND)*u);
        dialArc(canvas,mid,u,from[i]+.9f,to[i]-.9f,DIAL_RADIUS,pen);
        pen.setShader(null);
        pen.setColor(i==current?opacity(0xFFFFE9B7,.94f):opacity(0xFFF9F2DC,.37f));
        pen.setStrokeWidth((i==current?4.3f:1.8f)*u);
        dialArc(canvas,mid,u,from[i]+2f,to[i]-2f,169f,pen);
      }
      // 24 civil-hour ticks, each in its own prayer's colour, only inside a
      // sector (never on a separator).
      for(int hour=0;hour<24;hour++){
        float angle=dialAngle(hour*3600,imsak);
        int sector=-1;
        for(int i=0;i<6;i++)if(angle>from[i]+.8f&&angle<to[i]-.8f)sector=i;
        if(sector<0)continue;
        boolean major=hour%3==0;
        pen.setColor(opacity(blend(palette.colors[sector],0xFFE9D09B,.54f),major?.95f:.73f));
        pen.setStrokeWidth((major?1.75f:1.05f)*u);
        float r0=major?167f:170f,r1=major?177f:175f;
        canvas.drawLine(px(mid,u,angle,r0),py(mid,u,angle,r0),px(mid,u,angle,r1),py(mid,u,angle,r1),pen);
      }
    }
    // The inner disc with its rim (the medallion lies over most of it).
    Paint disc=new Paint(Paint.ANTI_ALIAS_FLAG);
    disc.setShader(new RadialGradient(mid+(-106f+.46f*212f)*u,mid+(-106f+.40f*212f)*u,.72f*212f*u,
        dark?new int[]{0xFF264F6B,0xFF081D2F}:new int[]{0xFFFFFFFF,0xFFFFF9EF},null,Shader.TileMode.CLAMP));
    canvas.drawCircle(mid,mid,106f*u,disc);
    pen.setColor(opacity(rim,.7f));pen.setStrokeWidth(2.2f*u);
    canvas.drawCircle(mid,mid,106f*u,pen);
    if(ready){
      pen.setColor(opacity(dark?0xFF071E2D:0xFFFFF9EA,.87f));pen.setStrokeWidth(2.7f*u);
      for(int i=0;i<6;i++)
        canvas.drawLine(px(mid,u,from[i],108f),py(mid,u,from[i],108f),
            px(mid,u,from[i],169f),py(mid,u,from[i],169f),pen);
      // Kerahet marks on the band, clipped to each prayer's own sector.
      for(int w=0;w<windows;w++){
        float start=dialAngle(window[w][0],boundaries[0]*60),end=dialAngle(window[w][1],boundaries[0]*60);
        if(end<=start)end+=360f;
        float width=state[w]==2?14f:state[w]==1?12f:8.5f;
        for(int i=0;i<6;i++){
          float a=Math.max(start,from[i]),b=Math.min(end,to[i]);
          if(b<=a+.02f)continue;
          pen.setStrokeCap(Paint.Cap.BUTT);
          pen.setColor(opacity(0xFF071E2D,.55f));pen.setStrokeWidth((width+3f)*u);
          dialArc(canvas,mid,u,a,b,161f,pen);
          if(state[w]!=0){
            pen.setColor(opacity(state[w]==2?0xFF8E2639:0xFFB97032,state[w]==2?.48f:.34f));
            pen.setStrokeWidth((state[w]==2?21f:18f)*u);
            dialArc(canvas,mid,u,a,b,161f,pen);
          }
          pen.setColor(opacity(state[w]==2?0xFFB32E49:state[w]==1?0xFFE3A34E:0xFFA15B5E,
              state[w]==0?.82f:1f));
          pen.setStrokeWidth(width*u);
          dialArc(canvas,mid,u,a,b,161f,pen);
          if(state[w]==2){
            pen.setColor(0xFFFFE2CA);pen.setStrokeWidth(2.2f*u);
            dialArc(canvas,mid,u,a,b,158.5f,pen);
          }
        }
      }
      canvas.restore();
      // Badges: one size for all six, from the closest pair of prayers.
      float narrowest=360f;
      for(int i=0;i<6;i++)narrowest=Math.min(narrowest,to[i]-from[i]);
      float h=dialBadgeHeight(narrowest),bw=h*1.32f;
      // Icons in the middle of the band at each prayer's centre angle (a
      // narrow prayer's a little further out) and badges at its start on the
      // middle of the divider, both kept upright.
      for(int i=0;i<6;i++){
        float angle=(from[i]+to[i])/2f+turn,radius=dialIconRadius(to[i]-from[i],h);
        float cx=px(mid,u,angle,radius),cy=py(mid,u,angle,radius);
        Drawable icon=context.getDrawable(ICONS[i]);
        if(icon==null)continue;
        icon=icon.mutate();
        // The badges' rule (owner, 04.12.2026): Yatsı's moon dark too; or
        // the person's own icon colour (06.12.2026).
        icon.setTint(palette.icons[i]);
        float half=DIAL_ICON*u/2;
        icon.setBounds(Math.round(cx-half),Math.round(cy-half),Math.round(cx+half),Math.round(cy+half));
        icon.draw(canvas);
      }
      // core prayerDialBadge (owner, 04.12.2026): three equal spaces above
      // the top line, between the two, under the bottom one; the name on
      // top and the clock under it (06.12.2026).
      float timeFont=h*.358f,nameFont=timeFont*.87f;
      float space=(h-timeFont*BADGE_DIGIT_HEIGHT-nameFont*BADGE_NAME_HEIGHT)/3f;
      float nameBaseline=space+nameFont*BADGE_NAME_HEIGHT,timeBaseline=h-space;
      Paint fill=new Paint(Paint.ANTI_ALIAS_FLAG);
      Paint text=new Paint(Paint.ANTI_ALIAS_FLAG);
      text.setTextAlign(Paint.Align.CENTER);
      Typeface heavy=android.os.Build.VERSION.SDK_INT>=28
          ?Typeface.create(Typeface.DEFAULT,900,false):Typeface.DEFAULT_BOLD;
      Typeface serif=Typeface.create(Typeface.SERIF,Typeface.BOLD);
      for(int i=0;i<6;i++){
        float angle=from[i]+turn;
        float cx=px(mid,u,angle,DIAL_BADGE_RADIUS),cy=py(mid,u,angle,DIAL_BADGE_RADIUS);
        RectF box=new RectF(cx-bw*u/2,cy-h*u/2,cx+bw*u/2,cy+h*u/2);
        fill.setStyle(Paint.Style.FILL);fill.setColor(palette.cards[i]);
        canvas.drawRoundRect(box,h*.3f*u,h*.3f*u,fill);
        fill.setStyle(Paint.Style.STROKE);
        // One dark outline on all six (owner, 03.12.2026: no white frame),
        // or a border of the person's own (06.12.2026).
        int border=palette.borders[i];
        fill.setStrokeWidth((border!=0?BADGE_BORDER_CHOSEN:BADGE_BORDER)*u);
        fill.setColor(border!=0?border:0x8F081A26);
        canvas.drawRoundRect(box,h*.3f*u,h*.3f*u,fill);
        int ink=palette.texts[i],outline=palette.outlines[i];
        badgeLine(canvas,text,heavy,timeFont*u,times.getJSONObject(i).optString("time","--:--"),
            cx,box.top+timeBaseline*u,ink,outline);
        badgeLine(canvas,text,serif,nameFont*u,times.getJSONObject(i).optString("label",NAMES[i]),
            cx,box.top+nameBaseline*u,ink,outline);
      }
    }
    // The stationary medallion: gradient disc, gold rings, 36 gold dots.
    float k=MEDALLION_FRACTION*360f/MEDALLION_VIEWBOX*u;
    Paint medallion=new Paint(Paint.ANTI_ALIAS_FLAG);
    medallion.setShader(new RadialGradient(mid,mid+.02f*MEDALLION_VIEWBOX*k,.6f*MEDALLION_VIEWBOX*k,
        dark?new int[]{0xFF0B2D47,0xFF08253C,0xFF0A3452}:new int[]{0xFFFFFDF8,0xFFFEF7EA,0xFFDDD6C7},
        new float[]{0f,.76f,1f},Shader.TileMode.CLAMP));
    canvas.drawCircle(mid,mid,108f*k,medallion);
    pen.setColor(warning!=null?warning:rim);
    pen.setStrokeWidth((active?3.4f:approaching?2.5f:1.65f)*k);
    canvas.drawCircle(mid,mid,108f*k,pen);
    pen.setColor(opacity(rim,.38f));pen.setStrokeWidth(.8f*k);
    canvas.drawCircle(mid,mid,104f*k,pen);
    Paint dot=new Paint(Paint.ANTI_ALIAS_FLAG);
    dot.setColor(opacity(gold,dark?.44f:.42f));
    for(int i=0;i<36;i++){
      double a=Math.toRadians(i*10);
      canvas.drawCircle(mid+101f*k*(float)Math.cos(a),mid+101f*k*(float)Math.sin(a),.68f*k,dot);
    }
    // Owner (04.12.2026): the day's dates along an arc under the gold dots,
    // in the home dial's gold, centred at the top.
    if(dateLine!=null&&!dateLine.isEmpty()){
      Paint date=new Paint(Paint.ANTI_ALIAS_FLAG);
      date.setTypeface(Typeface.create(Typeface.SERIF,Typeface.BOLD));
      date.setColor(dark?0xFFF4D392:0xFF91652D);
      date.setLetterSpacing(.025f);
      float radius=DATE_RADIUS*u;
      // The line's width grows with the font (letter spacing is in em).
      date.setTextSize(DATE_FONT*u);
      float perPx=date.measureText(dateLine)/(DATE_FONT*u);
      date.setTextSize(dateArcFont(DATE_FONT*u,DATE_MIN_FONT*u,radius,perPx));
      // The upper half-circle, left (9 o'clock) to right (3 o'clock).
      Path arc=new Path();
      arc.addArc(new RectF(mid-radius,mid-radius,mid+radius,mid+radius),180f,180f);
      // LEFT alignment, centred by hand: CENTER makes Android add half the
      // path's length on its own (05.12.2026: an extra quarter turn put the
      // line's middle at 3 o'clock and cut the Gregorian date off).
      canvas.drawTextOnPath(dateLine,arc,
          dateArcOffset(radius,date.measureText(dateLine)),0f,date);
    }
    // Inner kerahet marks just inside the inner rim, turning with the dial.
    if(ready&&windows>0){
      canvas.save();
      canvas.rotate(turn,mid,mid);
      pen.setStrokeCap(Paint.Cap.ROUND);
      for(int w=0;w<windows;w++){
        float start=dialAngle(window[w][0],boundaries[0]*60),end=dialAngle(window[w][1],boundaries[0]*60);
        if(end<=start)end+=360f;
        float width=state[w]==2?5f:state[w]==1?4.2f:3.2f;
        for(int i=0;i<6;i++){
          float a=Math.max(start,from[i]),b=Math.min(end,to[i]);
          if(b<=a+.02f)continue;
          pen.setColor(opacity(0xFF071E2D,.6f));pen.setStrokeWidth((width+2f)*u);
          dialArc(canvas,mid,u,a,b,102.5f,pen);
          pen.setColor(opacity(state[w]==2?0xFFC0304F:state[w]==1?0xFFE3A94E:0xFFA74F58,
              state[w]==0?.9f:1f));
          pen.setStrokeWidth(width*u);
          dialArc(canvas,mid,u,a,b,102.5f,pen);
        }
      }
      canvas.restore();
    }
    CACHE.put(key.toString(),bitmap);
    lastBitmapMs=SystemClock.elapsedRealtime()-renderAt;
    maxBitmapMs=Math.max(maxBitmapMs,lastBitmapMs);
    return bitmap;
  }
}
