/**
 * Compiles the widgets' native Java against android.jar in seconds, BEFORE
 * Gradle. Exactly the sources the config plugin copies into the APK are
 * compiled (its support files and its providers), so a source the plugin
 * forgets or a Java error fails here, not ten minutes into a release build
 * (04.12.2026: WidgetPalette.java was never copied; only Gradle's javac,
 * at the end of the build, noticed). R is stubbed from the ids the sources
 * use: verify-widget-designs.mjs checks those against the layouts.
 * The React Native bridge (CamideyizWidgetBridge/Package) needs RN's jars
 * and is left to Gradle.
 *
 *   node scripts/verify-widget-java.mjs
 */
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync,mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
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
}finally{
  rmSync(work,{recursive:true,force:true});
}
console.log('Widget Java: the '+sources.length+' sources the APK gets compile against '+
  jar.split(/[\\/]/).slice(-2,-1)[0]+' (every widget source is copied by the config plugin)');
