import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PRAYER_PALETTE,PRAYER_COLOR_SWATCHES,PRAYER_PALETTE_PRESETS,choosePrayerColor,isHexColor,
  parsePrayerColorChoice,prayerColorFromHueTone,prayerColorHueTone,prayerDialBadgeInkFor,resolvePrayerPalette,
} from './prayerColors.ts';
import {PRAYER_BADGE_DARK_INK,prayerDialBadgeInk} from './prayerWheelPresentation.ts';

const luminance=(hex:string)=>{
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
    .map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));
  return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
};
const contrast=(a:string,b:string)=>{
  const [x,y]=[luminance(a),luminance(b)];
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
};

test('a choice paints over the app’s own colours, prayer by prayer',()=>{
  assert.deepEqual(resolvePrayerPalette(null),DEFAULT_PRAYER_PALETTE);
  const palette=resolvePrayerPalette({aksam:'#B8434E'});
  assert.equal(palette.aksam,'#B8434E');
  assert.equal(palette.yatsi,DEFAULT_PRAYER_PALETTE.yatsi,'the others keep theirs');
  assert.equal(resolvePrayerPalette({aksam:'red' as never}).aksam,DEFAULT_PRAYER_PALETTE.aksam);
  // Choosing the app's own colour clears the choice instead of storing it.
  let choice=choosePrayerColor({},'ogle','#8C7BD1');
  assert.deepEqual(choice,{ogle:'#8C7BD1'});
  choice=choosePrayerColor(choice,'ogle',DEFAULT_PRAYER_PALETTE.ogle);
  assert.deepEqual(choice,{});
  assert.throws(()=>choosePrayerColor({},'ogle','#12345'));
});

test('only a whole stored choice is used',()=>{
  assert.deepEqual(parsePrayerColorChoice({imsak:'#3D6FD6',gunes:'#zzzzzz',ogle:'#22b4e8',
    kuşluk:'#3D6FD6',yatsi:DEFAULT_PRAYER_PALETTE.yatsi}),{imsak:'#3D6FD6'});
  assert.deepEqual(parsePrayerColorChoice(null),{});
  assert.deepEqual(parsePrayerColorChoice(['#3D6FD6']),{});
  assert.ok(isHexColor('#ABCDEF')&&!isHexColor('#abcdef')&&!isHexColor('ABCDEF'));
});

test('the palette and the ready themes are whole and distinct',()=>{
  const hexes=PRAYER_COLOR_SWATCHES.map(swatch=>swatch.hex);
  assert.ok(hexes.length>=24);
  assert.equal(new Set(hexes).size,hexes.length,'no colour twice');
  assert.ok(hexes.every(isHexColor));
  assert.equal(new Set(PRAYER_COLOR_SWATCHES.map(swatch=>swatch.name)).size,hexes.length);
  for(const hex of Object.values(DEFAULT_PRAYER_PALETTE))
    assert.ok(hexes.includes(hex)||hex==='#C06A3E'||hex==='#D8933B','the app colours are in the palette');
  assert.equal(PRAYER_PALETTE_PRESETS[0].colors,DEFAULT_PRAYER_PALETTE,'Klasik first');
  for(const preset of PRAYER_PALETTE_PRESETS){
    const six=Object.values(preset.colors);
    assert.equal(six.length,6);
    assert.equal(new Set(six).size,6,preset.name+': six different colours');
    assert.ok(six.every(hex=>hexes.includes(hex)),preset.name+' uses the palette');
  }
});

test('badge text reads on any chosen colour; the app’s own keep the owner’s dark ink',()=>{
  for(const [key,hex] of Object.entries(DEFAULT_PRAYER_PALETTE))
    assert.equal(prayerDialBadgeInkFor(key as never,hex),prayerDialBadgeInk(hex));
  assert.equal(prayerDialBadgeInkFor('yatsi',DEFAULT_PRAYER_PALETTE.yatsi),PRAYER_BADGE_DARK_INK);
  for(const {hex,name} of PRAYER_COLOR_SWATCHES){
    const ink=prayerDialBadgeInkFor('imsak',hex===DEFAULT_PRAYER_PALETTE.imsak?'#1F2F5C':hex);
    const bg=hex===DEFAULT_PRAYER_PALETTE.imsak?'#1F2F5C':hex;
    assert.ok(contrast(ink,bg)>=4.5,name+' badge text at least 4.5:1, got '+contrast(ink,bg).toFixed(2));
  }
});

test('a colour of one’s own from two sliders, and back',()=>{
  // Hue 0, tone .5: lightness .28+.46×.5 = .51 at saturation .62.
  assert.equal(prayerColorFromHueTone(0,.5),'#D03535');
  assert.equal(prayerColorFromHueTone(360,.5),prayerColorFromHueTone(0,.5));
  assert.ok(isHexColor(prayerColorFromHueTone(212,0))&&isHexColor(prayerColorFromHueTone(212,1)));
  assert.ok(luminance(prayerColorFromHueTone(212,0))<luminance(prayerColorFromHueTone(212,1)),'tone runs deep to light');
  for(const [hue,tone] of [[0,.5],[48,.8],[140,.3],[212,.62],[300,.1]] as const){
    const back=prayerColorHueTone(prayerColorFromHueTone(hue,tone));
    assert.ok(Math.abs(back.hue-hue)<1.5&&Math.abs(back.tone-tone)<.02,hue+'/'+tone+' round trip');
  }
  assert.throws(()=>prayerColorHueTone('blue'));
});
