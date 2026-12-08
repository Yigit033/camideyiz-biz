import {useRef,useState,type ReactNode} from 'react';
import {
  Alert,Linking,Platform,Pressable,ScrollView,StyleSheet,Switch,Text,View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router} from 'expo-router';
import {Feather,MaterialCommunityIcons} from '@expo/vector-icons';
import {
  ALERT_LEAD_MAX,HAYYA_CLIP_SECONDS,PRAYER_KEYS,SALAVAT_AVAILABLE,VERSE_MINUTES_MAX,
  VERSE_MINUTES_MIN,voicedAdhanPrayers,
  type AlertSound,type PrayerKey,
} from '@camideyiz/core';
import {Atmosphere} from '@/components/LuxuryArtwork';
import {MinuteSlider} from '@/components/MinuteSlider';
import {useAppTheme} from '@/theme/ThemeProvider';
import {useCompanion} from '@/features/companion/CompanionProvider';
import {hayyaSoundAvailable} from '@/features/companion/notificationService';
import {isExpoGoRuntime} from '@/features/native/nativeRuntime';
import {nativeAdhanSupported,nativeAdhanStatus,openAdhanSettings}
  from '@/features/companion/nativeAdhan';
import {AdhanPanel} from '@/features/companion/AdhanPanel';
import {useAdhanPlayback} from '@/features/adhan/AdhanPlaybackProvider';

/**
 * Bildirimler (owner, Notlar-2 §10–11, 08.12.2026): its own page, apart from
 * the widgets. Namaz vakti hatırlatmaları (how they sound, and per prayer
 * time an at-time reminder and one before it, 0–60 minutes on a slider),
 * Ayet-i Kerime (a verse before and/or after each prayer time), Camideyiz
 * Biz's own messages, and the history of everything but prayer reminders.
 */
const NAMES:Record<PrayerKey,string>={
  imsak:'İmsak',gunes:'Güneş',ogle:'Öğle',ikindi:'İkindi',aksam:'Akşam',yatsi:'Yatsı',
};
const ICONS:Record<PrayerKey,keyof typeof Feather.glyphMap>={
  imsak:'moon',gunes:'sunrise',ogle:'sun',ikindi:'clock',aksam:'sunset',yatsi:'moon',
};
/** Section titles stay on one line and shrink to fit beside their control. */
const SECTION_TITLE_FIT={numberOfLines:1,adjustsFontSizeToFit:true,minimumFontScale:.65} as const;
type AudibleSound=Exclude<AlertSound,'silent'>;
const LEAD_TICKS=[0,15,30,45,60] as const;
const VERSE_TICKS=[1,15,30,45,60] as const;
const before=(minutes:number)=>minutes===0?'Yok':minutes+' dk önce';

function Check({checked,label,onPress,disabled=false}:{
  checked:boolean;label:string;onPress:()=>void;disabled?:boolean;
}){
  const {colors}=useAppTheme();
  return <Pressable accessibilityRole="checkbox" accessibilityState={{checked,disabled}}
    onPress={onPress} disabled={disabled} hitSlop={6}
    style={{flexDirection:'row',alignItems:'center',gap:8,opacity:disabled?.5:1}}>
    <Feather name={checked?'check-square':'square'} size={18} color={colors.emerald}/>
    <Text style={{color:colors.text,fontSize:12,fontWeight:'700'}}>{label}</Text>
  </Pressable>;
}

function SliderRow({title,value,min,max,ticks,format,onChange,disabled,label}:{
  title:ReactNode;value:number;min:number;max:number;ticks:readonly number[];
  format:(v:number)=>string;onChange:(v:number)=>void;disabled?:boolean;label:string;
}){
  const {colors}=useAppTheme();
  return <View style={{gap:2}}>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8}}>
      {title}
      <Text style={{color:disabled?colors.muted:colors.gold,fontSize:12,fontWeight:'800',
        fontVariant:['tabular-nums']}}>{format(value)}</Text>
    </View>
    <MinuteSlider value={value} min={min} max={max} ticks={ticks} format={format}
      onChange={onChange} disabled={disabled} label={label}/>
  </View>;
}

