import type {KerahatSettings,PrayerSchedule} from '@camideyiz/core';
import {hasAndroidNativeWidgetBridge} from '../native/nativeRuntime';
import type {WidgetSyncResult} from './widgetSyncShared';
import {publishAndroidWidgetTimeline,repairPersistedAndroidWidget,
  selectAndroidWidgetDistrict,reportAndroidWidgetTransfer}
  from './widgetNativeDiagnostics.android';

/**
 * Android draws native RemoteViews; no isolated Expo widget JS engine.
 * The validated app calendar is written to Android before we acknowledge
 * it. A broadcast-style success is never reported as launcher pixel proof.
 * Existing app/WidgetKit flows and the iOS widget timeline are unaffected.
 */
/** District switch is the only path that can clear an old-city timeline.
 * A same-city network failure is never a cache invalidation signal. */
export async function prepareWidgetDistrict(cityId:number):Promise<void>{
  if(!hasAndroidNativeWidgetBridge())throw new Error('Android widget köprüsü bulunamadı; APK güncel mi?');
  const status=await selectAndroidWidgetDistrict(cityId);
  if(!status)throw new Error('Android widget köprüsü bulunamadı');
  if(status.activeCityId!==cityId)
    throw new Error('Android seçilen ilçeyi kaydetmedi');
}
export async function recordWidgetTransferIssue(
  cityId:number,stage:'waiting'|'failed',detail:string,
):Promise<void>{
  if(!hasAndroidNativeWidgetBridge()||cityId<=0)return;
  await reportAndroidWidgetTransfer(cityId,stage,detail);
}

export async function syncPrayerWidgets(
  days:readonly PrayerSchedule[],nowMs:number,cityId=0,sourceAt=nowMs,
  kerahat?:KerahatSettings,
):Promise<WidgetSyncResult>{
  if(!hasAndroidNativeWidgetBridge())return {
    available:false,updated:false,
    detail:'Bu sürümde Android widget köprüsü bulunamadı. Güncel native APK kurulmalı.',
  };
  if(!days.length||cityId<=0)return {
    available:true,updated:false,
    detail:'Yayımlanmış takvim bekleniyor. Android’deki mevcut takvim silinmedi.',
  };
  try{
    const native=await publishAndroidWidgetTimeline(days,nowMs,cityId,sourceAt,kerahat);
    const total=native.installedNext+native.installedDay+
      (native.installedCompact??0)+(native.installedFocus??0)+
      (native.installedStrip??0)+
      (native.installedMiniRing??0)+(native.installedPremiumRing??0)+
      (native.installedSlim??0)+(native.installedSquareRing??0)+
      (native.installedRow??0)+(native.installedColumn??0)+
      (native.installedWide??0)+(native.installedDialList??0)+
      (native.installedCountdownTile??0)+(native.installedNextTimeTile??0)+
      (native.installedRingTile??0);
    const result:WidgetSyncResult={
      available:true,
      updated:native.persisted&&native.lastReady&&
        native.hasTimeline&&native.nativeCityId===cityId,
      detail:total===0
        ?'Doğru vakitler Android belleğine kaydedildi. Ana ekrana widget ekleyebilirsin.'
        :'Native saatler kaydedildi; '+total+' kurulu widget için ekran güncellemesi gönderildi. '
          +'Ekranı cihaz üzerinde karşılaştır.',
      installedNext:native.installedNext,
      installedDay:native.installedDay,
      installedCompact:native.installedCompact,installedFocus:native.installedFocus,
      installedStrip:native.installedStrip,
      installedMiniRing:native.installedMiniRing,installedPremiumRing:native.installedPremiumRing,
      installedSlim:native.installedSlim,installedSquareRing:native.installedSquareRing,
      installedRow:native.installedRow,installedColumn:native.installedColumn,
      installedWide:native.installedWide,installedDialList:native.installedDialList,
      installedCountdownTile:native.installedCountdownTile,
      installedNextTimeTile:native.installedNextTimeTile,installedRingTile:native.installedRingTile,
      lastNativeWriteAt:native.lastAppliedAt,
      nextNativeAlarmAt:native.nextAlarmAt,
      nativePersisted:native.persisted,
      launcherConfirmed:false,
    };
    if(native.lastError)return {...result,updated:false,
      detail:'Native widget hatası: '+native.lastError};
    return result;
  }catch(error){
    const message=error instanceof Error?error.message:'bilinmeyen hata';
    await recordWidgetTransferIssue(cityId,'failed',
      'Native aktarım reddedildi: '+message).catch(()=>undefined);
    return {available:true,updated:false,
      detail:'Widget native aktarım hatası: '+message};
  }
}

/** Recover persisted current-district calendar even while the upstream
 * provider / AsyncStorage is temporarily unavailable. Never reuse another city. */
export async function recoverPrayerWidgets(cityId:number):Promise<WidgetSyncResult|null>{
  if(!hasAndroidNativeWidgetBridge())return null;
  try{
    const status=await repairPersistedAndroidWidget(cityId);
    if(!status)return null;
    const count=status.installedNext+status.installedDay+
      (status.installedCompact??0)+(status.installedFocus??0)+
      (status.installedStrip??0)+
      (status.installedMiniRing??0)+(status.installedPremiumRing??0)+
      (status.installedSlim??0)+(status.installedSquareRing??0)+
      (status.installedRow??0)+(status.installedColumn??0)+
      (status.installedWide??0)+(status.installedDialList??0)+
      (status.installedCountdownTile??0)+(status.installedNextTimeTile??0)+
      (status.installedRingTile??0);
    return {
      available:true,updated:status.persisted&&status.lastReady&&!status.lastError,
      detail:status.lastError
        ?'Widget native kurtarma hatası: '+status.lastError
        :status.lastReady
          ?'Seçilen ilçenin kayıtlı yayımlanmış takvimi tekrar çizdirildi. '+count+' widget isteği gönderildi.'
          :'Kayıtlı takvimin geçerli günü kalmadı; güncel yayın bekleniyor.',
      installedNext:status.installedNext,installedDay:status.installedDay,
      installedCompact:status.installedCompact,installedFocus:status.installedFocus,
      installedStrip:status.installedStrip,
      installedMiniRing:status.installedMiniRing,installedPremiumRing:status.installedPremiumRing,
      installedSlim:status.installedSlim,installedSquareRing:status.installedSquareRing,
      installedRow:status.installedRow,installedColumn:status.installedColumn,
      installedWide:status.installedWide,installedDialList:status.installedDialList,
      installedCountdownTile:status.installedCountdownTile,
      installedNextTimeTile:status.installedNextTimeTile,installedRingTile:status.installedRingTile,
      lastNativeWriteAt:status.lastAppliedAt,nextNativeAlarmAt:status.nextAlarmAt,
      nativePersisted:status.persisted,launcherConfirmed:false,
    };
  }catch(error){
    return {available:true,updated:false,detail:
      'Widget kurtarma başarısız: '+(error instanceof Error?error.message:'Bilinmeyen hata')};
  }
}
