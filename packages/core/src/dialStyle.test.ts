import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_DIAL_STYLE,DIAL_BADGE_BORDER,DIAL_FONTS,DIAL_STYLE_SWATCHES,DIAL_TEXT_OUTLINE,DIAL_TEXT_PRESETS,
  DEFAULT_KERAHET_RING_COLORS,applyDialTextPreset,copyDialBadgeToAll,isDefaultDialStyle,kerahetRingColors,
  minaretTone,parseDialStyle,resetDialBadge,resolveDialBadge,setDialBadgeColor,setDialColor,setDialFont,
  widgetDialBadges,PLAIN_DIAL_CARD,DIAL_MODE_BADGE_PARTS,resetDialStyle,setDialMode,DIAL_MODES,nextDialMode,DIAL_LOOKS,DIAL_SHAPES,
} from './dialStyle.ts';
import {DEFAULT_PRAYER_PALETTE,contrastRatio,resolvePrayerInks,resolvePrayerPalette} from './prayerColors.ts';
import {DIAL_BADGE_HALO,prayerBadgeInk,prayerDialBadgeHalo} from './prayerWheelPresentation.ts';

const palette=DEFAULT_PRAYER_PALETTE;
const inks=resolvePrayerInks(palette,{});

test('Otomatik is the app\'s own dial, piece for piece',()=>{
  assert.ok(isDefaultDialStyle(DEFAULT_DIAL_STYLE));
  for(const key of ['imsak','gunes','ogle','ikindi','aksam','yatsi'] as const){
    assert.deepEqual(resolveDialBadge(key,palette,inks,DEFAULT_DIAL_STYLE),{
      card:palette[key],text:inks[key].badge,
      outline:prayerDialBadgeHalo(inks[key].badge),outlineWidth:DIAL_BADGE_HALO,
      border:'rgba(8,26,38,.56)',borderWidth:.8,icon:inks[key].badge,
    });
  }
  assert.deepEqual(kerahetRingColors(undefined),DEFAULT_KERAHET_RING_COLORS);
});

test('each card piece takes a colour of its own, and goes back to Otomatik',()=>{
  let style=setDialBadgeColor(DEFAULT_DIAL_STYLE,'ogle','card','#1F2F5C');
  // A card of one's own brings a readable ink while the text is Otomatik.
  const own=resolveDialBadge('ogle',palette,inks,style);
  assert.equal(own.card,'#1F2F5C');
  assert.equal(own.text,prayerBadgeInk('#1F2F5C'));
  assert.ok(contrastRatio(own.text,own.card)>=4.5);
  style=setDialBadgeColor(style,'ogle','text','#F2D36B');
  style=setDialBadgeColor(style,'ogle','outline','#000000');
  style=setDialBadgeColor(style,'ogle','border','#E6C478');
  style=setDialBadgeColor(style,'ogle','icon','#FFFFFF');
  assert.deepEqual(resolveDialBadge('ogle',palette,inks,style),{
    card:'#1F2F5C',text:'#F2D36B',outline:'#000000',outlineWidth:DIAL_TEXT_OUTLINE,
    border:'#E6C478',borderWidth:DIAL_BADGE_BORDER.chosenWidth,icon:'#FFFFFF',
  });
  // The other five are untouched.
  assert.deepEqual(resolveDialBadge('imsak',palette,inks,style),resolveDialBadge('imsak',palette,inks,DEFAULT_DIAL_STYLE));
  for(const part of ['card','text','outline','border','icon'] as const)style=setDialBadgeColor(style,'ogle',part,null);
  assert.ok(isDefaultDialStyle(style),'nothing left behind');
  assert.throws(()=>setDialBadgeColor(DEFAULT_DIAL_STYLE,'ogle','card','red'));
  assert.throws(()=>setDialBadgeColor(DEFAULT_DIAL_STYLE,'ogle','card','#abcdef'),'upper-case hex only, as stored');
});

