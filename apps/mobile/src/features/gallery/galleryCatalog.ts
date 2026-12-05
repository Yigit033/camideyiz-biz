import type {ImageSourcePropType} from 'react-native';
import type {GalleryCategory} from '@camideyiz/core';

export type GallerySlot={
  id:string;title:string;category:GalleryCategory;
  recommendedText:string;index:number;accent:string;
};

/** Galeri 3.0 (owner, 05.12.2026: "çok ama çok daha premium free resimler
 * … çeşit çeşit maneviyatlar için"): 36 editorial photographs from Unsplash
 * and Pexels (free for commercial use, no attribution required; sources in
 * docs/GALLERY_PHOTOS.md). Each is a 1080 px wide WebP with a 480 px
 * thumbnail of the same shape, bundled through static Metro imports so the
 * gallery works offline. Category does not restrict text selection; every
 * preset remains available.
 */
export const APPROVED_GALLERY_IMAGES:Record<string,ImageSourcePropType>={
  'cuma-01':require('../../../assets/gallery/cuma-01.webp'),
  'cuma-02':require('../../../assets/gallery/cuma-02.webp'),
  'cuma-03':require('../../../assets/gallery/cuma-03.webp'),
  'cuma-04':require('../../../assets/gallery/cuma-04.webp'),
  'cuma-05':require('../../../assets/gallery/cuma-05.webp'),
  'cuma-06':require('../../../assets/gallery/cuma-06.webp'),
  'cuma-07':require('../../../assets/gallery/cuma-07.webp'),
  'dua-01':require('../../../assets/gallery/dua-01.webp'),
  'dua-02':require('../../../assets/gallery/dua-02.webp'),
  'dua-03':require('../../../assets/gallery/dua-03.webp'),
  'dua-04':require('../../../assets/gallery/dua-04.webp'),
  'dua-05':require('../../../assets/gallery/dua-05.webp'),
  'dua-06':require('../../../assets/gallery/dua-06.webp'),
  'kandil-01':require('../../../assets/gallery/kandil-01.webp'),
  'kandil-02':require('../../../assets/gallery/kandil-02.webp'),
  'kandil-03':require('../../../assets/gallery/kandil-03.webp'),
  'kandil-04':require('../../../assets/gallery/kandil-04.webp'),
  'kandil-05':require('../../../assets/gallery/kandil-05.webp'),
  'ramazan-01':require('../../../assets/gallery/ramazan-01.webp'),
  'ramazan-02':require('../../../assets/gallery/ramazan-02.webp'),
  'ramazan-03':require('../../../assets/gallery/ramazan-03.webp'),
  'ramazan-04':require('../../../assets/gallery/ramazan-04.webp'),
  'ramazan-05':require('../../../assets/gallery/ramazan-05.webp'),
  'ramazan-06':require('../../../assets/gallery/ramazan-06.webp'),
  'bayram-01':require('../../../assets/gallery/bayram-01.webp'),
  'bayram-02':require('../../../assets/gallery/bayram-02.webp'),
  'bayram-03':require('../../../assets/gallery/bayram-03.webp'),
  'bayram-04':require('../../../assets/gallery/bayram-04.webp'),
  'gunaydin-01':require('../../../assets/gallery/gunaydin-01.webp'),
  'gunaydin-02':require('../../../assets/gallery/gunaydin-02.webp'),
  'gunaydin-03':require('../../../assets/gallery/gunaydin-03.webp'),
  'gunaydin-04':require('../../../assets/gallery/gunaydin-04.webp'),
  'gunaydin-05':require('../../../assets/gallery/gunaydin-05.webp'),
  'genel-01':require('../../../assets/gallery/genel-01.webp'),
  'genel-02':require('../../../assets/gallery/genel-02.webp'),
  'genel-03':require('../../../assets/gallery/genel-03.webp'),
};
export const APPROVED_GALLERY_THUMBNAILS:Record<string,ImageSourcePropType>={
  'cuma-01':require('../../../assets/gallery/cuma-01-thumb.webp'),
  'cuma-02':require('../../../assets/gallery/cuma-02-thumb.webp'),
  'cuma-03':require('../../../assets/gallery/cuma-03-thumb.webp'),
  'cuma-04':require('../../../assets/gallery/cuma-04-thumb.webp'),
  'cuma-05':require('../../../assets/gallery/cuma-05-thumb.webp'),
  'cuma-06':require('../../../assets/gallery/cuma-06-thumb.webp'),
  'cuma-07':require('../../../assets/gallery/cuma-07-thumb.webp'),
  'dua-01':require('../../../assets/gallery/dua-01-thumb.webp'),
  'dua-02':require('../../../assets/gallery/dua-02-thumb.webp'),
  'dua-03':require('../../../assets/gallery/dua-03-thumb.webp'),
  'dua-04':require('../../../assets/gallery/dua-04-thumb.webp'),
  'dua-05':require('../../../assets/gallery/dua-05-thumb.webp'),
  'dua-06':require('../../../assets/gallery/dua-06-thumb.webp'),
  'kandil-01':require('../../../assets/gallery/kandil-01-thumb.webp'),
  'kandil-02':require('../../../assets/gallery/kandil-02-thumb.webp'),
  'kandil-03':require('../../../assets/gallery/kandil-03-thumb.webp'),
  'kandil-04':require('../../../assets/gallery/kandil-04-thumb.webp'),
  'kandil-05':require('../../../assets/gallery/kandil-05-thumb.webp'),
  'ramazan-01':require('../../../assets/gallery/ramazan-01-thumb.webp'),
  'ramazan-02':require('../../../assets/gallery/ramazan-02-thumb.webp'),
  'ramazan-03':require('../../../assets/gallery/ramazan-03-thumb.webp'),
  'ramazan-04':require('../../../assets/gallery/ramazan-04-thumb.webp'),
  'ramazan-05':require('../../../assets/gallery/ramazan-05-thumb.webp'),
  'ramazan-06':require('../../../assets/gallery/ramazan-06-thumb.webp'),
  'bayram-01':require('../../../assets/gallery/bayram-01-thumb.webp'),
  'bayram-02':require('../../../assets/gallery/bayram-02-thumb.webp'),
  'bayram-03':require('../../../assets/gallery/bayram-03-thumb.webp'),
  'bayram-04':require('../../../assets/gallery/bayram-04-thumb.webp'),
  'gunaydin-01':require('../../../assets/gallery/gunaydin-01-thumb.webp'),
  'gunaydin-02':require('../../../assets/gallery/gunaydin-02-thumb.webp'),
  'gunaydin-03':require('../../../assets/gallery/gunaydin-03-thumb.webp'),
  'gunaydin-04':require('../../../assets/gallery/gunaydin-04-thumb.webp'),
  'gunaydin-05':require('../../../assets/gallery/gunaydin-05-thumb.webp'),
  'genel-01':require('../../../assets/gallery/genel-01-thumb.webp'),
  'genel-02':require('../../../assets/gallery/genel-02-thumb.webp'),
  'genel-03':require('../../../assets/gallery/genel-03-thumb.webp'),
};

