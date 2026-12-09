import {Pressable,Share,StyleSheet,Text,View} from 'react-native';
import {PRAYER_KEYS} from '@camideyiz/core';
import {usePrayerPalette} from '@/features/prayer/prayerPaletteStore';
import {Feather} from '@expo/vector-icons';
import {router} from 'expo-router';
import {Page,Panel} from '@/components/Page';
import {useAppTheme} from '@/theme/ThemeProvider';
import type {ThemeMode} from '@/theme/tokens';

/** Owner (08.12.2026, Notlar-2 §1): Açık and Koyu, nothing else. */
const modes:{value:ThemeMode;title:string;icon:'sun'|'moon'}[]=[
  {value:'light',title:'Açık',icon:'sun'},
  {value:'dark',title:'Koyu',icon:'moon'},
];
export default function MoreScreen(){
  const {colors,mode,setMode}=useAppTheme();
  const prayerPalette=usePrayerPalette();
  // Notlar-3 §9 (owner, 09.12.2026): "Ayarlar ve Açıklamalar".
  return <Page title="Ayarlar ve Açıklamalar" subtitle="Görünüm ve bildirim ayarları, widgetlar">
    <Panel>
      <View style={styles.heading}>
        <Feather name="sun" size={19} color={colors.gold}/>
        <Text style={[styles.headingText,{color:colors.text}]}>Görünüm</Text>
      </View>
      <View style={{flexDirection:'row',gap:8}}>
        {modes.map(item=><Pressable key={item.value} onPress={()=>setMode(item.value)}
          accessibilityRole="button" accessibilityState={{selected:mode===item.value}}
          accessibilityLabel={item.title+' görünüm'}
          style={[styles.mode,{
            borderColor:mode===item.value?colors.gold:colors.border,
            backgroundColor:mode===item.value?colors.soft:colors.canvas,
          }]}>
          <Feather name={item.icon} color={mode===item.value?colors.gold:colors.text} size={19}/>
          <Text numberOfLines={1} style={{color:colors.text,fontSize:13,fontWeight:'800'}}>{item.title}</Text>
        </Pressable>)}
      </View>
      {/* Owner (04.12.2026): each prayer's colour on the dial, as one likes;
          (08.12.2026, Notlar-2 §2) named for the whole dial: Çember Ayarları. */}
      <Pressable accessibilityRole="button" accessibilityLabel="Çember ayarlarını aç"
        onPress={()=>router.push('/prayer-colors')}
        style={({pressed})=>[styles.colors,{borderColor:colors.border,
          backgroundColor:pressed?colors.elevated:colors.canvas}]}>
        <View style={styles.colorDots}>
          {PRAYER_KEYS.map(key=><View key={key} style={[styles.colorDot,{backgroundColor:prayerPalette[key],
            borderColor:colors.canvas}]}/>)}
        </View>
        <View style={{flex:1,gap:2}}>
          <Text style={{color:colors.text,fontSize:14,fontWeight:'800'}}>Çember Ayarları</Text>
          <Text style={{color:colors.muted,fontSize:11,lineHeight:16}}>Şekil, renkler, kartlar ve yazılar</Text>
        </View>
        <Feather name="chevron-right" size={18} color={colors.gold}/>
      </Pressable>
    </Panel>
    {/* Owner (08.12.2026, Notlar-2 §10): Bildirimler and Widgetlar are two
        headings, Widgetlar after Bildirimler (§12). */}
    <Panel>
      <View style={styles.heading}>
        <Feather name="bell" size={19} color={colors.gold}/>
        <Text style={[styles.headingText,{color:colors.text}]}>Bildirimler</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Bildirimleri yönet"
        onPress={()=>router.push('/companion')}
        style={[styles.share,{backgroundColor:colors.soft}]}>
        <Feather name="bell" size={18} color={colors.emerald}/>
        <View style={{flex:1,gap:4}}>
          <Text style={{color:colors.text,fontSize:14,fontWeight:'800'}}>Vakit, ezan ve ayet bildirimleri</Text>
          <Text style={{color:colors.muted,fontSize:11,lineHeight:17}}>
            Hatırlatmalar, bildirim sesi ve duyurular
          </Text>
        </View>
        <Feather name="chevron-right" size={19} color={colors.gold}/>
      </Pressable>
    </Panel>
    <Panel>
      <View style={styles.heading}>
        <Feather name="grid" size={19} color={colors.gold}/>
        <Text style={[styles.headingText,{color:colors.text}]}>Widgetlar</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Ana ekran widgetlarını gör"
        onPress={()=>router.push('/widgets')}
        style={[styles.share,{backgroundColor:colors.soft}]}>
        <Feather name="smartphone" size={18} color={colors.emerald}/>
        <View style={{flex:1,gap:4}}>
          <Text style={{color:colors.text,fontSize:14,fontWeight:'800'}}>Ana ekran widgetları</Text>
          <Text style={{color:colors.muted,fontSize:11,lineHeight:17}}>
            Boyutları, farkları ve nasıl eklenecekleri
          </Text>
        </View>
        <Feather name="chevron-right" size={19} color={colors.gold}/>
      </Pressable>
    </Panel>
    <Panel>
      <View style={styles.heading}>
        <Feather name="info" size={19} color={colors.gold}/>
        <Text style={[styles.headingText,{color:colors.text}]}>Uygulama hakkında</Text>
      </View>
      <Text style={{fontSize:12,lineHeight:20,color:colors.muted}}>
        Camideyiz Biz · Namaz vakitleri, günlük ayet ve hadis, zikir ve dualar, kerahet açıklamaları, kıble, galeri.
      </Text>
      <Pressable accessibilityRole="button" style={[styles.share,{backgroundColor:colors.soft}]}
        onPress={()=>Share.share({message:'Camideyiz Biz — namaz vakitleri ve içerik deneyimi.'}).catch(()=>undefined)}>
        <Feather name="share-2" color={colors.emerald} size={16}/>
        <Text style={{color:colors.text,fontWeight:'700',fontSize:13}}>Uygulamayı paylaş</Text>
      </Pressable>
      {/* Notlar-3 §9 (owner, 09.12.2026): no data-source lines in Ayarlar.
          The credits the licences ask for sit at the foot of the page that
          shows the data: the weather screen and the Qur'an's sura list. */}
    </Panel>
  </Page>;
}
const styles=StyleSheet.create({
  heading:{flexDirection:'row',alignItems:'center',gap:10},
  headingText:{fontSize:17,fontWeight:'700',fontFamily:'serif'},
  mode:{flex:1,minWidth:0,minHeight:68,alignItems:'center',justifyContent:'center',gap:6,borderRadius:14,
    borderWidth:1.3,paddingHorizontal:4},
  colors:{flexDirection:'row',alignItems:'center',gap:12,borderWidth:1,borderRadius:14,padding:12},
  colorDots:{flexDirection:'row'},
  colorDot:{width:18,height:18,borderRadius:9,borderWidth:2,marginLeft:-5},
  share:{minHeight:47,borderRadius:13,flexDirection:'row',justifyContent:'center',alignItems:'center',gap:8},
});
