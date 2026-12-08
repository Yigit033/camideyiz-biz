import {useEffect,useMemo,useRef,useState,type ComponentRef,type ReactNode} from 'react';
import {
  ActivityIndicator,Alert,Image,Keyboard,KeyboardAvoidingView,PanResponder,PixelRatio,
  Pressable,ScrollView,StyleSheet,Text,TextInput,View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {router,useLocalSearchParams} from 'expo-router';
import {Feather,MaterialCommunityIcons} from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  GALLERY_PRESETS,GALLERY_TEXT_MAX_LENGTH,DEFAULT_GALLERY_DRAFT,
  cleanGalleryText,canExportGalleryDesign,parseGalleryDraft,galleryTextDrag,galleryTextTop,
  galleryAspect,galleryExportDimensions,
  type GalleryDraft,type GalleryFont,type GalleryShape,
  type GalleryTextTone,type GalleryTextPosition,
  type GalleryTextSize,type GalleryShade,type GalleryBand,
} from '@camideyiz/core';
import {gallerySlot,galleryPhoto} from '@/features/gallery/galleryCatalog';
import {GALLERY_BAND_ART,GALLERY_FONTS,GALLERY_TONES,GalleryCanvas,galleryTextStyle}
  from '@/features/gallery/GalleryCanvas';
import {captureDesignPng,saveDesignPng,shareDesignPng} from '@/features/gallery/designExport';

/**
 * Tasarım Atölyesi 2 (owner, 04.12.2026: "WhatsApp'ta bir şey paylaşırken
 * olduğu gibi"): the picture fills the screen and never scrolls away. The
 * tools sit beside it, as in WhatsApp; each opens its choices right under
 * the picture, so every change is seen at once. The text is typed in
 * place, over the dimmed picture, in its final font and colour, and is
 * dragged straight on the picture to where it should sit.
 *
 * The canvas is laid out at the export's native 1080 px and only shown
 * scaled, so the shared PNG is as sharp as the phone can draw it. What is
 * shared is the picture itself (owner, 05.12.2026): in its own shape by
 * default, or filling 9:16 / 4:5; never the studio around it.
 */
const SHAPES:readonly {id:GalleryShape;label:string;name:string}[]=[
  {id:'original',label:'Orijinal',name:'Fotoğrafın kendi boyutu'},
  {id:'story',label:'9:16',name:'WhatsApp Durumu'},
  {id:'post',label:'4:5',name:'Gönderi'},
];
const FONT_OPTIONS:readonly {id:GalleryFont;name:string}[]=[
  {id:'serif',name:'Klasik'},{id:'modern',name:'Modern'},
  {id:'handwriting',name:'El Yazısı'},{id:'condensed',name:'Vurgu'},
];
const TONES:readonly {id:GalleryTextTone;name:string}[]=[
  {id:'ivory',name:'Krem'},{id:'white',name:'Beyaz'},{id:'gold',name:'Altın'},{id:'dark',name:'Koyu'},
];
const POSITIONS:readonly {id:GalleryTextPosition;name:string;icon:'format-vertical-align-top'|'format-vertical-align-center'|'format-vertical-align-bottom'}[]=[
  {id:'top',name:'Üst',icon:'format-vertical-align-top'},
  {id:'center',name:'Orta',icon:'format-vertical-align-center'},
  {id:'bottom',name:'Alt',icon:'format-vertical-align-bottom'},
];
const SIZES:readonly {id:GalleryTextSize;name:string;glyph:number}[]=[
  {id:'small',name:'Küçük',glyph:14},{id:'normal',name:'Orta',glyph:18},{id:'large',name:'Büyük',glyph:23},
];
const SHADES:readonly {id:GalleryShade;name:string}[]=[
  {id:'light',name:'Hafif'},{id:'medium',name:'Dengeli'},{id:'deep',name:'Güçlü'},
];
/** Owner (08.12.2026, Notlar-2 §13): grey by default, blue or black by choice. */
const BANDS:readonly {id:GalleryBand;name:string}[]=[
  {id:'gray',name:'Gri'},{id:'blue',name:'Mavi'},{id:'black',name:'Siyah'},
];
type Tool='font'|'size'|'color'|'place'|'shade'|'band'|'presets';
const TOOLS:readonly {id:Tool|'text';label:string;icon:keyof typeof MaterialCommunityIcons.glyphMap}[]=[
  {id:'text',label:'Yazıyı düzenle',icon:'format-text'},
  {id:'font',label:'Yazı tipi',icon:'format-font'},
  {id:'size',label:'Yazı boyutu',icon:'format-size'},
  {id:'color',label:'Yazı rengi',icon:'palette-outline'},
  {id:'place',label:'Yazının yeri',icon:'arrow-split-horizontal'},
  {id:'shade',label:'Fotoğraf karartma',icon:'brightness-6'},
  {id:'band',label:'Alt bant',icon:'dock-bottom'},
  {id:'presets',label:'Hazır mesajlar',icon:'message-text-outline'},
];
const DRAFT_PREFIX='@camideyiz/gallery-draft/v2/';
/** The editor is a dark studio in both app themes, as photo editors are. */
const INK={stage:'#030D16',bar:'#06192A',line:'rgba(255,255,255,.12)',text:'#F2F7FB',muted:'#9FB4C5',
  gold:'#E9C77E',chip:'rgba(255,255,255,.07)',chipOn:'rgba(233,199,126,.16)',primary:'#0C76B4'};

