import {ClinicRun} from './world.js';
import {freshProfile,forge} from './model.js';
import {gear,createChip,setChipQuality} from './gear.js';
import {ensureLoadout} from './loadout.js';
import {configureEnemy,warn} from './encounters.js';
import {assembleWeapon} from './weapon-assembly.js';
import {preloadWeaponArt,WEAPON_ART} from './weapon-art.js';

// Every exercise uses the production combat methods. Only the room, equipment,
// target AI, and completion checks are specific to the training terminal.
export const TUTORIAL_STEPS=[
 {id:'move',title:'身体校准',instruction:'WASD / 方向键移动，走出一段距离。',keys:['W','A','S','D'],goal:180},
 {id:'dash',title:'墨影闪避',instruction:'按 Space 闪避。移动方向决定闪避方向。',keys:['Space'],goal:1},
 {id:'combo',title:'轻 · 轻 · 重',instruction:'鼠标指向训练靶，连续左键完成三段普通剑击；第三击更重。',keys:['左键 × 3'],goal:3},
 {id:'hammer',title:'液压重击',instruction:'按住左键至少 1.5 秒，松开击中训练靶。蓄力增加伤害与范围。',keys:['按住左键','松开'],goal:1},
 {id:'gun',title:'枪体与弹药',instruction:'高射速枪体装入重芯弹鼓：单发伤害保持 56，散布增大。命中 3 次，再按 R 完成换弹。',keys:['左键','R'],goal:4},
 {id:'rocket',title:'火箭弹',instruction:'发射火箭，命中训练靶。慢速弹体爆炸时会伤到附近目标。',keys:['左键'],goal:1},
 {id:'build',title:'画出战术',instruction:'滚轮选择造物，右键在身边拖画后松开。分别放置墙、刺、炸弹与炮台。',keys:['滚轮','右键拖画'],goal:4},
 {id:'belt',title:'双武器携带',instruction:'按 2 切换第二把武器，再按 1 切回。每把武器保存自己的弹匣与芯片。',keys:['2','1'],goal:2},
 {id:'throw',title:'副手磁返',instruction:'靠近训练靶，让副手投掷武器自动出击并返回。持续移动，观察它追踪你；攻速提升会加快飞行。',keys:['移动'],goal:3},
 {id:'clash',title:'相杀',instruction:'重型头部已装好。红色预警即将结束时出剑，让双方攻击相遇。成功相杀会抵消本次伤害并暴击。',keys:['左键'],goal:1},
 {id:'foresight',title:'看破',instruction:'轻型头部已装好。留在攻击范围内，在红色预警即将结束时按 Space，后跳并瞬间双斩。',keys:['Space'],goal:1},
 {id:'loot',title:'搜刮与拾取',instruction:'走近倒下的训练靶按 Q 搜刮，再靠近散落的金币与芯片拾取。',keys:['Q','靠近拾取'],goal:2},
 {id:'armChip',title:'手臂插拔',instruction:'按 I，选择功率芯片，再点手臂接口安装。选中已安装芯片，按“拔出芯片”，把它收回背包。',keys:['I','安装 → 拔出'],goal:2},
 {id:'weaponChip',title:'武器接口',instruction:'在 I 中切换“武器扩展仓”，装入刚才的功率芯片，再用动作芯片替换同一个接口。武器旧芯片会销毁。',keys:['I','替换芯片'],goal:2},
];
const TRAINING_ROOM={id:'training-terminal',name:'诊所 · 训练投影室',kind:'tutorial',chapter:1,theme:'machine',depth:0,props:[{x:235,y:315,w:90,h:35,z:25},{x:875,y:315,w:90,h:35,z:25},{x:235,y:685,w:90,h:35,z:25},{x:875,y:685,w:90,h:35,z:25}]};
const LOADOUTS={sword:['edge','steel'],hammer:['impact','anvil'],gun:['needle','heavy'],rocket:['rail','rocket'],throw:['gyro','steel'],heavy:['edge','greatblade'],saw:['saw','disc']};
const magnitude=p=>Math.hypot(p.x,p.y);

