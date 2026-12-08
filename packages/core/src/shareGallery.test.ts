import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GALLERY_CATEGORIES,GALLERY_PRESETS,GALLERY_TEXT_MAX_LENGTH,
  DEFAULT_GALLERY_DRAFT,canExportGalleryDesign,cleanGalleryText,
  galleryFormatDimensions,galleryTextRelativeTop,galleryTextFitScale,parseGalleryDraft,
  galleryTextTop,galleryTextDrag,GALLERY_TEXT_Y_MIN,GALLERY_TEXT_Y_MAX,
  galleryAspect,galleryExportDimensions,GALLERY_EXPORT_WIDTH,galleryCoverRect,
} from './shareGallery.ts';

test('Turkish ready greetings are unique, plain text and do not claim verses',()=>{
  const ids=new Set(GALLERY_PRESETS.map(x=>x.id));
  assert.equal(ids.size,GALLERY_PRESETS.length);
  assert.ok(GALLERY_PRESETS.some(x=>x.text==='Hayırlı Cumalar'));
  assert.ok(GALLERY_PRESETS.every(x=>x.text.length<=GALLERY_TEXT_MAX_LENGTH));
  assert.ok(GALLERY_PRESETS.every(x=>GALLERY_CATEGORIES.some(c=>c.id===x.category)));
});
test('untrusted user input is sanitized and capped before entering export',()=>{
  assert.equal(cleanGalleryText('Merhaba\r\nDünya\u0000'),'Merhaba\nDünya');
  assert.equal(cleanGalleryText('a'.repeat(180)).length,GALLERY_TEXT_MAX_LENGTH);
  assert.equal(canExportGalleryDesign(false,'Hayırlı Cumalar'),false);
  assert.equal(canExportGalleryDesign(true,'  '),false);
  assert.equal(canExportGalleryDesign(true,'Hayırlı Cumalar'),true);
});
test('story and feed export dimensions preserve their aspect ratios',()=>{
  assert.deepEqual(galleryFormatDimensions('story'),{width:1080,height:1920});
  assert.deepEqual(galleryFormatDimensions('post'),{width:1080,height:1350});
  assert.ok(galleryTextRelativeTop('top')<galleryTextRelativeTop('center'));
  assert.ok(galleryTextRelativeTop('center')<galleryTextRelativeTop('bottom'));
});
test('invalid locally saved draft cannot override validated editor preferences',()=>{
  assert.deepEqual(parseGalleryDraft(DEFAULT_GALLERY_DRAFT),DEFAULT_GALLERY_DRAFT);
  assert.equal(parseGalleryDraft({ ...DEFAULT_GALLERY_DRAFT,font:'unknown'}),null);
  assert.equal(parseGalleryDraft({...DEFAULT_GALLERY_DRAFT,text:'x'.repeat(500)}),null);
  assert.equal(parseGalleryDraft({...DEFAULT_GALLERY_DRAFT,format:'square'}),null);
  // Drafts from before 05.12.2026 keep their messages: the whole photograph
  // on a mat ('contain') opens as the photograph's own shape, a filled 9:16
  // or 4:5 stays as it was, an odd framing value is still rejected.
  for(const format of ['story','post'] as const){
    const legacy={...DEFAULT_GALLERY_DRAFT,format,text:'Selam'};
    assert.equal(parseGalleryDraft({...legacy,photoFit:'contain'})?.format,'original');
    assert.equal(parseGalleryDraft({...legacy,photoFit:'cover'})?.format,format);
    assert.equal(parseGalleryDraft({...legacy,photoFit:'cover'})?.text,'Selam');
    assert.equal(parseGalleryDraft(legacy)?.format,format);
  }
  assert.equal(parseGalleryDraft({...DEFAULT_GALLERY_DRAFT,photoFit:'stretch'}),null);
  assert.ok(!('photoFit' in parseGalleryDraft({...DEFAULT_GALLERY_DRAFT,photoFit:'cover'})!),'no framing in new drafts');

});

test('long greetings shrink before they can be truncated by the exported canvas',()=>{
  assert.equal(galleryTextFitScale('Hayırlı Cumalar'),1);
  assert.ok(galleryTextFitScale('A'.repeat(160))<.5);
  assert.ok(galleryTextRelativeTop('top')>=.25);
  assert.ok(galleryTextRelativeTop('bottom')<=.75);
});

test('the shared picture is the photograph itself: its own shape by default, or 9:16 / 4:5 filled',()=>{
  assert.equal(DEFAULT_GALLERY_DRAFT.format,'original');
  // The photograph's own shape, 1080 wide, nothing added around it.
  assert.deepEqual(galleryExportDimensions('original',2/3),{width:1080,height:1620});
  assert.deepEqual(galleryExportDimensions('original',3/4),{width:1080,height:1440});
  assert.deepEqual(galleryExportDimensions('original',9/16),{width:1080,height:1920});
  assert.equal(galleryExportDimensions('original',4/3).height,810,'a landscape photograph stays landscape');
  // Odd panoramas are held between 9:16 and 16:9; an unknown shape is 4:5.
  assert.equal(galleryAspect('original',.2),9/16);
  assert.equal(galleryAspect('original',5),16/9);
  for(const odd of [null,0,-1,Number.NaN,Number.POSITIVE_INFINITY])
    assert.equal(galleryAspect('original',odd),4/5);
  // 9:16 and 4:5 do not depend on the photograph.
  assert.deepEqual(galleryExportDimensions('story',2/3),{width:1080,height:1920});
  assert.deepEqual(galleryExportDimensions('post',2/3),{width:1080,height:1350});
  assert.equal(GALLERY_EXPORT_WIDTH,1080);
});

