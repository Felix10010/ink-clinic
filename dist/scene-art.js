import {drawSceneCover} from './scene-image.js';

// Complete painted rooms share the collision world's 1200 x 900 coordinates.
// The square atlas is retained only as a proportional loading fallback.
export const CHAPTER_SCENERY='assets/scenes/chapters-v7.png';
export const LEGACY_CHAPTER_SCENERY='assets/scenes/chapters-v1.png';
export const ORDINARY_ROOM_SCENERY=CHAPTER_SCENERY;
const images=new Map(),WORLD_RECT=Object.freeze({x:0,y:0,w:1200,h:900});
function loadScene(src){
 if(images.has(src))return images.get(src);
 const state={image:null,promise:null,error:null};images.set(src,state);
 if(typeof Image==='undefined'){state.promise=Promise.resolve(null);return state;}
 const im=new Image();state.image=im;
 state.promise=new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{state.error=Error('箱庭背景读取超时：'+src);reject(state.error);},15000);
  im.onload=()=>{clearTimeout(timer);state.error=null;resolve(im);};
  im.onerror=()=>{clearTimeout(timer);state.error=Error('箱庭背景读取失败：'+src);reject(state.error);};im.src=src;
 });
 state.promise.catch(()=>{});return state;
}
function readyImage(src){const im=loadScene(src).image;return im?.complete&&im.naturalWidth>0?im:null;}
export function preloadOrdinarySceneArt(){
 if(images.get(CHAPTER_SCENERY)?.error)images.delete(CHAPTER_SCENERY);
 return loadScene(CHAPTER_SCENERY).promise;
}
export function drawChapterBackdrop(ctx,w){
 const room=w?.room;if(!room?.theme)return false;
 const chapter=Math.max(1,Math.min(3,room.chapter||1)),biological=room.theme==='biological';
 const im=readyImage(CHAPTER_SCENERY);
 if(im){
  const sw=im.naturalWidth/3,sh=im.naturalHeight/2;
  return drawSceneCover(ctx,im,{x:(chapter-1)*sw,y:biological?sh:0,w:sw,h:sh},WORLD_RECT);
 }
 const atlas=readyImage(LEGACY_CHAPTER_SCENERY);if(!atlas)return false;
 const sw=atlas.naturalWidth/3,sh=atlas.naturalHeight/2;
 // Never squeeze the square illustration into separate top and side strips.
 return drawSceneCover(ctx,atlas,{x:(chapter-1)*sw,y:biological?sh:0,w:sw,h:sh},WORLD_RECT,{alignX:.5,alignY:.25});
}
