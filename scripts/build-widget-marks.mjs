/**
 * Widget brand marks for both themes. Notlar-3 §9 (owner, 09.12.2026):
 * "Widgetlardaki logolar orijinal olsun". Both marks are the owner's original
 * logo, home-logo.png (the one the home screen shows), with its own colours:
 * no glow, no tone map, nothing redrawn. It is only resampled into the
 * 384×337 transparent box every widget layout and the share card are laid
 * out for (contain, centred), so no layout or aspect contract moves.
 *
 *   node scripts/build-widget-marks.mjs          # writes both PNGs
 *   node scripts/build-widget-marks.mjs --check  # committed PNGs must match
 */
import sharp from 'sharp';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const assets=resolve(import.meta.dirname,'..','apps/mobile/assets');
const SOURCE=resolve(assets,'home-logo.png');
export const OUTPUTS={dark:resolve(assets,'widget-mark-dark.png'),
  light:resolve(assets,'widget-mark-light.png')};
// ≥ 4× the largest on-widget logo box (~96dp at xxxhdpi).
const WIDTH=384,HEIGHT=337;

const mark=await sharp(readFileSync(SOURCE))
  .resize({width:WIDTH,height:HEIGHT,fit:'contain',kernel:'lanczos3',
    background:{r:0,g:0,b:0,alpha:0}})
  .png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
// One original logo on both themes: it reads on navy and on ivory alike.
const built={dark:mark,light:mark};

if(process.argv.includes('--check')){
  for(const [name,png] of Object.entries(built)){
    const file=OUTPUTS[name];
    const a=existsSync(file)?await sharp(readFileSync(file)).raw().toBuffer():Buffer.alloc(0);
    const b=await sharp(png).raw().toBuffer();
    if(!a.equals(b)){console.error('widget-mark-'+name+'.png is stale: run node scripts/build-widget-marks.mjs');process.exit(1);}
  }
  console.log('Widget marks are the original home logo, unchanged in colour (dark + light)');
}else{
  for(const [name,png] of Object.entries(built))writeFileSync(OUTPUTS[name],png);
  const meta=await sharp(built.light).metadata();
  console.log('widget marks written '+meta.width+'x'+meta.height);
}