class TutorialRun extends ClinicRun{
 prepareRoomChest(){return null;}
 canExit(){return false;}
 nextRoom(){return false;}
 updateEnemyAI(e,dt){
  if(!e.tutorialTarget)return super.updateEnemyAI(e,dt);
  e.hp=Math.max(e.hp,e.maxHp*.95);e.face=Math.atan2(this.player.y-e.y,this.player.x-e.x);
  if(!e.tutorialCounter){e.speed=0;return;}
  if(this.tutorialSession?.ready){e.windup=e.recovery=0;return;}
  const dx=this.player.x-e.x,dy=this.player.y-e.y,d=Math.hypot(dx,dy);
  if(d>65){this.move(e,dx/(d||1)*40*dt,dy/(d||1)*40*dt,e.r);e.speed=40;return;}
  e.speed=0;e.windup=Math.max(0,e.windup-dt);e.recovery=Math.max(0,e.recovery-dt);
  if(e.cd<=0&&!e.windup){warn(this,e,'slam',{x:this.player.x,y:this.player.y,r:72,delay:1.35,damage:5});e.cd=3.1;}
 }
 build(points,type=this.creationMode){const plan=super.build(points,type);if(plan.cells.length)this.tutorialSession?.recordCreation(type);return plan;}
 rollCorpseLoot(c){if(c.tutorialLoot)return c.loot||=( {credits:12,chip:this.tutorialSession.trainingPower} );return super.rollCorpseLoot(c);}
}