function Chip({selected,onPress,label,children}:{selected:boolean;onPress:()=>void;label:string;children:ReactNode}){
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{selected}}
    onPress={onPress}
    style={({pressed})=>[styles.chip,{borderColor:selected?INK.gold:INK.line,
      backgroundColor:selected?INK.chipOn:INK.chip,opacity:pressed?.8:1}]}>
    {children}
  </Pressable>;
}

export default function GalleryEditor(){
  const {slot:id}=useLocalSearchParams<{slot?:string}>();
  const asset=gallerySlot(typeof id==='string'?id:'');
  const photo=asset?galleryPhoto(asset.id):null;
  const canvasRef=useRef<ComponentRef<typeof View>>(null);
  const [draft,setDraft]=useState<GalleryDraft>({
    ...DEFAULT_GALLERY_DRAFT,text:asset?.recommendedText??DEFAULT_GALLERY_DRAFT.text,
  });
  const [draftReady,setDraftReady]=useState(false);
  const [imageLoaded,setImageLoaded]=useState(false);
  // Which band has been drawn: a newly chosen one must load before sharing.
  const [bandLoaded,setBandLoaded]=useState<GalleryBand|null>(null);
  const [busy,setBusy]=useState<'share'|'save'|null>(null);
  const [tool,setTool]=useState<Tool|null>(null);
  const [typing,setTyping]=useState(false);
  const [dragging,setDragging]=useState(false);
  const [area,setArea]=useState<{width:number;height:number}|null>(null);

  useEffect(()=>{
    let active=true;
    setDraftReady(false);
    setImageLoaded(false);
    const recommended=asset?.recommendedText??DEFAULT_GALLERY_DRAFT.text;
    (async()=>{
      let saved:GalleryDraft|null=null;
      if(asset){
        try{
          const raw=await AsyncStorage.getItem(DRAFT_PREFIX+asset.id);
          saved=raw?parseGalleryDraft(JSON.parse(raw) as unknown):null;
        }catch{/* corrupted local draft does not break editor */}
      }
      if(active){
        setDraft(saved??{...DEFAULT_GALLERY_DRAFT,text:recommended});
        setDraftReady(true);
      }
    })();
    return ()=>{active=false;};
  },[asset?.id]);

  useEffect(()=>{
    if(!asset||!draftReady)return;
    const timer=setTimeout(()=>{
      AsyncStorage.setItem(DRAFT_PREFIX+asset.id,JSON.stringify(draft))
        .catch(()=>undefined);
    },400);
    return ()=>clearTimeout(timer);
  },[asset?.id,draft,draftReady]);

  const presets=useMemo(()=>asset
    ?[...GALLERY_PRESETS.filter(p=>p.category===asset.category),
      ...GALLERY_PRESETS.filter(p=>p.category!==asset.category)]
    :GALLERY_PRESETS,[asset?.category]);

  // The photograph's own shape, read from the bundled image.
  const photoAspect=useMemo(()=>{
    if(!photo)return null;
    const resolved=Image.resolveAssetSource(photo);
    return resolved?.width&&resolved.height?resolved.width/resolved.height:null;
  },[photo]);
  const aspect=galleryAspect(draft.format,photoAspect);
  // Laid out at the export's native size; the stage shows it scaled to fit.
  const exportWidth=1080/PixelRatio.get();
  const exportHeight=Math.round(exportWidth/aspect);
  const scale=area?Math.min(1,(area.width-28)/exportWidth,(area.height-16)/exportHeight):0;
  const previewWidth=exportWidth*scale,previewHeight=exportHeight*scale;
  // The tools beside the picture always fit its height, also on small phones.
  const railSize=area?Math.max(34,Math.min(44,(area.height-8-(TOOLS.length-1)*5)/TOOLS.length)):44;
  const railGap=area?Math.max(4,Math.min(9,(area.height-8-TOOLS.length*railSize)/(TOOLS.length-1))):9;

  const canExport=canExportGalleryDesign(Boolean(photo)&&imageLoaded,draft.text)
    &&bandLoaded===draft.band&&draftReady&&!busy&&scale>0;
  const update=<K extends keyof GalleryDraft>(key:K,value:GalleryDraft[K])=>
    setDraft(d=>({...d,[key]:value}));

  // Drag the text straight on the picture; a tap on it opens the typing.
  const textY=galleryTextTop(draft);
  const drag=useRef({startY:textY,snapped:false,moved:false});
  const live=useRef({textY,previewHeight});
  live.current={textY,previewHeight};
  const pan=useMemo(()=>PanResponder.create({
    onStartShouldSetPanResponder:()=>true,
    onPanResponderGrant:()=>{
      drag.current={startY:live.current.textY,snapped:false,moved:false};
    },
    onPanResponderMove:(_,gesture)=>{
      if(!drag.current.moved&&Math.abs(gesture.dy)<6)return;
      if(!drag.current.moved){drag.current.moved=true;setDragging(true);setTool(null);}
      const next=galleryTextDrag(drag.current.startY,gesture.dy/Math.max(1,live.current.previewHeight));
      if(next.snapped&&!drag.current.snapped)Haptics.selectionAsync().catch(()=>undefined);
      drag.current.snapped=next.snapped;
      setDraft(d=>({...d,textY:next.textY,position:next.position}));
    },
    onPanResponderRelease:()=>{
      if(!drag.current.moved){setTool(null);setTyping(true);}
      setDragging(false);
    },
    onPanResponderTerminate:()=>setDragging(false),
  }),[]);

  const imageForExport=async():Promise<string>=>{
    if(!photo||!imageLoaded||bandLoaded!==draft.band||!canvasRef.current||
      !canExportGalleryDesign(true,draft.text)){
      throw new Error('Onaylı fotoğraf ve mesaj hazır olmalı.');
    }
    return captureDesignPng(canvasRef,galleryExportDimensions(draft.format,photoAspect));
  };
  const share=async()=>{
    if(busy)return;
    if(!canExport){
      Alert.alert('Fotoğraf henüz hazır değil',
        'Paylaşabilmek için önce ürün sahibinin onaylı fotoğrafı eklenmeli.');
      return;
    }
    setBusy('share');
    try{
      await shareDesignPng(imageForExport);
    }catch(error){
      Alert.alert('Paylaşım açılamadı',
        error instanceof Error?error.message:'Görsel paylaşımı başlatılamadı.');
    }finally{setBusy(null);}
  };
  const save=async()=>{
    if(busy)return;
    if(!canExport){
      Alert.alert('Fotoğraf henüz hazır değil',
        'Onaylı bir fotoğraf eklendiğinde galeriye kaydedebilirsin.');
      return;
    }
    setBusy('save');
    try{
      await saveDesignPng(imageForExport);
      Alert.alert('Görsel kaydedildi',
        'Hazırladığın görsel telefon galerisine kaydedildi. WhatsApp > Güncellemeler > Durum bölümünden seçerek paylaşabilirsin.');
    }catch(error){
      Alert.alert('Kaydetme başarısız',
        error instanceof Error?error.message:'Görsel galeriye kaydedilemedi.');
    }finally{setBusy(null);}
  };
  if(!asset)return <SafeAreaView edges={['top','bottom']}
    style={{flex:1,backgroundColor:INK.stage,alignItems:'center',
      justifyContent:'center',padding:30,gap:12}}>
    <StatusBar style="light"/>
    <Feather name="alert-circle" size={30} color={INK.gold}/>
    <Text style={{color:INK.text,textAlign:'center'}}>Tasarım bulunamadı.</Text>
    <Pressable onPress={()=>router.back()}>
      <Text style={{color:INK.gold,fontWeight:'800'}}>Galeriye dön</Text>
    </Pressable>
  </SafeAreaView>;

  const stripTitle=TOOLS.find(item=>item.id===tool)?.label;
  return <View style={{flex:1,backgroundColor:INK.stage}}>
    <StatusBar style="light"/>
    <SafeAreaView edges={['top','bottom']} style={{flex:1}}>
      {/* Top: back, the design's name and its shape. */}
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel="Galeriye dön"
          onPress={()=>router.back()} style={styles.round}>
          <Feather name="x" color={INK.text} size={20}/>
        </Pressable>
        <View style={{flex:1,minWidth:0}}>
          <Text style={styles.title}>Tasarım Atölyesi</Text>
          <Text numberOfLines={1} style={{fontSize:11,color:INK.muted}}>{asset.title}</Text>
        </View>
        <View style={styles.segment} accessibilityRole="radiogroup">
          {SHAPES.map(shape=>
            <Pressable key={shape.id} accessibilityRole="radio" accessibilityLabel={shape.name+' · '+shape.label}
              accessibilityState={{selected:draft.format===shape.id}}
              onPress={()=>update('format',shape.id)}
              style={[styles.segmentItem,draft.format===shape.id?{backgroundColor:INK.chipOn}:null]}>
              <Text style={{color:draft.format===shape.id?INK.gold:INK.muted,fontWeight:'800',fontSize:11.5}}>{shape.label}</Text>
            </Pressable>)}
        </View>
      </View>

      {/* The stage: the picture as large as the screen allows, the tools
          beside it, the text draggable on it. */}
      <View style={{flex:1}} onLayout={event=>{
        const {width,height}=event.nativeEvent.layout;
        if(!area||Math.abs(area.width-width)>1||Math.abs(area.height-height)>1)setArea({width,height});
      }}>
        {scale>0?<View style={[styles.frame,{width:previewWidth,height:previewHeight,
          left:(area!.width-previewWidth)/2,top:(area!.height-previewHeight)/2}]}>
          <View style={{position:'absolute',width:exportWidth,height:exportHeight,
            left:(previewWidth-exportWidth)/2,top:(previewHeight-exportHeight)/2,
            transform:[{scale}]}}>
            <GalleryCanvas key={asset.id} ref={canvasRef}
              source={photo} slot={asset} draft={draft} hideText={typing}
              width={exportWidth} aspect={aspect} photoAspect={photoAspect} onImageLoaded={setImageLoaded}
              onBandLoaded={loaded=>setBandLoaded(loaded?draft.band:null)}/>
          </View>
          {dragging?<View pointerEvents="none" style={[styles.guide,{top:previewHeight*textY,
            backgroundColor:drag.current.snapped?INK.gold:'rgba(255,255,255,.45)'}]}/>:null}
          {!typing?<View {...pan.panHandlers}
            accessible accessibilityRole="button"
            accessibilityLabel="Yazı. Düzenlemek için dokun, taşımak için sürükle"
            style={[styles.textHandle,{top:previewHeight*textY-previewHeight*.12,height:previewHeight*.24,
              borderColor:dragging?'rgba(233,199,126,.7)':'transparent'}]}/>:null}
        </View>:null}
        {!photo?<View style={styles.pending}>
          <Feather name="info" size={14} color={INK.gold}/>
          <Text style={{flex:1,fontSize:11,color:INK.muted,lineHeight:16}}>
            Bu görsel yakında eklenecek. Görsel hazır olduğunda paylaşabilir veya telefonuna kaydedebilirsin.
          </Text>
        </View>:null}
        <View style={[styles.rail,{gap:railGap}]}>
          {TOOLS.map(item=>{
            const active=item.id===tool;
            return <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.label}
              accessibilityState={{selected:active}}
              onPress={()=>{
                Haptics.selectionAsync().catch(()=>undefined);
                if(item.id==='text'){setTool(null);setTyping(true);return;}
                setTool(active?null:item.id);
              }}
              style={({pressed})=>[styles.railButton,{width:railSize,height:railSize,borderRadius:railSize/2,
                borderColor:active?INK.gold:'rgba(255,255,255,.16)',
                backgroundColor:active?'rgba(233,199,126,.24)':'rgba(3,13,22,.58)',opacity:pressed?.8:1}]}>
              <MaterialCommunityIcons name={item.icon} size={21} color={active?INK.gold:INK.text}/>
            </Pressable>;
          })}
        </View>
      </View>

      {/* The chosen tool's choices, right under the picture. */}
      {tool?<View style={styles.strip}>
        <Text style={styles.stripTitle}>{stripTitle?.toLocaleUpperCase('tr-TR')}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always"
          contentContainerStyle={styles.stripRow}>
          {tool==='font'?FONT_OPTIONS.map(f=><Chip key={f.id} selected={draft.font===f.id}
            label={'Yazı tipi: '+f.name} onPress={()=>update('font',f.id)}>
            <Text style={{fontFamily:GALLERY_FONTS[f.id],fontSize:20,color:INK.text,
              fontWeight:f.id==='handwriting'?'500':'800'}}>Aa</Text>
            <Text style={styles.chipText}>{f.name}</Text>
          </Chip>):null}
          {tool==='size'?SIZES.map(x=><Chip key={x.id} selected={draft.textSize===x.id}
            label={'Yazı boyutu: '+x.name} onPress={()=>update('textSize',x.id)}>
            <Text style={{fontSize:x.glyph,fontWeight:'800',color:INK.text}}>A</Text>
            <Text style={styles.chipText}>{x.name}</Text>
          </Chip>):null}
          {tool==='color'?TONES.map(x=><Pressable key={x.id} accessibilityRole="button"
            accessibilityLabel={'Yazı rengi: '+x.name} accessibilityState={{selected:draft.tone===x.id}}
            onPress={()=>update('tone',x.id)} style={styles.swatchWrap}>
            <View style={[styles.swatchRing,{borderColor:draft.tone===x.id?INK.gold:'transparent'}]}>
              <View style={[styles.swatch,{backgroundColor:GALLERY_TONES[x.id]}]}/>
            </View>
            <Text style={styles.chipText}>{x.name}</Text>
          </Pressable>):null}
          {tool==='place'?<>
            {POSITIONS.map(x=><Chip key={x.id} selected={draft.textY===null&&draft.position===x.id}
              label={'Yazının yeri: '+x.name} onPress={()=>setDraft(d=>({...d,position:x.id,textY:null}))}>
              <MaterialCommunityIcons name={x.icon} size={20} color={INK.text}/>
              <Text style={styles.chipText}>{x.name}</Text>
            </Chip>)}
            <View style={styles.hint}>
              <MaterialCommunityIcons name="gesture-swipe-vertical" size={18} color={INK.gold}/>
              <Text style={{color:INK.muted,fontSize:11.5,lineHeight:15,maxWidth:150}}>
                Yazıyı fotoğrafın üzerinde sürükleyerek de taşıyabilirsin.
              </Text>
            </View>
          </>:null}
          {tool==='shade'?SHADES.map(x=><Chip key={x.id} selected={draft.shade===x.id}
            label={'Fotoğraf karartma: '+x.name} onPress={()=>update('shade',x.id)}>
            <MaterialCommunityIcons name={x.id==='light'?'brightness-7':x.id==='medium'?'brightness-6':'brightness-4'}
              size={19} color={INK.text}/>
            <Text style={styles.chipText}>{x.name}</Text>
          </Chip>):null}
          {tool==='band'?BANDS.map(x=><Chip key={x.id} selected={draft.band===x.id}
            label={'Alt bant: '+x.name} onPress={()=>update('band',x.id)}>
            <Image source={GALLERY_BAND_ART[x.id]} resizeMode="contain" style={styles.bandChip}/>
            <Text style={styles.chipText}>{x.name}</Text>
          </Chip>):null}
          {tool==='presets'?presets.map(p=><Pressable key={p.id} accessibilityRole="button"
            accessibilityState={{selected:draft.text===p.text}}
            onPress={()=>update('text',p.text)}
            style={({pressed})=>[styles.preset,{borderColor:draft.text===p.text?INK.gold:INK.line,
              backgroundColor:draft.text===p.text?INK.chipOn:INK.chip,opacity:pressed?.8:1}]}>
            <Text numberOfLines={2} style={{color:INK.text,fontSize:12,lineHeight:16}}>{p.text}</Text>
          </Pressable>):null}
        </ScrollView>
      </View>:null}

      <View style={styles.footer}>
        <Pressable accessibilityRole="button"
          accessibilityLabel="Görseli galeriye kaydet"
          onPress={()=>void save()} disabled={!canExport}
          style={[styles.secondary,{opacity:canExport?1:.44}]}>
          {busy==='save'?<ActivityIndicator size="small" color={INK.text}/>
            :<Feather name="download" size={17} color={INK.text}/>}
          <Text style={{fontSize:13,fontWeight:'800',color:INK.text}}>Kaydet</Text>
        </Pressable>
        <Pressable accessibilityRole="button"
          accessibilityLabel="Hazırladığın görseli WhatsApp veya diğer uygulamalarla paylaş"
          onPress={()=>void share()} disabled={!canExport}
          style={[styles.primary,{opacity:canExport?1:.44}]}>
          {busy==='share'?<ActivityIndicator size="small" color="#FFF"/>
            :<Feather name="share-2" size={18} color="#FFF"/>}
          <Text style={{fontSize:13.5,fontWeight:'800',color:'#FFF'}}>Paylaş</Text>
        </Pressable>
      </View>
    </SafeAreaView>

    {/* Typing, as in WhatsApp: the picture dimmed behind, the text in its
        final font and colour, colours on the right, fonts over the keyboard. */}
    {typing?<View style={StyleSheet.absoluteFill}>
      <Pressable accessibilityLabel="Yazmayı bitir" style={[StyleSheet.absoluteFill,{backgroundColor:'rgba(1,6,11,.66)'}]}
        onPress={()=>{Keyboard.dismiss();setTyping(false);}}/>
      <SafeAreaView edges={['top','bottom']} style={{flex:1}} pointerEvents="box-none">
        <KeyboardAvoidingView behavior="padding" style={{flex:1}} pointerEvents="box-none">
          <View style={styles.typeTop} pointerEvents="box-none">
            <Text style={{color:INK.muted,fontSize:12,fontWeight:'700',fontVariant:['tabular-nums']}}>
              {draft.text.length}/{GALLERY_TEXT_MAX_LENGTH}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Bitti"
              onPress={()=>{Keyboard.dismiss();setTyping(false);}} style={styles.done}>
              <Feather name="check" size={18} color="#071725"/>
              <Text style={{color:'#071725',fontWeight:'800',fontSize:13.5}}>Bitti</Text>
            </Pressable>
          </View>
          <View style={{flex:1,flexDirection:'row',alignItems:'center'}} pointerEvents="box-none">
            <View style={{flex:1,alignItems:'center'}} pointerEvents="box-none">
              <TextInput value={draft.text} maxLength={GALLERY_TEXT_MAX_LENGTH} multiline autoFocus
                accessibilityLabel="Fotoğraf üzerine yazılacak mesaj"
                onChangeText={text=>update('text',cleanGalleryText(text))}
                placeholder="Mesajını yaz" placeholderTextColor="rgba(255,255,255,.5)"
                selectionColor={INK.gold} cursorColor={INK.gold}
                style={[galleryTextStyle(draft,Math.max(previewWidth,260)),styles.typeInput,
                  {width:Math.max(previewWidth,260)*.86}]}/>
            </View>
            <View style={styles.typeColors}>
              {TONES.map(x=><Pressable key={x.id} accessibilityRole="button"
                accessibilityLabel={'Yazı rengi: '+x.name} accessibilityState={{selected:draft.tone===x.id}}
                onPress={()=>update('tone',x.id)}
                style={[styles.swatchRing,{borderColor:draft.tone===x.id?INK.gold:'rgba(255,255,255,.25)'}]}>
                <View style={[styles.swatch,{width:24,height:24,borderRadius:12,backgroundColor:GALLERY_TONES[x.id]}]}/>
              </Pressable>)}
            </View>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always"
            style={{flexGrow:0}} contentContainerStyle={styles.typeFonts}>
            {FONT_OPTIONS.map(f=><Pressable key={f.id} accessibilityRole="button"
              accessibilityLabel={'Yazı tipi: '+f.name} accessibilityState={{selected:draft.font===f.id}}
              onPress={()=>update('font',f.id)}
              style={[styles.typeFont,{borderColor:draft.font===f.id?INK.gold:'rgba(255,255,255,.22)',
                backgroundColor:draft.font===f.id?'rgba(233,199,126,.2)':'rgba(3,13,22,.6)'}]}>
              <Text style={{fontFamily:GALLERY_FONTS[f.id],color:INK.text,fontSize:15,
                fontWeight:f.id==='handwriting'?'500':'800'}}>{f.name}</Text>
            </Pressable>)}
            {SIZES.map(x=><Pressable key={x.id} accessibilityRole="button"
              accessibilityLabel={'Yazı boyutu: '+x.name} accessibilityState={{selected:draft.textSize===x.id}}
              onPress={()=>update('textSize',x.id)}
              style={[styles.typeFont,{minWidth:44,borderColor:draft.textSize===x.id?INK.gold:'rgba(255,255,255,.22)',
                backgroundColor:draft.textSize===x.id?'rgba(233,199,126,.2)':'rgba(3,13,22,.6)'}]}>
              <Text style={{color:INK.text,fontSize:x.glyph*.8,fontWeight:'800'}}>A</Text>
            </Pressable>)}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>:null}
  </View>;
}

