import {memo,useState,type ReactNode} from 'react';
import {Linking,Modal,Pressable,ScrollView,Share,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {Feather,MaterialCommunityIcons} from '@expo/vector-icons';
import Svg,{Circle,Defs,LinearGradient,Path,Stop} from 'react-native-svg';
import {ArabesqueCorner,GoldenLantern} from '@/components/LuxuryArtwork';
import {useAppTheme} from '@/theme/ThemeProvider';
import type {WisdomItem,WisdomKind} from '@camideyiz/core';
import {useDailyWisdom} from './useDailyWisdom';
import {useWisdomFavorites} from './useWisdomFavorites';

const TITLE:Record<WisdomKind,string>={verse:'Ayet-i Celile',hadith:'Hadis-i Şerif'};
/** Where the source link leads (owner, 03.12.2026: "belki gidip daha fazla
 * okumak isterler"): the verse in Diyanet's Kur'an portal, the hadith in
 * Diyanet's Hadislerle İslâm. */
const READ_MORE:Record<WisdomKind,string>={
  verse:'Kur’an-ı Kerim’de oku',hadith:'Hadislerle İslâm’da oku',
};

/** The card's paper: the verse on deep green/blue, the hadith on ivory/navy. */
function CardFrame({kind,isDark,children}:{kind:WisdomKind;isDark:boolean;children:ReactNode}){
  const verse=kind==='verse';
  const paperColor=verse?(isDark?'#104263':'#0A6E55'):(isDark?'#142F44':'#FFF9EE');
  return <View style={[styles.card,{
      backgroundColor:paperColor,
      borderColor:verse?(isDark?'#587F9E':'#D1B979'):(isDark?'#806B4D':'#E1C79B'),
    }]}>
    {verse?<Svg width="100%" height="100%" viewBox="0 0 230 170"
      preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id="wisdomGreen" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={isDark?'#176E9A':'#116F5E'}/>
          <Stop offset="100%" stopColor={isDark?'#082E50':'#063529'}/>
        </LinearGradient>
      </Defs>
      <Path d="M0 0H230V170H0Z" fill="url(#wisdomGreen)"/>
      <Circle cx="16" cy="140" r="100" fill="none" stroke="#DBC189" strokeWidth=".6" strokeOpacity=".23"/>
      <Circle cx="16" cy="140" r="83" fill="none" stroke="#DBC189" strokeWidth=".6" strokeOpacity=".18"/>
      </Svg>:null}
    <ArabesqueCorner dark width={78}/>
    {children}
  </View>;
}
function CardTitle({kind,color}:{kind:WisdomKind;color:string}){
  return <View style={styles.cardTop}>
    {kind==='verse'?<MaterialCommunityIcons name="book-open-page-variant-outline" size={21} color="#F1D292"/>
      :<GoldenLantern size={22}/>}
    <Text style={{fontSize:13.5,fontFamily:'serif',fontWeight:'700',color,flex:1}}>
      {TITLE[kind]}
    </Text>
  </View>;
}
function useInks(kind:WisdomKind,isDark:boolean){
  const {colors}=useAppTheme();
  const verse=kind==='verse';
  return {
    title:verse?'#F3D69D':colors.text,
    body:verse?'#FFF9EA':colors.text,
    caption:verse?(isDark?'#C4E7F7':'#C2DFCD'):colors.muted,
    hint:verse?(isDark?'#AED9EF':'#A9D7C5'):colors.muted,
  };
}

function WisdomCard({item,isDark,onOpen,isFavorite,onToggle}:{
  item:WisdomItem;isDark:boolean;onOpen:()=>void;isFavorite:boolean;onToggle:()=>void;
}){
  const {colors}=useAppTheme();
  const verse=item.kind==='verse';
  const ink=useInks(item.kind,isDark);
  return <CardFrame kind={item.kind} isDark={isDark}>
    <Pressable accessibilityRole="button" accessibilityLabel={TITLE[item.kind]+': '+item.reference+'. Detayları aç'}
      onPress={onOpen} style={{flex:1,gap:9,justifyContent:'space-between'}}>
      <CardTitle kind={item.kind} color={ink.title}/>
      <Text numberOfLines={4} style={{fontFamily:'serif',fontSize:15.5,fontStyle:'italic',
        fontWeight:'500',lineHeight:22,color:ink.body,flexShrink:1}}>
        {item.text}
      </Text>
      <View style={{gap:5}}>
        <Text numberOfLines={1} style={{color:ink.caption,fontSize:11}}>
          {item.reference}
        </Text>
        <Text style={{fontSize:9.5,color:ink.hint}}>Tam metni okumak için dokun</Text>
      </View>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={isFavorite?'Favorilerden çıkar':'Favorilere kaydet'}
      onPress={onToggle} style={[styles.bookmark,{backgroundColor:verse?'rgba(255,255,255,.11)':colors.soft}]}>
      <Feather name="bookmark" size={16} color={isFavorite?'#EDC77B':verse?'#F0DCAB':colors.gold}/>
      {isFavorite?<View style={styles.savedDot}/>:null}
    </Pressable>
  </CardFrame>;
}

/** Before the day's content is here: three quiet lines while Diyanet is
 * asked; with no connection and nothing stored, one tap to try again. */
function PendingCard({kind,isDark,offline,onRetry}:{
  kind:WisdomKind;isDark:boolean;offline:boolean;onRetry:()=>void;
}){
  const ink=useInks(kind,isDark);
  const label=kind==='verse'?'günün ayetini':'günün hadisini';
  return <CardFrame kind={kind} isDark={isDark}>
    <Pressable accessibilityRole="button" disabled={!offline} onPress={onRetry}
      accessibilityLabel={offline?'Tekrar dene':TITLE[kind]+' yükleniyor'}
      style={{flex:1,gap:9,justifyContent:'space-between'}}>
      <CardTitle kind={kind} color={ink.title}/>
      {offline?<Text style={{fontFamily:'serif',fontSize:14,lineHeight:21,color:ink.body}}>
          {'İnternete bağlanınca '+label+' burada okuyabilirsin.'}
        </Text>
        :<View style={{gap:9}}>
          {[1,.92,.64].map(width=><View key={width} style={{height:9,borderRadius:5,
            width:(width*100)+'%',backgroundColor:ink.caption,opacity:.22}}/>)}
        </View>}
      <View style={{flexDirection:'row',alignItems:'center',gap:6}}>
        {offline?<Feather name="refresh-cw" size={12} color={ink.hint}/>:null}
        <Text style={{fontSize:9.5,color:ink.hint}}>{offline?'Tekrar denemek için dokun':' '}</Text>
      </View>
    </Pressable>
  </CardFrame>;
}

export const DailyWisdomSection=memo(function DailyWisdomSection({dateISO,dark}: {dateISO:string;dark:boolean}){
  const {colors}=useAppTheme();
  const {width}=useWindowDimensions();
  const compact=width<360;
  const {wisdom,status,retry}=useDailyWisdom(dateISO);
  const {saved,ready,isSaved,toggle}=useWisdomFavorites();
  const [detail,setDetail]=useState<WisdomItem|null>(null);
  const [savedOpen,setSavedOpen]=useState(false);
  const close=()=>{setDetail(null);setSavedOpen(false);};
  const shareItem=async(item:WisdomItem)=>{
    try{await Share.share({message:
      TITLE[item.kind]+'\n\n'+item.text+'\n\n'+item.reference+
      '\n'+item.sourceUrl+'\n\nCamideyiz Biz'});}
    catch{/* dismissed or OS share failure */}
  };
  const card=(item:WisdomItem|undefined,kind:WisdomKind)=>item
    ?<WisdomCard item={item} isDark={dark}
      onOpen={()=>setDetail(item)}
      isFavorite={isSaved(item.id)}
      onToggle={()=>toggle(item)}/>
    :<PendingCard kind={kind} isDark={dark} offline={status==='offline'} onRetry={retry}/>;
  return <View style={{gap:10,width:'100%'}}>
    <View style={styles.heading}>
      <View style={{flex:1,flexDirection:'row',alignItems:'center',gap:6}}>
        <MaterialCommunityIcons name="star-four-points-outline" size={15} color={colors.gold}/>
        <Text style={{fontFamily:'serif',fontWeight:'700',fontSize:17,color:colors.text}}>
          Günün Seçkisi
        </Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Kaydedilen ayet ve hadisleri göster"
        onPress={()=>{setDetail(null);setSavedOpen(true);}}
        style={[styles.savedButton,{backgroundColor:colors.soft,borderColor:colors.border}]}>
        <Feather name="bookmark" size={14} color={colors.gold}/>
        <Text style={{fontSize:11,color:colors.text,fontWeight:'700'}}>
          Kaydedilenler{saved.length?' · '+saved.length:''}
        </Text>
      </Pressable>
    </View>
    <View style={[styles.row,{flexDirection:compact?'column':'row'}]}>
      {card(wisdom?.verse,'verse')}
      {card(wisdom?.hadith,'hadith')}
    </View>
    <Modal visible={!!detail||savedOpen} transparent animationType="slide"
      onRequestClose={close}>
      <View style={[styles.backdrop,{backgroundColor:colors.isDark?'rgba(2,11,24,.72)':'rgba(0,15,13,.66)'}]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close}/>
        <View style={[styles.sheet,{backgroundColor:colors.canvas,borderColor:colors.border}]}>
          <View style={styles.sheetHead}>
            <View style={{flex:1,gap:4}}>
              <Text style={{fontFamily:'serif',fontSize:24,fontWeight:'700',color:colors.text}}>
                {savedOpen?'Kaydedilen Seçkiler':detail?TITLE[detail.kind]:''}
              </Text>
              {savedOpen?<Text style={{fontSize:12,color:colors.muted}}>
                Kaydettiğin ayet ve hadisleri internetsiz de okuyabilirsin.
              </Text>:null}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Kapat"
              onPress={close} hitSlop={10}>
              <Feather name="x" size={24} color={colors.text}/>
            </Pressable>
          </View>
          {savedOpen?<ScrollView showsVerticalScrollIndicator={false}
            contentContainerStyle={{gap:9,paddingBottom:8}}>
            {!ready?<Text style={{color:colors.muted}}>Kaydedilenler yükleniyor…</Text>
              :!saved.length?<View style={styles.empty}>
                <Feather name="bookmark" size={29} color={colors.gold}/>
                <Text style={{color:colors.text,fontSize:15,fontWeight:'700'}}>
                  Henüz kaydettiğin bir içerik yok
                </Text>
                <Text style={{color:colors.muted,fontSize:12,textAlign:'center'}}>
                  Günün ayeti veya hadisinin yer imine dokunarak burada biriktirebilirsin.
                </Text>
              </View>:saved.map(item=><Pressable key={item.id} accessibilityRole="button"
                onPress={()=>{setSavedOpen(false);setDetail(item);}}
                style={[styles.savedItem,{borderColor:colors.border,backgroundColor:colors.surface}]}>
                <MaterialCommunityIcons name={item.kind==='verse'?'book-open-outline':'book-heart-outline'}
                  size={20} color={colors.gold}/>
                <View style={{flex:1,gap:4}}>
                  <Text style={{fontSize:12,fontWeight:'800',color:colors.text}}>{item.reference}</Text>
                  <Text numberOfLines={2} style={{fontSize:11.5,lineHeight:18,color:colors.muted}}>{item.text}</Text>
                </View>
                <Feather name="chevron-right" size={17} color={colors.gold}/>
              </Pressable>)}
          </ScrollView>:detail?<ScrollView showsVerticalScrollIndicator={false}
            contentContainerStyle={{gap:16,paddingBottom:8}}>
            <View style={[styles.quote,{backgroundColor:colors.soft,borderColor:colors.border}]}>
              <MaterialCommunityIcons name={detail.kind==='verse'?'book-open-page-variant-outline':'book-heart-outline'}
                size={25} color={colors.gold}/>
              <Text selectable style={{fontSize:21,fontFamily:'serif',fontStyle:'italic',
                fontWeight:'600',lineHeight:31,color:colors.text}}>
                {detail.text}
              </Text>
              <Text style={{fontSize:14,fontWeight:'800',color:colors.emerald}}>
                {detail.reference}
              </Text>
            </View>
            <View style={{flexDirection:'row',gap:10}}>
              <Pressable accessibilityRole="button" disabled={!ready}
                onPress={()=>toggle(detail)}
                style={[styles.secondary,{borderColor:colors.border,flex:1}]}>
                <Feather name="bookmark" size={18} color={colors.gold}/>
                <Text style={{color:colors.text,fontWeight:'700'}}>
                  {isSaved(detail.id)?'Kaydı kaldır':'Kaydet'}
                </Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={()=>void shareItem(detail)}
                style={[styles.secondary,{borderColor:colors.border,flex:1}]}>
                <Feather name="share-2" size={18} color={colors.gold}/>
                <Text style={{color:colors.text,fontWeight:'700'}}>Paylaş</Text>
              </Pressable>
            </View>
            {/* Owner (03.12.2026): the source, to read more. */}
            <Pressable accessibilityRole="link"
              accessibilityLabel={READ_MORE[detail.kind]+', tarayıcıda açılır'}
              onPress={()=>{void Linking.openURL(detail.sourceUrl).catch(()=>undefined);}}
              style={[styles.source,{borderColor:colors.gold,backgroundColor:colors.surface}]}>
              <MaterialCommunityIcons name={detail.kind==='verse'?'book-open-variant':'book-open-page-variant'}
                size={20} color={colors.gold}/>
              <Text style={{flex:1,color:colors.text,fontWeight:'800',fontSize:14}}>
                {READ_MORE[detail.kind]}
              </Text>
              <Feather name="external-link" size={17} color={colors.gold}/>
            </Pressable>
          </ScrollView>:null}
        </View>
      </View>
    </Modal>
  </View>;
});
const styles=StyleSheet.create({
  heading:{flexDirection:'row',alignItems:'center',gap:7,justifyContent:'space-between'},
  savedButton:{minHeight:32,paddingHorizontal:8,borderRadius:12,borderWidth:1,
    flexDirection:'row',alignItems:'center',gap:6},
  row:{flexDirection:'row',gap:9,alignItems:'stretch',width:'100%'},
  card:{flex:1,minWidth:0,minHeight:204,borderWidth:1,borderRadius:19,padding:13,overflow:'hidden',
    shadowColor:'#0A2236',shadowOpacity:.09,shadowRadius:7,elevation:2},
  cardTop:{flexDirection:'row',gap:6,alignItems:'center',paddingRight:28},
  bookmark:{position:'absolute',right:8,top:8,width:30,height:30,borderRadius:11,
    justifyContent:'center',alignItems:'center'},
  savedDot:{width:4,height:4,borderRadius:2,backgroundColor:'#EDC77B',position:'absolute',bottom:4},
  backdrop:{flex:1,justifyContent:'flex-end'},
  sheet:{padding:19,paddingBottom:29,borderTopLeftRadius:25,borderTopRightRadius:25,
    borderWidth:1,maxHeight:'88%'},
  sheetHead:{flexDirection:'row',alignItems:'center',gap:10,marginBottom:19},
  quote:{borderRadius:18,borderWidth:1,padding:20,gap:13},
  secondary:{height:46,borderRadius:13,borderWidth:1,flexDirection:'row',gap:9,alignItems:'center',justifyContent:'center'},
  source:{minHeight:52,borderRadius:14,borderWidth:1.2,paddingHorizontal:15,
    flexDirection:'row',gap:11,alignItems:'center'},
  savedItem:{borderWidth:1,borderRadius:13,padding:11,flexDirection:'row',gap:12,alignItems:'center'},
  empty:{alignItems:'center',justifyContent:'center',gap:13,minHeight:175},
});