export class TutorialSession{
 constructor(profile,world,weapons,onLoadout=()=>{}){
  this.profile=profile;this.world=world;this.weapons=weapons;this.onLoadout=onLoadout;this.index=0;this.completed=false;this.ready=false;this.elapsed=0;this.counters={};this.progress=0;this.visitedSlots=new Set();this.creations=new Set();this.comboHits=new Set();this.version=0;
  this.trainingPower=createChip(0,['machine'],()=>.1,'weapon');setChipQuality(Object.assign(this.trainingPower,{kind:'power',slotCost:1}),1);
  this.trainingCycle=createChip(0,['machine'],()=>.1,'weapon');setChipQuality(Object.assign(this.trainingCycle,{kind:'cycle',slotCost:1}),1);
  world.tutorialSession=this;world.tutorial=true;this.enter(0);
 }
 current(){return this.completed?{id:'practice',title:'训练完成',instruction:'可以继续自由练习，或返回诊所开始探索。',keys:[],goal:1}:TUTORIAL_STEPS[this.index];}
 count(name,amount=1){this.counters[name]=(this.counters[name]||0)+amount;}
 setupWeapons(first,second=null){
  const a=this.weapons[first],b=second?this.weapons[second]:null,p=this.profile,w=this.world;
  p.weaponSlots=[a.uid,b?.uid||null];p.activeWeaponSlot=0;p.equipped=a;w.equipWeapon(a);w.player.cooldown=0;w.player.ammo=a.stats.magazine||18;w.player.reload=0;w.cancelAttack();w.cancelCharge();this.onLoadout(this);
 }
 target({x=652,y=540,counter=false,hp=999999}={}){
  const w=this.world;w.spawn('chaser',1);const e=w.enemies.at(-1);configureEnemy(e,'gunner');Object.assign(e,{id:'training-'+w.time+'-'+w.enemies.length,x,y,tutorialTarget:true,tutorialCounter:counter,hp,maxHp:hp,baseSpeed:0,speed:0,cd:1.8,role:'training',actorKind:'machine'});return e;
 }
 clearRoom(){
  const w=this.world;w.cancelAttack();w.cancelCharge();w.dummy=null;w.clear();w.props=structuredClone(TRAINING_ROOM.props);w.corpses=[];w.lootDrops=[];w.lootPulses=[];w.roomChipDrops=0;w.pendingHits=[];w.counterEffects=[];w.telegraphs=[];w.chest=null;w.factory=null;w.horde=null;w.doudouEncounter=null;w.environmentClock=Infinity;w.ended=false;
  Object.assign(w.player,{x:600,y:540,hp:w.player.maxHp,ink:100,ammo:w.weapon.stats.magazine||18,dash:0,invuln:0,reload:0,face:0,moving:false});w.input={x:0,y:0,attack:false,aim:{x:652,y:540}};
 }
 enter(index){
  this.index=Math.max(0,Math.min(TUTORIAL_STEPS.length-1,index));this.completed=false;this.ready=false;this.progress=0;this.elapsed=0;this.counters={};this.creations=new Set();this.comboHits=new Set();this.visitedSlots=new Set();this.chipSeen=false;this.version++;
  this.clearRoom();const w=this.world,id=this.current().id;
  if(['move','dash','combo','build','loot','armChip','weaponChip'].includes(id))this.setupWeapons('sword');
  else if(id==='hammer')this.setupWeapons('hammer');
  else if(id==='gun')this.setupWeapons('gun');
  else if(id==='rocket')this.setupWeapons('rocket');
  else if(id==='belt')this.setupWeapons('sword','gun');
  else if(id==='throw')this.setupWeapons('sword','throw');
  else if(id==='clash')this.setupWeapons('heavy');
  else if(id==='foresight')this.setupWeapons('sword');
  if(['combo','hammer','gun'].includes(id))this.target();
  if(id==='rocket'){this.target({x:755,y:540});this.target({x:780,y:580});w.input.aim={x:755,y:540};}
  if(id==='throw')this.target({x:730,y:540});
  if(['clash','foresight'].includes(id))this.target({counter:true});
  if(id==='loot'){
   w.corpses.push({id:'tutorial-corpse',x:642,y:540,tags:['machine'],actorKind:'machine',roleName:'训练靶',scavenged:false,deathAt:w.time,height:44,face:0,tutorialLoot:true});this.profile.backpack=[];
  }
  if(id==='armChip'){
   this.profile.armSlots.fill(null);this.profile.backpack=[this.trainingPower,this.trainingCycle];for(const weapon of Object.values(this.weapons))weapon.sockets.fill(null);w.applyLoadout();
  }
  if(id==='weaponChip'){
   this.profile.armSlots.fill(null);this.profile.backpack=[this.trainingPower,this.trainingCycle];this.weapons.sword.sockets.fill(null);w.applyLoadout();
  }
  this.lastPosition={x:w.player.x,y:w.player.y};this.moveDistance=0;this.startCredits=this.profile.credits;
 }
 observe(name,payload){
  if(this.ready||this.completed)return;const id=this.current().id;
  if(name==='dash')this.count('dash');
  if(name==='sword-impact'&&id==='combo'&&payload?.comboStep)this.comboHits.add(payload.comboStep);
  if(name==='hammer'&&id==='hammer'&&typeof payload==='number'&&payload>=.75){this.count('charged');this.lastChargedAt=this.world.time;}
  if(name==='hit'){
   this.count('hit');if(id==='hammer'&&this.lastChargedAt===this.world.time)this.count('chargedHit');
   if(id==='rocket'&&this.world.damageContext?.weapon?.stats?.projectileKind==='rocket')this.count('rocketHit');
  }
  if(name==='reloadDone'&&id==='gun'&&(this.counters.hit||0)>=3)this.count('reloaded');
  if(name==='throw'&&payload?.offhand&&id==='throw')this.count('offhand');
  if(name==='catch'&&id==='throw')this.count('catch');
  if(name==='clash')this.count('clash');if(name==='foresight')this.count('foresight');
  if(name==='scavenge')this.count('scavenge');
  if(name==='pickup')this.count('pickup');
 }
 recordCreation(type){if(this.current().id==='build')this.creations.add(type);}
 tick(dt=0){
  const w=this.world,p=w.player;if(w.ended){w.ended=false;p.hp=p.maxHp;}
  p.ink=100;p.hp=p.maxHp;this.elapsed+=Math.max(0,dt);
  if(this.completed)return;
  const id=this.current().id,delta={x:p.x-this.lastPosition.x,y:p.y-this.lastPosition.y};
  if(p.moving&&magnitude(delta)<30)this.moveDistance+=magnitude(delta);this.lastPosition={x:p.x,y:p.y};
  if(id==='move')this.progress=Math.min(180,this.moveDistance);
  if(id==='dash')this.progress=Math.min(1,this.counters.dash||0);
  if(id==='combo')this.progress=this.comboHits.size;
  if(id==='hammer')this.progress=Math.min(1,this.counters.chargedHit||0);
  if(id==='gun')this.progress=Math.min(3,this.counters.hit||0)+Math.min(1,this.counters.reloaded||0);
  if(id==='rocket')this.progress=Math.min(1,this.counters.rocketHit||0);
  if(id==='build')this.progress=this.creations.size;
  if(id==='belt'){this.visitedSlots.add(this.profile.activeWeaponSlot);this.progress=this.visitedSlots.has(1)?(this.profile.activeWeaponSlot===0?2:1):0;}
  if(id==='throw')this.progress=Math.min(1,this.counters.offhand||0)+Math.min(1,this.counters.catch||0)+Number(this.moveDistance>=40);
  if(id==='clash'||id==='foresight')this.progress=Math.min(1,this.counters[id]||0);
  if(id==='loot')this.progress=Math.min(1,this.counters.scavenge||0)+Number(this.profile.backpack.some(c=>c.id===this.trainingPower.id)&&this.profile.credits>this.startCredits);
  if(id==='armChip'){
   if(this.profile.armSlots.some(c=>c?.id===this.trainingPower.id))this.chipSeen=true;
   this.progress=Number(this.chipSeen)+Number(this.chipSeen&&this.profile.backpack.some(c=>c.id===this.trainingPower.id));
  }
  if(id==='weaponChip'){
   if(this.profile.equipped.sockets.some(c=>c?.id===this.trainingPower.id))this.chipSeen=true;
   const replaced=this.chipSeen&&this.profile.equipped.sockets.some(c=>c?.id===this.trainingCycle.id)&&!this.profile.backpack.some(c=>c.id===this.trainingPower.id)&&!this.profile.equipped.sockets.some(c=>c?.id===this.trainingPower.id);
   this.progress=Number(this.chipSeen)+Number(replaced);
  }
  const ready=this.progress>=this.current().goal;if(ready&&!this.ready){this.ready=true;w.telegraphs=[];w.pendingHits=[];this.version++;}
 }
 next(){if(!this.ready)return false;if(this.index<TUTORIAL_STEPS.length-1){this.enter(this.index+1);return true;}this.complete();return true;}
 skip(){if(this.completed)return;if(this.index<TUTORIAL_STEPS.length-1)this.enter(this.index+1);else this.complete();}
 restart(){this.enter(this.completed?0:this.index);}
 complete(){this.completed=true;this.ready=true;this.clearRoom();this.setupWeapons('sword','throw');this.target({x:680,y:540});this.target({x:760,y:590});this.version++;}
 selectPracticeWeapon(id){if(!this.completed||!this.weapons[id])return;this.clearRoom();this.setupWeapons(id,id==='throw'?'sword':'throw');this.target({x:690,y:540});this.target({x:760,y:590});this.version++;}
 status(){const id=this.current().id;if(this.completed)return '自由练习';if(this.ready)return '已完成';if(id==='move')return `${Math.round(this.progress)} / 180`;if(id==='build')return ['wall','spike','bomb','turret'].map((key,i)=>(this.creations.has(key)?'✓ ':'○ ')+['墙','刺','炸弹','炮台'][i]).join('  ');if(id==='gun')return `命中 ${Math.min(3,this.counters.hit||0)} / 3  ·  换弹 ${this.counters.reloaded?'✓':'○'}`;return `${this.progress} / ${this.current().goal}`;}
}

