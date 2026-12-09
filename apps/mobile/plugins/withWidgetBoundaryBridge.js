// Expo SDK 58 Android P0 widget continuity.
// Adds a tiny, isolated React Native Java module and system receiver without
// replacing the application's React/Expo architecture or its iOS WidgetKit.
// All generated files are managed by CNG; this plugin is safe to run repeatedly.
const {withAndroidManifest,withDangerousMod,withMainApplication}=require('expo/config-plugins');
const fs=require('node:fs/promises');
const path=require('node:path');

const PACKAGE='biz.camideyiz.app.widget';
const RECEIVER=PACKAGE+'.WidgetBoundaryReceiver';
const PERMISSION='android.permission.RECEIVE_BOOT_COMPLETED';
const FILES=[
  'WidgetBoundaryScheduler.java',
  'WidgetBoundaryAsyncRefresh.java',
  'WidgetRenderPipeline.java',
  'PrayerRingBitmapRenderer.java',
  'WidgetTypeScale.java',
  'WidgetEvenStack.java',
  'WidgetPalette.java',
  'WidgetBoundaryReceiver.java',
  'CamideyizWidgetBridge.java',
  'CamideyizWidgetPackage.java',
];
// The product ships the owner's widgets (02.12.2026: "widgetler tek olacak
// üründe, diğerlerini gizle"; then the home dial with the prayers listed on
// its left). The other families keep their code, but a hidden one is not
// declared in the manifest at all (owner, 03.12.2026: a disabled receiver
// still showed as a black entry in the ColorOS picker): no launcher can list
// or render it. Removing ",hidden:true" brings one back.
const PROVIDERS=[
  {name:'NextPrayerWidgetProvider',title:'Sıradaki Vakit',
    info:'widget_next_prayer_info',hidden:true},
  {name:'PrayerDayWidgetProvider',title:'Günlük Namaz Vakitleri',
    info:'widget_prayer_day_info'},
  {name:'CompactPrayerWidgetProvider',title:'Tekli Vakit',
    info:'widget_compact_prayer_info'},
  {name:'PrayerFocusWidgetProvider',title:'Vakit Odağı',
    info:'widget_prayer_focus_info',hidden:true},
  {name:'PrayerStripWidgetProvider',title:'Altı Vakit Şeridi',
    info:'widget_prayer_strip_info'},
  {name:'MiniPrayerRingWidgetProvider',title:'Vakit Çemberi Mini',
    info:'widget_ring_mini_info',hidden:true},
  {name:'PremiumPrayerRingWidgetProvider',title:'Vakit Çemberi Premium',
    info:'widget_ring_premium_info'},
  {name:'SlimPrayerWidgetProvider',title:'Dikey Vakit 1×2',
    info:'widget_slim_prayer_info',hidden:true},
  {name:'SquarePrayerRingWidgetProvider',title:'Kalan Süre Çemberi 2×2',
    info:'widget_ring_square_info',hidden:true},
  {name:'PrayerRowWidgetProvider',title:'Yatay Vakit Şeridi',
    info:'widget_prayer_row_info'},
  {name:'PrayerColumnWidgetProvider',title:'Dikey Vakit Şeridi',
    info:'widget_prayer_column_info'},
  {name:'NextWidePrayerWidgetProvider',title:'Sıradaki Vakit 2×1',
    info:'widget_next_wide_info'},
  {name:'PrayerDialListWidgetProvider',title:'Vakit Çemberi Listeli',
    info:'widget_ring_list_info'},
  // Notlar-2 §12 (owner, 08.12.2026): more 1×1s, each plainly unlike the
  // Tekli Vakit: only the countdown, only the clock, or the ring.
  {name:'CountdownTileWidgetProvider',title:'Kalan Süre 1×1',
    info:'widget_tile_countdown_info'},
  {name:'NextTimeTileWidgetProvider',title:'Vakit Saati 1×1',
    info:'widget_tile_time_info'},
  {name:'RingTileWidgetProvider',title:'Mini Çember 1×1',
    info:'widget_ring_tile_info'},
];
const RESOURCES={
  layout:[
    'widget_next_prayer.xml','widget_next_prayer_light.xml',
    'widget_prayer_day.xml','widget_prayer_day_light.xml',
    'widget_compact_prayer.xml','widget_compact_prayer_light.xml',
    'widget_prayer_focus.xml','widget_prayer_focus_light.xml',
    'widget_prayer_strip.xml','widget_prayer_strip_light.xml',
    'widget_ring_mini.xml','widget_ring_mini_light.xml',
    'widget_ring_premium.xml','widget_ring_premium_light.xml',
    'widget_ring_premium_wide.xml','widget_ring_premium_wide_light.xml',
    'widget_slim_prayer.xml','widget_slim_prayer_light.xml',
    'widget_ring_square.xml','widget_ring_square_light.xml',
    'widget_prayer_row.xml','widget_prayer_row_light.xml',
    'widget_prayer_column.xml','widget_prayer_column_light.xml',
    'widget_next_wide.xml','widget_next_wide_light.xml',
    'widget_tile_countdown.xml','widget_tile_countdown_light.xml',
    'widget_tile_time.xml','widget_tile_time_light.xml',
    'widget_ring_tile.xml','widget_ring_tile_light.xml',
  ],
  drawable:[
    'widget_bg.xml','widget_bg_light.xml',
    'widget_chip_dark.xml','widget_chip_light.xml',
    'widget_active_dark.xml','widget_active_light.xml',
    'widget_row_clear.xml','widget_mark_dark.xml','widget_mark_light.xml',
    'widget_strip_header_dark.xml','widget_strip_header_light.xml',
    'widget_strip_footer_dark.xml','widget_strip_footer_light.xml',
    'widget_strip_selected_dark.xml','widget_strip_selected_light.xml',
    'widget_ring_track.xml',
    'widget_box_dark.xml','widget_box_light.xml',
    'widget_box_kerahet_dark.xml','widget_box_kerahet_light.xml',
    'widget_cell_dark.xml','widget_cell_light.xml',
    'widget_rule_dark.xml','widget_rule_light.xml',
    'widget_cell_line_imsak_dark.xml','widget_cell_line_imsak_light.xml',
    'widget_cell_line_gunes_dark.xml','widget_cell_line_gunes_light.xml',
    'widget_cell_line_ogle_dark.xml','widget_cell_line_ogle_light.xml',
    'widget_cell_line_ikindi_dark.xml','widget_cell_line_ikindi_light.xml',
    'widget_cell_line_aksam_dark.xml','widget_cell_line_aksam_light.xml',
    'widget_cell_line_yatsi_dark.xml','widget_cell_line_yatsi_light.xml',
    'widget_chip_kerahet_dark.xml','widget_chip_kerahet_light.xml',
    'widget_cell_on_imsak.xml','widget_cell_on_gunes.xml','widget_cell_on_ogle.xml',
    'widget_cell_on_ikindi.xml','widget_cell_on_aksam.xml','widget_cell_on_yatsi.xml',
    'widget_cell_on_tint.xml','widget_cell_line_tint.xml',
    'widget_ic_imsak.xml','widget_ic_gunes.xml','widget_ic_ogle.xml',
    'widget_ic_ikindi.xml','widget_ic_aksam.xml','widget_ic_yatsi.xml',
    'widget_minaret_dark.xml','widget_minaret_light.xml',
    'widget_ornament_dark.xml','widget_ornament_light.xml',
  ],
  xml:[
    'widget_next_prayer_info.xml','widget_prayer_day_info.xml',
    'widget_compact_prayer_info.xml','widget_prayer_focus_info.xml',
    'widget_prayer_strip_info.xml',
    'widget_ring_mini_info.xml','widget_ring_premium_info.xml',
    'widget_slim_prayer_info.xml','widget_ring_square_info.xml',
    'widget_prayer_row_info.xml','widget_prayer_column_info.xml',
    'widget_next_wide_info.xml','widget_ring_list_info.xml',
    'widget_tile_countdown_info.xml','widget_tile_time_info.xml','widget_ring_tile_info.xml',
  ],
};
// Day/night aliases (`*_auto` layouts/drawables) and picker descriptions.
// Android 12+ launchers resolve them at inflation, so a system dark-mode
// switch repaints widgets without waking the app. Own file names avoid
// clobbering the Expo-generated strings.xml/colors.xml.
const QUALIFIED_VALUES=[
  {from:'widget_values.xml',dir:'values',to:'camideyiz_widget.xml'},
  {from:'widget_values_night.xml',dir:'values-night',to:'camideyiz_widget.xml'},
];

