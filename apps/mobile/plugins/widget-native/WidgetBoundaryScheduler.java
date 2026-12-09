package biz.camideyiz.app.widget;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.content.res.Configuration;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.util.SizeF;
import android.util.TypedValue;
import android.graphics.Color;
import android.graphics.Bitmap;
import android.widget.RemoteViews;
import android.view.View;

import biz.camideyiz.app.R;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Locale;
import java.util.TimeZone;

/**
 * Android launcher widgets — native RemoteViews, not the isolated Expo
 * widget JS engine. Both provider component names are retained during app
 * upgrades, so already-pinned widgets keep their appWidget IDs.
 *
 * The only source of times is the already validated published prayer
 * calendar supplied by the React app. Native code does NOT calculate
 * astronomical times or fetch potentially mismatched district data.
 *
 * All user taps use a real launcher PendingIntent, not an inert label.
 * No exact-alarm, location, or notification permission is required.
 */
public final class WidgetBoundaryScheduler {
  private static final String TAG = "CamideyizWidget";
  private static final String PREFS = "camideyiz.widget.boundaries.v1";
  private static final String CALENDAR = "timeline";
  private static final String ACTION = "biz.camideyiz.app.WIDGET_BOUNDARY";
  /** Ring widgets turn with the clock like the home dial (now at 12 o'clock). */
  static final String RING_TICK = "biz.camideyiz.app.WIDGET_RING_TICK";
  static final long RING_TICK_MS = 5L * 60 * 1000;
  private static final String[] NAMES = {
    "NextPrayerWidget","PrayerDayWidget","CompactPrayerWidget",
    "PrayerFocusWidget","PrayerStripWidget",
    "MiniPrayerRingWidget","PremiumPrayerRingWidget","SlimPrayerWidget",
    "SquarePrayerRingWidget","PrayerRowWidget","PrayerColumnWidget",
    "NextWidePrayerWidget","PrayerDialListWidget",
    // Notlar-2 §12 (owner, 08.12.2026): three more 1×1s, appended so the
    // indexes (and stored signatures) of pinned widgets never move.
    "CountdownTileWidget","NextTimeTileWidget","RingTileWidget"
  };
  // Published days may remain valid offline up to their 16-day coverage.
  // Do not erase a still-valid published timetable after only 72 hours.
  private static final long MAX_AGE = 16L * 24 * 60 * 60 * 1000;
  private static final long MAX_FUTURE = 17L * 24 * 60 * 60 * 1000;

  // Process-local measurements are captured on Android's monotonic clock.
  // A physical device is still required to establish actual frame/jank costs.
  private static volatile long lastRefreshMs=0;
  private static volatile long lastRenderMs=0;
  private static volatile long lastCommitMs=0;
  private static volatile long lastAlarmMs=0;
  private static volatile long skippedUnchangedRenders=0;
  private static volatile long renderedBatches=0;
  private static volatile long dispatchedFamilies=0;
  private static volatile long skippedFamilies=0;
  private static volatile boolean renderPending=false;
  private static volatile long latestGeneration=0;
  private static volatile String pendingSignature="";
  // When the in-flight render was queued (elapsedRealtime) and how many
  // renders never reported back and were written off (refresh).
  private static volatile long pendingSince=0;
  private static volatile long renderStalls=0;
  /** A render that has not reported back within this time is lost: a killed
   * worker or a dropped job must never hold the widgets on an old frame. */
  static final long RENDER_STALL_MS=20_000;
  // 7: every family paints on its own and countdown guards (09.12.2026);
  // 6: larger brand marks, outlined 1×1 with the kerahet outline, six-prayer
  // row/column families (5: theme-specific marks; 4: day/night layouts).
  // Forces one clean repaint of every pinned widget after upgrade.
  private static final int BRAND_VERSION=7;
  // The boundary alarm fires AT the published prayer minute. A delivery
  // that lands a moment early/late must already present the new interval,
  // so the launcher Chronometer never shows a negative "−00:01" countdown.
  private static final long BOUNDARY_LEAD_MS=1500;
  private static final String EXACT_ALARM_STATE=
      "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED";
  // AlarmManager state is not durable across force-stop or device reboot.
  // First widget engine operation in each process must explicitly rearm it.
  private static boolean alarmRearmRequiredThisProcess=true;

  private WidgetBoundaryScheduler() {}

  private static SharedPreferences prefs(Context context) {
    return context.getApplicationContext()
        .getSharedPreferences(PREFS, Context.MODE_PRIVATE);
  }

  /**
   * Visual mode belongs to the user's app preference. Keep a tiny native copy
   * so Android can render a consistent theme without waking React.
   */
  public static synchronized boolean setAppearance(
      Context context,String mode,String resolved){
    if(!("system".equals(mode)||"light".equals(mode)||"dark".equals(mode))||
       !("light".equals(resolved)||"dark".equals(resolved)))
      throw new IllegalArgumentException("Unsupported widget theme");
    SharedPreferences local=prefs(context);
    if(mode.equals(local.getString("appearance","system")) &&
        resolved.equals(local.getString("resolvedAppearance","unknown")))return false;
    local.edit().putString("appearance",mode)
        .putString("resolvedAppearance",resolved).apply();
    return true;
  }

  private static boolean lightTheme(Context context){
    String mode=prefs(context).getString("appearance","system");
    if("light".equals(mode))return true;
    if("dark".equals(mode))return false;
    return (context.getResources().getConfiguration().uiMode &
        Configuration.UI_MODE_NIGHT_MASK)!=Configuration.UI_MODE_NIGHT_YES;
  }

  /**
   * Widget appearance for one render pass.
   * auto (Android 12+, app theme = "system"): the LAUNCHER resolves the
   * values/values-night aliases and RemoteViews.setColorInt day/night pairs
   * at inflation time, so a system dark-mode switch (including scheduled
   * sunset switches) repaints instantly without waking this app.
   * Otherwise the app's explicit light/dark choice is applied directly.
   */
  private static final class Look{
    final boolean auto,light;
    Look(boolean auto,boolean light){this.auto=auto;this.light=light;}
    int pick(int lightId,int darkId,int autoId){
      return auto?autoId:(light?lightId:darkId);
    }
  }
  private static Look look(Context context){
    boolean auto=Build.VERSION.SDK_INT>=Build.VERSION_CODES.S&&
        "system".equals(prefs(context).getString("appearance","system"));
    return new Look(auto,lightTheme(context));
  }
  private static String themeKey(Context context){
    Look value=look(context);
    // The person's prayer colours are part of the look: a new palette
    // changes every render key, so every widget repaints.
    return (value.auto?"auto":(value.light?"light":"dark"))+"|"+palette(context).key;
  }

  /**
   * Vakit Renkleri (owner, 04.12.2026): the app hands over its palette
   * (core widgetPrayerPalette). The app's own colours are stored as nothing.
   */
  public static synchronized boolean setPrayerPalette(Context context,String json){
    WidgetPalette parsed=WidgetPalette.parse(json);
    if(parsed==null)throw new IllegalArgumentException("Unsupported prayer palette");
    String stored=parsed.isDefault()?"":json;
    SharedPreferences local=prefs(context);
    if(stored.equals(local.getString("prayerPalette","")))return false;
    local.edit().putString("prayerPalette",stored).apply();
    return true;
  }
  private static String paletteRaw="";
  /** Filled on first use, never in this class's static initialiser: a class
   * that reads another one's statics while that one is still being set up
   * gets nulls (05.12.2026: the app closed on launch). */
  private static WidgetPalette paletteCached=null;
  static synchronized WidgetPalette palette(Context context){
    String raw=prefs(context).getString("prayerPalette","");
    if(paletteCached==null||!raw.equals(paletteRaw)){
      WidgetPalette parsed=WidgetPalette.parse(raw);
      paletteCached=parsed==null?WidgetPalette.DEFAULT:parsed;
      paletteRaw=raw;
    }
    return paletteCached;
  }
  /**
   * A prayer box: the app's own colour keeps its drawn art; a chosen colour
   * (Android 12+, where RemoteViews can tint) paints a neutral box with it,
   * filled for the current prayer, outlined for the others. The tint is
   * cleared whenever the drawn art returns, since a launcher may reapply
   * these actions onto the same view.
   */
  private static void cellBackground(RemoteViews card,Look look,WidgetPalette palette,
      int viewId,int i,boolean on){
    boolean tintable=Build.VERSION.SDK_INT>=Build.VERSION_CODES.S;
    if(tintable&&palette.custom[i]){
      card.setInt(viewId,"setBackgroundResource",on?R.drawable.widget_cell_on_tint:R.drawable.widget_cell_line_tint);
      if(on){
        card.setColorStateList(viewId,"setBackgroundTintList",ColorStateList.valueOf(palette.colors[i]));
      }else if(look.auto){
        card.setColorStateList(viewId,"setBackgroundTintList",
            ColorStateList.valueOf(palette.accentLight[i]),ColorStateList.valueOf(palette.accentDark[i]));
      }else{
        card.setColorStateList(viewId,"setBackgroundTintList",
            ColorStateList.valueOf(look.light?palette.accentLight[i]:palette.accentDark[i]));
      }
      return;
    }
    card.setInt(viewId,"setBackgroundResource",on?ACTIVE_CELLS[i]
        :look.pick(CELL_LINES[i][0],CELL_LINES[i][1],CELL_LINES[i][2]));
    if(tintable)card.setColorStateList(viewId,"setBackgroundTintList",(ColorStateList)null);
  }
  private static void ink(RemoteViews card,Look look,int viewId,int lightColor,int darkColor){
    if(look.auto&&Build.VERSION.SDK_INT>=Build.VERSION_CODES.S){
      card.setColorInt(viewId,"setTextColor",lightColor,darkColor);
    }else{
      card.setTextColor(viewId,look.light?lightColor:darkColor);
    }
  }

  /**
   * A native Chronometer counts down in the LAUNCHER without per-second
   * JS/network/WorkManager wakeups. Use elapsedRealtime, not wall-clock time.
   * The next boundary alarm refreshes the snapshot; Doze may delay rollover.
   */
  private static void setCountdown(RemoteViews card,int viewId,long nextAt,long now){
    if(nextAt<=now){
      card.setChronometer(viewId,SystemClock.elapsedRealtime(),null,false);
      card.setTextViewText(viewId,"—");
      return;
    }
    long remaining=nextAt-now;
    if(Build.VERSION.SDK_INT>=Build.VERSION_CODES.N){
      card.setChronometer(viewId,SystemClock.elapsedRealtime()+remaining,
          PAD_FORMATS[padBand(nextAt,now)],true);
      card.setChronometerCountDown(viewId,true);
    }else{
      card.setChronometer(viewId,SystemClock.elapsedRealtime(),null,false);
      card.setTextViewText(viewId,((remaining+59_999)/60_000)+" dk");
    }
  }

  /**
   * Countdowns read HH:MM:SS from one hour (owner, 29.11.2026: "09:14:33")
   * and MM:SS below it ("10:35"). The launcher's Chronometer prints H:MM:SS,
   * so between 1 h and 10 h a zero leads, and the widgets repaint at the
   * 10 h and 1 h crossings (refresh). Only with exact alarms: a late repaint
   * would show "059:59", so without them the plain format stays.
   */
  private static final long HOUR_MS=3_600_000L;
  private static final String[] PAD_FORMATS={null,"0%s",null};
  private static volatile boolean padCountdown=false;
  private static int padBand(long nextAt,long now){
    // The alarm may fire within the boundary lead: count from its end.
    long remaining=nextAt-now-BOUNDARY_LEAD_MS;
    if(!padCountdown||nextAt<=0||remaining>=10*HOUR_MS)return 0;
    return remaining>=HOUR_MS?1:2;
  }

  /** The widest text a countdown shows until its next repaint ("05:12:09",
   * "5:12:09" or "12:09"): the size it is fitted to. A countdown only falls
   * until the boundary that repaints it, so it never outgrows the fit. */
  private static String countdownSample(long nextAt,long now){
    long remaining=nextAt-now;
    if(nextAt<=now)return "00:00";
    if(Build.VERSION.SDK_INT<Build.VERSION_CODES.N)return ((remaining+59_999)/60_000)+" dk";
    if(remaining>=10*HOUR_MS||padBand(nextAt,now)==1)return "00:00:00";
    return remaining>=HOUR_MS?"0:00:00":"00:00";
  }

  /**
   * A caption over its countdown, evenly spaced in their box (owner,
   * 04.12.2026: the space above, between and below the same; WidgetEvenStack).
   */
  private static void countdownStack(Context context,RemoteViews card,int box,float[] pad,
      WidgetTypeScale.Box room,float maxCaptionSp,float maxSp,int caption,String captionText,
      int countdown,long nextAt,long now){
    String sample=countdownSample(nextAt,now);
    WidgetTypeScale.Pair type=WidgetTypeScale.countdownBox(context,room,maxCaptionSp,maxSp,
        sample,captionText);
    WidgetEvenStack.apply(context,card,box,pad,room.height,
        WidgetEvenStack.Line.text(caption,type.name,true,captionText),
        WidgetEvenStack.Line.text(countdown,type.clock,true,sample));
  }
  /** Paddings (dp) of the 40dp countdown chips: 12 sideways, 2 above and below. */
  private static final float[] CHIP_PADS={WidgetTypeScale.CHIP_PAD_X,WidgetTypeScale.CHIP_PAD_Y,
      WidgetTypeScale.CHIP_PAD_X,WidgetTypeScale.CHIP_PAD_Y};
  private static final String KERAHET_CAPTION="Kerahet Vakti";

  private static JSONObject parseAndValidate(String raw, long now) throws JSONException {
    JSONObject root = new JSONObject(raw);
    if (root.optInt("version") != 1 || root.optInt("cityId") <= 0 ||
        root.optString("city").trim().isEmpty())
      throw new JSONException("invalid district identity");
    long generatedAt = root.optLong("generatedAt", -1);
    long sourceAt = root.optLong("sourceAt", -1);
    if (generatedAt < now - 60_000 || generatedAt > now + 60_000 ||
        sourceAt > now + 60_000 || sourceAt <= 0 ||
        now - sourceAt > MAX_AGE)
      throw new JSONException("outdated widget source or sync request");
    JSONArray entries = root.optJSONArray("entries");
    // Six prayers, midnight and up to six kerahet edges per published day.
    if (entries == null || entries.length() < 1 || entries.length() > 170)
      throw new JSONException("invalid prayer boundary count");
    if (root.optString("contentKey","").length() > 80)
      throw new JSONException("invalid widget content key");
    long last = -1;
    for (int i = 0; i < entries.length(); i++) {
      JSONObject entry = entries.getJSONObject(i);
      long at = entry.getLong("at");
      if (at <= last || at > now + MAX_FUTURE ||
          (i == 0 && (at > now + 60_000 || at < now - 60_000)))
        throw new JSONException("non-increasing or out-of-range boundary");
      last = at;
      JSONObject props = entry.getJSONObject("props");
      if (!props.optString("city").equals(root.getString("city")) ||
          !props.has("ready") || !props.has("nextName") ||
          !props.has("nextTime") || !props.has("nextAt") ||
          !props.has("dateISO") || !props.has("times"))
        throw new JSONException("incomplete widget props");
      if (props.getBoolean("ready")) {
        if (props.getJSONArray("times").length() != 6 ||
            props.optString("nextName").isEmpty() ||
            !props.optString("nextTime").matches("\\d{2}:\\d{2}") ||
            props.optLong("nextAt") <= at)
          throw new JSONException("invalid published prayer times");
      }
    }
    return root;
  }

