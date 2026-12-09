import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PRAYER_PALETTE,KLASIK_PRAYER_PALETTE,PRAYER_COLOR_SWATCHES,PRAYER_PALETTE_PRESETS,choosePrayerColor,isHexColor,
  parsePrayerColorChoice,prayerColorFromHueTone,prayerColorHueTone,prayerDialBadgeInkFor,resolvePrayerPalette,
  prayerWidgetAccent,widgetPrayerPalette,resolvePrayerInks,prayerInkOptions,effectivePrayerInk,
  parsePrayerInkChoice,choosePrayerInk,contrastRatio,PRAYER_INK_MIN_CONTRAST,
} from './prayerColors.ts';
import {PRAYER_BADGE_DARK_INK,prayerDialBadgeInk,prayerBadgeInk as prayerBadgeInkOf} from './prayerWheelPresentation.ts';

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
    assert.ok(hexes.includes(hex),'the app colours are in the palette');
  // Owner (06.12.2026): Okyanus is the app's own, Klasik still one tap away.
  assert.equal(PRAYER_PALETTE_PRESETS[0].id,'okyanus');
  assert.equal(PRAYER_PALETTE_PRESETS[0].colors,DEFAULT_PRAYER_PALETTE,'the app’s own first');
  assert.deepEqual(DEFAULT_PRAYER_PALETTE,
    {imsak:'#1F2F5C',gunes:'#9CC9EE',ogle:'#22B4E8',ikindi:'#1FA7A8',aksam:'#3D6FD6',yatsi:'#2F4E96'});
  assert.equal(PRAYER_PALETTE_PRESETS.find(preset=>preset.id==='klasik')!.colors,KLASIK_PRAYER_PALETTE);
  for(const preset of PRAYER_PALETTE_PRESETS){
    const six=Object.values(preset.colors);
    assert.equal(six.length,6);
    assert.equal(new Set(six).size,6,preset.name+': six different colours');
    assert.ok(six.every(hex=>hexes.includes(hex)),preset.name+' uses the palette');
  }
});

