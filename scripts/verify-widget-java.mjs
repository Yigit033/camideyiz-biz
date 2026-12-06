/**
 * Compiles the widgets' native Java against android.jar in seconds, BEFORE
 * Gradle. Exactly the sources the config plugin copies into the APK are
 * compiled (its support files and its providers), so a source the plugin
 * forgets or a Java error fails here, not ten minutes into a release build
 * (04.12.2026: WidgetPalette.java was never copied; only Gradle's javac,
 * at the end of the build, noticed). R is stubbed from the ids the sources
 * use: verify-widget-designs.mjs checks those against the layouts. Then
 * every class's static initialiser runs on a JVM (see initialise below).
 * The React Native bridge (CamideyizWidgetBridge/Package) needs RN's jars
 * and is left to Gradle.
 *
 *   node scripts/verify-widget-java.mjs
 */
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync,mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {basename,delimiter,join,resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const dial=await import('../packages/core/src/prayerWheelPresentation.ts');
const dir=join(root,'apps/mobile/plugins/widget-native');
const plugin=readFileSync(join(root,'apps/mobile/plugins/withWidgetBoundaryBridge.js'),'utf8');
const files=[...plugin.match(/const FILES=\[([\s\S]*?)\];/)[1].matchAll(/'([\w.]+\.java)'/g)].map(m=>m[1]);
const providers=[...plugin.matchAll(/name:'(\w+)'/g)].map(m=>m[1]+'.java');
const copied=[...files,...providers];
for(const source of readdirSync(dir).filter(f=>f.endsWith('.java'))){
  if(!copied.includes(source)){
    console.error('The config plugin never copies '+source+' into the APK (withWidgetBoundaryBridge.js FILES).');
    process.exit(1);
  }
}
const sources=copied.filter(f=>!/^CamideyizWidget(Bridge|Package)\.java$/.test(f)).map(f=>join(dir,f));

// javac: JAVA_HOME's, else the one on PATH.
const exe=process.platform==='win32'?'javac.exe':'javac';
const javac=process.env.JAVA_HOME&&existsSync(join(process.env.JAVA_HOME,'bin',exe))
  ?join(process.env.JAVA_HOME,'bin',exe):'javac';
// The newest installed android.jar.
const sdk=process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT||
  (process.platform==='win32'?'C:\\Android\\Sdk':join(process.env.HOME??'','Android/Sdk'));
const platforms=existsSync(join(sdk,'platforms'))?readdirSync(join(sdk,'platforms')):[];
const level=name=>Number(name.replace(/^android-/,'').split('.')[0])||0;
const jar=platforms.sort((a,b)=>level(b)-level(a)).map(p=>join(sdk,'platforms',p,'android.jar')).find(existsSync);
if(!jar){
  console.error('android.jar not found under '+sdk+'\\platforms: install an Android SDK platform.');
  process.exit(1);
}

// A stub R with every resource the sources name.
const refs={};
for(const file of sources)
  for(const [,type,name] of readFileSync(file,'utf8').matchAll(/\bR\.(\w+)\.(\w+)/g))
    (refs[type]??=new Set()).add(name);
let id=0x7f000000,r='package biz.camideyiz.app;\npublic final class R{\n';
for(const [type,names] of Object.entries(refs)){
  r+=' public static final class '+type+'{\n';
  for(const name of [...names].sort())r+='  public static final int '+name+'=0x'+(++id).toString(16)+';\n';
  r+=' }\n';
}
/**
 * Runs every widget class's static initialiser on a real JVM, each class
 * first in a class loader of its own, so every initialisation order the
 * phone can meet is tried (05.12.2026: the scheduler, initialised first,
 * pulled in WidgetPalette, which read the scheduler's accent table before it
 * existed: ExceptionInInitializerError, then NoClassDefFoundError on every
 * use, and the app closed on launch). android.jar only has stubs, so the
 * few framework classes static initialisers touch (Color, SizeF, LruCache)
 * get plain stand-ins.
 */
const FAKES={
  'android/util/LruCache.java':`package android.util;
public class LruCache<K,V>{
  private final java.util.LinkedHashMap<K,V> map=new java.util.LinkedHashMap<>(16,.75f,true);
  public LruCache(int maxSize){if(maxSize<=0)throw new IllegalArgumentException("maxSize <= 0");}
  protected int sizeOf(K key,V value){return 1;}
  public synchronized V get(K key){return map.get(key);}
  public synchronized V put(K key,V value){return map.put(key,value);}
  public synchronized void evictAll(){map.clear();}
}`,
  'android/graphics/Color.java':`package android.graphics;
public class Color{
  public static int parseColor(String hex){
    if(hex==null||!hex.matches("#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})"))throw new IllegalArgumentException("Unknown color: "+hex);
    long v=Long.parseLong(hex.substring(1),16);
    return (int)(hex.length()==7?0xFF000000L|v:v);
  }
  public static int argb(int a,int r,int g,int b){return a<<24|r<<16|g<<8|b;}
  public static int rgb(int r,int g,int b){return argb(255,r,g,b);}
  public static int alpha(int c){return c>>>24;}
  public static int red(int c){return c>>16&255;}
  public static int green(int c){return c>>8&255;}
  public static int blue(int c){return c&255;}
}`,
  'android/util/SizeF.java':`package android.util;
public final class SizeF{
  private final float w,h;
  public SizeF(float w,float h){this.w=w;this.h=h;}
  public float getWidth(){return w;}
  public float getHeight(){return h;}
}`,
  'StaticInitCheck.java':`import java.io.File;
import java.net.URL;
import java.net.URLClassLoader;
public final class StaticInitCheck{
  public static void main(String[] args)throws Exception{
    String[] parts=args[0].split(File.pathSeparator);
    URL[] urls=new URL[parts.length];
    for(int i=0;i<parts.length;i++)urls[i]=new File(parts[i]).toURI().toURL();
    int failed=0;
    for(int i=1;i<args.length;i++){
      try(URLClassLoader loader=new URLClassLoader(urls,ClassLoader.getPlatformClassLoader())){
        Class.forName(args[i],true,loader);
      }catch(Throwable error){
        failed++;
        Throwable cause=error;
        while(cause.getCause()!=null)cause=cause.getCause();
        System.err.println(args[i]+" fails to initialise when loaded first: "+error);
        System.err.println("  cause: "+cause);
        for(StackTraceElement frame:cause.getStackTrace())
          if(frame.getClassName().startsWith("biz.camideyiz"))System.err.println("    at "+frame);
      }
    }
    System.exit(failed==0?0:1);
  }
}`,
};
let initialised=0;
function initialise(work){
  const fakes=join(work,'fakes');
  for(const [file,source] of Object.entries(FAKES)){
    mkdirSync(join(fakes,'src',file,'..'),{recursive:true});
    writeFileSync(join(fakes,'src',file),source);
  }
  const compiled=spawnSync(javac,['-nowarn','-d',join(fakes,'out'),
    ...Object.keys(FAKES).map(f=>join(fakes,'src',f))],{encoding:'utf8'});
  if(compiled.status!==0){console.error(compiled.stdout+compiled.stderr);process.exit(1);}
  const classes=sources.map(f=>readFileSync(f,'utf8').match(/^package ([\w.]+);/m)[1]+'.'+basename(f,'.java'));
  const java=javac.replace(/javac(\.exe)?$/,'java$1');
  // Stand-ins first: they shadow android.jar's stubs.
  const path=[join(fakes,'out'),join(work,'out'),jar].join(delimiter);
  const run=spawnSync(java,['-cp',join(fakes,'out'),'StaticInitCheck',path,...classes],{encoding:'utf8'});
  if(run.error){
    console.error('java could not run ('+run.error.message+'): install a JDK 17+ or set JAVA_HOME.');
    process.exit(1);
  }
  if(run.status!==0){
    console.error(run.stdout+run.stderr);
    console.error('Widget classes fail to initialise: the app or a widget would crash on first use.');
    process.exit(1);
  }
  // The dial widgets' dates arc, run for real (05.12.2026: CENTER alignment
  // plus a hand-made offset put the line's middle at 3 o'clock and cut the
  // Gregorian date off): every line, short to longest, at every widget
  // size, is centred at 12 o'clock and stays inside the half-circle.
  const check=join(fakes,'src','DateArcCheck.java');
  writeFileSync(check,`package biz.camideyiz.app.widget;
public final class DateArcCheck{
  public static void main(String[] args){
    float R=PrayerRingBitmapRenderer.DATE_RADIUS,F=PrayerRingBitmapRenderer.DATE_FONT,
      M=PrayerRingBitmapRenderer.DATE_MIN_FONT;
    double sweep=Math.toRadians(PrayerRingBitmapRenderer.DATE_SWEEP);
    double safe=Math.toRadians(PrayerRingBitmapRenderer.DATE_SAFE_SWEEP);
    int failed=0,cases=0;
    for(float u:new float[]{.5f,1f,1.6f,2.75f,4f})
      // Lines from "1 Ocak 2027" to well past the longest Hijri | Gregorian
      // pair, as px of width per px of font (serif bold, ~.5–.62 em a letter).
      for(int chars=8;chars<=72;chars++)for(float em:new float[]{.5f,.56f,.62f}){
        cases++;
        float r=R*u,perPx=chars*em;
        float size=PrayerRingBitmapRenderer.dateArcFont(F*u,M*u,r,perPx);
        float width=perPx*size,offset=PrayerRingBitmapRenderer.dateArcOffset(r,width);
        String at=" (u="+u+", "+chars+" letters × "+em+" em)";
        if(Math.abs(offset+width/2f-Math.PI*r/2.0)>1e-3*r){failed++;System.err.println("not centred at 12"+at);}
        if(offset<0f||offset+width>Math.PI*r+1e-3*r){failed++;System.err.println("runs off the half-circle"+at);}
        if(width>safe*r+1e-3*r){failed++;System.err.println("sweeps past the safe sweep"+at);}
        if(size>F*u+1e-4f){failed++;System.err.println("larger than the dates font"+at);}
        if(perPx*F*u<=sweep*r&&Math.abs(size-F*u)>1e-4f){failed++;System.err.println("shrunk although it fits"+at);}
        if(perPx*M*u<=safe*r&&size<M*u-1e-4f){failed++;System.err.println("below the minimum although it fits"+at);}
      }
    if(failed>0)System.exit(1);
    System.out.println(cases);
  }
}`);
  const built=spawnSync(javac,['-nowarn','-d',join(fakes,'out'),'-cp',[join(work,'out'),jar].join(delimiter),check],{encoding:'utf8'});
  if(built.status!==0){console.error(built.stdout+built.stderr);process.exit(1);}
  const arc=spawnSync(java,['-cp',path,'biz.camideyiz.app.widget.DateArcCheck'],{encoding:'utf8'});
  if(arc.status!==0){
    console.error(arc.stdout+arc.stderr);
    console.error('The dial widgets\' dates arc is off: the line is not centred at the top or is cut off.');
    process.exit(1);
  }
  arcCases=Number(arc.stdout.trim());
  // The dial widgets' badges, run for real against core prayerDialBadge
  // (owner, 06.12.2026: a little larger, never touching the icons): the
  // same height for every narrowest prayer, on the same radius.
  const badgeCheck=join(fakes,'src','BadgeCheck.java');
  writeFileSync(badgeCheck,`package biz.camideyiz.app.widget;
public final class BadgeCheck{
  public static void main(String[] args){
    StringBuilder out=new StringBuilder(String.valueOf(PrayerRingBitmapRenderer.DIAL_BADGE_RADIUS));
    for(int q=20;q<=480;q++)out.append(' ').append(PrayerRingBitmapRenderer.dialBadgeHeight(q*.25f));
    System.out.println(out);
  }
}`);
  const badgeBuilt=spawnSync(javac,['-nowarn','-d',join(fakes,'out'),'-cp',[join(work,'out'),jar].join(delimiter),badgeCheck],{encoding:'utf8'});
  if(badgeBuilt.status!==0){console.error(badgeBuilt.stdout+badgeBuilt.stderr);process.exit(1);}
  const badges=spawnSync(java,['-cp',path,'biz.camideyiz.app.widget.BadgeCheck'],{encoding:'utf8'});
  if(badges.status!==0){console.error(badges.stdout+badges.stderr);process.exit(1);}
  const [radius,...heights]=badges.stdout.trim().split(/\s+/).map(Number);
  const off=[];
  if(Math.abs(radius-dial.DIAL_BADGE_RADIUS)>1e-3)off.push('radius '+radius+' ≠ '+dial.DIAL_BADGE_RADIUS);
  heights.forEach((height,i)=>{
    const narrowest=(i+20)*.25,core=dial.prayerDialBadge(narrowest).height;
    if(Math.abs(height-core)>2e-3)off.push(narrowest+'°: '+height+' ≠ '+core);
  });
  if(off.length){
    console.error(off.slice(0,12).join('\n'));
    console.error('The dial widgets\' badges differ from the home dial (core prayerDialBadge).');
    process.exit(1);
  }
  badgeCases=heights.length;
  return classes.length;
}
let arcCases=0,badgeCases=0;

const work=mkdtempSync(join(tmpdir(),'widget-java-'));
try{
  mkdirSync(join(work,'src'));
  writeFileSync(join(work,'src','R.java'),r+'}\n');
  const run=spawnSync(javac,['-nowarn','-encoding','UTF-8','-source','17','-target','17',
    '-d',join(work,'out'),'-cp',jar,join(work,'src','R.java'),...sources],{encoding:'utf8'});
  if(run.error){
    console.error('javac could not run ('+run.error.message+'): install a JDK 17+ or set JAVA_HOME.');
    process.exit(1);
  }
  const output=(run.stdout+run.stderr).split('\n').filter(line=>line&&!/^Note:/.test(line)).join('\n');
  if(run.status!==0){
    console.error(output);
    console.error('\nWidget Java does not compile: fix it before Gradle spends minutes on it.');
    process.exit(1);
  }
  initialised=initialise(work);
}finally{
  rmSync(work,{recursive:true,force:true});
}
console.log('Widget Java: the '+sources.length+' sources the APK gets compile against '+
  jar.split(/[\\/]/).slice(-2,-1)[0]+' (every widget source is copied by the config plugin); '+
  initialised+' classes initialise on a JVM, each loaded first; the dates arc is centred at the top and never cut in '+
  arcCases+' cases; the dial badges match the home dial in '+badgeCases+' day lengths');
