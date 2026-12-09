import {useMemo} from 'react';
import {Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router} from 'expo-router';
import {Feather,MaterialCommunityIcons} from '@expo/vector-icons';
import type {PrayerSchedule} from '@camideyiz/core';
import {Atmosphere} from '@/components/LuxuryArtwork';
import {useAppTheme} from '@/theme/ThemeProvider';
import {useSharedPrayerSource} from '@/features/prayer/PrayerSourceProvider';
import {Widget3Diagnostics} from '@/features/widgets/Widget3Diagnostics';
import {WidgetPreview} from '@/features/widgets/WidgetPreview';
import {WIDGET_CATALOG,widgetSizeLabel,type WidgetCatalogEntry}
  from '@/features/widgets/widgetCatalog';

/** Section titles stay on one line and shrink to fit. */
const TITLE_FIT={numberOfLines:1,adjustsFontSizeToFit:true,minimumFontScale:.65} as const;
const STEPS=[
  'Ana ekranda boş bir yere basılı tut.',
  'Widget’lar’a dokun, listede Camideyiz Biz’i bul.',
  'İstediğin widget’ı basılı tutup ekrana bırak.',
] as const;

/** The cells a widget takes, drawn on a small home-screen grid. */
function SizeGlyph({entry}:{entry:WidgetCatalogEntry}){
  const {colors}=useAppTheme();
  const cols=Math.max(entry.maxCols??entry.cols,entry.cols);
  const rows=Math.max(entry.maxRows??entry.rows,entry.rows);
  const gridCols=Math.max(4,cols),gridRows=Math.max(4,rows);
  const cell=gridCols>4||gridRows>4?5:6;
  return <View accessible={false} style={{gap:2}}>
    {Array.from({length:gridRows},(_,r)=><View key={r} style={{flexDirection:'row',gap:2}}>
      {Array.from({length:gridCols},(_,c)=>{
        const base=c<entry.cols&&r<entry.rows;
        const stretch=!base&&c<cols&&r<rows;
        return <View key={c} style={{width:cell,height:cell,borderRadius:1.5,
          backgroundColor:base?colors.gold:'transparent',
          borderWidth:base?0:1,
          borderColor:stretch?colors.gold:colors.border,
          opacity:base||stretch?1:.55}}/>;
      })}
    </View>)}
  </View>;
}

function CatalogRow({entry}:{entry:WidgetCatalogEntry}){
  const {colors}=useAppTheme();
  return <View accessible
    accessibilityLabel={entry.title+', '+widgetSizeLabel(entry)+'. '+entry.shows+' '+entry.pick}
    style={[styles.row,{borderColor:colors.border,backgroundColor:colors.canvas}]}>
    <View style={[styles.glyph,{backgroundColor:colors.soft}]}><SizeGlyph entry={entry}/></View>
    <View style={{flex:1,gap:4}}>
      <View style={styles.rowHead}>
        <Text numberOfLines={1} style={[styles.rowTitle,{color:colors.text}]}>{entry.title}</Text>
        <View style={[styles.size,{borderColor:colors.gold}]}>
          <Text style={[styles.sizeText,{color:colors.gold}]}>{widgetSizeLabel(entry)}</Text>
        </View>
      </View>
      <Text style={[styles.rowText,{color:colors.text}]}>{entry.shows}</Text>
      <Text style={[styles.rowText,{color:colors.muted}]}>{entry.pick}</Text>
    </View>
  </View>;
}

/** The 1×1 widgets side by side: what each shows, so the difference is plain. */
function SingleCellCompare({items}:{items:readonly WidgetCatalogEntry[]}){
  const {colors}=useAppTheme();
  return <View style={{gap:8}}>
    {items.map((entry,index)=><View key={entry.provider}
      style={[styles.compare,{borderColor:colors.border,backgroundColor:colors.canvas}]}>
      <View style={[styles.compareIndex,{backgroundColor:colors.soft}]}>
        <Text style={{color:colors.gold,fontSize:13,fontWeight:'900'}}>{index+1}</Text>
      </View>
      <View style={{flex:1,gap:3}}>
        <Text style={{color:colors.text,fontSize:13.5,fontWeight:'800'}}>{entry.title}</Text>
        <Text style={[styles.rowText,{color:colors.text}]}>{entry.shows}</Text>
        <Text style={[styles.rowText,{color:colors.gold,fontWeight:'700'}]}>{entry.pick}</Text>
      </View>
    </View>)}
  </View>;
}