test('badge text reads on any chosen colour; the app’s own keep the owner’s dark ink',()=>{
  // The owner's dark ink on the app's own colours wherever it reads, and on
  // Yatsı's night blue (03.12.2026); Okyanus's deep İmsak takes a pale ink.
  for(const [key,hex] of Object.entries(DEFAULT_PRAYER_PALETTE)){
    const ink=prayerDialBadgeInkFor(key as never,hex);
    if(key==='imsak'){
      assert.equal(ink,prayerBadgeInkOf(hex));
      assert.ok(contrast(ink,hex)>=4.5,'İmsak reads, got '+contrast(ink,hex).toFixed(2));
    }else assert.equal(ink,prayerDialBadgeInk(hex),key);
  }
  assert.equal(prayerDialBadgeInkFor('yatsi',DEFAULT_PRAYER_PALETTE.yatsi),PRAYER_BADGE_DARK_INK);
  assert.equal(prayerDialBadgeInkFor('aksam',DEFAULT_PRAYER_PALETTE.aksam),PRAYER_BADGE_DARK_INK);
  for(const {hex,name} of PRAYER_COLOR_SWATCHES){
    if(hex===DEFAULT_PRAYER_PALETTE.ikindi)continue;
    const ink=prayerDialBadgeInkFor('ikindi',hex);
    assert.ok(contrast(ink,hex)>=4.5,name+' badge text at least 4.5:1, got '+contrast(ink,hex).toFixed(2));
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

test('the widgets paint with the same colours, inks and shades',()=>{
  // The app's own palette gives exactly what the widgets draw by themselves.
  const own=widgetPrayerPalette(DEFAULT_PRAYER_PALETTE);
  assert.deepEqual(own.colors,['#1F2F5C','#9CC9EE','#22B4E8','#1FA7A8','#3D6FD6','#2F4E96']);
  assert.deepEqual(own.inks,['#D2D5DE','#263D4E','#0D394D','#0C313B','#FFFFFF','#D5DCEA'],'BADGE_INK');
  assert.deepEqual(own.badgeInks,['#D2D5DE','#263D4E','#0D394D','#0C313B','#081A26','#081A26'],'BADGE_TEXT_INK');
  const java={dark:['#6D7895','#BFDCF4','#6FCEF0','#6DC6C6','#81A1E4','#788CBB'],
    light:['#172345','#7597B3','#1A87AE','#177D7E','#2E53A1','#233A70']};
  const near=(a:string,b:string)=>[1,3,5].every(i=>Math.abs(parseInt(a.slice(i,i+2),16)-parseInt(b.slice(i,i+2),16))<=1);
  own.accentDark.forEach((hex,i)=>assert.ok(near(hex,java.dark[i]),'navy shade '+i));
  own.accentLight.forEach((hex,i)=>assert.ok(near(hex,java.light[i]),'ivory shade '+i));
  assert.deepEqual(own.custom,[false,false,false,false,false,false]);
  // A chosen colour: only that prayer is marked, with its own inks.
  const mine=widgetPrayerPalette(resolvePrayerPalette({aksam:'#5B3F8C'}));
  assert.deepEqual(mine.custom,[false,false,false,false,true,false]);
  assert.equal(mine.colors[4],'#5B3F8C');
  assert.ok(contrast(mine.badgeInks[4],'#5B3F8C')>=4.5,'a dark choice gets a light badge text');
  // 0x5B + .35×(255−0x5B) = 0x94 …
  assert.equal(prayerWidgetAccent('#5B3F8C','dark'),'#9482B4');
  assert.throws(()=>prayerWidgetAccent('purple','dark'));
});

test('Kart yazısı: Otomatik, Koyu or Açık, only what reads on the colour',()=>{
  // Otomatik is what the app has always painted: the owner's dark badge
  // text on its own six, the icon ink of the colour's family.
  const own=resolvePrayerInks(DEFAULT_PRAYER_PALETTE,null);
  for(const [key,hex] of Object.entries(DEFAULT_PRAYER_PALETTE)){
    assert.equal(own[key as never].badge,prayerDialBadgeInkFor(key as never,hex));
    assert.equal(own[key as never].icon,prayerBadgeInkOf(hex));
  }
  // The app's own Yatsı: Koyu stays selectable (it is Otomatik), Açık reads too.
  const yatsi=prayerInkOptions('yatsi',DEFAULT_PRAYER_PALETTE.yatsi);
  assert.ok(yatsi.dark.readable&&yatsi.light.readable);
  // Öğle's bright cyan: a light ink would not read, so it is not offered.
  const ogle=prayerInkOptions('ogle',DEFAULT_PRAYER_PALETTE.ogle);
  assert.ok(ogle.dark.readable);
  assert.ok(!ogle.light.readable,'light on cyan '+contrastRatio(ogle.light.ink,DEFAULT_PRAYER_PALETTE.ogle).toFixed(2));
  // Every palette colour has a readable choice, and whatever is offered reads.
  for(const {hex,name} of PRAYER_COLOR_SWATCHES){
    const options=prayerInkOptions('aksam',hex);
    assert.ok(options.dark.readable||options.light.readable,name);
    for(const mode of ['dark','light'] as const)
      if(options[mode].readable&&options[mode].ink!==options.auto.badge)
        assert.ok(contrastRatio(options[mode].ink,hex)>=PRAYER_INK_MIN_CONTRAST,name+' '+mode);
    assert.notEqual(options.dark.ink,options.light.ink);
  }
  // A choice that stops reading after a colour change falls back to Otomatik.
  assert.equal(effectivePrayerInk('aksam','#1F2F5C',{aksam:'light'}),'light');
  assert.equal(effectivePrayerInk('aksam','#E9DFC8',{aksam:'light'}),'auto','light ink on ivory');
  assert.equal(effectivePrayerInk('aksam','#E9DFC8',{}),'auto');
  // Chosen: badge and icons take the same ink.
  const mine=resolvePrayerInks(resolvePrayerPalette({aksam:'#1F2F5C'}),{aksam:'light'});
  assert.equal(mine.aksam.badge,mine.aksam.icon);
  assert.ok(contrastRatio(mine.aksam.badge,'#1F2F5C')>=4.5);
  // Stored choices: only known prayers and modes; Otomatik is not stored.
  assert.deepEqual(parsePrayerInkChoice({aksam:'light',ogle:'auto',yatsi:'pink',kuşluk:'dark'}),{aksam:'light'});
  assert.deepEqual(parsePrayerInkChoice('light'),{});
  assert.deepEqual(choosePrayerInk({aksam:'light'},'aksam','auto'),{});
  assert.deepEqual(choosePrayerInk({},'yatsi','light'),{yatsi:'light'});
  // The widgets get the same inks.
  const widget=widgetPrayerPalette(DEFAULT_PRAYER_PALETTE,{yatsi:'light'});
  assert.equal(widget.badgeInks[5],prayerInkOptions('yatsi',DEFAULT_PRAYER_PALETTE.yatsi).light.ink);
  assert.equal(widget.inks[5],widget.badgeInks[5]);
  assert.deepEqual(widget.custom,[false,false,false,false,false,false],'the colour itself is the app’s own');
});
