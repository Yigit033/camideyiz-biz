import {useEffect,useMemo,useRef,useState} from 'react';
import {
  ActivityIndicator,FlatList,Modal,Pressable,StyleSheet,Text,TextInput,View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Feather} from '@expo/vector-icons';
import {normaliseTurkishPlace,prettyTurkishPlace,prettyWorldPlace,withCentralDistricts,
  worldPlaceKey,TURKIYE_COUNTRY_ID} from '@camideyiz/core';
import {useAppTheme} from '@/theme/ThemeProvider';
import {
  getCountries,getStates,getCities,
  type CityOption,type CountryOption,type StateOption,type PrayerPlaceSelection,
} from './prayerApi';

type Props={
  visible:boolean;onClose:()=>void;
  onSelect:(place:PrayerPlaceSelection)=>Promise<void>|void;
};
const CACHE_PREFIX='@camideyiz/place-directory/v3/';
const MAX_CACHE_AGE_MS=7*86400_000;
const TURKIYE:CountryOption={id:TURKIYE_COUNTRY_ID,name:'TÜRKİYE'};
function parseCached<T extends {id:number;name:string}>(raw:string|null):T[]|null{
  if(!raw)return null;
  try{
    const value:unknown=JSON.parse(raw);
    if(!value||typeof value!=='object')return null;
    const obj=value as {savedAt?:unknown;items?:unknown};
    if(typeof obj.savedAt!=='number'||obj.savedAt>Date.now()+60_000||
      Date.now()-obj.savedAt>MAX_CACHE_AGE_MS||
      !Array.isArray(obj.items)||obj.items.length===0||obj.items.length>1000)return null;
    if(!obj.items.every((v:unknown)=>v&&typeof v==='object'&&
      Number.isSafeInteger((v as {id?:number}).id)&&
      (v as {id:number}).id>0&&
      typeof (v as {name?:unknown}).name==='string'&&
      (v as {name:string}).name.length>1))return null;
    return obj.items as T[];
  }catch{return null;}
}
async function cached<T extends {id:number;name:string}>(key:string):Promise<T[]|null>{
  try{return parseCached<T>(await AsyncStorage.getItem(CACHE_PREFIX+key));}
  catch{return null;}
}
function store<T extends {id:number;name:string}>(key:string,items:T[]):void{
  AsyncStorage.setItem(CACHE_PREFIX+key,JSON.stringify({
    savedAt:Date.now(),items,
  })).catch(()=>undefined);
}

/** Two explicit steps: 1 province, 2 district. A provider directory outage
 * must not silently convert a province click into a province prayer selection.
 * Notlar-3 §1: the country above the list (Türkiye unless changed) opens
 * every country Diyanet publishes; abroad the steps are region and city.
 */
