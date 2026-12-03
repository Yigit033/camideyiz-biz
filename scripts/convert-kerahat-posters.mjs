// Convert the owner's original PNG kerahet posters (pinned by SHA-256 in
// kerahat-poster-spec.mjs) to lossless WebP, comparing decoded RGBA pixels to
// guarantee the app shows exactly the supplied pixels.
//   node scripts/convert-kerahat-posters.mjs <folder with agir-kerahat.png and hafif-kerahat.png>
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {POSTERS,POSTER_WIDTH,POSTER_HEIGHT} from './kerahat-poster-spec.mjs';

const root=dirname(fileURLToPath(import.meta.url));
const output=resolve(root,'../apps/mobile/assets/kerahat');
const sourceDir=process.argv[2]&&resolve(process.argv[2]);
if(!sourceDir)throw new Error('Pass a directory containing both original PNG poster files.');
const size=POSTER_WIDTH+'x'+POSTER_HEIGHT;
const sha256=buf=>createHash('sha256').update(buf).digest('hex');
const prepared=[];
for(const item of POSTERS){
  const filename=join(sourceDir,item.name+'.png');
  if(!existsSync(filename))throw new Error(item.name+': '+item.name+'.png is missing in '+sourceDir);
  const bytes=readFileSync(filename);
  const sourceSha256=sha256(bytes);
  if(sourceSha256!==item.originalPngSha256)
    throw new Error(item.name+': original PNG SHA-256 mismatch. Refusing a modified source.');
  const meta=await sharp(bytes,{failOn:'error'}).metadata();
  if(meta.format!=='png'||meta.width!==POSTER_WIDTH||meta.height!==POSTER_HEIGHT)
    throw new Error(item.name+': source must be a genuine '+size+' PNG image.');
  const originalRGBA=await sharp(bytes,{failOn:'error'}).ensureAlpha().raw().toBuffer();
  const webp=await sharp(bytes,{failOn:'error'})
    .webp({lossless:true,nearLossless:false,effort:6}).toBuffer();
  const outputRGBA=await sharp(webp,{failOn:'error'}).ensureAlpha().raw().toBuffer();
  if(!originalRGBA.equals(outputRGBA))
    throw new Error(item.name+': pixel mismatch. Refusing a modified poster.');
  const outMeta=await sharp(webp).metadata();
  if(outMeta.format!=='webp'||outMeta.width!==POSTER_WIDTH||outMeta.height!==POSTER_HEIGHT)
    throw new Error(item.name+': output WebP format/dimensions invalid.');
  prepared.push({item,webp,sourceSha256,sourceBytes:bytes.length,
    pixelSha256:sha256(outputRGBA)});
}
// Both inputs are validated BEFORE writing any WebP files.
mkdirSync(output,{recursive:true});
const manifest={version:3,encoding:'webp-lossless',width:POSTER_WIDTH,height:POSTER_HEIGHT,posters:{}};
for(const v of prepared){
  writeFileSync(join(output,v.item.name+'.webp'),v.webp);
  manifest.posters[v.item.key]={
    file:v.item.name+'.webp',sourceFilename:v.item.name+'.png',
    sourceFormat:'png',sourceSha256:v.sourceSha256,
    sourceBytes:v.sourceBytes,webpSha256:sha256(v.webp),
    webpBytes:v.webp.length,pixelSha256:v.pixelSha256,
  };
  console.log(v.item.name+': PNG '+v.sourceBytes+' bytes -> lossless WebP '+v.webp.length+' bytes.');
}
writeFileSync(join(output,'poster-integrity.json'),JSON.stringify(manifest,null,2)+'\n');
console.log('PASS: both posters converted with identical decoded RGBA pixels ('+size+').');
