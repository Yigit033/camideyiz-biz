import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GALLERY_CATEGORIES,GALLERY_PRESETS,GALLERY_TEXT_MAX_LENGTH,
  DEFAULT_GALLERY_DRAFT,canExportGalleryDesign,cleanGalleryText,
  galleryFormatDimensions,galleryTextRelativeTop,galleryTextFitScale,parseGalleryDraft,
  galleryTextTop,galleryTextDrag,GALLERY_TEXT_Y_MIN,GALLERY_TEXT_Y_MAX,
  galleryAspect,galleryExportDimensions,GALLERY_EXPORT_WIDTH,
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