export default function WidgetsScreen(){
  const {colors}=useAppTheme();
  const source=useSharedPrayerSource();
  const days=useMemo(():readonly PrayerSchedule[]=>{
    const d=source.days;
    if(!d||d.city.id!==source.place?.id)return [];
    return d.source==='idamedya-diyanet-republished'?d.upcoming:[d.today,d.next];
  },[source.days,source.place?.id]);
  const singles=WIDGET_CATALOG.filter(entry=>entry.cols===1&&entry.rows===1);
  const others=WIDGET_CATALOG.filter(entry=>!(entry.cols===1&&entry.rows===1));
  const panel=[styles.panel,{backgroundColor:colors.surface,borderColor:colors.border}];
  return <SafeAreaView edges={['top']} style={{flex:1,backgroundColor:colors.canvas}}>
    <Atmosphere dark={colors.isDark}/>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Geri dön"
          onPress={()=>router.back()}
          style={[styles.back,{backgroundColor:colors.surface,borderColor:colors.border}]}>
          <Feather name="arrow-left" size={20} color={colors.text}/>
        </Pressable>
        <View style={{flex:1,gap:4}}>
          <Text style={{fontFamily:'serif',fontSize:28,fontWeight:'700',color:colors.text}}>
            Widgetlar
          </Text>
          <Text style={{fontSize:11,color:colors.muted,lineHeight:17}}>
            Vakitler ana ekranında, uygulamayı açmadan
          </Text>
        </View>
      </View>

      <View style={panel}>
        <View style={styles.sectionLead}>
          <MaterialCommunityIcons name="widgets-outline" size={21} color={colors.gold}/>
          <Text {...TITLE_FIT} style={[styles.sectionTitle,{color:colors.text}]}>Önizleme</Text>
        </View>
        <WidgetPreview days={days} dark={colors.isDark}/>
      </View>

      <View style={panel}>
        <View style={styles.sectionLead}>
          <Feather name="plus-square" size={20} color={colors.gold}/>
          <Text {...TITLE_FIT} style={[styles.sectionTitle,{color:colors.text}]}>Nasıl eklenir?</Text>
        </View>
        <View style={{gap:8}}>
          {STEPS.map((step,index)=><View key={step} style={styles.step}>
            <View style={[styles.stepIndex,{borderColor:colors.gold}]}>
              <Text style={{color:colors.gold,fontSize:11.5,fontWeight:'900'}}>{index+1}</Text>
            </View>
            <Text style={[styles.rowText,{flex:1,color:colors.text,fontSize:12.5}]}>{step}</Text>
          </View>)}
        </View>
      </View>

      {singles.length>0?<View style={panel}>
        <View style={styles.sectionLead}>
          <Feather name="square" size={20} color={colors.gold}/>
          <Text {...TITLE_FIT} style={[styles.sectionTitle,{color:colors.text}]}>
            1×1 widgetlar ve farkları
          </Text>
        </View>
        <Text style={[styles.rowText,{color:colors.muted}]}>
          Hepsi tek kareye sığar; gösterdikleri farklıdır.
        </Text>
        <SingleCellCompare items={singles}/>
      </View>:null}

      <View style={panel}>
        <View style={styles.sectionLead}>
          <Feather name="layout" size={20} color={colors.gold}/>
          <Text {...TITLE_FIT} style={[styles.sectionTitle,{color:colors.text}]}>Diğer widgetlar</Text>
        </View>
        <View style={{gap:9}}>
          {others.map(entry=><CatalogRow key={entry.provider} entry={entry}/>)}
        </View>
      </View>

      <Widget3Diagnostics/>
    </ScrollView>
  </SafeAreaView>;
}

const styles=StyleSheet.create({
  content:{paddingHorizontal:16,paddingTop:15,paddingBottom:48,gap:15},
  header:{flexDirection:'row',gap:12,alignItems:'center',marginBottom:5},
  back:{height:41,width:41,borderWidth:1,borderRadius:13,alignItems:'center',justifyContent:'center'},
  panel:{borderWidth:1,borderRadius:23,padding:14,gap:13},
  sectionLead:{flexDirection:'row',gap:8,alignItems:'center'},
  sectionTitle:{flexShrink:1,fontFamily:'serif',fontSize:18,fontWeight:'700'},
  step:{flexDirection:'row',alignItems:'center',gap:10},
  stepIndex:{width:24,height:24,borderRadius:12,borderWidth:1.5,alignItems:'center',
    justifyContent:'center'},
  row:{borderWidth:1,borderRadius:16,padding:11,flexDirection:'row',gap:11,alignItems:'flex-start'},
  glyph:{borderRadius:11,padding:7,alignItems:'center',justifyContent:'center'},
  rowHead:{flexDirection:'row',alignItems:'center',gap:8},
  rowTitle:{flexShrink:1,fontSize:13.5,fontWeight:'800'},
  size:{borderWidth:1,borderRadius:8,paddingHorizontal:6,paddingVertical:1.5},
  sizeText:{fontSize:10.5,fontWeight:'800',fontVariant:['tabular-nums']},
  rowText:{fontSize:11.5,lineHeight:17},
  compare:{borderWidth:1,borderRadius:15,padding:11,flexDirection:'row',gap:10,
    alignItems:'flex-start'},
  compareIndex:{width:28,height:28,borderRadius:10,alignItems:'center',justifyContent:'center'},
});