  /**
   * Changes to district identity are a separate explicit operation.
   * A source timeout or a pending JS fetch must NEVER erase an already
   * confirmed timetable for the same district.
   */
  public static synchronized JSONObject selectDistrict(Context context,int cityId)
      throws JSONException {
    if(cityId<0||cityId>1_000_000)throw new JSONException("invalid selected district");
    Context app=context.getApplicationContext();
    SharedPreferences local=prefs(app);
    int existing=local.getInt("activeCityId",0);
    int calendarCity=0;
    try {
      String raw=local.getString(CALENDAR,null);
      if(raw!=null)calendarCity=new JSONObject(raw).optInt("cityId",0);
    }catch(JSONException ignored){}
    if(existing!=cityId || (calendarCity!=0&&calendarCity!=cityId)){
      // Invalidate the old district's in-flight bitmap before persisting the
      // new district. Even a zero-widget selection must reject stale dispatch.
      latestGeneration++;
      renderPending=false;
      pendingSignature="";
      SharedPreferences.Editor editor=local.edit().putInt("activeCityId",cityId)
          .putString("lastTransferStage","awaiting-published-data")
          .putString("lastTransferDetail","İlçe seçildi; doğrulanmış takvim bekleniyor.")
          .putString("lastTransferError","");
      if(calendarCity!=0&&calendarCity!=cityId || cityId==0)editor.remove(CALENDAR);
      if(!editor.commit())throw new JSONException("cannot persist selected district");
      refresh(app,"district:selected");
    }else if(existing==0 && cityId>0){
      if(!local.edit().putInt("activeCityId",cityId).commit())
        throw new JSONException("cannot persist selected district");
    }
    return status(app);
  }

  /** Durable diagnostic, not overwritten by routine launcher refresh calls. */
  public static synchronized JSONObject transferStage(Context context,int cityId,
      String stage,String detail) throws JSONException{
    if(cityId<0||cityId>1_000_000||
       !("waiting".equals(stage)||"failed".equals(stage)))
      throw new JSONException("invalid transfer diagnostic");
    Context app=context.getApplicationContext();
    SharedPreferences local=prefs(app);
    int selected=local.getInt("activeCityId",0);
    if(cityId!=selected)return status(app); // outdated network request
    String safe=(detail==null?"":detail).replace('\n',' ').replace('\r',' ');
    if(safe.length()>280)safe=safe.substring(0,280);
    // Preserve a previously failed native transfer across subsequent
    // "waiting for source" calls. Only a successful publication or an
    // explicit district change clears the error.
    String previousError=local.getString("lastTransferError","");
    if(!local.edit().putLong("lastTransferAttemptAt",System.currentTimeMillis())
        .putString("lastTransferStage",stage)
        .putString("lastTransferDetail",safe)
        .putString("lastTransferError","failed".equals(stage)?safe:previousError)
        .commit())throw new JSONException("cannot persist transfer diagnostic");
    return status(app);
  }

  public static synchronized JSONObject publish(Context context, String raw)
      throws JSONException {
    Context app = context.getApplicationContext();
    long now = System.currentTimeMillis();
    if(raw==null||raw.isEmpty())
      throw new JSONException("empty calendar rejected: use selectDistrict instead");
    JSONObject incoming=parseAndValidate(raw,now);
    SharedPreferences local=prefs(app);
    int active=local.getInt("activeCityId",0);
    int incomingCity=incoming.getInt("cityId");
    if(active!=0&&active!=incomingCity)
      throw new JSONException("calendar district differs from selected district");
    if(!local.edit().putInt("activeCityId",incomingCity)
        .putLong("lastSyncAt",now)
        .putLong("lastTransferAttemptAt",now)
        .putString("lastTransferStage","native-committed")
        .putString("lastTransferDetail","Doğrulanmış namaz vakitleri kaydedildi.")
        .putString("lastTransferError","")
        .putString(CALENDAR,incoming.toString())
        .commit())
      throw new JSONException("cannot persist calendar");
    refresh(app,"calendar:published");
    JSONObject result=status(app);
    if(!result.optBoolean("lastReady",false)||!result.optBoolean("hasTimeline",false)
        ||!result.optString("lastError","").isEmpty())
      throw new JSONException("native calendar persisted but launcher update failed");
    return result;
  }

  /**
   * Called by app foreground sync, system widget installation, reboot and
   * an inexact AlarmManager prayer boundary. Time is read at DELIVERY, not
   * the originally expected instant, so a delayed alarm catches up at once.
   */
  public static synchronized void refresh(Context context) {
    refresh(context,"native:refresh");
  }

  /** Snapshot, persistence, rendering, host IPC and alarm are separate
   * phases. Never await Canvas or RemoteViews on the coordinator thread. */
  public static synchronized void refresh(Context context,String reason){
    refresh(context,reason,null);
  }

  /** Broadcast callers retain their goAsync result until the renderer either
   * dispatches the current generation or explicitly drops stale work. */
  public static synchronized void refresh(
      Context context,String reason,Runnable onRendered){
    final long started=SystemClock.elapsedRealtime();
    Context app=context.getApplicationContext();
    SharedPreferences local=prefs(app);
    long now=System.currentTimeMillis();
    long nextBoundary=0;
    int installed=0;
    int ringHosts=0;
    lastRenderMs=0;
    lastCommitMs=0;
    local.edit().putLong("lastAttemptAt",now)
        .putString("lastRefreshReason",reason).apply();
    boolean scheduled=false;
    try {
      JSONObject selection=null;
      String raw=local.getString(CALENDAR,null);
      long calendarEndsAt=0;
      long sourceAt=0;
      if(raw!=null){
        JSONObject root=new JSONObject(raw);
        long generatedAt=root.getLong("generatedAt");
        sourceAt=root.getLong("sourceAt");
        if(generatedAt<=now+60_000 && sourceAt<=now+60_000 &&
            sourceAt>0 && now-sourceAt<=MAX_AGE){
          JSONArray entries=root.getJSONArray("entries");
          calendarEndsAt=entries.getJSONObject(entries.length()-1).getLong("at");
          for(int i=0;i<entries.length();i++){
            JSONObject item=entries.getJSONObject(i);
            long at=item.getLong("at");
            if(at<=now+BOUNDARY_LEAD_MS)selection=item.getJSONObject("props");
            else {nextBoundary=at;break;}
          }
          long expiresAt=Math.min(sourceAt+MAX_AGE,calendarEndsAt);
          if(nextBoundary==0||nextBoundary>expiresAt)
            nextBoundary=expiresAt>now?expiresAt:0;
        }
      }
      if(selection==null)selection=emptyProps(now);
      AlarmManager alarms=(AlarmManager)app.getSystemService(Context.ALARM_SERVICE);
      padCountdown=alarms!=null&&exactAlarmAllowed(alarms);
      long counted=selection.optBoolean("ready",false)?selection.optLong("nextAt",0):0;
      // The launcher's countdown never stops at zero by itself (owner,
      // 09.12.2026: a 1×1 read "Kalan 0-5:42:3" after İmsak). Whatever the
      // calendar holds, a repaint is armed at the very second each shown
      // countdown ends: the next prayer and the kerahet line's end.
      nextBoundary=countdownGuard(nextBoundary,now,counted,kerahetUntil(selection));
      if(padCountdown&&counted>0&&nextBoundary>0){
        for(long crossing:new long[]{counted-10*HOUR_MS,counted-HOUR_MS})
          if(crossing>now+BOUNDARY_LEAD_MS&&crossing<nextBoundary)nextBoundary=crossing;
      }
      selection.put("updatedAt",now);
      selection.put("updatedClock",clock(now,placeZone(selection)));
      selection.put("nativeAppliedAt",now);
      WidgetInventory inventory=inspectWidgetInventory(app,selection);
      installed=inventory.count;
      ringHosts=inventory.ids[5].length+inventory.ids[6].length+inventory.ids[8].length+
          inventory.ids[12].length+inventory.ids[15].length;
      if(renderPending&&!inventory.signature.equals(pendingSignature)){
        // A calendar/district/installed-host change invalidates all queued
        // rasterized frames, including when zero widgets remain installed.
        latestGeneration++;
        renderPending=false;
        pendingSignature="";
      }else if(renderPending&&
          SystemClock.elapsedRealtime()-pendingSince>RENDER_STALL_MS){
        // The in-flight render never reported back: write it off, so this
        // boundary paints instead of waiting on a frame that will not come.
        latestGeneration++;
        renderPending=false;
        pendingSignature="";
        renderStalls++;
      }
      String[] keys=familyKeys(app,selection,inventory.ids);
      boolean[] dirty=new boolean[NAMES.length];
      boolean any=false;
      boolean force=forceFullRender(reason);
      boolean globalForce=force&&(!reason.startsWith("launcher:update:")||
          "launcher:update:all".equals(reason));
      for(int i=0;i<NAMES.length;i++){
        boolean requestedByLauncher=reason.startsWith("launcher:update:")&&
            reason.endsWith(launcherShortName(i));
        dirty[i]=inventory.ids[i].length>0&&(
            globalForce||requestedByLauncher||
            !keys[i].equals(local.getString("widgetFamilySignature"+i,""))||
            !local.getString("lastError","").isEmpty());
        any|=dirty[i];
        if(inventory.ids[i].length>0&&!dirty[i])skippedFamilies++;
      }
      boolean unchanged=!force&&local.getLong("lastAppliedAt",0)>0&&
          local.getString("lastError","").isEmpty()&&
          inventory.signature.equals(local.getString("lastRenderSignature",""));
      if(unchanged&&!any){
        skippedUnchangedRenders++;
        local.edit().putLong("calendarEndsAt",calendarEndsAt)
            .putLong("calendarSourceAt",sourceAt).apply();
      }else if(any&&renderPending&&inventory.signature.equals(pendingSignature)
          &&!globalForce){
        // A render for this same published snapshot is already in flight.
        skippedUnchangedRenders++;
      }else{
        long committedAt=SystemClock.elapsedRealtime();
        if(!local.edit().putLong("lastAppliedAt",now)
            .putLong("calendarEndsAt",calendarEndsAt)
            .putLong("calendarSourceAt",sourceAt)
            .putString("lastProps",selection.toString())
            .putString("lastNextName",selection.optString("nextName",""))
            .putString("lastNextTime",selection.optString("nextTime",""))
            .putString("lastCity",selection.optString("city",""))
            .putString("lastDateISO",selection.optString("dateISO",""))
            .putBoolean("lastReady",selection.optBoolean("ready",false))
            .remove("lastError").commit())
          throw new IllegalStateException("native snapshot commit failed");
        lastCommitMs=SystemClock.elapsedRealtime()-committedAt;
        if(any){
          local.edit().putInt("lastInstanceCount",installed).apply();
          latestGeneration++;
          long requestGeneration=latestGeneration;
          renderPending=true;
          pendingSignature=inventory.signature;
          pendingSince=SystemClock.elapsedRealtime();
          // Snapshot and host IDs are immutable for this generation.
          WidgetRenderPipeline.enqueue(app,new JSONObject(selection.toString()),
              inventory.ids,dirty,keys,inventory.signature,requestGeneration,onRendered);
          scheduled=true;
          renderedBatches++;
        }else{
          // No pinned widgets: persist district/clock but never build a bitmap.
          local.edit().putString("lastRenderSignature",inventory.signature)
              .putInt("lastInstanceCount",0).apply();
        }
      }
     }catch(Exception error){
      Log.e(TAG,"Native widget snapshot preparation failed",error);
      local.edit().putString("lastError",
          error.getClass().getSimpleName()+": "+error.getMessage()).apply();
      nextBoundary=0;
    }finally{
      long alarmAt=SystemClock.elapsedRealtime();
      scheduleNext(app,installed>0?nextBoundary:0,now,forceAlarmRearm(reason));
      scheduleRingTick(app,ringHosts>0,now);
      lastAlarmMs=SystemClock.elapsedRealtime()-alarmAt;
      lastRefreshMs=SystemClock.elapsedRealtime()-started;
      if(lastRefreshMs>1500)
        Log.w(TAG,"Slow coordinator stage "+lastRefreshMs+"ms, reason="+reason);
      if(!scheduled&&onRendered!=null)onRendered.run();
    }
  }

  /** The earliest of the boundary and the shown countdowns' ends still
   * ahead; 0 stays "no alarm" only when no countdown is running. */
  static long countdownGuard(long nextBoundary,long now,long... targets){
    long guarded=nextBoundary;
    for(long target:targets)
      if(target>now+BOUNDARY_LEAD_MS&&(guarded<=0||target<guarded))guarded=target;
    return guarded;
  }

  /** The kerahet line's countdown end, or 0 (PrayerWidgetSnapshot.kerahetLine). */
  private static long kerahetUntil(JSONObject props){
    JSONObject line=props.optBoolean("ready",false)?props.optJSONObject("kerahetLine"):null;
    return line==null||line.isNull("until")?0:line.optLong("until",0);
  }

  private static String launcherShortName(int index){
    return new String[]{"next","daily","compact","focus","strip",
        "ring:mini","ring:premium","slim","ring:square","row","column","wide","ring:list",
        "tile:countdown","tile:time","ring:tile"}[index];
  }

  /** Per-family signatures must not include the clock's moving seconds:
   * the Android launcher Chronometer owns that part independently.
   * Installation ID lists are included so replacing a pinned widget forces
   * one clean initial draw even when its family count is unchanged.
   */
  private static String[] familyKeys(Context context,JSONObject props,int[][] ids){
    String city=props.optString("city","");
    String date=props.optString("dateISO","");
    String next=props.optString("nextName","")+"|"+
        props.optString("nextTime","")+"|"+props.optLong("nextAt",0);
    String day=props.optJSONArray("times")==null?"[]":
        props.optJSONArray("times").toString();
    // "auto" stays constant across system day/night switches: the launcher
    // re-resolves resources itself, so no redundant repaint is queued.
    String locale=prefs(context).getInt("activeCityId",0)+"|"+
        themeKey(context)+"|"+props.optBoolean("ready",false)+"|p"+
        padBand(props.optLong("nextAt",0),System.currentTimeMillis())+"|";
    // The dial centre's kerahet line (label and countdown target) repaints too.
    JSONObject line=props.optJSONObject("kerahetLine");
    String kerahat=props.optBoolean("kerahat",false)+(line==null?"":"/"+line.optString("label","")+
        "@"+line.optLong("until",0));
    String dated=date+"|"+props.optString("hijriDate","")+"|"+next+"|"+day;
    // Rings are drawn turned to the current time: a new 5-minute turn makes
    // only the ring families dirty.
    String turn="|t"+(System.currentTimeMillis()/RING_TICK_MS);
    String[] data={city+"|"+next,city+"|"+date+"|"+next+"|"+day+"|"+kerahat,
        next+"|"+kerahat,city+"|"+next,city+"|"+date+"|"+next+"|"+day+"|"+kerahat,
        date+"|"+next+"|"+day+turn,city+"|"+date+"|"+next+"|"+day+turn+"|"+kerahat,next,
        date+"|"+next+"|"+day+turn,dated+"|"+city+"|"+kerahat,dated+"|"+city+"|"+kerahat,
        dated+"|"+city+"|"+kerahat,city+"|"+date+"|"+next+"|"+day+turn+"|"+kerahat,
        // Kalan Süre: the prayer, its countdown and the kerahet outline;
        // Vakit Saati: the prayer and its clock only; Mini Çember turns.
        next+"|"+kerahat,next,date+"|"+next+"|"+day+turn};
    String[] result=new String[NAMES.length];
    for(int i=0;i<NAMES.length;i++){
      int[] copy=ids[i].clone();
      Arrays.sort(copy);
      result[i]=BRAND_VERSION+"|"+locale+data[i]+"|"+Arrays.toString(copy);
    }
    return result;
  }

  static boolean isCurrentGeneration(long generation){
    return generation==latestGeneration;
  }

  static synchronized void renderFinished(Context context,long generation,
      String[] familyKeys,String signature,int dispatched,long duration,
      Throwable[] failures){
    if(!isCurrentGeneration(generation))return;
    SharedPreferences local=prefs(context);
    SharedPreferences.Editor edit=local.edit()
        .putString("lastRenderSignature",signature)
        .putLong("lastHostDispatchAt",System.currentTimeMillis())
        .remove("lastError");
    String familyError="";
    for(int i=0;i<NAMES.length;i++){
      if(failures[i]==null){
        edit.putString("widgetFamilySignature"+i,familyKeys[i]);
      }else if(familyError.isEmpty()){
        // Its old signature stays: the family is dirty and retried at the
        // next boundary, ring turn or launcher update.
        familyError=launcherShortName(i)+": "+failures[i].getClass().getSimpleName()+
            ": "+failures[i].getMessage();
      }
    }
    if(familyError.isEmpty())edit.remove("lastFamilyError");
    else edit.putString("lastFamilyError",familyError);
    edit.apply();
    lastRenderMs=duration;
    dispatchedFamilies+=dispatched;
    renderPending=false;
    pendingSignature="";
  }

