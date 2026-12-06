import {useEffect,useState} from 'react';
import {
  Image,Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Feather} from '@expo/vector-icons';
import {router,useLocalSearchParams} from 'expo-router';
import {useAppTheme} from '@/theme/ThemeProvider';
import {KerahatSettingsPanel} from '@/features/prayer/KerahatSettingsPanel';
import posterIntegrity from '../../assets/kerahat/poster-integrity.json';

/**
 * Pixel-identical lossless WebP copies of the owner's PNG teaching posters
 * (renewed 03.12.2026). Never edit, recolour, crop, cover or redraw the
 * poster pixels/text. Their size comes from the verified manifest.
 *
 * Owner (03.12.2026): no zoom. The poster is shown whole, as wide as the
 * screen allows, and the page simply scrolls; a touch on it does nothing.
 */
const POSTERS={
  heavy:require('../../assets/kerahat/agir-kerahat.webp'),
  light:require('../../assets/kerahat/hafif-kerahat.webp'),
} as const;
const ORIGINAL_WIDTH=posterIntegrity.width;
const ORIGINAL_HEIGHT=posterIntegrity.height;
/** The posters' ivory paper: no grey flash while one decodes. */
const PAPER='#F6F3E7';
/** Owner (06.12.2026): the kerahet settings are the third tab, "Ayarlar",
 * beside the two guides (no longer under Diğer). */
type Tab='heavy'|'light'|'settings';
const TABS:readonly {key:Tab;label:string;tint:string}[]=[
  {key:'heavy',label:'Ağır Kerahet',tint:'#8F3A42'},
  {key:'light',label:'Hafif Kerahet',tint:'#116D71'},
  {key:'settings',label:'Ayarlar',tint:'#8A6526'},
];
const tabOf=(value:string|undefined):Tab=>value==='light'||value==='settings'?value:'heavy';

export default function KerahatGuideScreen(){
  const params=useLocalSearchParams<{tab?:string}>();
  const [tab,setTab]=useState<Tab>(tabOf(params.tab));
  const {width}=useWindowDimensions();
  const {colors}=useAppTheme();

  useEffect(()=>{
    setTab(tabOf(params.tab));
  },[params.tab]);

  // The whole poster at the screen's width; a tablet gets a readable column.
  const posterWidth=Math.max(1,Math.min(560,width-28));
  const posterHeight=posterWidth*ORIGINAL_HEIGHT/ORIGINAL_WIDTH;
  const selected=tab==='heavy'
    ?'Ağır Kerahet Vakitleri':'Hafif Kerahet Vakitleri';

  // Expo resolves dimensions for bundled images; anything but the verified
  // posters is never shown. Release builds also enforce their SHA-256 hashes.
  const metadata=tab==='settings'?null:Image.resolveAssetSource(POSTERS[tab]);
  const posterReady=metadata?.width===ORIGINAL_WIDTH &&
    metadata?.height===ORIGINAL_HEIGHT;

  return <SafeAreaView edges={['top','bottom']}
    style={[styles.screen,{backgroundColor:colors.canvas}]}>
    <View style={[styles.top,{borderBottomColor:colors.border}]}>
      <Pressable onPress={()=>router.back()}
        accessibilityRole="button" accessibilityLabel="Geri dön"
        style={[styles.back,{borderColor:colors.border,
          backgroundColor:colors.surface}]}>
        <Feather name="arrow-left" color={colors.text} size={21}/>
      </Pressable>
      <View style={styles.heading}>
        <Text style={[styles.title,{color:colors.text}]}>Kerahet Vakitleri</Text>
        <Text style={[styles.subtitle,{color:colors.muted}]}>
          Ağır ve hafif kerahet rehberi, ayarlar
        </Text>
      </View>
    </View>

    <View accessibilityRole="tablist"
      style={[styles.tabs,{backgroundColor:colors.surface,
        borderColor:colors.border}]}>
      {TABS.map(item=>{
        const active=tab===item.key;
        return <Pressable key={item.key} accessibilityRole="tab"
          accessibilityState={{selected:active}}
          onPress={()=>setTab(item.key)}
          style={[styles.tab,{
            backgroundColor:active?item.tint:'transparent',
          }]}>
          <Text style={[styles.tabText,{
            color:active?'#FFF9ED':colors.text,
          }]}>{item.label}</Text>
        </Pressable>;
      })}
    </View>

    {tab==='settings'?<ScrollView key={tab} showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.settings}>
      <KerahatSettingsPanel/>
    </ScrollView>:<ScrollView key={tab}
      showsVerticalScrollIndicator={false}
      bounces={false}
      contentContainerStyle={styles.page}>
      <View style={[styles.imageFrame,{width:posterWidth}]}>
        {posterReady?<Image
          source={POSTERS[tab]}
          resizeMode="contain"
          accessible
          accessibilityRole="image"
          accessibilityLabel={selected}
          style={{width:posterWidth,height:posterHeight,backgroundColor:PAPER}}
        />:<View style={[styles.unavailable,{borderColor:colors.border}]}>
          <Feather name="alert-triangle" size={26} color={colors.gold}/>
          <Text style={[styles.unavailableTitle,{color:colors.text}]}>
            Görsel yüklenemedi
          </Text>
        </View>}
      </View>
    </ScrollView>}
  </SafeAreaView>;
}

const styles=StyleSheet.create({
  screen:{flex:1},
  top:{flexDirection:'row',alignItems:'center',gap:10,
    paddingHorizontal:14,paddingTop:11,paddingBottom:12,
    borderBottomWidth:1},
  back:{height:44,width:44,borderRadius:14,borderWidth:1,
    alignItems:'center',justifyContent:'center'},
  heading:{flex:1,gap:4},
  title:{fontFamily:'serif',fontSize:19,fontWeight:'800'},
  subtitle:{fontSize:10.5},
  tabs:{marginHorizontal:14,marginTop:12,marginBottom:9,
    borderRadius:16,borderWidth:1,padding:5,
    flexDirection:'row',gap:5},
  tab:{flex:1,minHeight:45,borderRadius:12,alignItems:'center',
    justifyContent:'center',paddingHorizontal:5},
  tabText:{fontSize:12,fontWeight:'800',textAlign:'center'},
  page:{alignItems:'center',paddingHorizontal:14,paddingBottom:30},
  settings:{paddingHorizontal:14,paddingTop:3,paddingBottom:30},
  imageFrame:{overflow:'hidden',backgroundColor:PAPER,
    alignItems:'center'},
  unavailable:{width:'100%',minHeight:270,borderWidth:1,
    justifyContent:'center',alignItems:'center',gap:10,padding:25},
  unavailableTitle:{fontSize:14,fontWeight:'700',textAlign:'center'},
});
