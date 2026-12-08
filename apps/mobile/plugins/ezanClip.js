/**
 * "Hayye ale's-salâh" for the notification sound (owner, Notlar-2 §11: "Sesli
 * için bir tane Hayyale esselah"), taken from the app's own ezan recording.
 *
 * The recording is not in git (see assets/audio/SOURCE.md); it is brought in
 * and SHA-256-checked at build time. So is this clip: it is cut at prebuild
 * from that verified file by whole MP3 frames: no re-encoding and no tool on
 * the build machine, and the same bytes on every build.
 *
 * Where: the ezan (Uşşak, öğle, 3:17) has twelve phrases separated by breath
 * pauses. The seventh, 91.26–105.14 s, is the first "Hayye ale's-salâh";
 * the pauses before and after it are below -35 dB, so the cut points fall
 * in silence. A speech recogniser (Whisper, Arabic) heard the twelve as
 * the ezan in order, the seventh "حي على الصلاة" (08.12.2026).
 */
const HAYYA_CLIP={startSec:90.9,endSec:105.6};
/** SHA-256 of the clip cut from the verified recording (SOURCE.md). */
const HAYYA_CLIP_SHA256='c6c7f53e8ee6e6aa729f232b8d21a36648e037c43b4e5024ade967abd62890ad';

const BITRATES_V1_L3=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320,0];
const RATES_V1=[44100,48000,32000,0];

/** The MPEG-1 Layer III frames of `mp3` whose start lies in [startSec, endSec). */
function cutMp3Frames(mp3,startSec,endSec){
  let offset=0;
  // Skip an ID3v2 tag: "ID3", version, flags, 4-byte syncsafe size.
  if(mp3.length>10&&mp3.toString('latin1',0,3)==='ID3'){
    const size=(mp3[6]&0x7f)<<21|(mp3[7]&0x7f)<<14|(mp3[8]&0x7f)<<7|(mp3[9]&0x7f);
    offset=10+size+((mp3[5]&0x10)?10:0);
  }
  const frames=[];
  let time=0,rate=0;
  while(offset+4<=mp3.length){
    const b1=mp3[offset+1],b2=mp3[offset+2];
    // Sync, MPEG-1 (bits 11), Layer III (bits 01).
    if(mp3[offset]!==0xff||(b1&0xfe)!==0xfa){
      if(frames.length)break;// trailing tag (ID3v1 / APE) after the audio
      offset++;continue;
    }
    const bitrate=BITRATES_V1_L3[b2>>4]*1000,sampleRate=RATES_V1[(b2>>2)&3];
    if(!bitrate||!sampleRate){offset++;continue;}
    if(rate&&sampleRate!==rate)throw Error('MP3 sample rate changes mid-stream');
    rate=sampleRate;
    const length=Math.floor(144*bitrate/sampleRate)+((b2>>1)&1);
    if(offset+length>mp3.length)break;
    if(time>=startSec&&time<endSec)frames.push(mp3.subarray(offset,offset+length));
    time+=1152/sampleRate;
    offset+=length;
  }
  if(!frames.length)throw Error('No MP3 frames between '+startSec+' and '+endSec+' s');
  return {clip:Buffer.concat(frames),frames:frames.length,seconds:frames.length*1152/rate,totalSeconds:time};
}

/** The Hayye ale's-salâh clip of the verified ezan recording. */
function hayyaClip(ezanMp3){
  return cutMp3Frames(ezanMp3,HAYYA_CLIP.startSec,HAYYA_CLIP.endSec);
}

module.exports={HAYYA_CLIP,HAYYA_CLIP_SHA256,cutMp3Frames,hayyaClip};
