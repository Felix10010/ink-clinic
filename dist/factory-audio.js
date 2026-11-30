// Dedicated original cues: warnings, mechanical attacks and structural failure
// have distinct silhouettes. Long thruster sounds are one-shots, never per-frame loops.
export const FACTORY_SOUNDS={
 'factory-door':{file:'ink-factory-assembly.wav',level:.14,minGap:350,voices:2,duck:false},
 'factory-deploy':{file:'ink-factory-step.wav',level:.13,minGap:300,voices:2,duck:false},
 'factory-weld':{file:'ink-factory-weld.wav',level:.22,minGap:400,voices:1},
 'factory-assembly':{file:'ink-factory-assembly.wav',level:.28,minGap:400,voices:1},
 'factory-step':{file:'ink-factory-step.wav',level:.30,minGap:520,voices:1,duck:false},
 'factory-breach':{file:'ink-factory-entry-sequence.wav',level:.86,minGap:4200,voices:1,duration:4.2},
 'factory-enter':{silent:true},
 'factory-death':{file:'ink-factory-death.wav',level:.91,minGap:2200,voices:1},
 'part-break':{file:'ink-factory-part-break.wav',level:.69,minGap:90,voices:2},
 'factory-chain-form':{file:'ink-factory-chain-form.wav',level:.58,minGap:620,voices:1},
 'factory-chain':{file:'ink-factory-chain.wav',level:.72,minGap:160,voices:2},
 'factory-grab':{file:'ink-factory-grab.wav',level:.65,minGap:300,voices:1},
 'factory-slam':{file:'ink-factory-slam.wav',level:.79,minGap:180,voices:2},
 'factory-boost':{file:'ink-factory-boost.wav',level:.47,minGap:620,voices:1},
 'factory-dash':{file:'ink-factory-dash.wav',level:.47,minGap:780,voices:1},
 'factory-missile':{file:'ink-factory-missile-launch.wav',level:.50,minGap:250,voices:2},
};
export const FACTORY_ENTRY_TIMELINE=[
 {at:0,event:'unlock'},{at:.60,event:'lock'},{at:1.20,event:'slash1'},
 {at:1.80,event:'slash2'},{at:2.15,event:'doorBreak'},{at:2.58,event:'step1'},
 {at:3.04,event:'step2'},{at:3.30,event:'settle'},{at:4.20,event:'end'},
];
export function playFactorySound(audio,event){
 const cue=FACTORY_SOUNDS[event];if(!cue)return false;
 if(cue.silent)return true;
 if(event==='factory-breach'&&typeof audio.music.duckFor==='function')audio.music.duckFor(cue.duration,.18);
 else if(cue.duck!==false&&!['factory-weld','factory-assembly'].includes(event))audio.music.duck();
 // Do not pitch-shift timed charge/dash cues; their audible duration follows the action.
 const timed=['factory-boost','factory-dash','factory-death','factory-breach','factory-chain-form','factory-step'].includes(event);
 const element=audio.sample(cue.file,timed?1:.98+Math.random()*.035,cue.level,{voices:cue.voices,minGap:cue.minGap});
 if(event==='factory-breach')audio.factoryEntry={element,owner:null,pausedForScene:false,playPending:false};
 return true;
}

// Intro uses simulation time, not wall time: pause only this long cinematic cue.
// Ordinary combat effects keep their existing one-shot behavior.
export function syncFactoryEntry(audio,world){
 const factory=world?.factory;
 let entry=audio.factoryEntry;
 if(!factory||factory.stage!=='breach'){
  entry?.element?.pause();audio.factoryEntry=null;return;
 }
 if(entry?.owner&&entry.owner!==factory){entry.element?.pause();entry=null;audio.factoryEntry=null;}
 if(!entry?.element&&audio.enabled){
  const cue=FACTORY_SOUNDS['factory-breach'],element=audio.sample(cue.file,1,cue.level,{voices:cue.voices,minGap:cue.minGap});
  if(element)entry=audio.factoryEntry={element,owner:factory,pausedForScene:false,playPending:false};
 }
 if(!entry?.element)return;entry.owner=factory;
 const element=entry.element,scenePaused=typeof document!=='undefined'&&(document.hidden||!!document.querySelector?.('dialog[open]'));
 if(scenePaused||!audio.enabled){if(!element.paused)element.pause();entry.pausedForScene=true;return;}
 const time=Math.max(0,Math.min(4.2,Number(factory.timer)||0));
 if(time>=4.2){element.pause();return;}
 if(Math.abs((Number(element.currentTime)||0)-time)>.12){try{element.currentTime=time;}catch{/* Metadata may still be loading; retry alignment on next frame. */}}
 if(entry.pausedForScene&&!entry.playPending){
  entry.pausedForScene=false;audio.music.duckFor?.(4.2-time,.18);
  entry.playPending=true;Promise.resolve(element.play()).catch(()=>{}).finally(()=>{entry.playPending=false;});
 }
}