export async function createTutorial(_sourceProfile,onEvent=()=>{},{onLoadout=()=>{}}={}){
 await preloadWeaponArt();const profile=ensureLoadout(freshProfile());profile.credits=0;profile.quests=[];profile.armSlots.fill(null);profile.backpack=[];profile.tutorialProfile=true;
 const weapons={};await Promise.all(Object.entries(LOADOUTS).map(async([name,parts])=>{
  const weapon=gear(forge(...parts),2),gun=weapon.type==='gun';await assembleWeapon(weapon,{[gun?'body':'handle']:{src:WEAPON_ART[weapon.handle],custom:false},[gun?'magazine':'head']:{src:WEAPON_ART[weapon.head],custom:false}});if(gun)weapon.bullet=WEAPON_ART.bullet;weapons[name]=weapon;
 }));
 profile.weapons=Object.values(weapons);profile.equipped=weapons.sword;profile.weaponSlots=[weapons.sword.uid,null];profile.activeWeaponSlot=0;
 let session;const world=new TutorialRun(profile,(name,payload)=>{if(name==='clear-room')return;session?.observe(name,payload);onEvent(name,payload);});world.mode='tutorial';world.route=[structuredClone(TRAINING_ROOM)];world.roomIndex=0;world.room=world.route[0];
 session=new TutorialSession(profile,world,weapons,onLoadout);return session;
}

