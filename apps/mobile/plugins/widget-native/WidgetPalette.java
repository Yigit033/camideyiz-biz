package biz.camideyiz.app.widget;

import android.graphics.Color;

import java.util.Arrays;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Vakit Renkleri on the widgets (owner, 04.12.2026): the person's prayer
 * colours, worked out by the app (core widgetPrayerPalette) and kept here.
 * A prayer whose colour is the app's own keeps the widgets' drawn art; only
 * a chosen colour is painted from this. Anything malformed means the app's
 * own colours: a widget never fails over a palette.
 */
final class WidgetPalette{
  /** In prayer order: İmsak, Güneş, Öğle, İkindi, Akşam, Yatsı. */
  final int[] colors,inks,badgeInks,accentDark,accentLight;
  final boolean[] custom;
  /** The dial's cards (owner, 06.12.2026, core widgetDialBadges): the card,
   * its text and the icon as painted; a border and an outline of one's own,
   * 0 for the app's own. Without the app's "badge", the colours and inks. */
  final int[] cards,texts,icons,borders,outlines;
  /** Part of every render key: a new palette repaints every widget. */
  final String key;

  private WidgetPalette(int[] colors,int[] inks,int[] badgeInks,int[] accentDark,int[] accentLight,
      boolean[] custom,int[][] badge,String key){
    this.colors=colors;this.inks=inks;this.badgeInks=badgeInks;
    this.accentDark=accentDark;this.accentLight=accentLight;this.custom=custom;this.key=key;
    this.cards=badge==null?colors:badge[0];this.texts=badge==null?badgeInks:badge[1];
    this.icons=badge==null?badgeInks:badge[2];
    this.borders=badge==null?new int[6]:badge[3];this.outlines=badge==null?new int[6]:badge[4];
  }

  /** Owner (29.11.2026): the listed prayers wear the dial's colours. Each
   * box has its prayer's colour as outline and icon (a lighter shade on
   * navy, a deeper one on ivory); the current prayer is filled with it, its
   * text in that colour's own tint, as on the home dial (prayerBadgeInk).
   * Kept here, not in the scheduler: the scheduler reads DEFAULT, so DEFAULT
   * must never read the scheduler (a static initialisation cycle hands out
   * nulls; 05.12.2026 the app closed on launch). */
  static final String[] PRAYER_ACCENT_DARK={"#89B0E1","#EFD9A7","#6FCEF0","#E6B980","#D69E82","#788CBB"};
  static final String[] PRAYER_ACCENT_LIGHT={"#38649D","#AC935A","#1A87AE","#A26E2C","#90502E","#233A70"};

  /** The app's own six, from the constants the widgets have always drawn with. */
  static final WidgetPalette DEFAULT=new WidgetPalette(
      PrayerRingBitmapRenderer.COLORS.clone(),PrayerRingBitmapRenderer.BADGE_INK.clone(),
      PrayerRingBitmapRenderer.BADGE_TEXT_INK.clone(),
      parse(PRAYER_ACCENT_DARK),parse(PRAYER_ACCENT_LIGHT),
      new boolean[6],null,"p0");

  /** The app's own colours AND inks: a person's text choice ("Kart yazısı")
   * on an app colour is still a palette worth keeping. */
  boolean isDefault(){
    for(boolean value:custom)if(value)return false;
    return Arrays.equals(inks,DEFAULT.inks)&&Arrays.equals(badgeInks,DEFAULT.badgeInks)&&
        cards==colors&&texts==badgeInks&&icons==badgeInks;
  }

  private static int[] parse(String[] hexes){
    int[] out=new int[hexes.length];
    for(int i=0;i<hexes.length;i++)out[i]=Color.parseColor(hexes[i]);
    return out;
  }
  private static int[] colours(JSONObject root,String name)throws Exception{
    return colours(root,name,false);
  }
  /** Six colours; with {@code optional}, "" is the app's own (0). */
  private static int[] colours(JSONObject root,String name,boolean optional)throws Exception{
    JSONArray list=root.getJSONArray(name);
    if(list.length()!=6)throw new IllegalArgumentException(name);
    int[] out=new int[6];
    for(int i=0;i<6;i++){
      String hex=list.getString(i);
      if(optional&&hex.isEmpty())continue;
      if(!hex.matches("#[0-9A-F]{6}"))throw new IllegalArgumentException(name);
      out[i]=Color.parseColor(hex);
    }
    return out;
  }
  /** The app's cards, or null while every card is Otomatik. A malformed
   * card set is dropped on its own: the colours still paint. */
  private static int[][] badge(JSONObject root){
    JSONObject badge=root.optJSONObject("badge");
    if(badge==null)return null;
    try{
      return new int[][]{colours(badge,"cards"),colours(badge,"texts"),colours(badge,"icons"),
          colours(badge,"borders",true),colours(badge,"outlines",true)};
    }catch(Exception malformed){
      return null;
    }
  }

  /** The app's JSON, or null if it is not a whole palette. */
  static WidgetPalette parse(String json){
    if(json==null||json.isEmpty()||json.length()>2000)return null;
    try{
      JSONObject root=new JSONObject(json);
      if(root.getInt("v")!=1)return null;
      JSONArray flags=root.getJSONArray("custom");
      if(flags.length()!=6)return null;
      boolean[] custom=new boolean[6];
      for(int i=0;i<6;i++)custom[i]=flags.getBoolean(i);
      int[] colors=colours(root,"colors");
      return new WidgetPalette(colors,colours(root,"inks"),colours(root,"badgeInks"),
          colours(root,"accentDark"),colours(root,"accentLight"),custom,badge(root),
          "p"+Integer.toHexString(json.hashCode()));
    }catch(Exception malformed){
      return null;
    }
  }
}
