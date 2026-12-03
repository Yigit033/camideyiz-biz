// Verify that the bundled WebPs are pixel-identical copies of the owner's
// original PNG posters pinned in kerahat-poster-spec.mjs, and that the
// manifest the app reads its dimensions from agrees.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {POSTERS,POSTER_WIDTH,POSTER_HEIGHT} from './kerahat-poster-spec.mjs';

const dir=resolve(dirname(fileURLToPath(import.meta.url)),'../apps/mobile/assets/kerahat');
const size=POSTER_WIDTH+'x'+POSTER_HEIGHT;
const sha256=buf=>createHash('sha256').update(buf).digest('hex');
let manifest;
try{manifest=JSON.parse(readFileSync(join(dir,'poster-integrity.json'),'utf8'));}
catch{console.error('FAIL: missing poster-integrity.json; run scripts/convert-kerahat-posters.mjs.');process.exit(1);}
if(manifest.version!==3||manifest.encoding!=='webp-lossless'||
   manifest.width!==POSTER_WIDTH||manifest.height!==POSTER_HEIGHT)
  throw new Error('Invalid poster manifest schema or dimensions (expected '+size+').');
let valid=true;
for(const item of POSTERS){
  try{
    const m=manifest.posters?.[item.key];
    if(!m||m.file!==item.name+'.webp'||m.sourceFormat!=='png'||
       m.sourceFilename!==item.name+'.png'||typeof m.sourceBytes!=='number'||m.sourceBytes<100)
      throw new Error('missing or invalid source metadata');
    if(m.sourceSha256!==item.originalPngSha256)
      throw new Error('not the owner\'s original PNG (SHA-256 mismatch)');
    const webp=readFileSync(join(dir,m.file));
    if(webp.toString('ascii',0,4)!=='RIFF'||webp.toString('ascii',8,12)!=='WEBP')
      throw new Error('not a WebP file');
    if(sha256(webp)!==m.webpSha256||webp.length!==m.webpBytes)
      throw new Error('file checksum/size mismatch');
    const meta=await sharp(webp,{failOn:'error'}).metadata();
    if(meta.format!=='webp'||meta.width!==POSTER_WIDTH||meta.height!==POSTER_HEIGHT)
      throw new Error('incorrect output dimensions');
    const decoded=await sharp(webp,{failOn:'error'}).ensureAlpha().raw().toBuffer();
    if(sha256(decoded)!==m.pixelSha256)throw new Error('pixel checksum mismatch');
    console.log('PASS '+item.name+': '+size+', original PNG, file and pixel hashes verified.');
  }catch(error){valid=false;console.error('FAIL '+item.name+': '+error.message);}
}
if(!valid){console.error('Do not build a Release APK with incomplete/modified posters.');process.exitCode=1;}