export function mountTutorialUI({session,onExit=()=>{},onRefresh=()=>{}}){
 const style=document.createElement('style');style.textContent=`.tutorial-panel{position:fixed;z-index:30;left:50%;bottom:102px;transform:translateX(-50%);width:min(540px,calc(100vw - 32px));box-sizing:border-box;padding:14px 17px;background:#0a1924f5;border:2px solid #79c8b7;box-shadow:5px 5px 0 #030b12;color:#dce9df;font:14px/1.55 system-ui,sans-serif}.tutorial-panel[hidden]{display:none}.tutorial-heading{display:flex;gap:12px;align-items:center;justify-content:space-between}.tutorial-heading h2{font-size:19px;margin:0}.tutorial-heading small{color:#8cb7ae}.tutorial-panel p{margin:9px 0}.tutorial-controls{display:flex;flex-wrap:wrap;gap:6px}.tutorial-panel button{border:1px solid #597c80;background:#152f3a;color:#dbebe1;padding:6px 10px;font-size:12px;cursor:pointer}.tutorial-panel button:disabled{opacity:.35;cursor:default}.tutorial-panel .tutorial-next{margin-left:auto;border-color:#c4dfab;background:#9fbe96;color:#0a1a20;font-weight:700}.tutorial-key{display:inline-block;border:1px solid #71999a;background:#182e38;padding:0 6px;margin-right:5px;color:#e3d6ab;font:12px/1.9 monospace}.tutorial-pips{display:flex;gap:4px;margin:10px 0}.tutorial-pips i{display:block;height:3px;flex:1;background:#355158}.tutorial-pips i.done{background:#93d0b4}.tutorial-pips i.active{background:#ead3a0}.tutorial-status{font-size:12px;color:#a9ceb8}.tutorial-practice{display:flex;gap:5px;flex-wrap:wrap;margin:9px 0}@media(max-height:650px){.tutorial-panel{bottom:76px;padding:8px 12px}.tutorial-panel p{margin:5px 0;font-size:12px}}`;
 const panel=document.createElement('section');panel.className='tutorial-panel';panel.setAttribute('aria-label','训练引导');panel.hidden=true;
 const heading=document.createElement('div');heading.className='tutorial-heading';const title=document.createElement('h2'),number=document.createElement('small');heading.append(title,number);
 const pips=document.createElement('div');pips.className='tutorial-pips';const instruction=document.createElement('p'),keys=document.createElement('div'),status=document.createElement('div');status.className='tutorial-status';status.setAttribute('role','status');
 const practice=document.createElement('div');practice.className='tutorial-practice';const labels={sword:'普通剑',hammer:'蓄力锤',saw:'圆锯',gun:'高射速枪',rocket:'火箭弹',throw:'磁返投掷'};
 for(const[id,label]of Object.entries(labels)){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{session()?.selectPracticeWeapon(id);onRefresh();render();};practice.append(b);}
 const controls=document.createElement('div');controls.className='tutorial-controls';const exit=document.createElement('button'),restart=document.createElement('button'),skip=document.createElement('button'),next=document.createElement('button');exit.textContent='返回诊所';restart.textContent='重练本项';skip.textContent='跳过本项';next.textContent='继续';next.className='tutorial-next';for(const b of[exit,restart,skip,next])b.type='button';controls.append(exit,restart,skip,next);
 exit.onclick=onExit;restart.onclick=()=>{session()?.restart();onRefresh();render();};skip.onclick=()=>{session()?.skip();onRefresh();render();};next.onclick=()=>{session()?.next();onRefresh();render();};
 panel.append(heading,pips,instruction,keys,status,practice,controls);document.head.append(style);document.body.append(panel);
 let lastVersion=-1,lastSession=null;
 function render(){const s=session();panel.hidden=!s;if(!s){lastSession=null;return;}status.textContent=s.status();next.disabled=!s.ready;practice.hidden=!s.completed;skip.hidden=s.completed;next.hidden=s.completed;restart.textContent=s.completed?'重新训练':'重练本项';if(lastSession===s&&lastVersion===s.version)return;lastSession=s;lastVersion=s.version;const step=s.current();title.textContent=step.title;number.textContent=s.completed?'全部完成':`${String(s.index+1).padStart(2,'0')} / ${TUTORIAL_STEPS.length}`;instruction.textContent=step.instruction;keys.replaceChildren();for(const key of step.keys){const k=document.createElement('span');k.className='tutorial-key';k.textContent=key;keys.append(k);}pips.replaceChildren();for(let i=0;i<TUTORIAL_STEPS.length;i++){const pip=document.createElement('i');pip.className=s.completed||i<s.index?'done':i===s.index?'active':'';pips.append(pip);}}
 return {render,element:panel,destroy(){panel.remove();style.remove();}};
}