  static synchronized void renderFailed(Context context,long generation,
      Throwable failure){
    if(!isCurrentGeneration(generation))return;
    Log.e(TAG,"Native widget render/dispatch failed",failure);
    prefs(context).edit().putString("lastError",
        "render: "+failure.getClass().getSimpleName()+": "+failure.getMessage()).apply();
    renderPending=false;
    pendingSignature="";
  }

  private static boolean forceAlarmRearm(String reason){
    return reason.contains("BOOT_COMPLETED")||reason.contains("TIME_SET")||
        reason.contains("TIMEZONE_CHANGED")||reason.contains("MY_PACKAGE_REPLACED")||
        reason.contains(EXACT_ALARM_STATE);
  }

  private static boolean forceFullRender(String reason){
    return forceAlarmRearm(reason)||reason.startsWith("manual:")||
        reason.startsWith("theme:")||reason.startsWith("launcher:update:");
  }

  private static final class WidgetInventory{
    final int[][] ids;
    final int count;
    final String signature;
    WidgetInventory(int[][] ids,int count,String signature){
      this.ids=ids;this.count=count;this.signature=signature;
    }
  }

  /** Only sixteen binder inventory reads per refresh, including a widget-ID
   * fingerprint: replacing one 1×1 instance without changing count still
   * triggers its initial render.
   */
  private static WidgetInventory inspectWidgetInventory(
      Context context,JSONObject props){
    AppWidgetManager manager=AppWidgetManager.getInstance(context);
    int[][] ids={
      manager.getAppWidgetIds(component(context,NAMES[0])),
      manager.getAppWidgetIds(component(context,NAMES[1])),
      manager.getAppWidgetIds(component(context,NAMES[2])),
      manager.getAppWidgetIds(component(context,NAMES[3])),
      manager.getAppWidgetIds(component(context,NAMES[4])),
      manager.getAppWidgetIds(component(context,NAMES[5])),
      manager.getAppWidgetIds(component(context,NAMES[6])),
      manager.getAppWidgetIds(component(context,NAMES[7])),
      manager.getAppWidgetIds(component(context,NAMES[8])),
      manager.getAppWidgetIds(component(context,NAMES[9])),
      manager.getAppWidgetIds(component(context,NAMES[10])),
      manager.getAppWidgetIds(component(context,NAMES[11])),
      manager.getAppWidgetIds(component(context,NAMES[12])),
      manager.getAppWidgetIds(component(context,NAMES[13])),
      manager.getAppWidgetIds(component(context,NAMES[14])),
      manager.getAppWidgetIds(component(context,NAMES[15]))
    };
    StringBuilder key=new StringBuilder(600);
    key.append(BRAND_VERSION).append('|')
      .append(prefs(context).getInt("activeCityId",0)).append('|')
      .append(themeKey(context)).append('|')
      .append(props.optBoolean("ready",false)).append('|')
      .append(props.optString("city","")).append('|')
      .append(props.optString("dateISO","")).append('|')
      .append(props.optString("nextName","")).append('|')
      .append(props.optString("nextTime","")).append('|')
      .append(props.optLong("nextAt",0)).append('|')
      .append(props.optBoolean("kerahat",false)).append('|')
      .append(props.optString("hijriDate","")).append('|')
      .append(props.optJSONArray("times")==null?"[]":props.optJSONArray("times").toString());
    int count=0;
    for(int[] category:ids){
      count+=category.length;
      int[] sorted=category.clone();
      Arrays.sort(sorted);
      key.append('|').append(Arrays.toString(sorted));
    }
    return new WidgetInventory(ids,count,key.toString());
  }

  private static JSONObject emptyProps(long now) throws JSONException {
    JSONObject props=new JSONObject();
    props.put("ready",false);
    props.put("city","Konum seçilmedi");
    props.put("dateISO","");
    props.put("nextName","Takvimi aç");
    props.put("nextTime","");
    props.put("nextAt",0);
    props.put("updatedAt",now);
    props.put("remainingMinutes",0);
    props.put("updatedClock",clock(now,placeZone(props)));
    props.put("times",new JSONArray());
    return props;
  }

  private static final java.util.regex.Pattern FIXED_ZONE=
      java.util.regex.Pattern.compile("UTC([+-])([01]\\d):([0-5]\\d)");
  /** Notlar-3 §1: the place's own zone as JS publishes it in "zone":
   * Türkiye's, or a place abroad's published offset ("UTC+01:00"). */
  static TimeZone placeZone(JSONObject props){
    String zone=props==null?"":props.optString("zone","");
    java.util.regex.Matcher fixed=FIXED_ZONE.matcher(zone);
    if(fixed.matches())
      return TimeZone.getTimeZone("GMT"+fixed.group(1)+fixed.group(2)+":"+fixed.group(3));
    return TimeZone.getTimeZone("Europe/Istanbul");
  }

  private static String isoDate(long timeMs,TimeZone zone) {
    SimpleDateFormat fmt=new SimpleDateFormat("yyyy-MM-dd",Locale.US);
    fmt.setTimeZone(zone);
    return fmt.format(new Date(timeMs));
  }

  private static String clock(long now,TimeZone zone) {
    SimpleDateFormat fmt=new SimpleDateFormat("HH:mm",Locale.forLanguageTag("tr-TR"));
    fmt.setTimeZone(zone);
    return fmt.format(new Date(now));
  }

  private static ComponentName component(Context context,String name){
    // Keep the old Expo provider FQCN to retain the user's pinned instances.
    return new ComponentName(context.getPackageName(),
        context.getPackageName()+"."+name+"Provider");
  }

  private static int installedCount(Context context,String name){
    try{
      return AppWidgetManager.getInstance(context)
          .getAppWidgetIds(component(context,name)).length;
    }catch(Exception error){
      Log.w(TAG,"Cannot inspect pinned widget IDs",error);
      return 0;
    }
  }

  /** Use an actual PendingIntent to MainActivity. A text label in a widget
   * cannot launch the app by itself; the entire native card is tappable. */
  private static PendingIntent launchAction(Context context,int requestCode) {
    Intent launch=context.getPackageManager()
        .getLaunchIntentForPackage(context.getPackageName());
    if(launch==null) {
      launch=new Intent(Intent.ACTION_MAIN);
      launch.addCategory(Intent.CATEGORY_LAUNCHER);
      launch.setPackage(context.getPackageName());
    }
    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK
        |Intent.FLAG_ACTIVITY_CLEAR_TOP
        |Intent.FLAG_ACTIVITY_SINGLE_TOP);
    return PendingIntent.getActivity(context,requestCode,launch,
        PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  }