test('the two text looks that read on any card, and one card on all six',()=>{
  assert.deepEqual(DIAL_TEXT_PRESETS.map(p=>[p.text,p.outline]),[['#000000','#FFFFFF'],['#FFFFFF','#000000']]);
  const style=applyDialTextPreset(DEFAULT_DIAL_STYLE,'yatsi','white-black');
  const badge=resolveDialBadge('yatsi',palette,inks,style);
  assert.equal(badge.text,'#FFFFFF');assert.equal(badge.outline,'#000000');
  assert.throws(()=>applyDialTextPreset(DEFAULT_DIAL_STYLE,'yatsi','gold'));
  const all=copyDialBadgeToAll(setDialBadgeColor(style,'yatsi','card','#3E4A56'),'yatsi');
  for(const key of ['imsak','gunes','ogle','ikindi','aksam','yatsi'] as const)
    assert.deepEqual(all.badges[key],{text:'#FFFFFF',outline:'#000000',card:'#3E4A56'});
  // An Otomatik card copied to all six makes all six Otomatik.
  assert.ok(isDefaultDialStyle(copyDialBadgeToAll(setDialBadgeColor(DEFAULT_DIAL_STYLE,'ogle','icon','#000000'),'imsak')));
  assert.deepEqual(resetDialBadge(all,'ogle').badges.ogle,undefined);
});

test('the location line under the countdown takes a colour and a font of its own (Notlar-2 §3)',()=>{
  let style=setDialColor(DEFAULT_DIAL_STYLE,'location','#E6C478');
  style=setDialFont(style,'location','modern');
  const saved=parseDialStyle(JSON.parse(JSON.stringify(style)));
  assert.equal(saved.colors.location,'#E6C478');
  assert.equal(saved.fonts.location,'modern');
  assert.deepEqual(setDialFont(saved,'location','classic').fonts,{});
  assert.equal(parseDialStyle({colors:{location:'blue'}}).colors.location,undefined);
});

test('the centre: countdown and kerahet colours and fonts, minaret, gold ring, kerahet ring',()=>{
  let style=setDialColor(DEFAULT_DIAL_STYLE,'countdown','#E6C478');
  style=setDialColor(style,'minaret','#FFFFFF');
  style=setDialFont(style,'countdown','condensed');
  style=setDialFont(style,'kerahet','light');
  assert.deepEqual(style.colors,{countdown:'#E6C478',minaret:'#FFFFFF'});
  assert.deepEqual(style.fonts,{countdown:'condensed',kerahet:'light'});
  // Klasik is the app's own: never stored.
  assert.deepEqual(setDialFont(style,'kerahet','classic').fonts,{countdown:'condensed'});
  assert.throws(()=>setDialFont(style,'kerahet','comic' as never));
  assert.ok(isDefaultDialStyle(setDialFont(setDialFont(setDialColor(setDialColor(style,'countdown',null),'minaret',null),
    'countdown','classic'),'kerahet','classic')));
  assert.deepEqual(DIAL_FONTS.map(f=>f.name),['Klasik','Modern','Dar','İnce']);
});

test('a kerahet ring of one\'s own colour keeps its three states apart',()=>{
  const ring=kerahetRingColors('#3D6FD6');
  assert.equal(ring.active,'#3D6FD6');
  assert.notEqual(ring.approaching,ring.active);assert.notEqual(ring.inactive,ring.active);
  // The notice is lighter than the window itself, the quiet state greyer.
  const luma=(hex:string)=>[1,3,5].reduce((sum,i,j)=>sum+[.299,.587,.114][j]*parseInt(hex.slice(i,i+2),16),0);
  assert.ok(luma(ring.approaching)>luma(ring.active));
  assert.ok(luma(ring.glowActive)<luma(ring.active));
  assert.throws(()=>kerahetRingColors('blue'));
});