const SLOT_INPUTS:readonly [string,string,GalleryCategory,string,string][]=[
  ["cuma-01","Süleymaniye Akşamı","cuma","Hayırlı Cumalar","#9B8079"],
  ["cuma-02","Sultanahmet Silueti","cuma","Cumanız mübarek olsun.","#47648C"],
  ["cuma-03","Ayasofya’da Nur","cuma","Hayırlı Cumalar","#826340"],
  ["cuma-04","Selimiye’nin İhtişamı","cuma","Cumanız hayırlara vesile olsun.","#75A4C7"],
  ["cuma-05","Eminönü Akşamı","cuma","Hayırlı Cumalar","#BDA57F"],
  ["cuma-06","Avludan Bakış","cuma","Rabbim cumamızı kabul eylesin.","#8FA2AD"],
  ["cuma-07","Mavi Saat","cuma","Cumanız mübarek olsun.","#7E85BE"],
  ["dua-01","Rahle ve Tesbih","dua","Rabbim dualarınızı kabul etsin.","#87583B"],
  ["dua-02","Sessiz Tilavet","dua","Kur’an’ın nuru kalbinizi aydınlatsın.","#436E7F"],
  ["dua-03","Zikir Vakti","dua","Dilimiz zikirden, kalbimiz şükürden ayrılmasın.","#856057"],
  ["dua-04","Mihrap Işığı","dua","Secdeleriniz kabul olsun.","#8A5B38"],
  ["dua-05","Huzur Işığı","dua","Rabbim kalbimize huzur versin.","#855D3D"],
  ["dua-06","Mushaf ve Tesbih","dua","Dualarda buluşmak dileğiyle.","#B29A8A"],
  ["kandil-01","Hilal ve Süleymaniye","kandil","Kandiliniz mübarek olsun.","#386D8A"],
  ["kandil-02","Yıldızlı Gece","kandil","Kandiliniz mübarek, dualarınız makbul olsun.","#3A5187"],
  ["kandil-03","Gecenin Kubbesi","kandil","Mübarek gecenin bereketi üzerinize olsun.","#845A3D"],
  ["kandil-04","Kandil Işıkları","kandil","Kandiliniz mübarek olsun.","#8A4338"],
  ["kandil-05","Fener Işığı","kandil","Bu mübarek gece hayırlara vesile olsun.","#97603E"],
  ["ramazan-01","Ramazan Feneri","ramazan","Hoş geldin ya şehr-i Ramazan.","#8A6A38"],
  ["ramazan-02","İftar Vakti","ramazan","Hayırlı iftarlar.","#7A5148"],
  ["ramazan-03","Hurma ve Mushaf","ramazan","Ramazanınız mübarek olsun.","#7A5A48"],
  ["ramazan-04","Sabah Fenerleri","ramazan","Hayırlı Ramazanlar.","#8A6B38"],
  ["ramazan-05","Ramazan Hilali","ramazan","On bir ayın sultanı hoş geldin.","#43637F"],
  ["ramazan-06","Hurma Sofrası","ramazan","Hayırlı iftarlar.","#BDA178"],
  ["bayram-01","Bayram Bahçesi","bayram","Bayramınız mübarek olsun.","#75ACC7"],
  ["bayram-02","Lokum ve Lale","bayram","Nice mutlu bayramlara.","#998273"],
  ["bayram-03","Bayram Şekeri","bayram","Bayramınız şeker tadında geçsin.","#8A5738"],
  ["bayram-04","Bayram Sabahı","bayram","İyi bayramlar.","#51A3B8"],
  ["gunaydin-01","Ayasofya Sabahı","gunaydin","Hayırlı Sabahlar","#78ACC4"],
  ["gunaydin-02","Ortaköy Şafağı","gunaydin","Günaydın, hayırlı sabahlar.","#80A7BC"],
  ["gunaydin-03","Ufukta Güneş","gunaydin","Hayırlı akşamlar.","#BF926D"],
  ["gunaydin-04","Sabah Çayı","gunaydin","Günaydın, güzel bir gün olsun.","#A67E45"],
  ["gunaydin-05","Lale Sabahı","gunaydin","Hayırlı günler.","#C7A775"],
  ["genel-01","İznik Çinisi","genel","Allah’a emanet olun.","#A0897D"],
  ["genel-02","Gül ve Sükût","genel","Gönlünüz gül bahçesi olsun.","#815741"],
  ["genel-03","Sisli Göl","genel","Huzurlu bir gün dilerim.","#B59687"],
];
export const GALLERY_SLOTS:readonly GallerySlot[]=SLOT_INPUTS.map((row,index)=>({
  id:row[0],title:row[1],category:row[2],recommendedText:row[3],
  accent:row[4],index:index+1,
}));
export const GALLERY_SLOT_COUNT=GALLERY_SLOTS.length;
export const READY_GALLERY_COUNT=GALLERY_SLOTS.filter(slot=>Boolean(
  APPROVED_GALLERY_IMAGES[slot.id],
)).length;
export function gallerySlot(id:string):GallerySlot|null{
  return GALLERY_SLOTS.find(slot=>slot.id===id)??null;
}
export function galleryPhoto(id:string):ImageSourcePropType|null{
  return APPROVED_GALLERY_IMAGES[id]??null;
}
export function galleryThumbnail(id:string):ImageSourcePropType|null{
  return APPROVED_GALLERY_THUMBNAILS[id]??galleryPhoto(id);
}
