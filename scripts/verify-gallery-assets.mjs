// Verify bundled WebP gallery assets before release.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const sharp=require('sharp');
const root=process.cwd();
const catalog=fs.readFileSync(path.join(root,'apps/mobile/src/features/gallery/galleryCatalog.ts'),'utf8');
const dir=path.join(root,'apps/mobile/assets/gallery');
const full=[...catalog.matchAll(/require\('\.\.\/\.\.\/\.\.\/assets\/gallery\/([^']+\.webp)'\)/g)]
  .map(x=>x[1]);
const photos=full.filter(name=>!name.endsWith('-thumb.webp'));
const thumbs=full.filter(name=>name.endsWith('-thumb.webp'));
// Galeri 3.0 (05.12.2026): 36 photographs, every category represented,
// every one credited in docs/GALLERY_PHOTOS.md, nothing unused left behind.
const GALLERY_PHOTOS=36;
if(photos.length!==GALLERY_PHOTOS||thumbs.length!==GALLERY_PHOTOS)
  throw Error('Expected '+GALLERY_PHOTOS+' full and '+GALLERY_PHOTOS+' thumbnail imports');
const onDisk=fs.readdirSync(dir).filter(name=>name.endsWith('.webp'));
for(const name of onDisk)if(!full.includes(name))throw Error('Unused gallery file bundled: '+name);
const credits=fs.readFileSync(path.join(root,'docs/GALLERY_PHOTOS.md'),'utf8');
for(const name of photos){
  const id=name.replace('.webp','');
  if(!new RegExp('^\\| '+id+' \\|.*\\]\\(https://(unsplash\\.com|www\\.pexels\\.com)/photo','m').test(credits))
    throw Error('Photo without an Unsplash/Pexels source in docs/GALLERY_PHOTOS.md: '+id);
}
for(const category of ['cuma','dua','kandil','ramazan','bayram','gunaydin','genel'])
  if(!photos.some(name=>name.startsWith(category+'-')))throw Error('No photo for category '+category);
const seen=new Set();
const photoRatios=new Map();
for(const name of full){
 const p=path.join(dir,name);
 if(!fs.existsSync(p))throw Error('Missing gallery image: '+name);
 const data=fs.readFileSync(p);
 if(data.length<1000||data.length>2_000_000)throw Error('Unexpected asset size: '+name);
 const digest=crypto.createHash('sha256').update(data).digest('hex');
 if(seen.has(digest))throw Error('Duplicate optimized image: '+name);
 seen.add(digest);
 const meta=await sharp(data).metadata();
 if(meta.format!=='webp'||!meta.width||!meta.height)throw Error('Invalid WebP: '+name);
 const ratio=meta.width/meta.height;
 if(name.endsWith('-thumb.webp')){
   const photo=name.replace('-thumb.webp','.webp');
   const expected=photoRatios.get(photo);
   if(expected===undefined)throw Error('Missing matching source for thumbnail: '+name);
   if(Math.abs(ratio-expected)>.01)
     throw Error('Thumbnail aspect ratio changed (may be cropped): '+name);
 }else{
   photoRatios.set(name,ratio);
 }
 // The 1080 px wide share needs a 1080 px wide portrait photograph.
 if(!name.endsWith('-thumb.webp')&&(meta.width!==1080||meta.height<meta.width))
   throw Error('Gallery photo must be a 1080 px wide portrait: '+name+' '+meta.width+'x'+meta.height);
}

// The original photograph must fill its own complete *image box*, not be
// zoomed/cropped by Android Fresco's absoluteFill or resizeMethod=resize.
// A two-column masonry layout causes staggered rows; enforce equal-size tiles.
const screen=fs.readFileSync(path.join(root,'apps/mobile/src/app/(tabs)/gallery.tsx'),'utf8');
if(!screen.includes('const TILE_PHOTO_RATIO=2/3')||
   !screen.includes('height:imageHeight')||
   !screen.includes('style={{width:width-2,height:imageHeight}}')||
   !screen.includes('resizeMode="contain"')||
   !screen.includes('flexWrap:\'wrap\'')||
   !screen.includes('height:TILE_META_HEIGHT')||
   !screen.includes('maxWidth:tileWidth*2+TILE_SPACING')||
   !screen.includes("justifyContent:'flex-start'")||
   !screen.includes('tiles.map(slot=>'))
  throw Error('Gallery tiles must show uncropped full sources with identical row heights');
if(screen.includes('StyleSheet.absoluteFill')||
   screen.includes('resizeMethod="resize"')||
   screen.includes('galleryThumbnail(')||
   screen.includes('previewAspectRatio(')||
   screen.includes('heights[0]<=heights[1]'))
  throw Error('Gallery image scaling/masonry regression: full images may zoom or rows stagger');
if(!screen.includes('galleryPhoto(item.id)'))
  throw Error('Gallery tiles must use the full images rather than the tiny thumbnails');

console.log(`Gallery QA OK: ${photos.length} photos + ${thumbs.length} thumbnails`);