function withReceiver(config){
  return withAndroidManifest(config,async cfg=>{
    const manifest=cfg.modResults.manifest;
    manifest['uses-permission']??=[];
    if(!manifest['uses-permission'].some(p=>p.$?.['android:name']===PERMISSION)){
      manifest['uses-permission'].push({$:{'android:name':PERMISSION}});
    }
    const application=manifest.application?.[0];
    if(!application)throw new Error('Android application manifest not generated');
    application.receiver??=[];
    const intentFilters=[
      {'action':[
        {'$':{'android:name':'android.intent.action.BOOT_COMPLETED'}},
        {'$':{'android:name':'android.intent.action.TIME_SET'}},
        {'$':{'android:name':'android.intent.action.TIMEZONE_CHANGED'}},
        {'$':{'android:name':'android.intent.action.MY_PACKAGE_REPLACED'}},
        // Re-arm the boundary alarm as exact as soon as access is granted.
        {'$':{'android:name':'android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED'}},
      ]},
    ];
    const entry=application.receiver.find(r=>r.$?.['android:name']===RECEIVER);
    if(!entry){
      application.receiver.push({
        $:{'android:name':RECEIVER,'android:exported':'false'},
        'intent-filter':intentFilters,
      });
    }else{
      entry.$['android:exported']='false';
      entry['intent-filter']=intentFilters;
    }
    // Native providers retain the old component FQCNs so existing pinned
    // widgets survive an in-place APK upgrade. The Expo Android renderer is
    // intentionally disabled in app.json; iOS WidgetKit remains enabled.
    for(const item of PROVIDERS){
      const providerName='biz.camideyiz.app.'+item.name;
      const declared=x=>x.$?.['android:name']===providerName||
        x.$?.['android:name']==='.'+item.name;
      // Prebuild updates the manifest in place: drop a hidden family an
      // earlier build declared.
      if(item.hidden){
        application.receiver=application.receiver.filter(x=>!declared(x));
        continue;
      }
      const provider={
        $:{'android:name':providerName,'android:exported':'true',
          'android:label':item.title},
        'intent-filter':[{'action':[{
          $:{'android:name':'android.appwidget.action.APPWIDGET_UPDATE'},
        }]}],
        'meta-data':[{$:{'android:name':'android.appwidget.provider',
          'android:resource':'@xml/'+item.info}}],
      };
      const idx=application.receiver.findIndex(declared);
      if(idx<0)application.receiver.push(provider);
      else application.receiver[idx]=provider;
    }
    return cfg;
  });
}

