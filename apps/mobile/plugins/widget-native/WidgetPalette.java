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
  /** Part of every render key: a new palette repaints every widget. */
  final String key;

  private WidgetPalette(int[] colors,int[] inks,int[] badgeInks,int[] accentDark,int[] accentLight,
      boolean[] custom,String key){
    this.colors=colors;this.inks=inks;this.badgeInks=badgeInks;
    this.accentDark=accentDark;this.accentLight=accentLight;this.custom=custom;this.key=key;
  }

  /** The app's own six, from the constants the widgets have always drawn with. */
  static final WidgetPalette DEFAULT=new WidgetPalette(
      PrayerRingBitmapRenderer.COLORS.clone(),PrayerRingBitmapRenderer.BADGE_INK.clone(),
      PrayerRingBitmapRenderer.BADGE_TEXT_INK.clone(),
      parse(WidgetBoundaryScheduler.PRAYER_ACCENT_DARK),parse(WidgetBoundaryScheduler.PRAYER_ACCENT_LIGHT),
      new boolean[6],"p0");

  /** The app's own colours AND inks: a person's text choice ("Kart yazısı")
   * on an app colour is still a palette worth keeping. */
  boolean isDefault(){
    for(boolean value:custom)if(value)return false;
    return Arrays.equals(inks,DEFAULT.inks)&&Arrays.equals(badgeInks,DEFAULT.badgeInks);
  }

  private static int[] parse(String[] hexes){
    int[] out=new int[hexes.length];
    for(int i=0;i<hexes.length;i++)out[i]=Color.parseColor(hexes[i]);
    return out;
  }
  private static int[] colours(JSONObject root,String name)throws Exception{
    JSONArray list=root.getJSONArray(name);
    if(list.length()!=6)throw new IllegalArgumentException(name);
    int[] out=new int[6];
    for(int i=0;i<6;i++){
      String hex=list.getString(i);
      if(!hex.matches("#[0-9A-F]{6}"))throw new IllegalArgumentException(name);
      out[i]=Color.parseColor(hex);
    }
    return out;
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
          colours(root,"accentDark"),colours(root,"accentLight"),custom,
          "p"+Integer.toHexString(json.hashCode()));
    }catch(Exception malformed){
      return null;
    }
  }
}