const styles=StyleSheet.create({
  top:{flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:12,paddingVertical:8},
  round:{width:40,height:40,borderRadius:20,alignItems:'center',justifyContent:'center',
    backgroundColor:'rgba(255,255,255,.08)'},
  title:{fontFamily:'serif',fontSize:17,fontWeight:'800',color:INK.text},
  segment:{flexDirection:'row',borderRadius:20,padding:3,backgroundColor:'rgba(255,255,255,.08)'},
  segmentItem:{height:34,paddingHorizontal:11,borderRadius:17,alignItems:'center',justifyContent:'center'},
  frame:{position:'absolute',borderRadius:12,overflow:'hidden',
    shadowColor:'#000',shadowOpacity:.5,shadowRadius:18,elevation:12},
  guide:{position:'absolute',left:0,right:0,height:1.5},
  textHandle:{position:'absolute',left:'6%',right:'6%',borderWidth:1.2,borderStyle:'dashed',borderRadius:10},
  pending:{position:'absolute',left:14,right:74,top:8,flexDirection:'row',gap:8,alignItems:'flex-start',
    padding:10,borderRadius:12,backgroundColor:'rgba(3,13,22,.82)',borderWidth:1,borderColor:INK.line},
  rail:{position:'absolute',right:10,top:0,bottom:0,justifyContent:'center',gap:9},
  railButton:{width:44,height:44,borderRadius:22,borderWidth:1,alignItems:'center',justifyContent:'center'},
  strip:{backgroundColor:INK.bar,borderTopWidth:1,borderTopColor:INK.line,paddingTop:9,gap:6},
  stripTitle:{color:INK.muted,fontSize:10.5,fontWeight:'800',letterSpacing:1.1,paddingHorizontal:16},
  stripRow:{gap:8,paddingHorizontal:14,paddingBottom:10,alignItems:'center'},
  chip:{minWidth:70,height:58,borderRadius:14,borderWidth:1,alignItems:'center',justifyContent:'center',
    gap:2,paddingHorizontal:12},
  chipText:{color:INK.muted,fontSize:10.5,fontWeight:'700'},
  bandChip:{width:64,height:12,marginBottom:3},
  swatchWrap:{alignItems:'center',gap:4,width:58},
  swatchRing:{width:40,height:40,borderRadius:20,borderWidth:2,alignItems:'center',justifyContent:'center'},
  swatch:{width:30,height:30,borderRadius:15,borderWidth:1,borderColor:'rgba(0,0,0,.25)'},
  hint:{flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:8},
  preset:{maxWidth:210,minHeight:50,borderRadius:13,borderWidth:1,justifyContent:'center',
    paddingHorizontal:12,paddingVertical:7},
  footer:{flexDirection:'row',gap:10,paddingHorizontal:14,paddingVertical:10,backgroundColor:INK.bar,
    borderTopWidth:1,borderTopColor:INK.line},
  secondary:{flex:1,minHeight:48,borderRadius:14,borderWidth:1.2,borderColor:'rgba(255,255,255,.28)',
    flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7},
  primary:{flex:1.4,minHeight:48,borderRadius:14,backgroundColor:INK.primary,
    flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},
  typeTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16,paddingTop:8},
  done:{flexDirection:'row',alignItems:'center',gap:6,height:40,paddingHorizontal:16,borderRadius:20,
    backgroundColor:INK.gold},
  typeInput:{textAlignVertical:'center',padding:0,maxHeight:'80%'},
  typeColors:{gap:12,paddingRight:14,alignItems:'center'},
  typeFonts:{gap:8,paddingHorizontal:14,paddingVertical:10,alignItems:'center'},
  typeFont:{height:40,paddingHorizontal:14,borderRadius:20,borderWidth:1,alignItems:'center',justifyContent:'center'},
});