export function LocationPicker({visible,onClose,onSelect}:Props){
  const {colors}=useAppTheme();
  const [country,setCountry]=useState<CountryOption>(TURKIYE);
  const [choosingCountry,setChoosingCountry]=useState(false);
  const [countries,setCountries]=useState<CountryOption[]>([]);
  const [province,setProvince]=useState<StateOption|null>(null);
  const [states,setStates]=useState<StateOption[]>([]);
  const [districts,setDistricts]=useState<CityOption[]>([]);
  const [filter,setFilter]=useState('');
  const [loading,setLoading]=useState(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [offline,setOffline]=useState(false);
  const requestId=useRef(0);
  const abroad=country.id!==TURKIYE_COUNTRY_ID;
  const prettyName=abroad?prettyWorldPlace:prettyTurkishPlace;
  const level=abroad?{one:'Bölge',two:'Şehir'}:{one:'İl',two:'İlçe'};

  const loadProvinces=async(target:CountryOption=country)=>{
    const request=++requestId.current;
    const key=target.id===TURKIYE_COUNTRY_ID?'states':'states/'+target.id;
    setLoading(true);setError('');setOffline(false);setStates([]);
    try{
      const items=await getStates(target.id);
      if(request!==requestId.current)return;
      if(items.length===0)throw new Error('Empty province list');
      setStates(items);
      store(key,items);
    }catch{
      const saved=await cached<StateOption>(key);
      if(request!==requestId.current)return;
      if(saved?.length){
        setStates(saved);setOffline(true);
      }else setError((target.id===TURKIYE_COUNTRY_ID?'İl':'Bölge')+
        ' listesi alınamadı. İnternet bağlantını kontrol edip yeniden dene.');
    }finally{if(request===requestId.current)setLoading(false);}
  };
  const loadCountries=async()=>{
    const request=++requestId.current;
    setChoosingCountry(true);setFilter('');setError('');setOffline(false);setLoading(true);
    try{
      const items=await getCountries();
      if(request!==requestId.current)return;
      setCountries(items);
      store('countries',items);
    }catch{
      const saved=await cached<CountryOption>('countries');
      if(request!==requestId.current)return;
      if(saved?.length){setCountries(saved);setOffline(true);}
      else setError('Ülke listesi alınamadı. İnternet bağlantını kontrol edip yeniden dene.');
    }finally{if(request===requestId.current)setLoading(false);}
  };
  useEffect(()=>{
    if(!visible){requestId.current++;return;}
    setProvince(null);setDistricts([]);setFilter('');setError('');setSaving(false);
    setChoosingCountry(false);
    void loadProvinces();
    return ()=>{requestId.current++;};
  },[visible]);

  const chooseCountry=(next:CountryOption)=>{
    setCountry(next);setChoosingCountry(false);setProvince(null);
    setDistricts([]);setFilter('');
    void loadProvinces(next);
  };
  const loadDistricts=async(next:StateOption)=>{
    const request=++requestId.current;
    setProvince(next);setFilter('');setError('');setLoading(true);
    setOffline(false);setDistricts([]);
    try{
      const items=await getCities(next.id,country.id);
      if(request!==requestId.current)return;
      if(items.length===0)throw new Error('Empty district list');
      // Üsküdar, Çankaya… listed by name on the province-centre calendar.
      setDistricts(abroad?items:withCentralDistricts(next.name,items));
      store('cities/'+next.id,items);
    }catch{
      const saved=await cached<CityOption>('cities/'+next.id);
      if(request!==requestId.current)return;
      const valid=saved?.filter(x=>x.state_id===next.id);
      if(valid?.length){
        setDistricts(abroad?valid:withCentralDistricts(next.name,valid));setOffline(true);
      }else setError(abroad
        ?'Bu bölgenin şehir listesine ulaşılamadı. Tekrar dene veya başka bir bağlantı kullan.'
        :'Bu ilin ilçe rehberine ulaşılamadı. Tekrar dene veya başka bir bağlantı kullan.');
    }finally{if(request===requestId.current)setLoading(false);}
  };
  const back=()=>{
    if(saving)return;
    if(choosingCountry){
      requestId.current++;
      setChoosingCountry(false);setFilter('');setError('');setOffline(false);setLoading(false);
      if(!states.length)void loadProvinces();
    }else if(province){
      requestId.current++;
      setProvince(null);setDistricts([]);setFilter('');setError('');
      setOffline(false);setLoading(false);
    }else onClose();
  };
  const select=async(item:CityOption)=>{
    if(!province||saving||loading)return;
    if(item.state_id!==province.id)return;
    setSaving(true);setError('');
    try{
      await onSelect({
        id:item.id,name:prettyName(item.name),
        stateId:province.id,stateName:prettyName(province.name),
        // Türkiye's selections stay exactly as they were saved before.
        ...(abroad?{countryId:country.id,countryName:prettyWorldPlace(country.name)}:{}),
      });
      // Parent closes picker only after AsyncStorage has saved the district.
    }catch(error){
      setError(error instanceof Error?error.message:
        'Seçim kaydedilemedi. Yeniden dene.');
    }finally{setSaving(false);}
  };
  const filtered=useMemo(()=>{
    if(choosingCountry){
      const query=worldPlaceKey(filter);
      return query?countries.filter(x=>worldPlaceKey(x.name).includes(query)||
        (x.nameEn!==undefined&&worldPlaceKey(x.nameEn).includes(query))):countries;
    }
    const items=province?districts:states;
    if(abroad){
      const query=worldPlaceKey(filter);
      return query?items.filter(x=>worldPlaceKey(x.name).includes(query)||
        (x.nameEn!==undefined&&worldPlaceKey(x.nameEn).includes(query))):items;
    }
    // "uskudar" finds Üsküdar: typed without Turkish letters still matches.
    const query=normaliseTurkishPlace(filter);
    return query?items.filter(x=>normaliseTurkishPlace(x.name).includes(query)):items;
  },[choosingCountry,countries,province,states,districts,filter,abroad]);

  const title=choosingCountry?'Ülke Seç':province?prettyName(province.name):'Konum Seç';
  const subtitle=choosingCountry?'Namaz vakitlerinin ülkesini seç'
    :province?(abroad?'2 / 2 · Şehrini seç':'2 / 2 · İlçeni seç')
    :(abroad?'1 / 2 · Önce bölgeni seç':'1 / 2 · Önce ilini seç');
  return <Modal visible={visible} animationType="slide"
    presentationStyle="pageSheet" onRequestClose={back}>
    <SafeAreaView edges={['top','bottom']}
      style={{flex:1,backgroundColor:colors.canvas}}>
      <View style={[styles.header,{borderBottomColor:colors.border}]}>
        <Pressable accessibilityRole="button"
          accessibilityLabel={choosingCountry||province?'Geri dön':'Kapat'}
          disabled={saving} onPress={back}
          style={[styles.round,{borderColor:colors.border}]}>
          <Feather name={choosingCountry||province?'arrow-left':'x'} size={21} color={colors.text}/>
        </Pressable>
        <View style={{flex:1,alignItems:'center',gap:4}}>
          <Text style={{fontFamily:'serif',fontWeight:'800',fontSize:21,color:colors.text}}>
            {title}
          </Text>
          <Text style={{fontSize:11,color:colors.muted}}>{subtitle}</Text>
        </View>
        <View style={{width:42}}/>
      </View>
      {choosingCountry?null:<View style={styles.steps}>
        <View style={[styles.step,{backgroundColor:province?colors.soft:colors.accentStrong}]}>
          <Text style={{fontSize:11,fontWeight:'800',color:province?colors.text:'#FFF'}}>1 · {level.one}</Text>
        </View>
        <Feather name="chevron-right" size={15} color={colors.muted}/>
        <View style={[styles.step,{backgroundColor:province?colors.accentStrong:colors.soft}]}>
          <Text style={{fontSize:11,fontWeight:'800',color:province?'#FFF':colors.muted}}>2 · {level.two}</Text>
        </View>
      </View>}
      {!choosingCountry&&!province?<Pressable accessibilityRole="button"
        accessibilityLabel={'Ülke: '+prettyWorldPlace(country.name)+'. Değiştirmek için dokun.'}
        disabled={saving} onPress={()=>void loadCountries()}
        style={[styles.country,{backgroundColor:colors.surface,borderColor:colors.border}]}>
        <Feather name="globe" size={17} color={colors.gold}/>
        <Text style={{flex:1,fontSize:14,fontWeight:'700',color:colors.text}}>
          {prettyWorldPlace(country.name)}
        </Text>
        <Text style={{fontSize:12,fontWeight:'700',color:colors.accentStrong}}>Ülkeyi değiştir</Text>
        <Feather name="chevron-right" size={16} color={colors.muted}/>
      </Pressable>:null}
      <View style={[styles.search,{backgroundColor:colors.surface,borderColor:colors.border}]}>
        <Feather name="search" size={18} color={colors.gold}/>
        <TextInput value={filter} onChangeText={setFilter}
          editable={!loading&&!saving}
          style={{flex:1,color:colors.text,fontSize:15}}
          placeholder={choosingCountry?'Ülke ara · ör. Almanya'
            :abroad?(province?'Şehir ara':'Bölge ara')
            :province?'İlçe ara · ör. Pendik, Tuzla':'İl ara · ör. İstanbul'}
          placeholderTextColor={colors.muted} autoCorrect={false}/>
        {filter?<Pressable accessibilityRole="button" onPress={()=>setFilter('')}>
          <Feather name="x" color={colors.muted} size={16}/>
        </Pressable>:null}
      </View>
      {offline?<View style={[styles.hint,{backgroundColor:colors.soft}]}>
        <Feather name="wifi-off" size={15} color={colors.gold}/>
        <Text style={{flex:1,color:colors.muted,fontSize:11,lineHeight:17}}>
          İnternet yok; kayıtlı liste gösteriliyor.
        </Text>
      </View>:null}
      {province&&!choosingCountry?<Text style={{fontSize:11,color:colors.muted,paddingHorizontal:19,marginBottom:8}}>
        {prettyName(province.name)} için namaz takvimi bölgesi seç.
        Seçtiğin {abroad?'şehir':'ilçe'}, ana ekrana ve widget'lara yansıyacak.
      </Text>:null}
      {(loading||saving)?<View style={{alignItems:'center',marginTop:24,gap:9}}>
        <ActivityIndicator color={colors.emerald} size="large"/>
        <Text style={{color:colors.muted,fontSize:12}}>
          {saving?'Seçim kaydediliyor…':choosingCountry?'Ülkeler yükleniyor…':'Takvim bölgeleri yükleniyor…'}
        </Text>
      </View>:null}
      {error?<View style={{paddingHorizontal:22,gap:11,marginTop:12}}>
        <View style={[styles.hint,{backgroundColor:colors.soft}]}>
          <Feather name="alert-circle" size={18} color={colors.gold}/>
          <Text style={{flex:1,color:colors.text,fontSize:12,lineHeight:19}}>{error}</Text>
        </View>
        <Pressable accessibilityRole="button" disabled={saving}
          onPress={()=>choosingCountry?void loadCountries()
            :province?void loadDistricts(province):void loadProvinces()}
          style={[styles.retry,{backgroundColor:colors.accentStrong}]}>
          <Feather name="refresh-cw" color="#FFF" size={16}/>
          <Text style={{color:'#FFF',fontWeight:'800'}}>Tekrar dene</Text>
        </Pressable>
      </View>:null}
      {!loading&&!saving&&!error&&choosingCountry?<FlatList data={filtered as CountryOption[]}
        keyExtractor={item=>'country:'+item.id} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{paddingHorizontal:18,paddingBottom:45}}
        ListEmptyComponent={<Text style={{color:colors.muted,textAlign:'center',marginTop:28}}>
          Sonuç bulunamadı.
        </Text>}
        renderItem={({item})=><Pressable accessibilityRole="button"
          accessibilityLabel={prettyWorldPlace(item.name)+' ülkesini seç'}
          onPress={()=>chooseCountry(item)}
          style={[styles.item,{borderBottomColor:colors.border}]}>
          <View style={[styles.pin,{backgroundColor:colors.soft}]}>
            <Feather name="globe" color={colors.emerald} size={17}/>
          </View>
          <Text style={{flex:1,fontSize:15,fontWeight:'700',color:colors.text}}>
            {prettyWorldPlace(item.name)}
          </Text>
          <Feather name={item.id===country.id?'check-circle':'chevron-right'} size={17}
            color={item.id===country.id?colors.emerald:colors.muted}/>
        </Pressable>}/>:null}
      {!loading&&!saving&&!error&&!choosingCountry?<FlatList data={filtered as (StateOption|CityOption)[]}
        // Central districts share the province-centre ID: the name keeps keys unique.
        keyExtractor={item=>item.id+':'+item.name} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{paddingHorizontal:18,paddingBottom:45}}
        ListEmptyComponent={<Text style={{color:colors.muted,textAlign:'center',marginTop:28}}>
          {province?(abroad?'Eşleşen şehir bulunamadı.':'Bu il için eşleşen ilçe bulunamadı.'):'Sonuç bulunamadı.'}
        </Text>}
        renderItem={({item})=><Pressable accessibilityRole="button"
          accessibilityLabel={prettyName(item.name)+(province
            ?(abroad?' şehrini seç':' ilçesini seç')
            :(abroad?' bölgesini seç':' ilini seç'))}
          onPress={()=>province
            ?void select(item as CityOption)
            :void loadDistricts(item as StateOption)}
          style={[styles.item,{borderBottomColor:colors.border}]}>
          <View style={[styles.pin,{backgroundColor:colors.soft}]}>
            <Feather name={province?'navigation':'map-pin'} color={colors.emerald} size={17}/>
          </View>
          <View style={{flex:1,gap:3}}>
            <Text style={{fontSize:15,fontWeight:'700',color:colors.text}}>
              {prettyName(item.name)}
            </Text>
            {province?<Text style={{color:colors.muted,fontSize:10}}>
              Bu {abroad?'şehrin':'ilçenin'} yayımlanan namaz takvimini kullan
            </Text>:null}
          </View>
          <Feather name={province?'check-circle':'chevron-right'} size={17}
            color={province?colors.emerald:colors.muted}/>
        </Pressable>}/>:null}
    </SafeAreaView>
  </Modal>;
}
const styles=StyleSheet.create({
  header:{height:70,borderBottomWidth:1,flexDirection:'row',alignItems:'center',
    paddingHorizontal:15,gap:8},
  round:{width:42,height:42,borderWidth:1,borderRadius:14,alignItems:'center',justifyContent:'center'},
  steps:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:12,
    paddingTop:13,paddingBottom:3},
  step:{minWidth:75,height:26,borderRadius:13,alignItems:'center',justifyContent:'center',
    paddingHorizontal:9},
  country:{minHeight:48,borderWidth:1,borderRadius:16,marginHorizontal:17,marginTop:14,
    paddingHorizontal:14,flexDirection:'row',alignItems:'center',gap:10},
  search:{height:49,borderWidth:1,borderRadius:17,margin:17,paddingHorizontal:13,
    flexDirection:'row',alignItems:'center',gap:9},
  hint:{borderRadius:14,padding:12,flexDirection:'row',alignItems:'center',
    gap:10,marginHorizontal:19,marginBottom:12},
  item:{minHeight:66,borderBottomWidth:1,flexDirection:'row',alignItems:'center',gap:12},
  pin:{width:38,height:38,borderRadius:13,alignItems:'center',justifyContent:'center'},
  retry:{minHeight:43,borderRadius:13,alignItems:'center',justifyContent:'center',
    flexDirection:'row',gap:8},
});