export default function NotificationsScreen(){
  const {colors}=useAppTheme();
  const companion=useCompanion();
  const preview=useAdhanPlayback();
  const {settings,permission,sync,ready}=companion;
  const announcement=companion.announcement;
  const [working,setWorking]=useState(false);
  // One source of truth: the provider tracks Android "Alarms & reminders"
  // access, refreshes it on return from Settings and re-arms reminders.
  const exactAlarms=companion.exactAlarms;
  const exactMissing=Platform.OS==='android'&&exactAlarms===false;
  // The full ezan is native Android playback; Expo Go and iOS never offer it.
  const adhanAvailable=Platform.OS==='android'&&!isExpoGoRuntime();
  const hayyaAvailable=hayyaSoundAvailable();
  const voicedNow=new Set<PrayerKey>(voicedAdhanPrayers(settings));
  const audible=settings.sound!=='silent';
  // Sesli brings back the last sound chosen this visit.
  const lastAudible=useRef<AudibleSound>(settings.sound!=='silent'?settings.sound
    :hayyaAvailable?'hayya':'default');
  if(settings.sound!=='silent')lastAudible.current=settings.sound;
  const SOUNDS:readonly {id:AudibleSound;title:string;detail:string;shown:boolean;
    icon:keyof typeof MaterialCommunityIcons.glyphMap}[]=[
    {id:'hayya',title:'Hayye ale’s-salâh',detail:'Vakit girince ezandan',
      shown:hayyaAvailable,icon:'account-voice'},
    {id:'salavat',title:'Salavat',detail:'Vakit girince salavat',
      shown:SALAVAT_AVAILABLE,icon:'star-crescent'},
    {id:'default',title:'Telefonun bildirim sesi',detail:'Telefonunda seçili ses',
      shown:true,icon:'bell-ring-outline'},
    {id:'adhan',title:'Ezan',detail:'Seçtiğin vakitlerde tam ezan okunur',
      shown:adhanAvailable,icon:'mosque'},
  ];

  const openExactAccess=()=>void companion.requestExactAlarms().catch(()=>
    openAdhanSettings('exact').catch(()=>
      Alert.alert('Ayar açılamadı','Uygulama izinlerinden “Alarmlar ve hatırlatıcılar” iznini aç.')));
  const askExactAlarms=(reason:'notifications'|'adhan')=>{
    Alert.alert(reason==='adhan'?'Ezan için bir izin kaldı':'Dakikası dakikasına teslim',
      reason==='adhan'
        ?'Ezanın vaktinde okunması için “Alarmlar ve hatırlatıcılar” iznini aç.'
        :'Bildirimlerin tam vaktinde gelmesi için “Alarmlar ve hatırlatıcılar” iznini aç.',
      [{text:'Daha sonra',style:'cancel'},{text:'İzni aç',onPress:openExactAccess}]);
  };
  const askPermission=()=>Alert.alert('Bildirim izni gerekli',
    'Bildirimler için telefon ayarlarından bildirim izni ver.',
    [{text:'Kapat'},{text:'Sistem ayarları',onPress:()=>void Linking.openSettings()}]);
  const selectSound=async(choice:AlertSound)=>{
    if(choice!=='adhan'){companion.setSound(choice);return;}
    if(!nativeAdhanSupported){
      Alert.alert('Ezan bu cihazda okunamıyor','Bildirim sesini seçebilirsin.');
      return;
    }
    // Choosing the ezan turns reminders on: an ezan chosen while they were
    // off used to change nothing that could ever play.
    if(!await companion.chooseAdhan()){
      Alert.alert('Bildirim izni gerekli','Ezan için bildirim iznini aç.',
        [{text:'Kapat',style:'cancel'},
         {text:'Ayarları aç',onPress:()=>void openAdhanSettings('notifications')
           .catch(()=>Linking.openSettings())}]);
      return;
    }
    // Ask right away when the one permission the ezan cannot work without
    // is missing (Android 14+ denies it by default on a fresh install).
    const native=await nativeAdhanStatus().catch(()=>null);
    if(native?.supported&&!native.exactPermission)askExactAlarms('adhan');
  };
  const toggleMaster=async(next:boolean)=>{
    setWorking(true);
    try{
      const ok=await companion.setEnabled(next);
      if(!ok)askPermission();
      else if(next&&exactMissing)askExactAlarms('notifications');
    }finally{setWorking(false);}
  };
  const toggleVerses=async(next:boolean)=>{
    setWorking(true);
    try{if(!await companion.setVersesEnabled(next))askPermission();}
    finally{setWorking(false);}
  };
  const hearingHayya=preview.clipping&&(preview.playing||preview.starting);
  const listenHayya=()=>{
    if(hearingHayya){preview.pause();return;}
    void preview.playClip(HAYYA_CLIP_SECONDS.start,HAYYA_CLIP_SECONDS.end);
  };

  return <SafeAreaView edges={['top']} style={{flex:1,backgroundColor:colors.canvas}}>
    <Atmosphere dark={colors.isDark}/>
    <ScrollView showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Geri dön"
          onPress={()=>router.back()} style={[styles.back,{backgroundColor:colors.surface,borderColor:colors.border}]}>
          <Feather name="arrow-left" size={20} color={colors.text}/>
        </Pressable>
        <View style={{flex:1,gap:4}}>
          <Text style={{fontFamily:'serif',fontSize:28,fontWeight:'700',color:colors.text}}>
            Bildirimler
          </Text>
          <Text style={{fontSize:11,color:colors.muted,lineHeight:17}}>
            Namaz vakitleri, ayetler ve duyurular
          </Text>
        </View>
      </View>

      <View style={[styles.panel,{backgroundColor:colors.surface,borderColor:colors.border}]}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionLead}>
            <Feather name="bell" size={21} color={colors.gold}/>
            <Text {...SECTION_TITLE_FIT} style={[styles.sectionTitle,{color:colors.text}]}>
              Namaz Vakti Hatırlatmaları
            </Text>
          </View>
          <Switch
            value={settings.enabled}
            disabled={!ready||working}
            onValueChange={v=>void toggleMaster(v)}
            accessibilityLabel="Namaz vakti bildirimlerini etkinleştir"
            trackColor={{false:colors.border,true:colors.emerald}}
            thumbColor={settings.enabled?'#F5D6A4':'#FFFFFF'}/>
        </View>
        <Text style={{fontSize:11,color:colors.muted,lineHeight:18}}>
          Vakit girdiğinde ya da öncesindeki hatırlatmalar
        </Text>
        <View style={{gap:9}}>
          <Text style={{fontSize:13,color:colors.text,fontWeight:'800'}}>Bildirim nasıl gelsin?</Text>
          <View accessibilityRole="radiogroup"
            style={[styles.segment,{backgroundColor:colors.soft,borderColor:colors.border}]}>
            {([['audible','Sesli','volume-2'],['silent','Sessiz','volume-x']] as const).map(([id,label,icon])=>{
              const selected=id==='silent'?!audible:audible;
              return <Pressable key={id} accessibilityRole="radio" accessibilityState={{selected}}
                accessibilityLabel={label}
                onPress={()=>void selectSound(id==='silent'?'silent':lastAudible.current)}
                style={[styles.soundOption,{
                  backgroundColor:selected?colors.accentStrong:'transparent',
                  borderColor:selected?colors.gold:'transparent'}]}>
                <Feather name={icon} size={16} color={selected?'#FFFFFF':colors.gold}/>
                <Text style={{fontSize:12.5,fontWeight:'800',
                  color:selected?'#FFFFFF':colors.text}}>{label}</Text>
              </Pressable>;
            })}
          </View>
          {audible?<View accessibilityRole="radiogroup" style={{gap:7}}>
            {SOUNDS.filter(sound=>sound.shown).map(sound=>{
              const selected=settings.sound===sound.id;
              return <Pressable key={sound.id} accessibilityRole="radio"
                accessibilityState={{selected}} accessibilityLabel={sound.title+', '+sound.detail}
                onPress={()=>void selectSound(sound.id)}
                style={[styles.soundCard,{backgroundColor:selected?colors.soft:colors.surface,
                  borderColor:selected?colors.gold:colors.border}]}>
                <Feather name={selected?'check-circle':'circle'} size={18}
                  color={selected?colors.gold:colors.muted}/>
                <MaterialCommunityIcons name={sound.icon} size={19} color={colors.gold}/>
                <View style={{flex:1,gap:2}}>
                  <Text style={{fontSize:12.5,fontWeight:'800',color:colors.text}}>{sound.title}</Text>
                  <Text style={{fontSize:10.5,color:colors.muted}}>{sound.detail}</Text>
                </View>
                {sound.id==='hayya'?<Pressable accessibilityRole="button"
                  accessibilityLabel={hearingHayya?'Dinlemeyi durdur':'Hayye ale’s-salâh sesini dinle'}
                  onPress={listenHayya} hitSlop={6}
                  style={[styles.listen,{borderColor:colors.gold,
                    backgroundColor:hearingHayya?colors.accentStrong:colors.surface}]}>
                  <Feather name={hearingHayya?'square':'play'} size={13}
                    color={hearingHayya?'#FFFFFF':colors.gold}/>
                  <Text style={{fontSize:11,fontWeight:'800',
                    color:hearingHayya?'#FFFFFF':colors.text}}>{hearingHayya?'Durdur':'Dinle'}</Text>
                </Pressable>:null}
              </Pressable>;
            })}
          </View>:null}
          {settings.sound==='adhan'&&nativeAdhanSupported
            ?<AdhanPanel onAskExact={openExactAccess}/>:null}
        </View>
        {sync.error?<Text style={{fontSize:11,color:'#D17E70'}}>
          Uyarı: {sync.error}
        </Text>:null}
        <View style={{gap:11}}>
          {PRAYER_KEYS.map(key=>{
            const rule=settings.rules[key],label=NAMES[key];
            const open=settings.enabled&&rule.enabled;
            return <View key={key} style={[styles.ruleCard,{
              borderColor:colors.border,backgroundColor:colors.soft}]}>
              <View style={{flexDirection:'row',alignItems:'center',gap:9}}>
                <View style={[styles.prayerIcon,{backgroundColor:colors.surface}]}>
                  <Feather name={ICONS[key]} size={17} color={colors.gold}/>
                </View>
                <Text style={{flex:1,color:colors.text,fontSize:14,fontWeight:'800'}}>{label}</Text>
                <Switch
                  accessibilityLabel={label+' bildirimini aç veya kapat'}
                  value={rule.enabled} disabled={!settings.enabled}
                  onValueChange={v=>companion.setRule(key,{enabled:v})}
                  trackColor={{false:colors.border,true:colors.emerald}}
                  thumbColor={rule.enabled?'#F4D49C':'#FFFFFF'}/>
              </View>
              {open?<View style={{gap:10,marginTop:3}}>
                <Check checked={rule.atTime} onPress={()=>companion.setRule(key,{atTime:!rule.atTime})}
                  label={key==='gunes'?'Güneş doğduğunda hatırlat'
                    :voicedNow.has(key)?'Vakit girdiğinde ezan okunsun':'Vakit girdiğinde hatırlat'}/>
                <SliderRow value={rule.minutesBefore} min={0} max={ALERT_LEAD_MAX} ticks={LEAD_TICKS}
                  format={before} onChange={minutesBefore=>companion.setRule(key,{minutesBefore})}
                  label={label+' öncesinde hatırlatma'}
                  title={<Text style={{color:colors.text,fontSize:12,fontWeight:'700'}}>
                    Öncesinde hatırlatma
                  </Text>}/>
                {!rule.atTime&&rule.minutesBefore===0?<Text style={{fontSize:10,color:'#D09660'}}>
                  Bu vakit için hiçbir uyarı seçilmedi.
                </Text>:null}
              </View>:null}
            </View>;
          })}
        </View>
        {Platform.OS==='android'&&!isExpoGoRuntime()?<View style={[styles.note,{
          backgroundColor:colors.soft,borderColor:exactMissing?'#CE8C67':colors.border,
        }]}>
          <Feather name={exactMissing?'alert-triangle':'clock'} size={18}
            color={exactMissing?'#C68049':colors.emerald}/>
          <View style={{flex:1,gap:6}}>
            <Text style={{color:colors.text,fontSize:11,fontWeight:'800'}}>
              {exactMissing?'Bildirimler birkaç dakika gecikebilir':'Zamanında teslim'}
            </Text>
            <Text style={{color:colors.muted,fontSize:10,lineHeight:16}}>
              {exactMissing
                ?'Tam vaktinde gelmesi için “Alarmlar ve hatırlatıcılar” iznini aç.'
                :settings.precise
                  ?'Bildirimler tam dakikasında gelir; durum çubuğunda alarm simgesi görünür.'
                  :'Bazı telefonlarda bildirimler birkaç dakika gecikebilir.'}
            </Text>
            {exactMissing?<Pressable accessibilityRole="button"
              onPress={()=>askExactAlarms(settings.sound==='adhan'?'adhan':'notifications')}
              style={{paddingVertical:6}}>
              <Text style={{color:colors.emerald,fontSize:11,fontWeight:'800'}}>
                Alarmlar ve hatırlatıcılar iznini aç
              </Text>
            </Pressable>:<View style={{flexDirection:'row',alignItems:'center',gap:8}}>
              <Text style={{flex:1,color:colors.text,fontSize:11,fontWeight:'700'}}>
                Dakikası dakikasına (önerilir)
              </Text>
              <Switch value={settings.precise} disabled={!settings.enabled}
                accessibilityLabel="Bildirimleri alarm saati önceliğiyle dakikası dakikasına kur"
                onValueChange={v=>companion.setPrecise(v)}
                trackColor={{false:colors.border,true:colors.emerald}}
                thumbColor={settings.precise?'#F4D49C':'#FFFFFF'}/>
            </View>}
          </View>
        </View>:null}
      </View>

      <View style={[styles.panel,{backgroundColor:colors.surface,borderColor:colors.border}]}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionLead}>
            <MaterialCommunityIcons name="book-open-page-variant-outline" size={21} color={colors.gold}/>
            <Text {...SECTION_TITLE_FIT} style={[styles.sectionTitle,{color:colors.text}]}>
              Ayet-i Kerime
            </Text>
          </View>
          <Switch
            value={settings.verses.enabled}
            disabled={!ready||working}
            onValueChange={v=>void toggleVerses(v)}
            accessibilityLabel="Ayet-i Kerime bildirimlerini etkinleştir"
            trackColor={{false:colors.border,true:colors.emerald}}
            thumbColor={settings.verses.enabled?'#F5D6A4':'#FFFFFF'}/>
        </View>
        <Text style={{fontSize:11,color:colors.muted,lineHeight:18}}>
          Vakitten önce ya da sonra bir ayet ve meali
        </Text>
        <View style={{gap:11}}>
          {PRAYER_KEYS.map(key=>{
            const rule=settings.verses.rules[key],label=NAMES[key];
            const open=settings.verses.enabled&&rule.enabled;
            const after=(minutes:number)=>minutes+' dk sonra';
            return <View key={key} style={[styles.ruleCard,{
              borderColor:colors.border,backgroundColor:colors.soft}]}>
              <View style={{flexDirection:'row',alignItems:'center',gap:9}}>
                <View style={[styles.prayerIcon,{backgroundColor:colors.surface}]}>
                  <Feather name={ICONS[key]} size={17} color={colors.gold}/>
                </View>
                <Text style={{flex:1,color:colors.text,fontSize:14,fontWeight:'800'}}>{label}</Text>
                <Switch
                  accessibilityLabel={label+' için ayet bildirimini aç veya kapat'}
                  value={rule.enabled} disabled={!settings.verses.enabled}
                  onValueChange={v=>companion.setVerseRule(key,{enabled:v})}
                  trackColor={{false:colors.border,true:colors.emerald}}
                  thumbColor={rule.enabled?'#F4D49C':'#FFFFFF'}/>
              </View>
              {open?<View style={{gap:10,marginTop:3}}>
                <SliderRow value={rule.beforeMinutes} min={VERSE_MINUTES_MIN} max={VERSE_MINUTES_MAX}
                  ticks={VERSE_TICKS} format={before} disabled={!rule.before}
                  onChange={beforeMinutes=>companion.setVerseRule(key,{beforeMinutes})}
                  label={label+' vaktinden önce ayet'}
                  title={<Check checked={rule.before} label="Önce"
                    onPress={()=>companion.setVerseRule(key,{before:!rule.before})}/>}/>
                <SliderRow value={rule.afterMinutes} min={VERSE_MINUTES_MIN} max={VERSE_MINUTES_MAX}
                  ticks={VERSE_TICKS} format={after} disabled={!rule.after}
                  onChange={afterMinutes=>companion.setVerseRule(key,{afterMinutes})}
                  label={label+' vaktinden sonra ayet'}
                  title={<Check checked={rule.after} label="Sonra"
                    onPress={()=>companion.setVerseRule(key,{after:!rule.after})}/>}/>
                {!rule.before&&!rule.after?<Text style={{fontSize:10,color:'#D09660'}}>
                  Önce ya da Sonra’yı seç.
                </Text>:null}
              </View>:null}
            </View>;
          })}
        </View>
      </View>

      <View style={[styles.panel,{backgroundColor:colors.surface,borderColor:colors.border}]}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionLead}>
            <MaterialCommunityIcons name="bullhorn-outline" size={20} color={colors.gold}/>
            <Text numberOfLines={2} style={[styles.sectionTitle,{color:colors.text,fontSize:16}]}>
              Cami Buluşmaları, Duyurular, Programlar
            </Text>
          </View>
          <Switch
            accessibilityLabel="Cami buluşmaları, duyurular ve programlar bildirimlerini aç veya kapat"
            value={announcement.enabled}
            disabled={!announcement.ready||announcement.status==='syncing'||
              (!announcement.available&&!announcement.enabled)}
            onValueChange={next=>void announcement.setEnabled(next)}
            trackColor={{false:colors.border,true:colors.emerald}}
            thumbColor={announcement.enabled?'#F4D49C':'#FFFFFF'}/>
        </View>
        <Text style={{fontSize:11,color:colors.muted,lineHeight:18}}>
          Camideyiz Biz’in yazdığı mesajlar
        </Text>
        <View style={[styles.note,{backgroundColor:colors.soft,borderColor:colors.border}]}>
          <Feather name={announcement.status==='registered'?'check-circle':
            announcement.status==='not-configured'?'clock':'info'}
            size={18} color={colors.gold}/>
          <Text style={{flex:1,fontSize:12,fontWeight:'800',color:colors.text}}>
            {announcement.status==='registered'?'Açık':
              announcement.status==='pending-disable'?'Kapatılıyor':
              announcement.status==='not-configured'||!announcement.available?'Yakında':
              announcement.status==='error'?'Bağlanılamadı, tekrar dene':
              announcement.status==='syncing'?'Güncelleniyor…':
              'Kapalı'}
          </Text>
        </View>
        {announcement.available&&
          (announcement.enabled||announcement.status==='pending-disable')
          ?<Pressable accessibilityRole="button"
            onPress={()=>void announcement.refresh()}
            style={[styles.miniButton,{alignSelf:'flex-start',
              backgroundColor:colors.soft,borderWidth:1,borderColor:colors.border}]}>
            <Feather name="refresh-cw" size={14} color={colors.gold}/>
            <Text style={{fontSize:11,fontWeight:'800',color:colors.text}}>
              Yeniden dene
            </Text>
          </Pressable>:null}
      </View>

      <View style={[styles.panel,{backgroundColor:colors.surface,borderColor:colors.border}]}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionLead}>
            <Feather name="inbox" size={20} color={colors.gold}/>
            <Text {...SECTION_TITLE_FIT} style={[styles.sectionTitle,{color:colors.text}]}>
              Bildirim geçmişi
            </Text>
          </View>
          {companion.inbox.length?<Pressable onPress={companion.clearInbox} accessibilityRole="button">
            <Text style={{color:'#BD756C',fontSize:12,fontWeight:'700'}}>Tümünü sil</Text>
          </Pressable>:null}
        </View>
        {companion.inbox.length?
          companion.inbox.slice(0,40).map(item=>{
            const verse=item.eventKey.startsWith('ayet:');
            return <View key={item.id} style={[styles.inboxRow,{
              borderColor:colors.border,backgroundColor:colors.soft}]}>
              <Pressable accessibilityRole={item.route?'button':undefined}
                disabled={!item.route} onPress={()=>item.route&&router.push(item.route as never)}
                style={{flex:1,flexDirection:'row',gap:10,alignItems:'flex-start'}}>
                {verse?<MaterialCommunityIcons name="book-open-page-variant-outline" size={18} color={colors.gold}/>
                  :<MaterialCommunityIcons name="bullhorn-outline" size={18} color={colors.gold}/>}
                <View style={{flex:1,gap:4}}>
                  <Text style={{fontSize:12,fontWeight:'800',color:colors.text}}>{item.title}</Text>
                  <Text style={{fontSize:11,lineHeight:16,color:colors.muted}}>{item.body}</Text>
                  <Text style={{fontSize:9.5,color:colors.muted}}>
                    {new Date(item.receivedAt).toLocaleString('tr-TR')}
                  </Text>
                </View>
              </Pressable>
              <Pressable onPress={()=>companion.deleteInbox(item.id)} hitSlop={6}
                accessibilityRole="button" accessibilityLabel="Bu geçmiş kaydını sil">
                <Feather name="trash-2" size={17} color="#BF7770"/>
              </Pressable>
            </View>;
          }):
          <View style={styles.emptyInbox}>
            <Feather name="bell-off" size={25} color={colors.gold}/>
            <Text style={{fontSize:13,fontWeight:'700',color:colors.text,textAlign:'center'}}>
              Ayetler ve duyurular burada kalır
            </Text>
          </View>}
      </View>
    </ScrollView>
  </SafeAreaView>;
}
const styles=StyleSheet.create({
  content:{paddingHorizontal:16,paddingTop:15,paddingBottom:48,gap:15},
  header:{flexDirection:'row',gap:12,alignItems:'center',marginBottom:5},
  back:{height:41,width:41,borderWidth:1,borderRadius:13,alignItems:'center',justifyContent:'center'},
  panel:{borderWidth:1,borderRadius:23,padding:14,gap:15},
  sectionHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:9},
  // Takes only the width the trailing switch or button leaves (minus the
  // 9pt gap), so a long title can never run under it.
  sectionLead:{flex:1,flexDirection:'row',gap:8,alignItems:'center'},
  sectionTitle:{flexShrink:1,fontFamily:'serif',fontSize:18,fontWeight:'700'},
  note:{borderWidth:1,borderRadius:13,padding:11,flexDirection:'row',alignItems:'flex-start',gap:8},
  miniButton:{height:33,paddingHorizontal:10,borderRadius:11,
    flexDirection:'row',gap:6,alignItems:'center'},
  ruleCard:{borderWidth:1,borderRadius:16,padding:12,gap:8},
  prayerIcon:{width:33,height:33,borderRadius:12,alignItems:'center',justifyContent:'center'},
  segment:{borderWidth:1,borderRadius:15,padding:4,flexDirection:'row',gap:4},
  soundOption:{flex:1,borderWidth:1,minHeight:44,borderRadius:12,flexDirection:'row',
    alignItems:'center',justifyContent:'center',gap:6,paddingHorizontal:6},
  soundCard:{borderWidth:1,borderRadius:14,minHeight:54,paddingHorizontal:11,paddingVertical:9,
    flexDirection:'row',alignItems:'center',gap:9},
  listen:{flexDirection:'row',alignItems:'center',gap:5,borderWidth:1,borderRadius:11,
    paddingHorizontal:9,height:31},
  inboxRow:{borderWidth:1,borderRadius:14,padding:11,
    flexDirection:'row',alignItems:'flex-start',gap:10},
  emptyInbox:{alignItems:'center',gap:9,padding:22},
});
