import {Linking,Pressable,Share,StyleSheet,Text,View} from 'react-native';
import {METNO_LICENSE_URL,PRAYER_KEYS,TANZIL_URL} from '@camideyiz/core';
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
  return <Page title="Menü ve Ayarlar" subtitle="Görünüm, namaz vakitleri ve bildirimler.">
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
        Camideyiz Biz · Namaz vakitleri, kıble, camiler ve günlük içerikler.
      </Text>
      <Pressable accessibilityRole="button" style={[styles.share,{backgroundColor:colors.soft}]}
        onPress={()=>Share.share({message:'Camideyiz Biz — namaz vakitleri ve içerik deneyimi.'}).catch(()=>undefined)}>
        <Feather name="share-2" color={colors.emerald} size={16}/>
        <Text style={{color:colors.text,fontWeight:'700',fontSize:13}}>Uygulamayı paylaş</Text>
      </Pressable>
      {/* CC BY 4.0 credit MET Norway's terms ask for, on a page of its own
          that is easy to reach (its FAQ), never on the weather screen. */}
      <Pressable accessibilityRole="link"
        accessibilityLabel="Hava durumu verileri MET Norway'den, CC BY 4.0 lisansı. Lisansı açmak için dokun."
        onPress={()=>{void Linking.openURL(METNO_LICENSE_URL).catch(()=>undefined);}}
        style={styles.credit}>
        <Feather name="cloud" color={colors.muted} size={14}/>
        <Text style={{flex:1,fontSize:11.5,lineHeight:17,color:colors.muted}}>
          Hava durumu verileri MET Norway'den alınır (CC BY 4.0) ve uygulamada düzenlenerek gösterilir.
        </Text>
      </Pressable>
      {/* Tanzil's terms: its Quran text is used verbatim, with its source
          named and linked (the in-app Qur'an, Âyetü'l-Kürsî in the tesbihat). */}
      <Pressable accessibilityRole="link"
        accessibilityLabel="Kur'an-ı Kerim'in Arapça metni Tanzil Projesi'nden, meali Diyanet İşleri meali. Siteyi açmak için dokun."
        onPress={()=>{void Linking.openURL(TANZIL_URL).catch(()=>undefined);}}
        style={styles.credit}>
        <Feather name="book-open" color={colors.muted} size={14}/>
        <Text style={{flex:1,fontSize:11.5,lineHeight:17,color:colors.muted}}>
          Kur’an-ı Kerim'in Arapça metni Tanzil Projesi'nden (tanzil.net) değiştirilmeden alınmıştır; meali Diyanet İşleri mealidir.
        </Text>
      </Pressable>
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
  credit:{flexDirection:'row',alignItems:'flex-start',gap:8,paddingTop:2},
  share:{minHeight:47,borderRadius:13,flexDirection:'row',justifyContent:'center',alignItems:'center',gap:8},
});
