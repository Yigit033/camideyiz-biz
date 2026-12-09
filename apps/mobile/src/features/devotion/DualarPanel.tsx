import {memo} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {Feather,MaterialCommunityIcons} from '@expo/vector-icons';
import {router} from 'expo-router';
import {EZAN_DUALARI,NAMAZ_DUALARI,QURAN_DUAS} from '@camideyiz/core';
import {OpenHandsIcon} from '@/components/OpenHandsIcon';
import {useAppTheme} from '@/theme/ThemeProvider';

/**
 * Dualar (owner, Notlar-2 §7, 08.12.2026): right under Ezanı Dinle, above
 * Kerahet Vakitleri, a three-part menu like the kerahet panel's: Ezan
 * Duaları, Namaz Duaları and Kur'an-ı Kerim'deki Dualar. The icon is open
 * palms raised in dua, never joined praying hands.
 */
const PARTS:readonly {
  tab:'ezan'|'namaz'|'kuran';label:string;count:number;a11y:string;
  icon:'mosque-outline'|'rug'|'book-open-page-variant-outline';
  dark:string;light:string;inkDark:string;inkLight:string;
}[]=[
  {tab:'ezan',label:'Ezan Duaları',count:EZAN_DUALARI.length,a11y:'Ezan dualarını aç',icon:'mosque-outline',
    dark:'#17415C',light:'#E7F5F1',inkDark:'#6CCCF7',inkLight:'#168D8B'},
  {tab:'namaz',label:'Namaz Duaları',count:NAMAZ_DUALARI.length,a11y:'Namazda okunan duaları aç',icon:'rug',
    dark:'#463C2E',light:'#F7EEDC',inkDark:'#E8C18A',inkLight:'#8A6526'},
  {tab:'kuran',label:'Kur’an’daki Dualar',count:QURAN_DUAS.length,a11y:'Kur’an-ı Kerim’deki duaları aç',
    icon:'book-open-page-variant-outline',dark:'#22385E',light:'#EAF0FA',inkDark:'#A9C5F2',inkLight:'#2F5E9E'},
];

export const DualarPanel=memo(function DualarPanel(){
  const {colors}=useAppTheme();
  const dark=colors.isDark;
  const open=(tab:'ezan'|'namaz'|'kuran')=>router.push({pathname:'/dualar',params:{tab}});
  return <View style={[styles.panel,{
    backgroundColor:dark?'rgba(16,48,71,.94)':'rgba(255,252,244,.97)',borderColor:colors.border,
  }]}>
    <View style={styles.heading}>
      <View style={[styles.symbol,{backgroundColor:dark?'#463C2E':'#F4E8D3'}]}>
        <OpenHandsIcon size={23} color={dark?'#E8C18A':'#A2733C'}/>
      </View>
      <View style={{flex:1,gap:3}}>
        <Text style={[styles.title,{color:colors.text}]}>Dualar</Text>
        <Text style={[styles.subtitle,{color:colors.muted}]}>Arapça, okunuş ve anlamıyla</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Dualar sayfasını aç"
        onPress={()=>open('ezan')} hitSlop={10}
        style={[styles.infoIcon,{borderColor:colors.border,backgroundColor:colors.soft}]}>
        <Feather name="book-open" color={colors.gold} size={17}/>
      </Pressable>
    </View>
    <View style={styles.row}>
      {PARTS.map(item=><Pressable key={item.tab} accessibilityRole="button"
        accessibilityLabel={item.a11y+', '+item.count+' dua'}
        onPress={()=>open(item.tab)}
        style={({pressed})=>[styles.button,{borderColor:colors.border,
          backgroundColor:dark?item.dark:item.light,opacity:pressed?.8:1}]}>
        <MaterialCommunityIcons name={item.icon} size={20} color={dark?item.inkDark:item.inkLight}/>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.78}
          style={[styles.label,{color:colors.text}]}>{item.label}</Text>
        <Text style={[styles.count,{color:colors.muted}]}>{item.count} dua</Text>
      </Pressable>)}
    </View>
  </View>;
});

const styles=StyleSheet.create({
  panel:{borderWidth:1.1,borderRadius:22,padding:13,gap:11,width:'100%'},
  heading:{flexDirection:'row',alignItems:'center',gap:10},
  symbol:{width:41,height:41,borderRadius:14,alignItems:'center',justifyContent:'center'},
  title:{fontFamily:'serif',fontSize:18,fontWeight:'800'},
  subtitle:{fontSize:10.5,lineHeight:16},
  infoIcon:{width:36,height:36,borderRadius:13,borderWidth:1,alignItems:'center',justifyContent:'center'},
  row:{flexDirection:'row',gap:7},
  button:{flex:1,minWidth:0,alignItems:'center',justifyContent:'center',gap:4,minHeight:70,
    paddingHorizontal:5,paddingVertical:9,borderWidth:1,borderRadius:13},
  label:{fontSize:11.5,fontWeight:'800',textAlign:'center'},
  count:{fontSize:9.5,fontWeight:'700'},
});