  /**
   * Every family paints on its own (owner, 09.12.2026): one family's failure
   * is recorded in failures[] and never leaves the families after it on an
   * old frame, whose countdown would run on past zero.
   */
  static int renderWidgets(Context context,JSONObject props,int[][] widgetIds,
      boolean[] dirty,Bitmap[] prepared,long generation,Throwable[] failures)
      throws JSONException {
    AppWidgetManager manager=AppWidgetManager.getInstance(context);
    boolean ready=props.optBoolean("ready",false);
    String city=props.optString("city","Konum seçilmedi");
    String next=props.optString("nextName","");
    String time=props.optString("nextTime","");
    long nextAt=ready?props.optLong("nextAt",0):0;
    // After Yatsı, the next İmsak belongs to TOMORROW. Never highlight
    // today's already-passed İmsak in the six-row/daily strip layouts.
    boolean nextInCurrentDay=ready&&
        props.optString("dateISO","").equals(isoDate(nextAt,placeZone(props)));
    long now=System.currentTimeMillis();
    Look look=look(context);
    WidgetPalette tints=palette(context);
    boolean kerahat=ready&&props.optBoolean("kerahat",false);
    int count=0;
    // "17 Cemaziyelahir 1448" and "26 Kasım 2026 Perşembe" for the date
    // headers; "17 Cemaziyelahir · 26 Kasım" for the 2×2.
    String[] dates=dateLines(props,ready);

    // 2×2: published prayer clock and a native, launcher-driven countdown.
    int[] small=widgetIds[0];
    if(small.length>0&&dirty[0]&&isCurrentGeneration(generation)){
      try{
        updateSized(manager,small,size->{
        RemoteViews card=new RemoteViews(context.getPackageName(),look.pick(
            R.layout.widget_next_prayer_light,R.layout.widget_next_prayer,
            R.layout.widget_next_prayer_auto));
        card.setTextViewText(R.id.widget_city,ready?city:"Takvim bekleniyor");
        card.setTextViewText(R.id.widget_next_label,ready&&!dates[2].isEmpty()
            ?dates[2]:ready?"SIRADAKİ VAKİT":"TAKVİM BEKLENİYOR");
        // One centred line, one autosize pass: "Akşam  17:45" (two half-width
        // views sized the name and the clock differently and sat off-centre).
        card.setTextViewText(R.id.widget_next_name,ready?next+"  "+time:"—");
        setCountdown(card,R.id.widget_next_countdown,nextAt,now);
        countdownStack(context,card,R.id.widget_next_countdown_row,
            new float[]{WidgetTypeScale.NEXT_CHIP_PAD_X,WidgetTypeScale.CHIP_PAD_Y,
                WidgetTypeScale.NEXT_CHIP_PAD_X,WidgetTypeScale.CHIP_PAD_Y},
            WidgetTypeScale.nextChip(size),11f,48f,R.id.widget_next_kalan,"KALAN",
            R.id.widget_next_countdown,nextAt,now);
        card.setViewVisibility(R.id.widget_next_countdown_row,ready?View.VISIBLE:View.GONE);
        card.setOnClickPendingIntent(R.id.widget_root,launchAction(context,41018));
        return card;
        });
        count+=small.length;
      }catch(Exception failure){
        failures[0]=failure;
        Log.e(TAG,"Widget family 0 not painted",failure);
      }
    }

    // 4×2: six PUBLISHED hours, highlight the actual upcoming prayer.
    int[] day=widgetIds[1];
    JSONArray times=ready?props.getJSONArray("times"):new JSONArray();
    if(day.length>0&&dirty[1]&&isCurrentGeneration(generation)){
      try{
        updateSized(manager,day,size->{
          RemoteViews card=new RemoteViews(context.getPackageName(),look.pick(
              R.layout.widget_prayer_day_light,R.layout.widget_prayer_day,
              R.layout.widget_prayer_day_auto));
          card.setTextViewText(R.id.widget_day_city,ready?city:"Takvim bekleniyor");
          dateHeader(card,context,size,dates,R.id.widget_day_dates,R.id.widget_day_hijri,
              R.id.widget_day_civil,WidgetTypeScale.DAY_PAD,42f,36f);
          int[] rows={R.id.widget_day_row_0,R.id.widget_day_row_1,
              R.id.widget_day_row_2,R.id.widget_day_row_3,
              R.id.widget_day_row_4,R.id.widget_day_row_5};
          int[] icons={R.id.widget_day_icon_0,R.id.widget_day_icon_1,
              R.id.widget_day_icon_2,R.id.widget_day_icon_3,
              R.id.widget_day_icon_4,R.id.widget_day_icon_5};
          int[] labels={R.id.widget_day_label_0,R.id.widget_day_label_1,
              R.id.widget_day_label_2,R.id.widget_day_label_3,
              R.id.widget_day_label_4,R.id.widget_day_label_5};
          int[] clocks={R.id.widget_day_time_0,R.id.widget_day_time_1,
              R.id.widget_day_time_2,R.id.widget_day_time_3,
              R.id.widget_day_time_4,R.id.widget_day_time_5};
          String[] symbols={"◒","☀","☼","☀","◓","☾"};
          int normalLight=Color.parseColor("#123D34"),normalDark=Color.parseColor("#F8F4E9");
          int highlightLight=Color.parseColor("#976B2F"),highlightDark=Color.parseColor("#F0CB8B");
          int activeRow=look.pick(R.drawable.widget_active_light,
              R.drawable.widget_active_dark,R.drawable.widget_active_auto);
          for(int i=0;i<6;i++){
            JSONObject value=i<times.length()?times.getJSONObject(i):null;
            String label=value==null?"—":value.optString("label","—");
            String clock=value==null?"--:--":value.optString("time","--:--");
            boolean selected=ready && (nextInCurrentDay?label.equals(next):i==5);
            card.setTextViewText(icons[i],symbols[i]);
            ink(card,look,icons[i],tints.accentLight[i],tints.accentDark[i]);
            card.setTextViewText(labels[i],label);
            card.setTextViewText(clocks[i],clock);
            ink(card,look,labels[i],selected?highlightLight:normalLight,
                selected?highlightDark:normalDark);
            ink(card,look,clocks[i],selected?highlightLight:normalLight,
                selected?highlightDark:normalDark);
            card.setInt(rows[i],"setBackgroundResource",
                selected?activeRow:R.drawable.widget_row_clear);
          }
          // The six names: one size, fitted to this card.
          float nameSize=WidgetTypeScale.dayNames(context,size,stripNames(times));
          for(int label:labels)card.setTextViewTextSize(label,TypedValue.COMPLEX_UNIT_PX,nameSize);
          String caption=ready?next+" vaktine kalan":"Takvim bekleniyor";
          kerahetFooter(card,look,kerahat,R.id.widget_day_remaining_row,true,
              R.id.widget_day_footer,caption);
          setCountdown(card,R.id.widget_day_countdown,nextAt,now);
          countdownStack(context,card,R.id.widget_day_remaining_row,CHIP_PADS,
              WidgetTypeScale.dayFooter(size),14f,44f,R.id.widget_day_footer,
              kerahat?KERAHET_CAPTION:caption,R.id.widget_day_countdown,nextAt,now);
          card.setOnClickPendingIntent(R.id.widget_day_root,launchAction(context,41019));
          return card;
        });
        count+=day.length;
      }catch(Exception failure){
        failures[1]=failure;
        Log.e(TAG,"Widget family 1 not painted",failure);
      }
    }

    // 1×1: compact, native system countdown without waking React.
    int[] compact=widgetIds[2];
    if(compact.length>0&&dirty[2]&&isCurrentGeneration(generation)){
      try{
        updateSized(manager,compact,size->{
        RemoteViews card=new RemoteViews(context.getPackageName(),look.pick(
            R.layout.widget_compact_prayer_light,R.layout.widget_compact_prayer,
            R.layout.widget_compact_prayer_auto));
        // One line, one fitted size: "İmsak 06:24" never splits or clips.
        card.setTextViewText(R.id.widget_compact_name,ready?next+" "+time:"Takvim");
        WidgetTypeScale.Box line=WidgetTypeScale.compactNext(size);
        WidgetEvenStack.apply(context,card,R.id.widget_compact_next_row,
            new float[]{WidgetTypeScale.COMPACT_NEXT_PAD_X,WidgetTypeScale.COMPACT_NEXT_PAD_Y,
                WidgetTypeScale.COMPACT_NEXT_PAD_X,WidgetTypeScale.COMPACT_NEXT_PAD_Y},line.height,
            WidgetEvenStack.Line.text(R.id.widget_compact_name,
                WidgetTypeScale.fit(context,line.width,line.height,6f,20f,true,
                    ready?next+" "+time:"Takvim"),true,ready?next+" "+time:"Takvim"));
        setCountdown(card,R.id.widget_compact_countdown,nextAt,now);
        countdownStack(context,card,R.id.widget_compact_remaining_row,
            new float[]{WidgetTypeScale.COMPACT_REST_PAD_X,WidgetTypeScale.COMPACT_REST_PAD_Y,
                WidgetTypeScale.COMPACT_REST_PAD_X,WidgetTypeScale.COMPACT_REST_PAD_Y},
            WidgetTypeScale.compactRest(size),16f,30f,R.id.widget_compact_remaining_label,"Kalan",
            R.id.widget_compact_countdown,nextAt,now);
        card.setViewVisibility(R.id.widget_compact_remaining_row,
            ready?View.VISIBLE:View.GONE);
        // Kerahet: only the "Kalan" box outline turns orange; nothing else moves.
        card.setInt(R.id.widget_compact_remaining_row,"setBackgroundResource",kerahat
            ?look.pick(R.drawable.widget_box_kerahet_light,R.drawable.widget_box_kerahet_dark,
                R.drawable.widget_box_kerahet_auto)
            :look.pick(R.drawable.widget_box_light,R.drawable.widget_box_dark,
                R.drawable.widget_box_auto));
        card.setOnClickPendingIntent(R.id.widget_compact_root,launchAction(context,41020));
        return card;
        });
        count+=compact.length;
      }catch(Exception failure){
        failures[2]=failure;
        Log.e(TAG,"Widget family 2 not painted",failure);
      }
    }

    // 4×2: focus on the current interval and the remaining time to next.
    int[] focus=widgetIds[3];
    if(focus.length>0&&dirty[3]&&isCurrentGeneration(generation)){
      try{
        updateSized(manager,focus,size->{
          RemoteViews card=new RemoteViews(context.getPackageName(),look.pick(
              R.layout.widget_prayer_focus_light,R.layout.widget_prayer_focus,
              R.layout.widget_prayer_focus_auto));
          dateHeader(card,context,size,dates,R.id.widget_focus_dates,R.id.widget_focus_hijri,
              R.id.widget_focus_civil,10f,42f,36f);
          int nextIndex=-1;
          for(int i=0;i<times.length();i++){
            if(next.equals(times.getJSONObject(i).optString("label",""))){
              nextIndex=i;break;
            }
          }
          String current=nextIndex<0?"—":
              times.getJSONObject((nextIndex+5)%6).optString("label","—");
          card.setTextViewText(R.id.widget_focus_city,ready?city:"Takvim bekleniyor");
          card.setTextViewText(R.id.widget_focus_current,ready?current:"—");
          card.setTextViewText(R.id.widget_focus_next,ready?"SIRADAKİ · "+next:"SIRADAKİ VAKİT");
          card.setTextViewText(R.id.widget_focus_time,ready?"Saat "+time:"Takvimi açıp eşitle");
          setCountdown(card,R.id.widget_focus_countdown,nextAt,now);
          card.setOnClickPendingIntent(R.id.widget_focus_root,launchAction(context,41021));
          return card;
        });
        count+=focus.length;
      }catch(Exception failure){
        failures[3]=failure;
        Log.e(TAG,"Widget family 3 not painted",failure);
      }
    }
    // Responsive six-prayer strip: six published clocks and a single native
    // countdown (also usable on four-column launchers where 6×2 is impossible).
    int[] strip=widgetIds[4];
    if(strip.length>0&&dirty[4]&&isCurrentGeneration(generation)){
      try{
        updateSized(manager,strip,size->{
          RemoteViews card=new RemoteViews(context.getPackageName(),look.pick(
              R.layout.widget_prayer_strip_light,R.layout.widget_prayer_strip,
              R.layout.widget_prayer_strip_auto));
          int[] cells={R.id.widget_strip_cell_0,R.id.widget_strip_cell_1,
            R.id.widget_strip_cell_2,R.id.widget_strip_cell_3,
            R.id.widget_strip_cell_4,R.id.widget_strip_cell_5};
          int[] labels={R.id.widget_strip_label_0,R.id.widget_strip_label_1,
            R.id.widget_strip_label_2,R.id.widget_strip_label_3,
            R.id.widget_strip_label_4,R.id.widget_strip_label_5};
          int[] clocks={R.id.widget_strip_time_0,R.id.widget_strip_time_1,
            R.id.widget_strip_time_2,R.id.widget_strip_time_3,
            R.id.widget_strip_time_4,R.id.widget_strip_time_5};
          int ordinaryLight=Color.parseColor("#1B415B"),ordinaryDark=Color.parseColor("#F2F7FB");
          int selectedLight=Color.parseColor("#152821"),selectedDark=Color.parseColor("#E5C88C");
          int selectedCell=look.pick(R.drawable.widget_strip_selected_light,
              R.drawable.widget_strip_selected_dark,R.drawable.widget_strip_selected_auto);
          for(int i=0;i<6;i++){
            JSONObject value=i<times.length()?times.getJSONObject(i):null;
            String label=value==null?"—":value.optString("label","—");
            String hour=value==null?"--:--":value.optString("time","--:--");
            // The next-day İmsak should not be highlighted in today's list;
            // visually emphasize the currently running Yatsı interval instead.
            boolean selected=ready && (nextInCurrentDay?label.equals(next):i==5);
            card.setTextViewText(labels[i],label);
            card.setTextViewText(clocks[i],hour);
            ink(card,look,labels[i],selected?selectedLight:ordinaryLight,
                selected?selectedDark:ordinaryDark); // names white (owner, 29.11.2026)
            ink(card,look,clocks[i],selected?selectedLight:ordinaryLight,
                selected?selectedDark:ordinaryDark);
            card.setInt(cells[i],"setBackgroundResource",
                selected?selectedCell:R.drawable.widget_row_clear);
          }
          // The six names: one size, fitted to this card.
          float labelSize=WidgetTypeScale.strip(context,size,stripNames(times));
          for(int label:labels)card.setTextViewTextSize(label,TypedValue.COMPLEX_UNIT_PX,labelSize);
          // Name over clock, evenly spaced in each cell (owner, 04.12.2026).
          String[] names=stripNames(times),hours=stripClocks(times);
          float clockSize=WidgetTypeScale.stripClock(context,size,hours);
          WidgetTypeScale.Box cell=WidgetTypeScale.stripCell(size);
          float[] cellPads={WidgetTypeScale.STRIP_CELL_PAD_X,WidgetTypeScale.STRIP_CELL_PAD_Y,
              WidgetTypeScale.STRIP_CELL_PAD_X,WidgetTypeScale.STRIP_CELL_PAD_Y};
          for(int i=0;i<6;i++)
            WidgetEvenStack.apply(context,card,cells[i],cellPads,cell.height,
                WidgetEvenStack.Line.text(labels[i],labelSize,false,names),
                WidgetEvenStack.Line.text(clocks[i],clockSize,true,hours));
          card.setTextViewText(R.id.widget_strip_city,ready?city:"");
          dateHeader(card,context,size,dates,R.id.widget_strip_dates,R.id.widget_strip_hijri,
              R.id.widget_strip_civil,WidgetTypeScale.STRIP_PAD,42f,WidgetTypeScale.STRIP_HEADER);
          String caption=ready?next+" vaktine kalan":"Takvim bekleniyor";
          kerahetFooter(card,look,kerahat,R.id.widget_strip_remaining_row,true,
              R.id.widget_strip_next,caption);
          // Keep the footer visible even before the validated calendar arrives:
          // show "Takvim bekleniyor" and a neutral dash rather than an empty area.
          setCountdown(card,R.id.widget_strip_countdown,nextAt,now);
          countdownStack(context,card,R.id.widget_strip_remaining_row,CHIP_PADS,
              WidgetTypeScale.stripFooter(size),15f,44f,R.id.widget_strip_next,
              kerahat?KERAHET_CAPTION:caption,R.id.widget_strip_countdown,nextAt,now);
          card.setOnClickPendingIntent(R.id.widget_strip_root,launchAction(context,41022));
          return card;
        });
        count+=strip.length;
      }catch(Exception failure){
        failures[4]=failure;
        Log.e(TAG,"Widget family 4 not painted",failure);
      }
    }


    // Arc bitmap generation is bounded, cached, and off the UI thread.
    // Only create bitmaps for actual installed ring widgets; no per-second JS.
    // Every ring sits in an exact-square frame per launcher-reported size
    // (Android 12+): ColorOS cells are taller than wide, and a frame-relative
    // text box then spilled over the ring stroke.
    int[] miniRing=widgetIds[5];
    int[] premiumRing=widgetIds[6];
    if(miniRing.length>0&&dirty[5]&&isCurrentGeneration(generation)){
      try{
        updateSized(manager,miniRing,size->{
          RemoteViews card=new RemoteViews(context.getPackageName(),look.pick(
              R.layout.widget_ring_mini_light,R.layout.widget_ring_mini,
              R.layout.widget_ring_mini_auto));
          squareRingFrame(card,R.id.widget_ring_mini_frame,size,MINI_CHROME_X,MINI_CHROME_Y);
          card.setImageViewBitmap(R.id.widget_ring_mini_art,prepared[0]);
          card.setTextViewText(R.id.widget_ring_mini_next,ready?next:"Takvim");
          card.setTextViewText(R.id.widget_ring_mini_time,ready?time:"--:--");
          setCountdown(card,R.id.widget_ring_mini_countdown,nextAt,now);
          countdownStack(context,card,R.id.widget_ring_mini_chip,CHIP_PADS,
              WidgetTypeScale.miniChip(size),10f,34f,R.id.widget_ring_mini_kalan,"KALAN",
              R.id.widget_ring_mini_countdown,nextAt,now);
          card.setOnClickPendingIntent(R.id.widget_ring_mini_root,launchAction(context,41023));
          return card;
        });
        count+=miniRing.length;
      }catch(Exception failure){
        failures[5]=failure;
        Log.e(TAG,"Widget family 5 not painted",failure);
      }
    }
    if(premiumRing.length>0&&dirty[6]&&isCurrentGeneration(generation)){
      try{
        // Clearly wider than tall: the six prayers stand as a list left of
        // the dial (owner: "list at the bottom or on the left").
        updateSized(manager,premiumRing,size->dialCard(context,look,props,size,
            size!=null&&size.getWidth()>=size.getHeight()*WidgetTypeScale.PREMIUM_WIDE_RATIO,
            prepared[1],41024));
        count+=premiumRing.length;
      }catch(Exception failure){
        failures[6]=failure;
        Log.e(TAG,"Widget family 6 not painted",failure);
      }
    }
    // The home dial with the six prayers listed on its left (owner, 02.12.2026).
    int[] dialList=widgetIds[12];
    if(dialList.length>0&&dirty[12]&&isCurrentGeneration(generation)){
      try{
        updateSized(manager,dialList,size->dialCard(context,look,props,size,true,prepared[1],41031));
        count+=dialList.length;
      }catch(Exception failure){
        failures[12]=failure;
        Log.e(TAG,"Widget family 12 not painted",failure);
      }
    }


    // Dedicated narrow 1×2 widget: larger type and no compression of the
    // countdown into the 1×1 minimum launcher footprint.
    int[] slim=widgetIds[7];
    if(slim.length>0&&dirty[7]&&isCurrentGeneration(generation)){
      try{
        updateSized(manager,slim,size->{
        RemoteViews card=new RemoteViews(context.getPackageName(),look.pick(
            R.layout.widget_slim_prayer_light,R.layout.widget_slim_prayer,
            R.layout.widget_slim_prayer_auto));
        card.setTextViewText(R.id.widget_slim_name,ready?next:"Takvim");
        card.setTextViewText(R.id.widget_slim_time,ready?time:"--:--");
        setCountdown(card,R.id.widget_slim_countdown,nextAt,now);
        // One line in its chip: as much room above it as below.
        String sample=countdownSample(nextAt,now);
        WidgetTypeScale.Box chip=WidgetTypeScale.slimChip(size);
        WidgetEvenStack.apply(context,card,R.id.widget_slim_chip,
            new float[]{WidgetTypeScale.SLIM_CHIP_PAD_X,0f,WidgetTypeScale.SLIM_CHIP_PAD_X,0f},chip.height,
            WidgetEvenStack.Line.text(R.id.widget_slim_countdown,
                WidgetTypeScale.fit(context,chip.width,chip.height,9f,23f,true,sample),
                true,sample));
        card.setOnClickPendingIntent(R.id.widget_slim_root,launchAction(context,41025));
        return card;
        });
        count+=slim.length;
      }catch(Exception failure){
        failures[7]=failure;
        Log.e(TAG,"Widget family 7 not painted",failure);
      }
    }

    // Fixed 2×2 square ring: the countdown is its central focal point.
    // Reuses the small ring bitmap (no extra JS timer or duplicate allocation).
    int[] squareRing=widgetIds[8];
    if(squareRing.length>0&&dirty[8]&&isCurrentGeneration(generation)){
      try{
        updateSized(manager,squareRing,size->{
          RemoteViews card=new RemoteViews(context.getPackageName(),look.pick(
              R.layout.widget_ring_square_light,R.layout.widget_ring_square,
              R.layout.widget_ring_square_auto));
          squareRingFrame(card,R.id.widget_ring_square_frame,size,
              SQUARE_CHROME_X,SQUARE_CHROME_Y);
          card.setImageViewBitmap(R.id.widget_ring_square_art,prepared[0]);
          card.setTextViewText(R.id.widget_ring_square_next,ready?next:"Takvim");
          card.setTextViewText(R.id.widget_ring_square_time,ready?"Saat "+time:"--:--");
          setCountdown(card,R.id.widget_ring_square_countdown,nextAt,now);
          card.setOnClickPendingIntent(R.id.widget_ring_square_root,launchAction(context,41026));
          return card;
        });
        count+=squareRing.length;
      }catch(Exception failure){
        failures[8]=failure;
        Log.e(TAG,"Widget family 8 not painted",failure);
      }
    }

    // Six-prayer row (4×1 → 6×1) and column (1×4 → 1×6): one layout per
    // theme and three size buckets. Text sizes are fitted to the real
    // launcher size (WidgetTypeScale), so Android 12+ gets one card per size
    // the launcher reported for THIS widget; without reported sizes the
    // bucket map (12+) or the options size (older) is used.
    int[] row=widgetIds[9];
    if(row.length>0&&dirty[9]&&isCurrentGeneration(generation)){
      try{
        Strip data=new Strip(props,times,ready,next,nextInCurrentDay,nextAt,now,tints);
        for(int id:row){
          List<SizeF> reported=Build.VERSION.SDK_INT>=Build.VERSION_CODES.S
              ?reportedSizes(manager,id):new ArrayList<>();
          if(!reported.isEmpty()){
            Map<SizeF,RemoteViews> views=new HashMap<>();
            for(SizeF size:reported)views.put(size,rowCard(context,look,data,size));
            manager.updateAppWidget(id,new RemoteViews(views));
          }else if(Build.VERSION.SDK_INT>=Build.VERSION_CODES.S){
            Map<SizeF,RemoteViews> views=new HashMap<>();
            for(int bucket=0;bucket<3;bucket++)
              views.put(new SizeF(ROW_WIDTHS[bucket],40f),rowCard(context,look,data,
                  new SizeF(ROW_WIDTHS[bucket],WidgetTypeScale.NOMINAL_ROW_HEIGHT)));
            manager.updateAppWidget(id,new RemoteViews(views));
          }else{
            Bundle options=manager.getAppWidgetOptions(id);
            int width=options==null?0:options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,0);
            int height=options==null?0:options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,0);
            int bucket=bucketFor(width,ROW_WIDTHS);
            manager.updateAppWidget(id,rowCard(context,look,data,new SizeF(
                width>0?width:ROW_WIDTHS[bucket],
                height>0?height:WidgetTypeScale.NOMINAL_ROW_HEIGHT)));
          }
        }
        count+=row.length;
      }catch(Exception failure){
        failures[9]=failure;
        Log.e(TAG,"Widget family 9 not painted",failure);
      }
    }
    int[] column=widgetIds[10];
    if(column.length>0&&dirty[10]&&isCurrentGeneration(generation)){
      try{
        Strip data=new Strip(props,times,ready,next,nextInCurrentDay,nextAt,now,tints);
        for(int id:column){
          List<SizeF> reported=Build.VERSION.SDK_INT>=Build.VERSION_CODES.S
              ?reportedSizes(manager,id):new ArrayList<>();
          if(!reported.isEmpty()){
            Map<SizeF,RemoteViews> views=new HashMap<>();
            for(SizeF size:reported)views.put(size,columnCard(context,look,data,
                bucketFor((int)size.getHeight(),COLUMN_HEIGHTS),size));
            manager.updateAppWidget(id,new RemoteViews(views));
          }else if(Build.VERSION.SDK_INT>=Build.VERSION_CODES.S){
            Map<SizeF,RemoteViews> views=new HashMap<>();
            for(int bucket=0;bucket<3;bucket++)
              views.put(new SizeF(40f,COLUMN_HEIGHTS[bucket]),columnCard(context,look,data,bucket,
                  new SizeF(WidgetTypeScale.NOMINAL_COLUMN_WIDTH,COLUMN_HEIGHTS[bucket])));
            manager.updateAppWidget(id,new RemoteViews(views));
          }else{
            Bundle options=manager.getAppWidgetOptions(id);
            int width=options==null?0:options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,0);
            int height=options==null?0:options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT,0);
            int bucket=bucketFor(height,COLUMN_HEIGHTS);
            manager.updateAppWidget(id,columnCard(context,look,data,bucket,new SizeF(
                width>0?width:WidgetTypeScale.NOMINAL_COLUMN_WIDTH,
                height>0?height:COLUMN_HEIGHTS[bucket])));
          }
        }
        count+=column.length;
      }catch(Exception failure){
        failures[10]=failure;
        Log.e(TAG,"Widget family 10 not painted",failure);
      }
    }

    // 2×1 (owner's sketch, 29.11.2026): the mark over the next prayer, the
    // district over "Kalan" and its countdown, both dates across the bottom.
    int[] wide=widgetIds[11];
    if(wide.length>0&&dirty[11]&&isCurrentGeneration(generation)){
      try{
        updateSized(manager,wide,size->{
          RemoteViews card=new RemoteViews(context.getPackageName(),look.pick(
              R.layout.widget_next_wide_light,R.layout.widget_next_wide,
              R.layout.widget_next_wide_auto));
          String name=ready?next:"Takvim",clock=ready?time:"--:--";
          String place=ready?city:"Takvim bekleniyor";
          String sample=countdownSample(nextAt,now);
          WidgetTypeScale.WideType type=WidgetTypeScale.wide(context,size,name,clock,place,
              dates[0],dates[1],sample);
          card.setTextViewText(R.id.widget_wide_name,name);
          card.setTextViewText(R.id.widget_wide_time,clock);
          for(int text:WIDE_PRAYER_TEXTS)
            card.setTextViewTextSize(text,TypedValue.COMPLEX_UNIT_PX,type.prayer);
          card.setTextViewText(R.id.widget_wide_city,place);
          card.setTextViewTextSize(R.id.widget_wide_city,TypedValue.COMPLEX_UNIT_PX,type.city);
          card.setTextViewTextSize(R.id.widget_wide_kalan,TypedValue.COMPLEX_UNIT_PX,type.kalan);
          // Both boxes: two lines, evenly spaced (owner, 04.12.2026).
          float y=WidgetTypeScale.WIDE_BOX_PAD_Y;
          WidgetEvenStack.apply(context,card,R.id.widget_wide_prayer,
              new float[]{WidgetTypeScale.WIDE_PRAYER_PAD,y,WidgetTypeScale.WIDE_PRAYER_PAD,y},type.box,
              WidgetEvenStack.Line.text(R.id.widget_wide_name,type.prayer,true,name,clock),
              WidgetEvenStack.Line.text(R.id.widget_wide_time,type.prayer,true,name,clock));
          WidgetEvenStack.apply(context,card,R.id.widget_wide_remaining,
              new float[]{WidgetTypeScale.WIDE_KALAN_PAD,y,WidgetTypeScale.WIDE_KALAN_PAD,y},type.box,
              WidgetEvenStack.Line.text(R.id.widget_wide_kalan,type.kalan,true,"Kalan"),
              WidgetEvenStack.Line.text(R.id.widget_wide_countdown,type.countdown,true,sample));
          boolean dated=!(dates[0].isEmpty()&&dates[1].isEmpty());
          card.setViewVisibility(R.id.widget_wide_dates,dated?View.VISIBLE:View.GONE);
          card.setTextViewText(R.id.widget_wide_hijri,dates[0]);
          card.setTextViewText(R.id.widget_wide_civil,dates[1]);
          for(int line:WIDE_DATE_LINES)
            card.setTextViewTextSize(line,TypedValue.COMPLEX_UNIT_PX,type.date);
          // Kerahet: only the "Kalan" outline turns orange, as on the 1×1.
          card.setInt(R.id.widget_wide_remaining,"setBackgroundResource",kerahat
              ?look.pick(R.drawable.widget_box_kerahet_light,R.drawable.widget_box_kerahet_dark,
                  R.drawable.widget_box_kerahet_auto)
              :look.pick(R.drawable.widget_box_light,R.drawable.widget_box_dark,
                  R.drawable.widget_box_auto));
          setCountdown(card,R.id.widget_wide_countdown,nextAt,now);
          card.setOnClickPendingIntent(R.id.widget_wide_root,launchAction(context,41030));
          return card;
        });
        count+=wide.length;
      }catch(Exception failure){
        failures[11]=failure;
        Log.e(TAG,"Widget family 11 not painted",failure);
      }
    }

    // Notlar-2 §12 (owner, 08.12.2026): three more 1×1s, each plainly unlike
    // the Tekli Vakit. Every one is fitted to its launcher cell.
    boolean sized=Build.VERSION.SDK_INT>=Build.VERSION_CODES.S;
    float density=context.getResources().getDisplayMetrics().density;
    int prayer=ready?prayerIndex(times,next):-1;
    String tileName=ready?next:"Takvim";
    // Kalan Süre: no mark; the next prayer's icon and name over a large
    // live countdown. Kerahet: only the box outline turns orange, as on the
    // Tekli Vakit; no kerahet text.
    int[] countdownTile=widgetIds[13];
    if(countdownTile.length>0&&dirty[13]&&isCurrentGeneration(generation)){
      try{
        updateSized(manager,countdownTile,size->{
          RemoteViews card=new RemoteViews(context.getPackageName(),look.pick(
              R.layout.widget_tile_countdown_light,R.layout.widget_tile_countdown,
              R.layout.widget_tile_countdown_auto));
          card.setTextViewText(R.id.widget_tile_countdown_name,tileName);
          prayerIcon(card,look,tints,R.id.widget_tile_countdown_icon,prayer,tileName);
          // The icon as tall as the name, the two one centred row (WidgetEvenStack).
          WidgetTypeScale.Box head=WidgetTypeScale.tileHead(size);
          float namePx=WidgetTypeScale.tileName(context,head,prayer>=0,tileName);
          float iconPx=prayer<0?0f:sized?namePx:TILE_ICON_DP*density;
          float fit=WidgetEvenStack.apply(context,card,R.id.widget_tile_countdown_head,0f,head.height,
              WidgetEvenStack.Line.row(R.id.widget_tile_countdown_name,namePx,true,iconPx,sized,tileName));
          if(prayer>=0&&Build.VERSION.SDK_INT>=Build.VERSION_CODES.S){
            card.setViewLayoutWidth(R.id.widget_tile_countdown_icon,namePx*fit,TypedValue.COMPLEX_UNIT_PX);
            card.setViewLayoutHeight(R.id.widget_tile_countdown_icon,namePx*fit,TypedValue.COMPLEX_UNIT_PX);
          }
          setCountdown(card,R.id.widget_tile_countdown_timer,nextAt,now);
          String sample=countdownSample(nextAt,now);
          WidgetTypeScale.Box box=WidgetTypeScale.tileBox(size);
          WidgetEvenStack.apply(context,card,R.id.widget_tile_countdown_box,
              new float[]{WidgetTypeScale.TILE_BOX_PAD_X,WidgetTypeScale.TILE_BOX_PAD_Y,
                  WidgetTypeScale.TILE_BOX_PAD_X,WidgetTypeScale.TILE_BOX_PAD_Y},box.height,
              WidgetEvenStack.Line.text(R.id.widget_tile_countdown_timer,
                  WidgetTypeScale.fit(context,box.width,box.height,10f,WidgetTypeScale.TILE_COUNTDOWN_MAX,
                      true,sample),true,sample));
          card.setInt(R.id.widget_tile_countdown_box,"setBackgroundResource",kerahat
              ?look.pick(R.drawable.widget_box_kerahet_light,R.drawable.widget_box_kerahet_dark,
                  R.drawable.widget_box_kerahet_auto)
              :look.pick(R.drawable.widget_box_light,R.drawable.widget_box_dark,
                  R.drawable.widget_box_auto));
          card.setOnClickPendingIntent(R.id.widget_tile_countdown_root,launchAction(context,41032));
          return card;
        });
        count+=countdownTile.length;
      }catch(Exception failure){
        failures[13]=failure;
        Log.e(TAG,"Widget family 13 not painted",failure);
      }
    }
    // Vakit Saati: calm, no countdown; the icon, the name and the clock as
    // one even stack. Its key holds only the prayer, so it repaints at the
    // prayer boundaries alone.
    int[] timeTile=widgetIds[14];
    if(timeTile.length>0&&dirty[14]&&isCurrentGeneration(generation)){
      try{
        String tileClock=ready?time:"--:--";
        updateSized(manager,timeTile,size->{
          RemoteViews card=new RemoteViews(context.getPackageName(),look.pick(
              R.layout.widget_tile_time_light,R.layout.widget_tile_time,
              R.layout.widget_tile_time_auto));
          card.setTextViewText(R.id.widget_tile_time_name,tileName);
          card.setTextViewText(R.id.widget_tile_time_clock,tileClock);
          prayerIcon(card,look,tints,R.id.widget_tile_time_icon,prayer,tileName);
          // Without an icon its spacer goes too: the gaps stay equal.
          card.setViewVisibility(R.id.widget_tile_time_gap_icon,prayer>=0?View.VISIBLE:View.GONE);
          WidgetTypeScale.TimeTile type=WidgetTypeScale.tileTime(context,size,tileName,tileClock);
          float iconPx=sized?type.icon:TILE_TIME_ICON_DP*density;
          List<WidgetEvenStack.Line> lines=new ArrayList<>();
          if(prayer>=0)lines.add(WidgetEvenStack.Line.icon(R.id.widget_tile_time_icon,iconPx,sized));
          lines.add(WidgetEvenStack.Line.text(R.id.widget_tile_time_name,type.name,true,tileName));
          lines.add(WidgetEvenStack.Line.text(R.id.widget_tile_time_clock,type.clock,true,tileClock));
          float fit=WidgetEvenStack.apply(context,card,R.id.widget_tile_time_root,WidgetTypeScale.TILE_PAD,
              type.height,lines.toArray(new WidgetEvenStack.Line[0]));
          if(prayer>=0&&Build.VERSION.SDK_INT>=Build.VERSION_CODES.S)
            card.setViewLayoutHeight(R.id.widget_tile_time_icon,iconPx*fit,TypedValue.COMPLEX_UNIT_PX);
          card.setOnClickPendingIntent(R.id.widget_tile_time_root,launchAction(context,41033));
          return card;
        });
        count+=timeTile.length;
      }catch(Exception failure){
        failures[14]=failure;
        Log.e(TAG,"Widget family 14 not painted",failure);
      }
    }
    // Mini Çember: the 2×2 rings' small bitmap in an exact square, turned
    // with the ring tick, and only the next prayer and its clock inside.
    int[] ringTile=widgetIds[15];
    if(ringTile.length>0&&dirty[15]&&isCurrentGeneration(generation)){
      try{
        updateSized(manager,ringTile,size->{
          RemoteViews card=new RemoteViews(context.getPackageName(),look.pick(
              R.layout.widget_ring_tile_light,R.layout.widget_ring_tile,
              R.layout.widget_ring_tile_auto));
          squareRingFrame(card,R.id.widget_ring_tile_frame,size,TILE_CHROME_X,TILE_CHROME_Y);
          card.setImageViewBitmap(R.id.widget_ring_tile_art,prepared[0]);
          card.setTextViewText(R.id.widget_ring_tile_next,tileName);
          card.setTextViewText(R.id.widget_ring_tile_time,ready?time:"--:--");
          card.setOnClickPendingIntent(R.id.widget_ring_tile_root,launchAction(context,41034));
          return card;
        });
        count+=ringTile.length;
      }catch(Exception failure){
        failures[15]=failure;
        Log.e(TAG,"Widget family 15 not painted",failure);
      }
    }
    return count;
  }

  /** The 1×1 icons' sizes (dp) where a launcher cannot resize them (before Android 12). */
  private static final float TILE_ICON_DP=12f,TILE_TIME_ICON_DP=16f;
  private static final int[] PRAYER_ICONS={R.drawable.widget_ic_imsak,R.drawable.widget_ic_gunes,
    R.drawable.widget_ic_ogle,R.drawable.widget_ic_ikindi,R.drawable.widget_ic_aksam,
    R.drawable.widget_ic_yatsi};
  /** Index of a prayer among the six published names (the usual six before data), or -1. */
  private static int prayerIndex(JSONArray times,String name){
    String[] names=stripNames(times);
    for(int i=0;i<6;i++)if(names[i].equals(name))return i;
    return -1;
  }
  /** The prayer's icon in its own colour (Vakit Renkleri), as in the listed
   * boxes; hidden while no calendar is ready. */
  private static void prayerIcon(RemoteViews card,Look look,WidgetPalette tints,int viewId,
      int prayer,String name){
    card.setViewVisibility(viewId,prayer<0?View.GONE:View.VISIBLE);
    if(prayer<0)return;
    card.setImageViewResource(viewId,PRAYER_ICONS[prayer]);
    card.setContentDescription(viewId,name);
    tint(card,look,viewId,tints.accentLight[prayer],tints.accentDark[prayer]);
  }

  // Fixed chrome around each ring stage, in dp (padding, logo/header,
  // margins, footer chip): the ring gets the largest square that remains.
  // verify-widget-designs.mjs recomputes them from the dark layouts.
  private static final float MINI_CHROME_X=12f,MINI_CHROME_Y=88f;
  private static final float SQUARE_CHROME_X=10f,SQUARE_CHROME_Y=39f;
  private static final float PREMIUM_CHROME_X=20f,PREMIUM_CHROME_Y=118f;
  private static final float TILE_CHROME_X=8f,TILE_CHROME_Y=8f;
  /** Launcher sizes may round; keep the ring stroke off the stage edge. */
  private static final float RING_SAFETY_DP=3f;

  private static final int[] DIAL_LABELS={R.id.widget_ring_premium_label_0,R.id.widget_ring_premium_label_1,
    R.id.widget_ring_premium_label_2,R.id.widget_ring_premium_label_3,
    R.id.widget_ring_premium_label_4,R.id.widget_ring_premium_label_5};
  private static final int[] DIAL_CLOCKS={R.id.widget_ring_premium_clock_0,R.id.widget_ring_premium_clock_1,
    R.id.widget_ring_premium_clock_2,R.id.widget_ring_premium_clock_3,
    R.id.widget_ring_premium_clock_4,R.id.widget_ring_premium_clock_5};
  private static final int[] DIAL_CELLS={R.id.widget_ring_premium_cell_0,R.id.widget_ring_premium_cell_1,
    R.id.widget_ring_premium_cell_2,R.id.widget_ring_premium_cell_3,
    R.id.widget_ring_premium_cell_4,R.id.widget_ring_premium_cell_5};
  private static final int[] DIAL_ICONS={R.id.widget_ring_premium_icon_0,R.id.widget_ring_premium_icon_1,
    R.id.widget_ring_premium_icon_2,R.id.widget_ring_premium_icon_3,
    R.id.widget_ring_premium_icon_4,R.id.widget_ring_premium_icon_5};
  /** Before a launcher reports a size: the listed dial's 4×3 target. */
  private static final SizeF DIAL_LIST_NOMINAL=new SizeF(330f,250f);

  /** The dial's art follows the card's theme (the home dial's navy or ivory medallion). */
  static boolean darkDial(Context context){return !look(context).light;}

  /**
   * The home dial as a card: the 4×4 (six prayers below) or, {@code listed},
   * the six prayers as column boxes left of the dial (the "Vakit Çemberi
   * Listeli" widget and the widened 4×4). The centre is the home dial's:
   * minaret, gold dates, ornament, blue "… Kalan", countdown, orange
   * "Kerahet Vakti" while it lasts, ornament and the district.
   */
  private static RemoteViews dialCard(Context context,Look look,JSONObject props,SizeF size,
      boolean listed,Bitmap art,int requestCode)throws JSONException{
    WidgetPalette tints=palette(context);
    boolean ready=props.optBoolean("ready",false);
    String city=props.optString("city","Konum seçilmedi");
    String next=props.optString("nextName","");
    long nextAt=ready?props.optLong("nextAt",0):0;
    boolean nextInCurrentDay=ready&&props.optString("dateISO","").equals(isoDate(nextAt,placeZone(props)));
    boolean kerahat=ready&&props.optBoolean("kerahat",false);
    JSONArray times=ready?props.getJSONArray("times"):new JSONArray();
    long now=System.currentTimeMillis();
    RemoteViews card=new RemoteViews(context.getPackageName(),listed
        ?look.pick(R.layout.widget_ring_premium_wide_light,R.layout.widget_ring_premium_wide,
            R.layout.widget_ring_premium_wide_auto)
        :look.pick(R.layout.widget_ring_premium_light,R.layout.widget_ring_premium,
            R.layout.widget_ring_premium_auto));
    SizeF listSize=size==null?DIAL_LIST_NOMINAL:size;
    float side=listed?squareSide(card,R.id.widget_ring_premium_frame,
            WidgetTypeScale.premiumWideSide(listSize)-RING_SAFETY_DP)
        :squareRingFrame(card,R.id.widget_ring_premium_frame,size,
            PREMIUM_CHROME_X,PREMIUM_CHROME_Y);
    if(art!=null)card.setImageViewBitmap(R.id.widget_ring_premium_art,art);
    String title=ready?remainingTitle(next):"Takvim";
    String place=ready?city:"Takvim bekleniyor";
    // Owner (04.12.2026): the home dial's centre. The dates run along an arc
    // in the art; under the fixed title and countdown an ornament, the
    // one-line "Kerahet vakti", or a label over its own countdown (core
    // PrayerWidgetSnapshot.kerahetLine).
    JSONObject line=ready?props.optJSONObject("kerahetLine"):null;
    String lineLabel=line==null?"":line.optString("label","");
    long until=line==null||line.isNull("until")?0:line.optLong("until",0);
    int lines=lineLabel.isEmpty()?0:until>now?2:1;
    WidgetTypeScale.DialType type=WidgetTypeScale.dial(context,side,lines,title,lineLabel,place);
    card.setTextViewText(R.id.widget_ring_premium_next,title);
    card.setTextViewTextSize(R.id.widget_ring_premium_next,TypedValue.COMPLEX_UNIT_PX,type.title);
    card.setViewVisibility(R.id.widget_ring_premium_rest_ornament,lines==0?View.VISIBLE:View.GONE);
    card.setViewVisibility(R.id.widget_ring_premium_rest_line,lines==1?View.VISIBLE:View.GONE);
    card.setViewVisibility(R.id.widget_ring_premium_rest_count,lines==2?View.VISIBLE:View.GONE);
    // Orange while a window lasts, amber for "Kerahete kalan", as on the app.
    boolean soon=lines==2&&!kerahat;
    int lineLight=soon?Color.parseColor("#8A5A12"):Color.parseColor("#A64B0B");
    int lineDark=soon?Color.parseColor("#E9C27A"):Color.parseColor("#F2A54A");
    if(lines==1){
      card.setTextViewText(R.id.widget_ring_premium_kerahet,lineLabel);
      card.setTextViewTextSize(R.id.widget_ring_premium_kerahet,TypedValue.COMPLEX_UNIT_PX,type.line);
      ink(card,look,R.id.widget_ring_premium_kerahet,lineLight,lineDark);
    }else if(lines==2){
      card.setTextViewText(R.id.widget_ring_premium_kerahet_label,lineLabel);
      card.setTextViewTextSize(R.id.widget_ring_premium_kerahet_label,TypedValue.COMPLEX_UNIT_PX,type.label);
      card.setTextViewTextSize(R.id.widget_ring_premium_kerahet_clock,TypedValue.COMPLEX_UNIT_PX,type.clock);
      ink(card,look,R.id.widget_ring_premium_kerahet_label,lineLight,lineDark);
      ink(card,look,R.id.widget_ring_premium_kerahet_clock,lineLight,lineDark);
      setCountdown(card,R.id.widget_ring_premium_kerahet_clock,until,now);
    }
    // The crown: the brand mark while a kerahet window lasts, the minaret
    // otherwise; the mark a little shorter, so it clears the dates' arc.
    float density=context.getResources().getDisplayMetrics().density;
    int pad=kerahat?Math.round(WidgetTypeScale.DIAL_CROWN*(1f-WidgetTypeScale.DIAL_LOGO_SHARE)/2f*side/360f*density):0;
    card.setImageViewResource(R.id.widget_ring_premium_minaret,kerahat
        ?look.pick(R.drawable.widget_brand_mark_light,R.drawable.widget_brand_mark_dark,R.drawable.widget_brand_mark_auto)
        :look.pick(R.drawable.widget_minaret_light,R.drawable.widget_minaret_dark,R.drawable.widget_minaret_auto));
    card.setViewPadding(R.id.widget_ring_premium_minaret,0,pad,0,pad);
    card.setContentDescription(R.id.widget_ring_premium_minaret,kerahat?"Camideyiz.biz":"Osmanlı minaresi");
    card.setTextViewText(R.id.widget_ring_premium_city,place);
    card.setTextViewTextSize(R.id.widget_ring_premium_city,TypedValue.COMPLEX_UNIT_PX,type.city);
    // Owner (06.12.2026): the district alone, no location icon, as on the
    // home dial.
    // Six prayers in the dial's colours: each cell outlined in its own
    // colour, the current prayer filled with it (prayerBadgeInk text).
    int mainLight=Color.parseColor("#152C3D"),mainDark=Color.parseColor("#F2F7FB");
    int current=ready?currentIndex(times,nextInCurrentDay,next):-1;
    String[] names=stripNames(times),clocks=stripClocks(times);
    if(listed){
      float[] list=WidgetTypeScale.dialList(context,listSize,names,clocks);
      for(int i=0;i<6;i++){
        card.setTextViewTextSize(DIAL_LABELS[i],TypedValue.COMPLEX_UNIT_PX,list[0]);
        card.setTextViewTextSize(DIAL_CLOCKS[i],TypedValue.COMPLEX_UNIT_PX,list[1]);
        float fit=listedCell(context,card,DIAL_CELLS[i],DIAL_ICONS[i],DIAL_LABELS[i],DIAL_CLOCKS[i],
            list[0],list[1],list[2],names,clocks);
        if(Build.VERSION.SDK_INT>=Build.VERSION_CODES.S){
          // Icons as tall as the names.
          card.setViewLayoutWidth(DIAL_ICONS[i],list[0]*fit,TypedValue.COMPLEX_UNIT_PX);
          card.setViewLayoutHeight(DIAL_ICONS[i],list[0]*fit,TypedValue.COMPLEX_UNIT_PX);
        }
        boolean on=i==current;
        int onInk=tints.inks[i];
        tint(card,look,DIAL_ICONS[i],on?onInk:tints.accentLight[i],
            on?onInk:tints.accentDark[i]);
      }
    }else{
      // The six names below the dial: one size, fitted to this card.
      float labelSize=WidgetTypeScale.premium(context,size,names);
      for(int label:DIAL_LABELS)card.setTextViewTextSize(label,TypedValue.COMPLEX_UNIT_PX,labelSize);
      // Name over clock, evenly spaced in each cell (owner, 04.12.2026).
      float clockSize=WidgetTypeScale.premiumClock(context,size,clocks);
      WidgetTypeScale.Box cell=WidgetTypeScale.premiumCell(size);
      float[] cellPads={WidgetTypeScale.PREMIUM_CELL_PAD_X,WidgetTypeScale.PREMIUM_CELL_PAD_Y,
          WidgetTypeScale.PREMIUM_CELL_PAD_X,WidgetTypeScale.PREMIUM_CELL_PAD_Y};
      for(int i=0;i<6;i++)
        WidgetEvenStack.apply(context,card,DIAL_CELLS[i],cellPads,cell.height,
            WidgetEvenStack.Line.text(DIAL_LABELS[i],labelSize,false,names),
            WidgetEvenStack.Line.text(DIAL_CLOCKS[i],clockSize,true,clocks));
    }
    for(int i=0;i<6;i++){
      boolean on=i==current;
      int fill=tints.inks[i];
      card.setTextViewText(DIAL_LABELS[i],names[i]);
      card.setTextViewText(DIAL_CLOCKS[i],clocks[i]);
      ink(card,look,DIAL_LABELS[i],on?fill:mainLight,on?fill:mainDark);
      ink(card,look,DIAL_CLOCKS[i],on?fill:mainLight,on?fill:mainDark);
      cellBackground(card,look,tints,DIAL_CELLS[i],i,on);
    }
    setCountdown(card,R.id.widget_ring_premium_countdown,nextAt,now);
    card.setOnClickPendingIntent(R.id.widget_ring_premium_root,launchAction(context,requestCode));
    return card;
  }

  /**
   * A listed prayer box (the column's and the listed dial's): the icon and
   * name as one row over the clock, evenly spaced (owner, 04.12.2026).
   * @return the scale the texts took; the icon follows it
   */
  private static float listedCell(Context context,RemoteViews card,int cell,int icon,int label,
      int clock,float labelPx,float clockPx,float heightDp,String[] names,String[] clocks){
    boolean sized=Build.VERSION.SDK_INT>=Build.VERSION_CODES.S;
    float iconPx=sized?labelPx:12f*context.getResources().getDisplayMetrics().density;
    float x=WidgetTypeScale.COL_CELL_PAD;
    return WidgetEvenStack.apply(context,card,cell,new float[]{x,0f,x,0f},heightDp,
        WidgetEvenStack.Line.row(label,labelPx,true,iconPx,sized,names),
        WidgetEvenStack.Line.text(clock,clockPx,true,clocks));
  }

  private interface SizedCard{RemoteViews build(SizeF size)throws JSONException;}

  /** Android 12+: one RemoteViews per launcher-reported size of THIS widget
   * (exact-square ring frames, text fitted to the size). Older launchers get
   * one card for the smallest size in their options; a launcher that reports
   * no size gets the card built for null (weighted layout, nominal text). */
  private static void updateSized(AppWidgetManager manager,int[] ids,SizedCard card)
      throws JSONException{
    if(Build.VERSION.SDK_INT<Build.VERSION_CODES.S){
      for(int id:ids)manager.updateAppWidget(id,card.build(smallestReported(manager,id)));
      return;
    }
    for(int id:ids){
      List<SizeF> sizes=reportedSizes(manager,id);
      if(sizes.isEmpty()){
        manager.updateAppWidget(id,card.build(null));
        continue;
      }
      Map<SizeF,RemoteViews> views=new HashMap<>();
      for(SizeF size:sizes)views.put(size,card.build(size));
      manager.updateAppWidget(id,new RemoteViews(views));
    }
  }

  /** Portrait and landscape sizes (dp) the launcher reported for a widget. */
  @SuppressWarnings("deprecation")
  private static List<SizeF> reportedSizes(AppWidgetManager manager,int id){
    List<SizeF> sizes=new ArrayList<>();
    Bundle options=manager.getAppWidgetOptions(id);
    if(options==null)return sizes;
    if(Build.VERSION.SDK_INT>=Build.VERSION_CODES.S){
      ArrayList<SizeF> reported=
          options.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES);
      if(reported!=null){
        for(SizeF size:reported){
          // RemoteViews accepts at most 16 sized layouts.
          if(size!=null&&size.getWidth()>0&&size.getHeight()>0&&sizes.size()<16)
            sizes.add(size);
        }
      }
    }
    if(sizes.isEmpty()){
      int portraitW=options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,0);
      int portraitH=options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT,0);
      int landscapeW=options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH,0);
      int landscapeH=options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,0);
      if(portraitW>0&&portraitH>0)sizes.add(new SizeF(portraitW,portraitH));
      if(landscapeW>0&&landscapeH>0)sizes.add(new SizeF(landscapeW,landscapeH));
    }
    return sizes;
  }

  /** The smallest launcher-reported size of a widget, or null. */
  private static SizeF smallestReported(AppWidgetManager manager,int id){
    SizeF smallest=null;
    for(SizeF size:reportedSizes(manager,id)){
      smallest=smallest==null?size:new SizeF(Math.min(smallest.getWidth(),size.getWidth()),
          Math.min(smallest.getHeight(),size.getHeight()));
    }
    return smallest;
  }

  /** Sizes the ring frame to the largest square inside its stage. */
  /** Sizes the square frame and returns its side (dp), or a nominal side
   * when the launcher reports none. */
  private static float squareRingFrame(RemoteViews card,int frameId,SizeF size,
      float chromeX,float chromeY){
    if(size==null)return NOMINAL_RING_SIDE;
    float side=Math.min(size.getWidth()-chromeX,size.getHeight()-chromeY)-RING_SAFETY_DP;
    if(side<48f||Build.VERSION.SDK_INT<Build.VERSION_CODES.S)
      return Math.max(48f,side); // weighted fallback: the ring still fits this square
    card.setViewLayoutWidth(frameId,side,TypedValue.COMPLEX_UNIT_DIP);
    card.setViewLayoutHeight(frameId,side,TypedValue.COMPLEX_UNIT_DIP);
    return side;
  }
  private static final float NOMINAL_RING_SIDE=180f;
  /** Sizes a square frame to {@code side} dp (Android 12+) and returns it. */
  private static float squareSide(RemoteViews card,int frameId,float side){
    side=Math.max(48f,side);
    if(Build.VERSION.SDK_INT>=Build.VERSION_CODES.S){
      card.setViewLayoutWidth(frameId,side,TypedValue.COMPLEX_UNIT_DIP);
      card.setViewLayoutHeight(frameId,side,TypedValue.COMPLEX_UNIT_DIP);
    }
    return side;
  }

  // Nominal widths (dp) when the launcher reports no size: 3×1, 4×1, 6×1.
  private static final float[] ROW_WIDTHS={230f,300f,400f};
  private static final float[] COLUMN_HEIGHTS={200f,400f,480f};
  private static final String[] DEFAULT_LABELS={"İmsak","Güneş","Öğle","İkindi","Akşam","Yatsı"};
  private static final int[] ACTIVE_CELLS={R.drawable.widget_cell_on_imsak,
    R.drawable.widget_cell_on_gunes,R.drawable.widget_cell_on_ogle,
    R.drawable.widget_cell_on_ikindi,R.drawable.widget_cell_on_aksam,
    R.drawable.widget_cell_on_yatsi};
  private static final int[] ROW_CELLS={R.id.widget_row_cell_0,R.id.widget_row_cell_1,
    R.id.widget_row_cell_2,R.id.widget_row_cell_3,R.id.widget_row_cell_4,R.id.widget_row_cell_5};
  private static final int[] ROW_ICONS={R.id.widget_row_icon_0,R.id.widget_row_icon_1,
    R.id.widget_row_icon_2,R.id.widget_row_icon_3,R.id.widget_row_icon_4,R.id.widget_row_icon_5};
  private static final int[] ROW_LABELS={R.id.widget_row_label_0,R.id.widget_row_label_1,
    R.id.widget_row_label_2,R.id.widget_row_label_3,R.id.widget_row_label_4,R.id.widget_row_label_5};
  private static final int[] ROW_TIMES={R.id.widget_row_time_0,R.id.widget_row_time_1,
    R.id.widget_row_time_2,R.id.widget_row_time_3,R.id.widget_row_time_4,R.id.widget_row_time_5};
  private static final int[] WIDE_PRAYER_TEXTS={R.id.widget_wide_name,R.id.widget_wide_time};
  private static final int[] WIDE_DATE_LINES={R.id.widget_wide_hijri,R.id.widget_wide_civil};
  private static final int[] ROW_INFO_LINES={R.id.widget_row_city,R.id.widget_row_hijri,
    R.id.widget_row_date};
  private static final int[] COL_DATE_LINES={R.id.widget_col_hijri_day,R.id.widget_col_hijri_month,
    R.id.widget_col_hijri_year,R.id.widget_col_day,R.id.widget_col_month,R.id.widget_col_year,
    R.id.widget_col_weekday};
  private static final int[] COL_BOX_TEXTS={R.id.widget_col_next,R.id.widget_col_kalan,
    R.id.widget_col_kerahet};
  private static final int[] COL_CELLS={R.id.widget_col_cell_0,R.id.widget_col_cell_1,
    R.id.widget_col_cell_2,R.id.widget_col_cell_3,R.id.widget_col_cell_4,R.id.widget_col_cell_5};
  private static final int[] COL_ICONS={R.id.widget_col_icon_0,R.id.widget_col_icon_1,
    R.id.widget_col_icon_2,R.id.widget_col_icon_3,R.id.widget_col_icon_4,R.id.widget_col_icon_5};
  private static final int[] COL_LABELS={R.id.widget_col_label_0,R.id.widget_col_label_1,
    R.id.widget_col_label_2,R.id.widget_col_label_3,R.id.widget_col_label_4,R.id.widget_col_label_5};
  private static final int[] COL_TIMES={R.id.widget_col_time_0,R.id.widget_col_time_1,
    R.id.widget_col_time_2,R.id.widget_col_time_3,R.id.widget_col_time_4,R.id.widget_col_time_5};

  /** Unknown size (0) falls back to the middle bucket, the default 4×1/1×4. */
  private static int bucketFor(int dp,float[] edges){
    if(dp<=0)return 1;
    return dp>=edges[2]?2:dp>=edges[1]?1:0;
  }

  /** Everything the row and column draw, read once per render pass. */
  private static final class Strip{
    final boolean ready;
    final int current;
    final String[] labels=new String[6],clocks=new String[6];
    /** "17" "Cemaziyelahir" and "26" "Kasım" "Perşembe": widgets show the
     * day and month (no years, as on a calendar leaf). */
    final String title,hijriDay,hijriMonth,day,month,weekday;
    /** Column: the district, the years and the kerahet state. */
    final String city,hijriYear,year;
    final boolean kerahat;
    /** Whole dates for the 6×1 calendar band: "17 Cemaziyelahir 1448" and
     * "26 Kasım 2026 Perşembe". */
    final String hijriFull,civilFull;
    final long nextAt,now;
    /** The person's prayer colours for this pass. */
    final WidgetPalette palette;
    Strip(JSONObject props,JSONArray times,boolean ready,String next,
        boolean nextInCurrentDay,long nextAt,long now,WidgetPalette palette){
      this.ready=ready;this.nextAt=nextAt;this.now=now;this.palette=palette;
      int nextIndex=-1;
      for(int i=0;i<6;i++){
        JSONObject value=i<times.length()?times.optJSONObject(i):null;
        labels[i]=value==null?DEFAULT_LABELS[i]:value.optString("label",DEFAULT_LABELS[i]);
        clocks[i]=value==null?"--:--":value.optString("time","--:--");
        if(ready&&labels[i].equals(next))nextIndex=i;
      }
      // Highlight the CURRENT prayer period, as on the app's home screen.
      // After Yatsı the next İmsak is tomorrow, so the period is Yatsı.
      current=!ready?-1:!nextInCurrentDay?5:nextIndex<0?-1:(nextIndex+5)%6;
      title=remainingTitle(ready?next:"");
      String[] hijri=hijriParts(ready?props.optString("hijriDate",""):"");
      hijriDay=hijri[0];hijriMonth=hijri[1];hijriYear=hijri[2];
      String[] civil=gregorian(props.optString("dateISO",""));
      day=civil[0];month=civil[1];weekday=civil[2];year=civil[3];
      city=props.optString("city","").trim();
      kerahat=ready&&props.optBoolean("kerahat",false);
      String[] lines=dateLines(props,ready);
      hijriFull=lines[0];civilFull=lines[1];
    }
  }

  /** The dial's arc: "25 Cemaziyelahir 1448 | 4 Aralık 2026 Cuma", as the
   * home dial writes it; the Gregorian date alone without a Hijri one. */
  static String dialDateLine(JSONObject props){
    String[] dates=dateLines(props,props.optBoolean("ready",false));
    return dates[0].isEmpty()?dates[1]:dates[1].isEmpty()?dates[0]:dates[0]+" | "+dates[1];
  }

  /** {"17 Cemaziyelahir 1448", "26 Kasım 2026 Perşembe",
   * "17 Cemaziyelahir · 26 Kasım"}; empty parts before a calendar arrives. */
  static String[] dateLines(JSONObject props,boolean ready){
    String hijri=ready?props.optString("hijriDate","").trim().replaceAll("\\s+"," "):"";
    String[] parts=hijriParts(hijri);
    String[] civil=gregorian(props.optString("dateISO",""));
    String dayMonth=join(civil[0],civil[1]);
    String hijriShort=join(parts[0],parts[1]);
    return new String[]{hijri,join(join(dayMonth,civil[3]),civil[2]),
        hijriShort.isEmpty()||dayMonth.isEmpty()?"":hijriShort+" · "+dayMonth};
  }

  /** A date header: Hijri over Gregorian, one size fitted to the card. */
  private static void dateHeader(RemoteViews card,Context context,SizeF size,String[] dates,
      int block,int hijri,int civil,float pad,float mark,float height){
    boolean shown=!(dates[0].isEmpty()&&dates[1].isEmpty());
    card.setViewVisibility(block,shown?View.VISIBLE:View.INVISIBLE);
    if(!shown)return;
    card.setTextViewText(hijri,dates[0]);
    card.setTextViewText(civil,dates[1]);
    float px=WidgetTypeScale.header(context,size,WidgetTypeScale.NOMINAL_STRIP_WIDTH,
        pad,mark,height,dates[0],dates[1]);
    card.setTextViewTextSize(hijri,TypedValue.COMPLEX_UNIT_PX,px);
    card.setTextViewTextSize(civil,TypedValue.COMPLEX_UNIT_PX,px);
  }

  /** Index of the prayer whose time it is now: the one before the next
   * prayer; after Yatsı (next İmsak is tomorrow) it is Yatsı. */
  private static int currentIndex(JSONArray times,boolean nextInCurrentDay,String next){
    if(!nextInCurrentDay)return 5;
    for(int i=0;i<6&&i<times.length();i++){
      JSONObject value=times.optJSONObject(i);
      if(value!=null&&next.equals(value.optString("label","")))return (i+5)%6;
    }
    return 5;
  }

  /** The six published clocks ("--:--" before data). */
  private static String[] stripClocks(JSONArray times){
    String[] clocks=new String[6];
    for(int i=0;i<6;i++){
      JSONObject value=i<times.length()?times.optJSONObject(i):null;
      clocks[i]=value==null?"--:--":value.optString("time","--:--");
    }
    return clocks;
  }

  /** The six names a strip or premium footer shows (defaults before data). */
  private static String[] stripNames(JSONArray times){
    String[] names=new String[6];
    for(int i=0;i<6;i++){
      JSONObject value=i<times.length()?times.optJSONObject(i):null;
      names[i]=value==null?DEFAULT_LABELS[i]:value.optString("label",DEFAULT_LABELS[i]);
    }
    return names;
  }

  private static String join(String first,String second){
    return first.isEmpty()?second:second.isEmpty()?first:first+" "+second;
  }

  /** "17 Cemaziyelahir 1448" → {"17","Cemaziyelahir","1448"}; anything else
   * stays whole as the month line. */
  static String[] hijriParts(String hijri){
    String text=hijri.trim();
    String[] words=text.split("\\s+");
    if(words.length<2||!words[0].matches("\\d{1,2}"))return new String[]{"",text,""};
    boolean hasYear=words[words.length-1].matches("\\d{3,4}");
    int end=hasYear?words.length-1:words.length;
    StringBuilder month=new StringBuilder();
    for(int i=1;i<end;i++){
      if(month.length()>0)month.append(' ');
      month.append(words[i]);
    }
    return month.length()==0?new String[]{"",text,""}
        :new String[]{words[0],month.toString(),hasYear?words[words.length-1]:""};
  }

  private static String remainingTitle(String next){
    switch(next){
      case "İmsak":return "İmsağa kalan";
      case "Güneş":return "Güneşe kalan";
      case "Öğle":return "Öğleye kalan";
      case "İkindi":return "İkindiye kalan";
      case "Akşam":return "Akşama kalan";
      case "Yatsı":return "Yatsıya kalan";
      default:return "Kalan";
    }
  }

  /** "22", "Kasım", "Pazar" and "2026" for a published Europe/Istanbul date. */
  private static String[] gregorian(String dateISO){
    try{
      TimeZone zone=TimeZone.getTimeZone("Europe/Istanbul");
      SimpleDateFormat parse=new SimpleDateFormat("yyyy-MM-dd",Locale.US);
      parse.setTimeZone(zone);
      Date day=parse.parse(dateISO);
      Locale turkish=Locale.forLanguageTag("tr-TR");
      SimpleDateFormat date=new SimpleDateFormat("d",turkish);
      SimpleDateFormat month=new SimpleDateFormat("MMMM",turkish);
      SimpleDateFormat week=new SimpleDateFormat("EEEE",turkish);
      SimpleDateFormat year=new SimpleDateFormat("yyyy",turkish);
      date.setTimeZone(zone);month.setTimeZone(zone);week.setTimeZone(zone);
      year.setTimeZone(zone);
      return new String[]{date.format(day),month.format(day),week.format(day),year.format(day)};
    }catch(Exception invalid){
      return new String[]{"","","",""};
    }
  }

  private static void tint(RemoteViews card,Look look,int viewId,int lightColor,int darkColor){
    if(look.auto&&Build.VERSION.SDK_INT>=Build.VERSION_CODES.S){
      card.setColorInt(viewId,"setColorFilter",lightColor,darkColor);
    }else{
      card.setInt(viewId,"setColorFilter",look.light?lightColor:darkColor);
    }
  }

  private static final int[][] CELL_LINES={
    {R.drawable.widget_cell_line_imsak_light,R.drawable.widget_cell_line_imsak_dark,R.drawable.widget_cell_line_imsak_auto},
    {R.drawable.widget_cell_line_gunes_light,R.drawable.widget_cell_line_gunes_dark,R.drawable.widget_cell_line_gunes_auto},
    {R.drawable.widget_cell_line_ogle_light,R.drawable.widget_cell_line_ogle_dark,R.drawable.widget_cell_line_ogle_auto},
    {R.drawable.widget_cell_line_ikindi_light,R.drawable.widget_cell_line_ikindi_dark,R.drawable.widget_cell_line_ikindi_auto},
    {R.drawable.widget_cell_line_aksam_light,R.drawable.widget_cell_line_aksam_dark,R.drawable.widget_cell_line_aksam_auto},
    {R.drawable.widget_cell_line_yatsi_light,R.drawable.widget_cell_line_yatsi_dark,R.drawable.widget_cell_line_yatsi_auto},
  };

  private static void paintCells(RemoteViews card,Look look,Strip data,
      int[] cells,int[] icons,int[] labels,int[] clocks){
    // Same inks as the layouts (scripts/sync-widget-light-layouts.mjs tokens).
    int textLight=Color.parseColor("#163045"),textDark=Color.parseColor("#F1F7F8");
    WidgetPalette tints=data.palette;
    for(int i=0;i<6;i++){
      boolean on=i==data.current;
      int onInk=tints.inks[i];
      int accentLight=tints.accentLight[i];
      int accentDark=tints.accentDark[i];
      card.setTextViewText(labels[i],data.labels[i]);
      card.setTextViewText(clocks[i],data.clocks[i]);
      cellBackground(card,look,tints,cells[i],i,on);
      ink(card,look,labels[i],on?onInk:textLight,on?onInk:textDark);
      ink(card,look,clocks[i],on?onInk:textLight,on?onInk:textDark);
      tint(card,look,icons[i],on?onInk:accentLight,on?onInk:accentDark);
    }
  }

  /** During kerahet a countdown box or chip turns orange and says so. */
  private static void kerahetFooter(RemoteViews card,Look look,boolean kerahat,int box,
      boolean chip,int caption,String normal){
    if(!kerahat){card.setTextViewText(caption,normal);return;}
    card.setInt(box,"setBackgroundResource",chip
        ?look.pick(R.drawable.widget_chip_kerahet_light,R.drawable.widget_chip_kerahet_dark,
            R.drawable.widget_chip_kerahet_auto)
        :look.pick(R.drawable.widget_box_kerahet_light,R.drawable.widget_box_kerahet_dark,
            R.drawable.widget_box_kerahet_auto));
    card.setTextViewText(caption,"Kerahet Vakti");
    ink(card,look,caption,KERAHET_TEXT_LIGHT,KERAHET_TEXT_DARK);
  }
  private static final int KERAHET_TEXT_LIGHT=Color.parseColor("#A64B0B");
  private static final int KERAHET_TEXT_DARK=Color.parseColor("#F2A54A");

  private static RemoteViews rowCard(Context context,Look look,Strip data,SizeF size){
    RemoteViews card=new RemoteViews(context.getPackageName(),look.pick(
        R.layout.widget_prayer_row_light,R.layout.widget_prayer_row,
        R.layout.widget_prayer_row_auto));
    // One format at every width (owner, 29.11.2026): district and dates,
    // the mark, the "… Kalan" box; the six prayers below.
    String place=data.ready?data.city:"Takvim bekleniyor";
    String sample=countdownSample(data.nextAt,data.now);
    WidgetTypeScale.RowType type=WidgetTypeScale.row(context,size,data.labels,data.clocks,data.title,
        place,data.hijriFull,data.civilFull,sample);
    for(int label:ROW_LABELS)
      card.setTextViewTextSize(label,TypedValue.COMPLEX_UNIT_PX,type.caption);
    // Icon, name and clock evenly spaced in each cell, as on the home
    // prayer cards (owner, 04.12.2026); the icon follows the names.
    boolean sized=Build.VERSION.SDK_INT>=Build.VERSION_CODES.S;
    float iconPx=sized?type.icon:14f*context.getResources().getDisplayMetrics().density;
    float cellPad=WidgetTypeScale.ROW_CELL_PAD;
    for(int i=0;i<6;i++){
      float fit=WidgetEvenStack.apply(context,card,ROW_CELLS[i],cellPad,type.cell.height,
          WidgetEvenStack.Line.icon(ROW_ICONS[i],iconPx,sized),
          WidgetEvenStack.Line.text(ROW_LABELS[i],type.caption,true,data.labels),
          WidgetEvenStack.Line.text(ROW_TIMES[i],type.clock,true,data.clocks));
      if(sized)card.setViewLayoutHeight(ROW_ICONS[i],iconPx*fit,TypedValue.COMPLEX_UNIT_PX);
    }
    card.setTextViewText(R.id.widget_row_city,place);
    card.setTextViewText(R.id.widget_row_hijri,data.hijriFull);
    card.setTextViewText(R.id.widget_row_date,data.civilFull);
    card.setViewVisibility(R.id.widget_row_hijri,data.hijriFull.isEmpty()?View.GONE:View.VISIBLE);
    card.setViewVisibility(R.id.widget_row_date,data.civilFull.isEmpty()?View.GONE:View.VISIBLE);
    for(int line:ROW_INFO_LINES)
      card.setTextViewTextSize(line,TypedValue.COMPLEX_UNIT_PX,type.info);
    card.setTextViewText(R.id.widget_row_next,data.title);
    card.setTextViewTextSize(R.id.widget_row_next,TypedValue.COMPLEX_UNIT_PX,type.title);
    float boxX=WidgetTypeScale.ROW_BOX_PAD_X,boxY=WidgetTypeScale.ROW_BOX_PAD_Y;
    WidgetEvenStack.apply(context,card,R.id.widget_row_remaining,new float[]{boxX,boxY,boxX,boxY},
        type.box.height,
        WidgetEvenStack.Line.text(R.id.widget_row_next,type.title,true,data.title),
        WidgetEvenStack.Line.text(R.id.widget_row_countdown,type.countdown,true,sample));
    // Kerahet: the box outline turns orange and "Kerahet" shows under the mark.
    card.setViewVisibility(R.id.widget_row_kerahet,data.kerahat?View.VISIBLE:View.GONE);
    card.setTextViewTextSize(R.id.widget_row_kerahet,TypedValue.COMPLEX_UNIT_PX,type.kerahet);
    if(data.kerahat)
      card.setInt(R.id.widget_row_remaining,"setBackgroundResource",
          look.pick(R.drawable.widget_box_kerahet_light,R.drawable.widget_box_kerahet_dark,
              R.drawable.widget_box_kerahet_auto));
    paintCells(card,look,data,ROW_CELLS,ROW_ICONS,ROW_LABELS,ROW_TIMES);
    setCountdown(card,R.id.widget_row_countdown,data.nextAt,data.now);
    card.setOnClickPendingIntent(R.id.widget_row_root,launchAction(context,41027));
    return card;
  }

  private static RemoteViews columnCard(Context context,Look look,Strip data,int bucket,
      SizeF size){
    RemoteViews card=new RemoteViews(context.getPackageName(),look.pick(
        R.layout.widget_prayer_column_light,R.layout.widget_prayer_column,
        R.layout.widget_prayer_column_auto));
    // Owner's sketch (29.11.2026): the district under the mark at every
    // height, the dates from 1×4, the countdown box whenever a calendar is
    // ready, a little more air from 1×5.
    boolean dates=bucket>=1&&!(data.hijriDay.isEmpty()&&data.day.isEmpty());
    boolean remaining=data.ready;
    boolean tall=bucket==2&&Build.VERSION.SDK_INT>=Build.VERSION_CODES.S;
    float gap=tall?WidgetTypeScale.COL_GAP_TALL:WidgetTypeScale.COL_GAP;
    card.setViewVisibility(R.id.widget_col_dates,dates?View.VISIBLE:View.GONE);
    card.setViewVisibility(R.id.widget_col_remaining,remaining?View.VISIBLE:View.GONE);
    card.setTextViewText(R.id.widget_col_city,data.city);
    String[] dateLines={data.hijriDay,data.hijriMonth,data.hijriYear,
        data.day,data.month,data.year,data.weekday};
    for(int i=0;i<COL_DATE_LINES.length;i++){
      card.setTextViewText(COL_DATE_LINES[i],dateLines[i]);
      card.setViewVisibility(COL_DATE_LINES[i],dateLines[i].isEmpty()?View.GONE:View.VISIBLE);
    }
    // "Akşama kalan" (owner, 04.12.2026) splits to "Akşama" over a "Kalan" line.
    String nextName=data.title.endsWith(" kalan")
        ?data.title.substring(0,data.title.length()-" kalan".length()):"";
    String sample=countdownSample(data.nextAt,data.now);
    WidgetTypeScale.ColumnType type=WidgetTypeScale.column(context,size,dates,remaining,gap,
        data.city,dateLines,data.labels,data.clocks,sample,nextName,"Kalan","Kerahet");
    card.setTextViewTextSize(R.id.widget_col_city,TypedValue.COMPLEX_UNIT_PX,type.city);
    if(dates)for(int line:COL_DATE_LINES)
      card.setTextViewTextSize(line,TypedValue.COMPLEX_UNIT_PX,type.date);
    for(int label:COL_LABELS)card.setTextViewTextSize(label,TypedValue.COMPLEX_UNIT_PX,type.label);
    for(int clock:COL_TIMES)card.setTextViewTextSize(clock,TypedValue.COMPLEX_UNIT_PX,type.time);
    for(int text:COL_BOX_TEXTS)card.setTextViewTextSize(text,TypedValue.COMPLEX_UNIT_PX,type.box);
    float fit=1f;
    for(int i=0;i<6;i++)
      fit=listedCell(context,card,COL_CELLS[i],COL_ICONS[i],COL_LABELS[i],COL_TIMES[i],
          type.label,type.time,type.cell.height,data.labels,data.clocks);
    if(Build.VERSION.SDK_INT>=Build.VERSION_CODES.S){
      // Icons as tall as the names; more air between the boxes from 1×5.
      for(int icon:COL_ICONS){
        card.setViewLayoutWidth(icon,type.icon*fit,TypedValue.COMPLEX_UNIT_PX);
        card.setViewLayoutHeight(icon,type.icon*fit,TypedValue.COMPLEX_UNIT_PX);
      }
      for(int cell:COL_CELLS)
        card.setViewLayoutMargin(cell,RemoteViews.MARGIN_TOP,gap,TypedValue.COMPLEX_UNIT_DIP);
      card.setViewLayoutMargin(R.id.widget_col_remaining,RemoteViews.MARGIN_TOP,gap,
          TypedValue.COMPLEX_UNIT_DIP);
    }
    paintCells(card,look,data,COL_CELLS,COL_ICONS,COL_LABELS,COL_TIMES);
    // Countdown box: "İmsağa" / "Kalan" in blue, or during kerahet an orange
    // outline with "Kalan" / countdown / "Kerahet".
    card.setTextViewText(R.id.widget_col_next,nextName);
    boolean named=!data.kerahat&&!nextName.isEmpty();
    card.setViewVisibility(R.id.widget_col_next,named?View.VISIBLE:View.GONE);
    card.setViewVisibility(R.id.widget_col_gap_next,named?View.VISIBLE:View.GONE);
    card.setTextViewText(R.id.widget_col_kerahet,"Kerahet");
    card.setViewVisibility(R.id.widget_col_kerahet,data.kerahat?View.VISIBLE:View.GONE);
    card.setViewVisibility(R.id.widget_col_gap_kerahet,data.kerahat?View.VISIBLE:View.GONE);
    // The lines shown, evenly spaced (owner, 04.12.2026).
    List<WidgetEvenStack.Line> boxLines=new ArrayList<>();
    if(named)boxLines.add(WidgetEvenStack.Line.text(R.id.widget_col_next,type.box,true,nextName));
    boxLines.add(WidgetEvenStack.Line.text(R.id.widget_col_kalan,type.box,true,"Kalan"));
    boxLines.add(WidgetEvenStack.Line.text(R.id.widget_col_countdown,type.countdown,true,sample));
    if(data.kerahat)boxLines.add(WidgetEvenStack.Line.text(R.id.widget_col_kerahet,type.box,true,"Kerahet"));
    WidgetEvenStack.apply(context,card,R.id.widget_col_remaining,WidgetTypeScale.COL_BOX_PAD,
        type.remaining.height,boxLines.toArray(new WidgetEvenStack.Line[0]));
    card.setInt(R.id.widget_col_remaining,"setBackgroundResource",data.kerahat
        ?look.pick(R.drawable.widget_box_kerahet_light,R.drawable.widget_box_kerahet_dark,
            R.drawable.widget_box_kerahet_auto)
        :look.pick(R.drawable.widget_box_light,R.drawable.widget_box_dark,
            R.drawable.widget_box_auto));
    setCountdown(card,R.id.widget_col_countdown,data.nextAt,data.now);
    card.setOnClickPendingIntent(R.id.widget_col_root,launchAction(context,41028));
    return card;
  }

  /**
   * Turns the ring widgets every five minutes with a NON-wakeup alarm: it is
   * delivered only while the phone is awake (screen on), so a sleeping phone
   * pays nothing, and the first wake-up turns the ring at once. Cancelled
   * when no ring widget is pinned.
   */
  private static void scheduleRingTick(Context context,boolean rings,long now){
    try{
      AlarmManager manager=(AlarmManager)context.getSystemService(Context.ALARM_SERVICE);
      if(manager==null)return;
      Intent intent=new Intent(context,WidgetBoundaryReceiver.class).setAction(RING_TICK);
      PendingIntent tick=PendingIntent.getBroadcast(context,41029,intent,
          PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
      if(!rings){
        manager.cancel(tick);
        return;
      }
      manager.set(AlarmManager.RTC,(now/RING_TICK_MS+1)*RING_TICK_MS,tick);
    }catch(RuntimeException failure){
      Log.w(TAG,"Ring turn alarm not scheduled",failure);
    }
  }

  private static PendingIntent alarmIntent(Context context){
    Intent intent=new Intent(context,WidgetBoundaryReceiver.class).setAction(ACTION);
    return PendingIntent.getBroadcast(context,41017,intent,
        PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  }
  /** The idle-safe twin of the boundary alarm, armed only without exact
   * access (scheduleNext): whichever of the two comes first repaints. */
  private static PendingIntent idleAlarmIntent(Context context){
    Intent intent=new Intent(context,WidgetBoundaryReceiver.class).setAction(ACTION);
    return PendingIntent.getBroadcast(context,41047,intent,
        PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  }
  /**
   * Without "Alarms & reminders" (owner, 08.12.2026: a 1×1 showed "Kalan
   * −13:44" after Akşam): a plain inexact alarm may come as late as three
   * quarters of its lead, up to an hour, and all that time the launcher's
   * countdown runs on past zero. A window opening AT the boundary bounds
   * that to the system's least window (Android 12+: 10 minutes) whenever
   * the phone is awake, which is whenever a widget can be seen; Doze holds
   * it back only while the screen is off and lets it go the moment the
   * screen comes on. The idle-safe twin still repaints under Doze. The app
   * asks for exact access as soon as a widget is pinned (WidgetPrecisionCard),
   * and with it the switch lands on the published second.
   */
  static final long INEXACT_WINDOW_MS=60_000L;

  /** Exact delivery is possible on Android 6–11, and on 12+ only while the
   * user-granted "Alarms & reminders" access (already requested for ezan)
   * is active. Never assumes the permission. */
  private static boolean exactAlarmAllowed(AlarmManager manager){
    if(Build.VERSION.SDK_INT>=Build.VERSION_CODES.S){
      return manager.canScheduleExactAlarms();
    }
    return true;
  }

  /**
   * One boundary alarm for all nine widget families (about seven per day).
   * Exact when permitted, so the widget switches to the next prayer at the
   * published minute instead of minutes later under Doze/inexact batching.
   * Without exact access, a bounded window and an idle-safe twin (see
   * INEXACT_WINDOW_MS); the launcher's 30 min updatePeriodMillis still
   * bounds the worst case.
   */
  private static void scheduleNext(Context context,long next,long now,boolean force){
    SharedPreferences local=prefs(context);
    try{
      AlarmManager manager=(AlarmManager)context.getSystemService(Context.ALARM_SERVICE);
      if(manager==null)throw new IllegalStateException("AlarmManager absent");
      boolean exact=exactAlarmAllowed(manager);
      // Keep the existing alarm if its boundary and precision are unchanged.
      // Forced rearm is required after reboot, time change, app replacement
      // or an exact-alarm permission grant.
      if(!force&&!alarmRearmRequiredThisProcess&&
          local.getLong("nextAlarmAt",-1)==next&&
          local.getBoolean("nextAlarmExact",false)==exact)return;
      PendingIntent intent=alarmIntent(context);
      PendingIntent idle=idleAlarmIntent(context);
      manager.cancel(intent);
      manager.cancel(idle);
      alarmRearmRequiredThisProcess=false;
      if(next<=now){
        local.edit().putLong("nextAlarmAt",0).putBoolean("nextAlarmExact",false).apply();
        return;
      }
      boolean scheduledExact=false;
      if(exact){
        try{
          manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next,intent);
          scheduledExact=true;
        }catch(SecurityException revoked){
          // Permission revoked between the check and the call.
          Log.w(TAG,"Exact widget alarm denied; using inexact fallback",revoked);
        }
      }
      if(!scheduledExact){
        manager.setWindow(AlarmManager.RTC_WAKEUP,next,INEXACT_WINDOW_MS,intent);
        manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next,idle);
      }
      local.edit().putLong("nextAlarmAt",next)
          .putBoolean("nextAlarmExact",scheduledExact).apply();
    }catch(Exception error){
      local.edit().putLong("nextAlarmAt",0).putBoolean("nextAlarmExact",false)
          .putString("lastError","alarm: "+error.getMessage()).apply();
    }
  }

  public static JSONObject status(Context context) throws JSONException{
    SharedPreferences local=prefs(context);
    JSONObject result=new JSONObject();
    result.put("supported",true);
    int[] counts=new int[NAMES.length];
    for(int i=0;i<NAMES.length;i++)counts[i]=installedCount(context,NAMES[i]);
    result.put("installedNext",counts[0]);
    result.put("installedDay",counts[1]);
    result.put("installedCompact",counts[2]);
    result.put("installedFocus",counts[3]);
    result.put("installedStrip",counts[4]);
    result.put("installedMiniRing",counts[5]);
    result.put("installedPremiumRing",counts[6]);
    result.put("installedSlim",counts[7]);
    result.put("installedSquareRing",counts[8]);
    result.put("installedRow",counts[9]);
    result.put("installedColumn",counts[10]);
    result.put("installedWide",counts[11]);
    result.put("installedDialList",counts[12]);
    result.put("installedCountdownTile",counts[13]);
    result.put("installedNextTimeTile",counts[14]);
    result.put("installedRingTile",counts[15]);
    Look appearance=look(context);
    result.put("widgetTheme",appearance.auto?"auto":(appearance.light?"light":"dark"));
    long last=local.getLong("lastAppliedAt",0);
    result.put("lastAppliedAt",last);
    result.put("nextAlarmAt",local.getLong("nextAlarmAt",0));
    result.put("nextAlarmExact",local.getBoolean("nextAlarmExact",false));
    result.put("lastAttemptAt",local.getLong("lastAttemptAt",0));
    result.put("lastRefreshReason",local.getString("lastRefreshReason",""));
    result.put("lastHostDispatchAt",local.getLong("lastHostDispatchAt",0));
    result.put("lastInstanceCount",local.getInt("lastInstanceCount",0));
    result.put("calendarSourceAt",local.getLong("calendarSourceAt",0));
    result.put("calendarEndsAt",local.getLong("calendarEndsAt",0));
    result.put("lastSyncAt",local.getLong("lastSyncAt",0));
    result.put("lastError",local.getString("lastError",""));
    result.put("lastNextName",local.getString("lastNextName",""));
    result.put("lastNextTime",local.getString("lastNextTime",""));
    result.put("lastCity",local.getString("lastCity",""));
    result.put("lastDateISO",local.getString("lastDateISO",""));
    result.put("lastReady",local.getBoolean("lastReady",false));
    boolean persisted=false;
    try{
      JSONObject payload=new JSONObject(local.getString("lastProps",""));
      persisted=last>0 && payload.optLong("nativeAppliedAt")==last &&
          payload.optBoolean("ready")==local.getBoolean("lastReady",false);
    }catch(JSONException ignored){}
    result.put("persisted",persisted);
    boolean hasTimeline=local.contains(CALENDAR);
    result.put("hasTimeline",hasTimeline);
    int nativeCityId=0;
    String contentKey="";
    if(hasTimeline) {
      try {
        JSONObject calendar=new JSONObject(local.getString(CALENDAR,""));
        nativeCityId=calendar.optInt("cityId",0);
        contentKey=calendar.optString("contentKey","");
      }catch(JSONException ignored){}
    }
    result.put("nativeCityId",nativeCityId);
    // Payload revision + kerahet settings the timeline was built with; the
    // app republishes when either differs from what it would publish now.
    result.put("calendarContentKey",contentKey);
    result.put("activeCityId",local.getInt("activeCityId",0));
    result.put("lastTransferAttemptAt",local.getLong("lastTransferAttemptAt",0));
    result.put("lastTransferStage",local.getString("lastTransferStage","never-attempted"));
    result.put("lastTransferDetail",local.getString("lastTransferDetail",""));
    result.put("lastTransferError",local.getString("lastTransferError",""));
    long sourceAge=local.getLong("calendarSourceAt",0);
    boolean ready=local.getBoolean("lastReady",false);
    String error=local.getString("lastError","");
    int count=0;
    for(int installed:counts)count+=installed;
    String stage=local.getString("lastTransferStage","never-attempted");
    String transferError=local.getString("lastTransferError","");
    String state=!error.isEmpty()||!transferError.isEmpty()||
        "failed".equals(stage)?"native-error":
        count==0?"not-installed":!hasTimeline?"no-published-calendar":
        !ready?"not-ready":"native-dispatched";
    result.put("state",state);
    result.put("sourceAgeHours",sourceAge>0?Math.max(0,
        (System.currentTimeMillis()-sourceAge)/(60L*60L*1000L)):-1);
    result.put("osRecoveryMinutes",30);
    // Android Launcher is outside this process: no pixel acknowledgment.
    result.put("launcherConfirmed",false);
    result.put("nativeRefreshMs",lastRefreshMs);
    result.put("nativeCommitMs",lastCommitMs);
    result.put("nativeRenderMs",lastRenderMs);
    result.put("nativeAlarmMs",lastAlarmMs);
    result.put("nativeSkippedRenders",skippedUnchangedRenders);
    result.put("nativeRenderedBatches",renderedBatches);
    result.put("nativeDispatchedFamilies",dispatchedFamilies);
    result.put("nativeSkippedFamilies",skippedFamilies);
    result.put("nativeRenderPending",renderPending);
    result.put("nativeRenderStalls",renderStalls);
    result.put("lastFamilyError",local.getString("lastFamilyError",""));
    result.put("nativeGeneration",latestGeneration);
    result.put("brandAssetVersion",BRAND_VERSION);
    WidgetRenderPipeline.appendMetrics(result);
    WidgetBoundaryAsyncRefresh.appendMetrics(result);
    PrayerRingBitmapRenderer.appendMetrics(result);
    return result;
  }
}
