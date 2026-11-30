import {sewerEnvironmentGain} from './sewer-movement-audio.js';
// All files are original Foley-style synthesis; music is managed separately.
export const HORDE_SOUNDS={
 'sewer-collapse':{file:'ink-sewer-collapse.wav',level:.78,gap:2500,voices:1,timed:'intro',duration:3.2},
 'sewer-flare':{file:'ink-sewer-flare-ignite.wav',level:.48,gap:900,voices:1},
 'horde-wave':{file:'ink-horde-wave.wav',level:.30,gap:1000,voices:1},
 'horde-land':{file:'ink-horde-land.wav',level:.31,gap:125,voices:2},
 'evac-aircraft':{file:'ink-evac-aircraft.wav',level:.58,gap:4500,voices:1,timed:'extract',duration:4.8},
 'evac-complete':{file:'ink-evac-latch.wav',level:.44,gap:900,voices:1},
};
export function playHordeSound(audio,event){
 const cue=HORDE_SOUNDS[event];if(!cue)return false;
 const element=audio.sample(cue.file,cue.timed?1:.98+Math.random()*.04,cue.level,{voices:cue.voices,minGap:cue.gap});
 if(cue.timed&&element){audio.hordeTimed??=new Map();audio.hordeTimed.set(cue.timed,{element,owner:null,paused:false,pending:false,cue});}
 return true;
}
export function syncHordeAudio(audio,world,active){
 const h=world?.horde,wanted=!!(h&&h.flare?.lit&&h.stage!=='complete'&&!world.ended),enabled=!!(audio.enabled&&active&&wanted);
 if(!h||audio.hordeOwner&&audio.hordeOwner!==h){
  audio.hordeFlare?.pause();audio.hordeFlare=null;
  for(const item of audio.hordeTimed?.values()||[])item.element.pause();audio.hordeTimed?.clear();
 }
 audio.hordeOwner=h||null;
 if(wanted&&!audio.hordeFlare){const element=new Audio('assets/audio/ink-sewer-flare-loop.wav');element.loop=true;element.volume=audio.volume*.12;audio.hordeFlare=element;}
 if(audio.hordeFlare){audio.hordeFlare.volume=audio.volume*.12*sewerEnvironmentGain(world);if(enabled){if(audio.hordeFlare.paused)audio.hordeFlare.play().catch(()=>{});}else audio.hordeFlare.pause();}
 if(!h)return;
 for(const[event,cue]of Object.entries(HORDE_SOUNDS)){
  if(!cue.timed)continue;let item=audio.hordeTimed?.get(cue.timed);
  if(h.stage!==cue.timed||world.ended){if(item){item.element.pause();audio.hordeTimed.delete(cue.timed);}continue;}
  if(!item&&audio.enabled){playHordeSound(audio,event);item=audio.hordeTimed?.get(cue.timed);}
  if(!item)continue;if(item.owner&&item.owner!==h){item.element.pause();audio.hordeTimed.delete(cue.timed);continue;}item.owner=h;
  const elapsed=Math.max(0,Math.min(cue.duration,Number(h.timer)||0)),element=item.element;
  if(!active){if(!element.paused)element.pause();item.paused=true;continue;}
  if(elapsed>=cue.duration){element.pause();continue;}
  if(Math.abs(element.currentTime-elapsed)>.14){try{element.currentTime=elapsed;}catch{}}
  if(element.paused&&!item.pending){item.pending=true;element.play().catch(()=>{}).finally(()=>item.pending=false);}item.paused=false;
 }
}