test('the text is dragged on the picture, inside the safe band, settling on the classic places',()=>{
  assert.equal(DEFAULT_GALLERY_DRAFT.textY,null);
  assert.equal(galleryTextTop(DEFAULT_GALLERY_DRAFT),galleryTextRelativeTop('center'));
  assert.equal(galleryTextTop({position:'top',textY:.41}),.41,'a dragged text keeps its place');
  // Inside the band, never under WhatsApp's own top or bottom chrome.
  assert.deepEqual(galleryTextDrag(.5,-.9),{textY:GALLERY_TEXT_Y_MIN,position:'top',snapped:false});
  assert.deepEqual(galleryTextDrag(.5,.9),{textY:GALLERY_TEXT_Y_MAX,position:'bottom',snapped:false});
  // Close to the top, centre or bottom place: it settles there.
  assert.deepEqual(galleryTextDrag(.5,.015),{textY:.5,position:'center',snapped:true});
  assert.deepEqual(galleryTextDrag(.5,-.215),{textY:.27,position:'top',snapped:true});
  const free=galleryTextDrag(.5,.1);
  assert.ok(Math.abs(free.textY-.6)<1e-12&&!free.snapped&&free.position==='center');
  // Old drafts (no textY) open; an odd textY is dropped, not the draft.
  const {textY:_none,...old}=DEFAULT_GALLERY_DRAFT;
  assert.equal(parseGalleryDraft(old)?.textY,null);
  assert.equal(parseGalleryDraft({...DEFAULT_GALLERY_DRAFT,textY:.63})?.textY,.63);
  assert.equal(parseGalleryDraft({...DEFAULT_GALLERY_DRAFT,textY:1.4})?.textY,null);
  assert.equal(parseGalleryDraft({...DEFAULT_GALLERY_DRAFT,textY:'up'})?.textY,null);
});

test('the photograph is laid out with exact numbers: the whole of it in its own shape, centred and evenly cropped otherwise',()=>{
  const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-9,a+' ≠ '+b);
  // Its own shape ('original'): exactly the canvas, nothing cropped or enlarged.
  for(const aspect of [2/3,1080/1578,9/16,4/5,3/4]){
    const w=392.7,h=w/galleryAspect('original',aspect);
    const rect=galleryCoverRect(w,h,aspect);
    close(rect.left,0);close(rect.top,0);close(rect.width,w);close(rect.height,h);
  }
  // 9:16 from a 2:3 photograph: full height, sides cropped evenly.
  const story=galleryCoverRect(360,640,2/3);
  close(story.height,640);close(story.width,640*2/3);close(story.left,(360-640*2/3)/2);close(story.top,0);
  // 4:5 from a 2:3 photograph: full width, top and bottom cropped evenly.
  const post=galleryCoverRect(400,500,2/3);
  close(post.width,400);close(post.height,600);close(post.top,-50);close(post.left,0);
  // Always covers the canvas, centred, never larger than needed to cover it.
  for(const [w,h,a] of [[300,533,.5],[300,375,1.2],[1080,1920,9/16],[500,500,2/3]] as const){
    const r=galleryCoverRect(w,h,a);
    assert.ok(r.left<=1e-9&&r.top<=1e-9&&r.left+r.width>=w-1e-9&&r.top+r.height>=h-1e-9,'covers');
    close(r.left*2+r.width,w);close(r.top*2+r.height,h);
    close(r.width/r.height,a);
    assert.ok(Math.abs(r.width-w)<1e-9||Math.abs(r.height-h)<1e-9,'one side exact');
  }
  // Unknown shape or empty canvas: exactly the canvas.
  for(const odd of [null,0,-2,Number.NaN])assert.deepEqual(galleryCoverRect(300,400,odd),{left:0,top:0,width:300,height:400});
});

// Notlar-2 §13 (owner, 08.12.2026): the camideyiz.biz band, bottom centre.
test('the band is grey unless blue or black is chosen; older drafts get grey',async()=>{
  const {GALLERY_BANDS}=await import('./shareGallery.ts');
  assert.equal(DEFAULT_GALLERY_DRAFT.band,'gray');
  assert.deepEqual(GALLERY_BANDS,['gray','blue','black']);
  const {band:_,...older}=DEFAULT_GALLERY_DRAFT;
  assert.equal(parseGalleryDraft(older)?.band,'gray');
  for(const band of GALLERY_BANDS)
    assert.equal(parseGalleryDraft({...DEFAULT_GALLERY_DRAFT,band})?.band,band);
  assert.equal(parseGalleryDraft({...DEFAULT_GALLERY_DRAFT,band:'red'}),null);
});
test('the band sits centred on the bottom edge, in its own shape',async()=>{
  const {galleryBandRect,GALLERY_BAND_ASPECT}=await import('./shareGallery.ts');
  for(const [width,height] of [[1080,1920],[1080,1350],[1080,1440],[1080,608],[392.7,698.1]]){
    const band=galleryBandRect(width,height);
    assert.ok(Math.abs(band.top+band.height-height)<1e-9,'flush with the bottom');
    assert.ok(Math.abs(band.left*2+band.width-width)<1e-9,'centred');
    assert.ok(band.width<=width*.5+1e-9,'at most half the width');
    assert.ok(band.height<=height*.09+1e-9,'a wide photograph keeps its picture');
    assert.ok(Math.abs(band.width/band.height-GALLERY_BAND_ASPECT)<1e-9,'never stretched');
  }
  // 9:16 at 1080 px: half the width, about 100 px tall.
  const story=galleryBandRect(1080,1920);
  assert.equal(story.width,540);
  assert.equal(Math.round(story.height),100);
  // A 16:9 photograph: the band gives way to keep the picture.
  assert.ok(galleryBandRect(1080,608).width<540);
  assert.throws(()=>galleryBandRect(0,100));
});