function withRegistration(config){
  return withMainApplication(config,cfg=>{
    const source=cfg.modResults.contents;
    if(cfg.modResults.language!=='kt'&&!source.includes('PackageList(this).packages.apply')){
      throw new Error('Android widget bridge requires current Kotlin MainApplication template');
    }
    let rewritten=source;
    const imp='import '+PACKAGE+'.CamideyizWidgetPackage';
    if(!rewritten.includes(imp)){
      rewritten=rewritten.replace(/^(package\s+[^\r\n]+\r?\n)/m,'$1\n'+imp+'\n');
    }
    const needle='PackageList(this).packages.apply {';
    if(!rewritten.includes('add(CamideyizWidgetPackage())')){
      if(!rewritten.includes(needle))
        throw new Error('Cannot safely locate React PackageList registration');
      rewritten=rewritten.replace(needle,needle+'\n          add(CamideyizWidgetPackage())');
    }
    cfg.modResults.contents=rewritten;
    return cfg;
  });
}

function withSources(config){
  return withDangerousMod(config,['android',async cfg=>{
    const srcRoot=path.join(cfg.modRequest.platformProjectRoot,'app','src','main');
    const javaRoot=path.join(srcRoot,'java','biz','camideyiz','app');
    const target=path.join(javaRoot,'widget');
    await fs.mkdir(target,{recursive:true});
    for(const file of FILES){
      await fs.copyFile(path.join(__dirname,'widget-native',file),
        path.join(target,file));
    }
    await fs.mkdir(javaRoot,{recursive:true});
    for(const item of PROVIDERS){
      const file=item.name+'.java';
      await fs.copyFile(path.join(__dirname,'widget-native',file),
        path.join(javaRoot,file));
    }
    // Retain the EXACT supplied dimensional PNG, byte-for-byte.
    // Android drawable-nodpi avoids launcher density scaling artifacts.
    const logoTarget=path.join(srcRoot,'res','drawable-nodpi');
    await fs.mkdir(logoTarget,{recursive:true});
    await fs.copyFile(
      path.join(__dirname,'..','assets','camideyiz-original-symbol.png'),
      path.join(logoTarget,'widget_brand_symbol.png'),
    );
    // Theme-specific transparent brand marks (mark + integrated camideyiz.biz
    // wordmark as ONE image, never a TextView), derived from the approved icon
    // by scripts/build-widget-marks.mjs. Dark: glowing cyan; light: deep azure.
    for(const theme of ['dark','light']){
      await fs.copyFile(
        path.join(__dirname,'..','assets','widget-mark-'+theme+'.png'),
        path.join(logoTarget,'widget_brand_mark_'+theme+'.png'),
      );
    }
    for(const [dir,files] of Object.entries(RESOURCES)){
      const targetDir=path.join(srcRoot,'res',dir);
      await fs.mkdir(targetDir,{recursive:true});
      for(const file of files){
        await fs.copyFile(path.join(__dirname,'widget-native',file),
          path.join(targetDir,file));
      }
    }
    for(const item of QUALIFIED_VALUES){
      const targetDir=path.join(srcRoot,'res',item.dir);
      await fs.mkdir(targetDir,{recursive:true});
      await fs.copyFile(path.join(__dirname,'widget-native',item.from),
        path.join(targetDir,item.to));
    }
    return cfg;
  }]);
}

module.exports=function withWidgetBoundaryBridge(config){
  return withSources(withRegistration(withReceiver(config)));
};