test('a minaret of one\'s own colour is shaded like the app\'s',()=>{
  const tone=minaretTone('#E9DFC8');
  assert.equal(tone.stone[2],'#E9DFC8');
  const luma=(hex:string)=>[1,3,5].reduce((sum,i,j)=>sum+[.299,.587,.114][j]*parseInt(hex.slice(i,i+2),16),0);
  // Edge dark, light, the colour, darker edge: a lit cylinder.
  assert.ok(luma(tone.stone[1])>luma(tone.stone[2])&&luma(tone.stone[2])>luma(tone.stone[0])&&
    luma(tone.stone[0])>luma(tone.stone[3]));
  assert.ok(luma(tone.edge)<luma(tone.stone[3]));
  for(const hex of Object.values(tone).flat())assert.match(hex,/^#[0-9A-F]{6}$/);
  assert.throws(()=>minaretTone('#fff'));
});

test('a stored style is kept piece by piece; nothing malformed survives',()=>{
  const saved={
    badges:{ogle:{card:'#1F2F5C',text:'nope',icon:'#FFFFFF'},kuşluk:{card:'#000000'},yatsi:'x'},
    colors:{countdown:'#E6C478',ring:'gold',minaret:'#FFFFFF',sky:'#000000'},
    fonts:{countdown:'modern',kerahet:'comic'},
  };
  assert.deepEqual(parseDialStyle(saved),{
    mode:'full',
    badges:{ogle:{card:'#1F2F5C',icon:'#FFFFFF'}},
    plain:{},
    colors:{countdown:'#E6C478',minaret:'#FFFFFF'},
    fonts:{countdown:'modern'},
  },'a style saved before Sade reads as the full dial');
  for(const odd of [null,undefined,'',[],42,{badges:[]}])assert.ok(isDefaultDialStyle(parseDialStyle(odd)));
  assert.deepEqual(parseDialStyle({fonts:{countdown:'classic'}}).fonts,{},'Klasik is not stored');
  // Round trip.
  const style=setDialFont(setDialColor(setDialBadgeColor(DEFAULT_DIAL_STYLE,'aksam','border','#000000'),'kerahetRing','#5B3F8C'),'kerahet','modern');
  assert.deepEqual(parseDialStyle(JSON.parse(JSON.stringify(style))),style);
});

test('the swatches: white and black first, then the prayer palette, all distinct',()=>{
  assert.deepEqual(DIAL_STYLE_SWATCHES.slice(0,2).map(s=>s.hex),['#FFFFFF','#000000']);
  assert.equal(new Set(DIAL_STYLE_SWATCHES.map(s=>s.hex)).size,DIAL_STYLE_SWATCHES.length);
  for(const swatch of DIAL_STYLE_SWATCHES)assert.match(swatch.hex,/^#[0-9A-F]{6}$/);
  // A chosen palette still resolves with the style on top.
  const chosen=resolvePrayerPalette({ogle:'#1E9E77'});
  assert.equal(resolveDialBadge('ogle',chosen,resolvePrayerInks(chosen,{}),DEFAULT_DIAL_STYLE).card,'#1E9E77');
});

test('the dial widgets get the cards as painted, nothing while all are Otomatik',()=>{
  assert.equal(widgetDialBadges(palette,inks,DEFAULT_DIAL_STYLE),undefined,'the widgets keep their palette');
  let style=setDialBadgeColor(DEFAULT_DIAL_STYLE,'aksam','card','#1F2F5C');
  style=applyDialTextPreset(style,'yatsi','white-black');
  style=setDialBadgeColor(style,'ogle','border','#E6C478');
  style=setDialBadgeColor(style,'imsak','icon','#FFFFFF');
  const widget=widgetDialBadges(palette,inks,style)!;
  const keys=['imsak','gunes','ogle','ikindi','aksam','yatsi'] as const;
  assert.deepEqual(widget.cards,keys.map(key=>key==='aksam'?'#1F2F5C':palette[key]));
  assert.equal(widget.texts[4],prayerBadgeInk('#1F2F5C'),'a card of one\'s own brings its readable ink');
  assert.equal(widget.texts[5],'#FFFFFF');
  assert.deepEqual(widget.outlines,['','','','','','#000000']);
  assert.deepEqual(widget.borders,['','','#E6C478','','','']);
  assert.deepEqual(widget.icons,keys.map(key=>key==='imsak'?'#FFFFFF':inks[key].badge));
  for(const list of [widget.cards,widget.texts,widget.icons])for(const hex of list)assert.match(hex,/^#[0-9A-F]{6}$/);
  // Small enough for the widgets' palette (2000 characters with the rest).
  assert.ok(JSON.stringify(widget).length<500);
});

test('Sade: one tap from the full dial, all six cards in Okyanus’s Güneş by default',()=>{
  assert.equal(DEFAULT_DIAL_STYLE.mode,'full','the full dial until the person taps');
  const plain=setDialMode(DEFAULT_DIAL_STYLE,'plain');
  assert.equal(PLAIN_DIAL_CARD,'#9CC9EE');
  assert.equal(PLAIN_DIAL_CARD,palette.gunes,'Okyanus’s Güneş');
  for(const key of ['imsak','gunes','ogle','ikindi','aksam','yatsi'] as const){
    const badge=resolveDialBadge(key,palette,inks,plain);
    assert.equal(badge.card,PLAIN_DIAL_CARD);
    assert.equal(badge.text,prayerBadgeInk(PLAIN_DIAL_CARD));
    assert.ok(contrastRatio(badge.text,badge.card)>=4.5);
    assert.equal(badge.border,DIAL_BADGE_BORDER.color);
  }
  // Whatever the bands' colours: Sade has no band.
  const chosen=resolvePrayerPalette({ogle:'#B8434E'});
  assert.equal(resolveDialBadge('ogle',chosen,resolvePrayerInks(chosen,{}),plain).card,PLAIN_DIAL_CARD);
  assert.ok(isDefaultDialStyle(plain),'which dial is shown is not a look of one’s own');
  assert.equal(setDialMode(plain,'full').mode,'full');
  assert.throws(()=>setDialMode(plain,'round' as never));
});

test('Sade keeps its own cards; the full dial’s stay as they were',()=>{
  let style=setDialBadgeColor(DEFAULT_DIAL_STYLE,'ogle','card','#1F2F5C');
  style=setDialMode(style,'plain');
  assert.equal(resolveDialBadge('ogle',palette,inks,style).card,PLAIN_DIAL_CARD,'a full-dial card stays on the full dial');
  style=setDialBadgeColor(style,'aksam','card','#E6C478');
  style=applyDialTextPreset(style,'aksam','white-black');
  style=setDialBadgeColor(style,'aksam','border','#000000');
  assert.deepEqual(style.plain,{aksam:{card:'#E6C478',text:'#FFFFFF',outline:'#000000',border:'#000000'}});
  assert.deepEqual(style.badges,{ogle:{card:'#1F2F5C'}});
  // Sade has no band and no icons.
  assert.deepEqual(DIAL_MODE_BADGE_PARTS.plain,['card','text','outline','border']);
  assert.throws(()=>setDialBadgeColor(style,'aksam','icon','#FFFFFF'));
  // One card on all six, one back to Otomatik: on Sade alone.
  const all=copyDialBadgeToAll(style,'aksam');
  for(const key of ['imsak','gunes','ogle','ikindi','aksam','yatsi'] as const)
    assert.equal(resolveDialBadge(key,palette,inks,all).card,'#E6C478');
  assert.deepEqual(all.badges,style.badges);
  assert.equal(resetDialBadge(all,'imsak').plain.imsak,undefined);
  // The full dial shows its own again.
  const full=setDialMode(all,'full');
  assert.equal(resolveDialBadge('aksam',palette,inks,full).card,palette.aksam);
  assert.equal(resolveDialBadge('ogle',palette,inks,full).card,'#1F2F5C');
  // The centre is one medallion in both.
  const centred=setDialColor(all,'minaret','#FFFFFF');
  assert.equal(setDialMode(centred,'full').colors.minaret,'#FFFFFF');
  // Stored and read back with the dial shown; nothing malformed survives.
  assert.deepEqual(parseDialStyle(JSON.parse(JSON.stringify(centred))),centred);
  assert.deepEqual(parseDialStyle({mode:'plain',plain:{ogle:{card:'#000000',icon:'#FFFFFF'},yatsi:'x'}}).plain,
    {ogle:{card:'#000000'}},'no icon on Sade');
  assert.equal(parseDialStyle({mode:'tiny'}).mode,'full');
  // Sıfırla: every piece back to Otomatik, on the dial the person chose.
  const reset=resetDialStyle(centred);
  assert.ok(isDefaultDialStyle(reset));
  assert.equal(reset.mode,'plain');
  // The widgets draw the full dial: Sade's cards never reach them.
  assert.equal(widgetDialBadges(palette,inks,setDialBadgeColor(setDialMode(DEFAULT_DIAL_STYLE,'plain'),'ogle','card','#000000')),undefined);
  const widget=widgetDialBadges(palette,inks,centred)!;
  assert.equal(widget.cards[2],'#1F2F5C');
  assert.equal(widget.cards[4],palette.aksam);
});

test('Elips: the third dial, one more tap; it wears Sade’s cards',()=>{
  assert.deepEqual(DIAL_MODES.map(item=>item.name),['Halka · Daire','Çember · Daire','Çember · Elips','Halka · Elips']);
  // The home switch steps through the four and comes round again.
  assert.equal(nextDialMode('full'),'plain');
  assert.equal(nextDialMode('plain'),'oval');
  assert.equal(nextDialMode('oval'),'bandOval');
  assert.equal(nextDialMode('bandOval'),'full');
  assert.throws(()=>nextDialMode('round' as never));
  const oval=setDialMode(DEFAULT_DIAL_STYLE,'oval');
  assert.ok(isDefaultDialStyle(oval));
  for(const key of ['imsak','gunes','ogle','ikindi','aksam','yatsi'] as const){
    const badge=resolveDialBadge(key,palette,inks,oval);
    assert.equal(badge.card,PLAIN_DIAL_CARD,'Okyanus’s Güneş, as on Sade');
    assert.equal(badge.text,prayerBadgeInk(PLAIN_DIAL_CARD));
  }
  // A card painted on Elips is Sade's, and the other way round; the full
  // dial keeps its own.
  let style=setDialBadgeColor(oval,'aksam','card','#E6C478');
  assert.deepEqual(style.plain,{aksam:{card:'#E6C478'}});
  assert.deepEqual(style.badges,{});
  assert.equal(resolveDialBadge('aksam',palette,inks,setDialMode(style,'plain')).card,'#E6C478');
  assert.equal(resolveDialBadge('aksam',palette,inks,setDialMode(style,'full')).card,palette.aksam);
  style=setDialBadgeColor(setDialMode(style,'plain'),'ogle','border','#000000');
  assert.equal(resolveDialBadge('ogle',palette,inks,setDialMode(style,'oval')).border,'#000000');
  // No band and no icons on the oval either.
  assert.deepEqual(DIAL_MODE_BADGE_PARTS.oval,DIAL_MODE_BADGE_PARTS.plain);
  assert.throws(()=>setDialBadgeColor(setDialMode(style,'oval'),'aksam','icon','#FFFFFF'));
  // Stored and read back; Sıfırla keeps the oval.
  const stored=setDialMode(style,'oval');
  assert.deepEqual(parseDialStyle(JSON.parse(JSON.stringify(stored))),stored);
  assert.equal(parseDialStyle({mode:'oval'}).mode,'oval');
  assert.equal(resetDialStyle(stored).mode,'oval');
  // The widgets draw the full dial: the oval's cards never reach them.
  assert.equal(widgetDialBadges(palette,inks,stored),undefined);
});

test('Halka · Elips (Notlar-2): the band on an oval wears the full dial’s cards and icons',()=>{
  const band=setDialMode(DEFAULT_DIAL_STYLE,'bandOval');
  assert.deepEqual(DIAL_MODE_BADGE_PARTS.bandOval,DIAL_MODE_BADGE_PARTS.full);
  for(const key of ['imsak','gunes','ogle','ikindi','aksam','yatsi'] as const)
    assert.deepEqual(resolveDialBadge(key,palette,inks,band),resolveDialBadge(key,palette,inks,DEFAULT_DIAL_STYLE));
  // A card painted on one Halka is the other's; Çember keeps its own.
  const style=setDialBadgeColor(band,'aksam','icon','#FFFFFF');
  assert.deepEqual(style.badges,{aksam:{icon:'#FFFFFF'}});
  assert.equal(resolveDialBadge('aksam',palette,inks,setDialMode(style,'full')).icon,'#FFFFFF');
  assert.deepEqual(style.plain,{});
  assert.equal(parseDialStyle(JSON.parse(JSON.stringify(style))).mode,'bandOval');
  assert.deepEqual(DIAL_LOOKS.map(item=>item.name),['Halka','Çember']);
  assert.deepEqual(DIAL_SHAPES.map(item=>item.name),['Daire','Elips']);
});

// Notlar-3 §4 and §8 (owner, 09.12.2026): on Çember, round or oval, Yatsı's
// card is like every other: one card, one ink, one outline, one size.
test('Çember: the six cards are one and the same, Yatsı included',async()=>{
  const {DIAL_PLAIN_RING,DIAL_OVAL}=await import('./prayerWheelPresentation.ts');
  for(const mode of ['plain','oval'] as const){
    const style=setDialMode(DEFAULT_DIAL_STYLE,mode);
    // Çember draws no icons: everything a card shows.
    const shown=(key:'imsak'|'gunes'|'ogle'|'ikindi'|'aksam'|'yatsi')=>{
      const {icon:_,...rest}=resolveDialBadge(key,palette,inks,style);return rest;
    };
    for(const key of ['imsak','gunes','ogle','ikindi','aksam'] as const)
      assert.deepEqual(shown(key),shown('yatsi'),mode+': '+key+' like Yatsı');
  }
  // One card size for all six on both shapes (no per-prayer width).
  assert.deepEqual(DIAL_PLAIN_RING.badge,DIAL_OVAL.badge);
});
