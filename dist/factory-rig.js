// Hierarchical, rigid-piece mech rig. No source illustration, DOM or canvas dependency.
// Angles follow Canvas convention; a zero-angle limb points down its local +Y axis.
const PI=Math.PI,TAU=PI*2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const point=(p,x,y,angle=p.angle||0)=>({x:p.x+x*Math.cos(angle)-y*Math.sin(angle),y:p.y+x*Math.sin(angle)+y*Math.cos(angle)});
const down=(p,length,angle)=>point(p,0,length,angle);
const angleTo=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)-PI/2;
const finite=(n,fallback=0)=>Number.isFinite(n)?n:fallback;
const NEUTRAL={bodyX:0,drop:0,roll:0,pelvis:0,chainUpper:.42,chainFore:-.22,chainWrist:.1,handUpper:-.42,handFore:.22,handWrist:0,wing:.02,grip:0,chainLock:0};
export const FACTORY_RIG_SPRITES=['torso','pelvis','upper_chain','fore_chain','upper_hand','fore_hand','palm_open','palm_closed','thigh_l','shin_l','foot_l','thigh_r','shin_r','foot_r','wing_l','wing_r'];
export const FACTORY_RIG_EVENTS={breach:{lockStart:0,lockComplete:.6,slashOne:1.2,slashTwo:1.8,frameBreak:2.15,stepOne:2.58,stepTwo:3.04,release:4.2}};
export const FACTORY_RIG_DIMENSIONS={height:320,footOffset:155,chainUpperLength:61,chainForeLength:56,handUpperLength:63,handForeLength:59,thighLength:53,shinLength:52,chainLinkLength:24,chainLinks:8};

// Each authored pose is a channel map. Interpolation remains continuous; it is
// deliberately not rounded to 8/16 discrete poses when sampled by the renderer.
function key(t,values){return {t,...NEUTRAL,...values};}
function sample(keys,t){
 t=clamp(t,keys[0].t,keys.at(-1).t);let i=1;while(i<keys.length-1&&keys[i].t<t)i++;
 const a=keys[i-1],b=keys[i],u=ease((t-a.t)/Math.max(.00001,b.t-a.t)),result={};
 for(const name of Object.keys(NEUTRAL))result[name]=mix(a[name],b[name],u);
 return result;
}
function chainKeys(index){
 if(index===1)return [key(0,{chainUpper:-.7,chainFore:.42,chainWrist:-.2,roll:.16,drop:7,chainLock:1}),key(.52,{chainUpper:-1.15,chainFore:-.35,chainWrist:-.4,roll:.23,drop:-3,chainLock:1}),key(1,{chainUpper:1.48,chainFore:-.52,chainWrist:.22,roll:-.18,drop:7,chainLock:1})];
 if(index>=2)return [key(0,{chainUpper:1.48,chainFore:-.52,chainWrist:.22,roll:-.18,drop:7,chainLock:1}),key(.38,{chainUpper:2.45,chainFore:-.65,chainWrist:.12,roll:-.12,drop:-9,chainLock:1}),key(.77,{chainUpper:2.6,chainFore:-.45,chainWrist:.02,roll:-.03,drop:-12,chainLock:1}),key(1,{chainUpper:.1,chainFore:.16,chainWrist:-.08,roll:.11,drop:17,chainLock:1})];
 return [key(0,{chainLock:0}),key(.24,{chainUpper:.66,chainFore:-.3,chainWrist:.15,roll:-.07,drop:-2,chainLock:.42}),key(.68,{chainUpper:1.8,chainFore:-.65,chainWrist:.25,roll:-.2,drop:-7,chainLock:1}),key(1,{chainUpper:-.7,chainFore:.42,chainWrist:-.2,roll:.16,drop:7,chainLock:1})];
}
function actionKeys(action,combo=0,sweep=0){
 switch(action){
 case 'chain':case 'combo':return chainKeys(combo);
 case 'chain-form':return [key(0,{chainUpper:.7,chainFore:-.35}),key(1,{chainUpper:1.3,chainFore:-.4,chainLock:1,roll:-.08})];
 case 'slash':case 'sweep':return sweep>=2?[key(0,{drop:3,chainUpper:-.8,chainFore:.4,roll:.16}),key(.7,{drop:-3,chainUpper:-1.1,chainFore:-.3,roll:.22}),key(1,{drop:9,chainUpper:1.35,chainFore:-.25,roll:-.15})]:[key(0,{drop:2,chainUpper:.5,chainFore:-.25}),key(.73,{drop:-4,chainUpper:1.8,chainFore:-.5,roll:-.18}),key(1,{drop:10,chainUpper:-.8,chainFore:.4,roll:.16})];
 case 'slam':case 'triple':return [key(0,{}),key(.35,{handUpper:-1.5,handFore:.65,handWrist:-.2,drop:-4,roll:.05,grip:.5}),key(.79,{handUpper:-2.5,handFore:.8,handWrist:.18,drop:-10,roll:-.04,grip:1}),key(1,{handUpper:-.12,handFore:.12,handWrist:0,drop:22,roll:.06,grip:1})];
 case 'grab':return [key(0,{}),key(.4,{handUpper:-1.02,handFore:.7,handWrist:-.4,drop:-4,roll:-.05}),key(.82,{handUpper:-.6,handFore:-.2,handWrist:.1,drop:6,roll:.08}),key(1,{handUpper:-.1,handFore:-.3,handWrist:.2,drop:11,roll:.12,grip:.88})];
 case 'guard':return [key(0,{}),key(.38,{handUpper:.58,handFore:1.3,handWrist:-.7,chainUpper:.72,chainFore:-.4,drop:3,roll:-.04,grip:.4}),key(1,{handUpper:.65,handFore:1.15,handWrist:-.8,chainUpper:.9,chainFore:-.48,drop:5,roll:-.07,grip:.4})];
 case 'boost':return [key(0,{}),key(.45,{drop:9,roll:-.07,handUpper:-.6,handFore:.6,chainUpper:.7,chainFore:-.6,wing:.13}),key(1,{drop:16,bodyX:-6,roll:-.13,handUpper:-.8,handFore:.7,chainUpper:1,chainFore:-.8,wing:.23,grip:.7})];
 case 'charge':case 'dash':return [key(0,{drop:16,roll:-.13,bodyX:-6,handUpper:-.8,handFore:.7,chainUpper:1,chainFore:-.8,wing:.23,grip:.7}),key(.6,{drop:12,roll:-.1,bodyX:4,handUpper:-.7,handFore:.5,chainUpper:.8,chainFore:-.6,wing:.16,grip:.7}),key(1,{drop:7,roll:-.04,handUpper:-.5,handFore:.3,chainUpper:.5,chainFore:-.3,wing:.1,grip:.5})];
 case 'support-jump':case 'jump':return [key(0,{drop:14,handUpper:.3,handFore:-.05}),key(.23,{drop:23,handUpper:.1,handFore:.05,grip:.5}),key(.56,{drop:-28,handUpper:-.5,handFore:.6,chainUpper:.8,chainFore:-.2}),key(.86,{drop:-12,handUpper:-.3,handFore:.4}),key(1,{drop:17,handUpper:.05,handFore:.05})];
 case 'missile':return [key(0,{}),key(.32,{drop:3,roll:-.025,wing:.09,handUpper:-.5}),key(.65,{drop:-3,roll:.025,wing:.05}),key(1,{drop:1,wing:.025})];
 case 'death':return [key(0,{}),key(.18,{drop:8,roll:-.07,chainUpper:.8,handUpper:-.8,grip:.4}),key(.46,{drop:38,roll:.13,bodyX:10,chainUpper:1.2,chainFore:-.7,handUpper:-1.15,handFore:.8}),key(.76,{drop:81,roll:.29,bodyX:20,chainUpper:.9,handUpper:-.9,handFore:.3,wing:.35}),key(1,{drop:112,roll:.42,bodyX:30,chainUpper:.45,handUpper:-.4,handFore:.1,wing:.48})];
 default:return [key(0,{}),key(1,{})];
 }
}
const DOOR_CONTROLS={...NEUTRAL,drop:56,roll:0,chainUpper:1.05,chainFore:-1.2,handUpper:-.95,handFore:1.15,wing:.12};
const BREACH=[
 key(0,DOOR_CONTROLS),
 key(.6,{drop:48,roll:-.06,chainUpper:1.7,chainFore:-.7,handUpper:-.9,handFore:1,chainLock:1,wing:.15}),
 key(.98,{drop:34,roll:-.12,chainUpper:2.0,chainFore:-.45,handUpper:-.85,handFore:.9,chainLock:1,wing:.16}),
 key(1.2,{drop:42,roll:.1,chainUpper:-.7,chainFore:.42,handUpper:-.9,handFore:.95,chainLock:1,wing:.14}),
 key(1.52,{drop:30,roll:.14,chainUpper:-1.2,chainFore:-.4,handUpper:-.95,handFore:.7,chainLock:1,wing:.17}),
 key(1.8,{drop:38,roll:-.12,chainUpper:1.5,chainFore:-.5,handUpper:-.9,handFore:.55,chainLock:1,wing:.15}),
 key(2.03,{drop:17,roll:-.07,chainUpper:2.6,chainFore:-.5,handUpper:-1.1,handFore:.5,chainLock:1,wing:.2}),
 key(2.15,{drop:40,roll:.1,chainUpper:.05,chainFore:.16,handUpper:-1.35,handFore:.4,chainLock:1,wing:.23}),
 key(2.4,{drop:23,roll:.05,chainUpper:.25,chainFore:-.1,handUpper:-.9,handFore:.4,chainLock:.8,wing:.14}),
 key(2.58,{drop:10,roll:-.045,bodyX:-4,chainUpper:.45,handUpper:-.65,handFore:.35,chainLock:.6,wing:.08}),
 key(2.8,{drop:18,roll:.03,bodyX:3,chainUpper:.6,handUpper:-.45,handFore:.2,chainLock:.35,wing:.05}),
 key(3.04,{drop:6,roll:.035,bodyX:4,chainUpper:.5,handUpper:-.4,handFore:.24,chainLock:.15}),
 key(3.3,{drop:7,roll:-.01,chainUpper:.43,handUpper:-.42,handFore:.22,chainLock:0}),
 key(4.2,{})
];

// Two-bone IK keeps the feet planted while the torso leans and the hip lowers.
// The same solver can reach the grab target without changing rigid limb length.
export function solveFactoryTwoBone(start,target,a,b,bend=1){
 const dx=target.x-start.x,dy=target.y-start.y,d0=Math.hypot(dx,dy),d=clamp(d0,Math.abs(a-b)+.001,a+b-.001),direction=Math.atan2(dy,dx),spread=Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1)),first=direction+bend*spread;
 const joint={x:start.x+Math.cos(first)*a,y:start.y+Math.sin(first)*a},end={x:start.x+Math.cos(direction)*d,y:start.y+Math.sin(direction)*d};
 return {joint,end,upperAngle:first-PI/2,lowerAngle:angleTo(joint,end),clamped:d0!==d};
}

// Front-view leg bending primarily travels toward/away from the camera. Keeping
// that bend in the screen plane produces bow legs even with correct IK lengths.
// Solve the knee's 3D circle, putting only <=3.5px of its radius into screen X/Y.
export function solveFactoryLeg(start,target,a=53,b=52,side=1){
 const dx=target.x-start.x,dy=target.y-start.y,d0=Math.hypot(dx,dy),d=clamp(d0,Math.abs(a-b)+.001,a+b-.001),ux=d0?dx/d0:0,uy=d0?dy/d0:1;
 const along=(a*a+d*d-b*b)/(2*d),radius=Math.sqrt(Math.max(0,a*a-along*along)),lateral=-side*Math.min(3.5,radius*.1),depth=Math.sqrt(Math.max(0,radius*radius-lateral*lateral));
 const joint={x:start.x+ux*along+uy*lateral,y:start.y+uy*along-ux*lateral,z:depth},end={x:start.x+ux*d,y:start.y+uy*d,z:0};
 return {joint,end,upperAngle:angleTo(start,joint),lowerAngle:angleTo(joint,end),upperProjected:distance2(start,joint),lowerProjected:distance2(joint,end),physicalUpper:a,physicalLower:b,clamped:d0!==d};
}
const distance2=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function scalar(keys,t){let i=1;while(i<keys.length-1&&keys[i][0]<t)i++;const a=keys[i-1],b=keys[i];return mix(a[1],b[1],ease((t-a[0])/(b[0]-a[0])));}
export function getFactoryGait(b,time=0){
 time=finite(time);const active=!!(b.moveIntent??b.moving)&&!b.prone,stopAge=time-finite(b.gaitStoppedAt,-Infinity),settling=!active&&stopAge>=0&&stopAge<.32;
 if(!active&&!settling)return {active:false,phase:0,stepIndex:0,gaitSpeedFactor:0,bodyDrop:0,bodyX:0,bodyRoll:0,pitch:0,footLift:{l:0,r:0},footShift:{l:0,r:0},strike:false};
 const elapsed=active?Math.max(0,time-finite(b.gaitStartedAt,0)):Math.max(0,finite(b.gaitStoppedElapsed,time-finite(b.gaitStartedAt,0))),stepDuration=.86,stepIndex=Math.floor(elapsed/stepDuration),phase=(elapsed/stepDuration)%1,side=stepIndex%2?1:-1,amplitude=active?1:1-ease(stopAge/.32);
 const lift=scalar([[0,0],[.18,0],[.35,19],[.48,17],[.57,0],[1,0]],phase)*amplitude,bodyDrop=scalar([[0,0],[.16,6],[.37,-2],[.48,-1],[.59,10],[.68,-3],[.83,2],[1,0]],phase)*amplitude;
 const transfer=scalar([[0,0],[.2,-.7],[.48,1],[.59,.4],[.8,-.1],[1,0]],phase),speed=scalar([[0,.12],[.16,.04],[.34,1.05],[.49,1.75],[.58,.08],[.68,.22],[.86,1],[1,.12]],phase)*1.25;
 const face=finite(b.face,PI/2),shift=Math.cos(face)*scalar([[0,-4],[.18,-4],[.48,6],[.58,4],[1,-4]],phase)*amplitude;
 return {active,phase,stepIndex,gaitSpeedFactor:active?speed:0,bodyDrop,bodyX:Math.cos(face)*transfer*5*amplitude,bodyRoll:side*transfer*.035*amplitude,pitch:transfer*.025*amplitude,footLift:{l:side<0?lift:0,r:side>0?lift:0},footShift:{l:side<0?shift:-shift*.25,r:side>0?shift:-shift*.25},strike:phase>=.57&&phase<.65};
}
function currentAction(b,state,time){
 if(state.stage==='breach')return {action:'breach',elapsed:Math.max(0,finite(state.timer)),duration:4.2};
 if(state.stage==='dying'||state.stage==='defeated')return {action:'death',elapsed:state.stage==='defeated'?2:Math.max(0,finite(state.timer)),duration:2};
 const action=b.action||'idle',elapsed=Math.max(0,time-finite(b.actionStarted,time)),duration=Math.max(.05,finite(b.actionDuration,1));
 return {action,elapsed,duration};
}
export function sampleFactoryControls(action,progress,{chainCombo=0,sweepCombo=0}={}){progress=clamp(finite(progress));return sample(action==='breach'?BREACH:actionKeys(action,chainCombo,sweepCombo),action==='breach'?progress*4.2:progress);}

function damageSupport(b,state,action,time){
 const part=id=>Array.isArray(state.parts)?state.parts.find(p=>p.id===id):state.parts?.[id],gone=id=>{const p=part(id);return !!p&&(p.destroyed||p.hp<=0);};
 const left=gone('leftLeg'),right=gone('rightLeg'),single=left!==right,both=left&&right,legacy=!!b.prone&&!left&&!right,side=single?(left?-1:1):0;
 const affected=(Array.isArray(state.parts)?state.parts:Object.values(state.parts||{})).filter(p=>['leftLeg','rightLeg'].includes(p.id)&&gone(p.id));
 const hasTime=affected.some(p=>Number.isFinite(p.breakHideAt)||Number.isFinite(p.brokenAt)),at=hasTime?Math.max(...affected.map(p=>finite(p.breakHideAt,finite(p.brokenAt,0)))):0,blend=hasTime?ease((time-at)/.35):1;
 const planted=!gone('hand')&&(single||both||legacy)&&!['grab','slam','triple','jump','support-jump','death'].includes(action);
 return {left,right,single,both,legacy,side,blend,planted,drop:(both?24:single||legacy?10:0)*blend,shift:single?-side*12*blend:0,roll:(single?side*.055:both?.025:0)*blend};
}

function whipDriver(b,state,action,elapsed,duration,time){
 const current=['sweep','slash'].includes(action),history=state.whipHistory,usingHistory=!current&&['idle','guard','missile'].includes(action)&&history&&time-history.at>=0&&time-history.at<.8;
 const driverAction=usingHistory?history.action:action,driverElapsed=usingHistory?Math.max(0,time-history.startedAt):elapsed,driverDuration=Math.max(.05,usingHistory?finite(history.duration,1):duration),driverState=usingHistory?history:state;
 const strong=['sweep','slash'].includes(driverAction),sum=c=>c.roll+c.chainUpper+c.chainFore+c.chainWrist;
 const value=(delay)=>{const e=Math.max(0,driverElapsed-delay),c=sampleFactoryControls(driverAction,e/driverDuration,driverState);if(!['breach','death','guard'].includes(driverAction)&&e>driverDuration){const r=ease((e-driverDuration)/.36);for(const k of Object.keys(NEUTRAL))c[k]=mix(c[k],NEUTRAL[k],r);}if(driverAction==='idle'||!b.action)c.chainUpper+=Math.sin((time-delay)*1.1)*.025;return sum(c);};
 return {action:driverAction,elapsed:driverElapsed,duration:driverDuration,strong,value,reference:value(0)};
}

export function getFactoryRigPose(b,state={},time=0){
 if((state.stage==='dying'||state.stage==='defeated')&&state.deathPose)return state.deathPose;
 time=finite(time);const timing=currentAction(b,state,time),{action,elapsed,duration}=timing,progress=clamp(elapsed/duration);
 const control=sampleFactoryControls(action,progress,state),idle=action==='idle'||!b.action;
 if(idle){control.drop+=Math.sin(time*1.7)*1.5;control.chainUpper+=Math.sin(time*1.1)*.025;control.handUpper+=Math.sin(time*1.3+.7)*.018;}
 if(!['breach','death','guard'].includes(action)&&elapsed>duration){const recovery=ease((elapsed-duration)/.36);for(const name of Object.keys(NEUTRAL))control[name]=mix(control[name],NEUTRAL[name],recovery);}
 if(state.stage==='sealed')for(const name of Object.keys(NEUTRAL))if(name!=='chainLock')control[name]+=DOOR_CONTROLS[name]-NEUTRAL[name];
 // A normal whip remains articulated, including during sealed-stage sweeps.
 // Only explicit sword formation, the three-cut combo and the breach lock it.
 if(!['chain-form','chain','combo','breach'].includes(action))control.chainLock=0;
 // The caller may cache its last sealed controls when the final facility breaks,
 // allowing even a transition in the middle of a sweep to blend out gracefully.
 if(action==='breach'&&elapsed<.3&&state.breachStartControls){const blend=ease(elapsed/.3);for(const name of Object.keys(NEUTRAL))control[name]=mix(finite(state.breachStartControls[name],control[name]),control[name],blend);}
 const support=damageSupport(b,state,action,time);
 if(action!=='death'){control.drop+=support.drop;control.bodyX+=support.shift;control.roll+=support.roll;if(support.planted){control.handUpper=mix(control.handUpper,-.12,support.blend);control.handFore=mix(control.handFore,.14,support.blend);control.handWrist=mix(control.handWrist,-.02,support.blend);}}
 const gait=action==='death'?getFactoryGait({},time):getFactoryGait(b,time);control.drop+=gait.bodyDrop;control.bodyX+=gait.bodyX;control.roll+=gait.bodyRoll;
 // A lowered chest used to lower both hips by the full attack amount while the
 // ankles stayed fixed. The projected knee spans collapsed and the unchanged
 // armour sprites piled onto each other. Keep the load-bearing pelvis separate
 // from the upper body's weight transfer; the sealed torso keeps its authored pose.
 const behindGate=state.stage==='sealed'||action==='breach'&&elapsed<2.15;
 let bodyDrop=behindGate?control.drop:clamp(control.drop,-14,12);
 if(action==='breach'&&elapsed>=1.9&&elapsed<2.15)bodyDrop=mix(control.drop,clamp(control.drop,-14,12),ease((elapsed-1.9)/.25));
 const root={x:finite(b.x),y:finite(b.y)+155,angle:control.roll},waist={x:root.x+control.bodyX,y:root.y-140+bodyDrop,angle:root.angle},bones={},drawPieces=[];
 const at=(x,y)=>point(waist,x,y),bone=(id,start,angle,length)=>{const end=down(start,length,angle);const result={x:start.x,y:start.y,angle,length,end};bones[id]=result;return result;};
 const piece=(sprite,p,width,height,group,pivotX=.5,pivotY=.1,layer=2,boneId=sprite)=>{drawPieces.push({sprite,x:p.x,y:p.y,angle:p.angle??0,width,height,pivotX,pivotY,group,bone:boneId,layer});};
 const airborne=action==='jump'||action==='support-jump'?Math.max(0,-control.drop-10):0;
 const pelvisDrop=clamp(control.drop*.1,-1,2),pelvis={x:root.x+clamp(control.bodyX,-6,6),y:root.y-139+pelvisDrop-airborne,angle:clamp(waist.angle*.15+control.pelvis,-.035,.035)},torso={...waist,angle:waist.angle};
 bones.torso={...torso,length:125,end:at(0,-125)};bones.pelvis={...pelvis,length:40,end:at(0,40)};
 // Wing roots sit behind the shoulder, with the image's inner lower socket as pivot.
 for(const [side,name]of [[-1,'l'],[1,'r']]){const wing={...at(side*73,-99),angle:waist.angle-side*(.12+control.wing)};bone('wing_'+name,wing,wing.angle,75);piece('wing_'+name,wing,140,101,'thrusters',side<0?.87:.12,.84,0);}

 for(const [side,suffix,group]of [[-1,'l','leftLeg'],[1,'r','rightLeg']]){
  const hip={...point(pelvis,side*46,23),angle:pelvis.angle},plantedY=root.y-14-airborne;
  // The painted hip-to-knee and knee-to-ankle hinges need ~48px each. Sacrifice
  // excess swing-foot lift before compressing those projected armour spans.
  // The healthy planted ankle remains exactly on its ground plane.
  const availableLift=Math.max(0,plantedY-hip.y-96),footLift=Math.min(9,gait.footLift[suffix],availableLift);
  const foot={x:root.x+side*56+gait.footShift[suffix],y:plantedY-footLift},ik=solveFactoryLeg(hip,foot,53,52,side);
  const thigh=bone('thigh_'+suffix,hip,ik.upperAngle,ik.upperProjected),shin=bone('shin_'+suffix,ik.joint,ik.lowerAngle,ik.lowerProjected),footBone=bone('foot_'+suffix,ik.end,pelvis.angle*.18,25);
  Object.assign(thigh,{physicalLength:53,z:0});thigh.end.z=ik.joint.z;Object.assign(shin,{physicalLength:52,z:ik.joint.z});shin.end.z=0;
  piece('thigh_'+suffix,thigh,76,61,group,.5,.1,1);piece('shin_'+suffix,shin,66.5,59,group,.5,.1,1);piece('foot_'+suffix,footBone,91,44,group,.5,.18,2);
 }
 piece('pelvis',pelvis,130,88,'torso',.5,.22,3);piece('torso',torso,188,156,'torso',.5,.9,4);

 const chainShoulder={...at(-91,-88),angle:waist.angle},handShoulder={...at(91,-88),angle:waist.angle};
 const chainUpper=bone('upper_chain',chainShoulder,waist.angle+control.chainUpper,61),chainFore=bone('fore_chain',chainUpper.end,chainUpper.angle+control.chainFore,56),chainWrist=bone('chain_wrist',chainFore.end,chainFore.angle+control.chainWrist,16);
 piece('upper_chain',chainUpper,47,78,'chain',.5,.1,2);piece('fore_chain',chainFore,58,75,'chain',.5,.1,3);
 let handUpperAngle=waist.angle+control.handUpper,handForeAngle=handUpperAngle+control.handFore;
 if(action==='grab'&&state.pending?.kind==='grab'&&progress>.25){const target={x:state.pending.x,y:state.pending.y-34},ik=solveFactoryTwoBone(handShoulder,target,63,59,-1),blend=ease((progress-.25)/.7);handUpperAngle=mix(handUpperAngle,ik.upperAngle,blend);handForeAngle=mix(handForeAngle,ik.lowerAngle,blend);}
 const palmOpen=action==='grab'&&!state.grabbed&&elapsed<=duration;
 // Only the closed fist rolls at its wrist. The source cuff centre remains the
 // attachment pivot, rather than rotating the entire arm or the sprite centre.
 const gripRoll=palmOpen?0:-PI/2;
 const handUpper=bone('upper_hand',handShoulder,handUpperAngle,63),handFore=bone('fore_hand',handUpper.end,handForeAngle,59),hand=bone('palm',handFore.end,handFore.angle+control.handWrist+gripRoll,palmOpen?88:80);
 hand.gripRoll=gripRoll;hand.open=palmOpen;
 piece('upper_hand',handUpper,90,83,'hand',.5,.1,2);piece('fore_hand',handFore,86,79,'hand',.5,.1,3);
 piece(palmOpen?'palm_open':'palm_closed',hand,palmOpen?118:100,palmOpen?114:104,'hand',.5,.12,4,'palm');
 piece('chain_cuff',chainWrist,35,31,'chain',.5,.18,4,'chain_wrist');

 // One bone per link, connected at a real endpoint. Locking propagates from
 // cuff to tip, preserving each rigid link's length throughout the transformation.
 const chainPoints=[{...chainWrist.end}],chainBones=[],groundContacts=[],driver=whipDriver(b,state,action,elapsed,duration,time);let previous=chainWrist.end;
 const lock=clamp(control.chainLock),groundY=root.y+22,trailDirection=(b.moveIntent||b.moving||b.charge)&&Math.cos(finite(b.face,PI/2))>.25?-1:1;
 const restWeight=driver.strong?ease((driver.elapsed-driver.duration)/.6):1;
 const bodySpeed=b.charge?.speed||((b.moveIntent||b.moving)?gait.active?35*gait.gaitSpeedFactor:28:0),chainPart=Array.isArray(state.parts)?state.parts.find(p=>p.id==='chain'):state.parts?.chain,chainIntact=!chainPart||!chainPart.destroyed&&!(chainPart.hp<=0);
 for(let i=0;i<8;i++){
  const localLock=ease((lock-i*.055)/.58),tail=(i/7)**1.35,delay=i*(driver.strong?.028*driver.duration:.065),lag=driver.value(delay)-driver.reference,t=driver.elapsed-delay,post=t-driver.duration;
  const impulse=driver.strong?(post<=0?Math.sin(clamp((t/driver.duration-.62)/.38)*PI)*.85:-Math.sin(clamp(post/.6)*PI)*Math.exp(-post*3)*.85):0;
  // Gravity first lets the chain hang, then reverse-curves its last joints back
  // across the floor. The tail trails against horizontal movement. Whip attacks
  // retain delayed angular momentum; explicit sword formation still locks rigid.
  const looseTurn=[.15,.08,-.08,-.35,-.75,-1.12,-1.43,-1.565][i]*trailDirection+Math.sin(time*.85-i*.55)*(.07+tail*.09)+tail*impulse,base=chainWrist.angle;
  let relative=(1-localLock)*(looseTurn+lag-base*tail*restWeight);
  if(action==='breach'&&elapsed<.3&&Number.isFinite(state.breachStartChainAngles?.[i]))relative=mix(state.breachStartChainAngles[i],relative,ease(elapsed/.3));
  let angle=base+relative;const length=24;let next=down(previous,length,angle);
  const grounded=localLock<.65&&(next.y>groundY||restWeight>.6&&previous.y>=groundY-.001);
  if(grounded&&Math.abs(groundY-previous.y)<=length){const dy=groundY-previous.y;next={x:previous.x+trailDirection*Math.sqrt(Math.max(0,length*length-dy*dy)),y:groundY};angle=angleTo(previous,next);}
  const segment=bone('chain_link_'+i,previous,angle,length);
  if(chainIntact&&localLock<.2&&Math.abs(next.y-groundY)<.01){const angularSpeed=Math.abs(driver.value(delay-.0125)-driver.value(delay+.0125))/.025,speed=bodySpeed+angularSpeed*length*(i+1);if(speed>10)groundContacts.push({part:'chain',link:i,x:next.x,y:groundY,speed,intensity:clamp((speed-8)/150,.06,1),direction:trailDirection});}
  // The painted link's hinge is right of its visible alpha-box centre.
  // The v2 atlas hinge spacing is two thirds of its visible height: 36px
  // places its lower hinge 24px below the 0.16 proximal pivot,
  // overlapping the next 24px bone slightly instead of leaving an air gap.
  chainBones.push(segment);chainPoints.push({...next});piece(i===7?'chain_tip':'chain_link',segment,i===7?43:34,i===7?43:36,'chain',.78,i===7?.15:.16,5,'chain_link_'+i);previous=next;
 }
 const socket=p=>({x:p.x,y:p.y,angle:p.angle}),center=(a,z,t=.5)=>({x:mix(a.x,z.x,t),y:mix(a.y,z.y,t)}),legPart=(suffix)=>{const a=bones['thigh_'+suffix],z=bones['shin_'+suffix];return {...center(a.end,z.end,.35),r:34,angle:z.angle,socket:socket(a)};};
 const chainCenter=center(chainFore.end,chainPoints[4],.55),handCenter=down(hand,palmOpen?44:40,hand.angle);
 const parts={torso:{...at(0,-64),r:60,angle:waist.angle,socket:socket(waist)},chain:{...chainCenter,r:46,angle:chainFore.angle,socket:socket(chainShoulder)},hand:{...handCenter,r:47,angle:hand.angle,socket:socket(handShoulder)},leftLeg:legPart('l'),rightLeg:legPart('r'),thrusters:{...at(0,-113),r:56,angle:waist.angle,socket:{...at(0,-101),angle:waist.angle}}};
 const capsule=(b,r)=>({x1:b.x,y1:b.y,x2:b.end.x,y2:b.end.y,r});
 parts.chain.hitCapsules=[capsule(chainUpper,23.5),capsule(chainFore,29),...chainBones.map((b,i)=>capsule(b,i===7?21.5:17))];
 parts.hand.hitCapsules=[capsule(handUpper,45),capsule(handFore,43),capsule(hand,palmOpen?59:50)];
 for(const suffix of ['l','r'])parts[suffix==='l'?'leftLeg':'rightLeg'].hitCapsules=[capsule(bones['thigh_'+suffix],38),capsule(bones['shin_'+suffix],33.25),capsule(bones['foot_'+suffix],45.5)];
 for(const p of Object.values(parts))if(p.hitCapsules)p.r=Math.max(...p.hitCapsules.flatMap(c=>[Math.hypot(c.x1-p.x,c.y1-p.y)+c.r,Math.hypot(c.x2-p.x,c.y2-p.y)+c.r]));
 drawPieces.sort((a,b)=>a.layer-b.layer);
 return {root,bones,drawPieces,parts,chain:{lock,points:chainPoints,bones:chainBones,driverAction:driver.action,driverElapsed:driver.elapsed,groundY,trailDirection},groundContacts:groundContacts.slice(-2),legLayout:{pelvisDrop,minimumProjection:96,maxBootLift:9,footPlane:root.y+22},support,gait,gaitSpeedFactor:gait.gaitSpeedFactor,controls:control,action,elapsed,duration,progress};
}

// Explicit export for tools that bake a pose sequence; all frames are sampled
// from the same rig used by live collision and rendering.
export function bakeFactoryRigAction(action,{frames=61,duration=1,boss={},state={}}={}){
 frames=Math.max(30,Math.floor(finite(frames,61)));return Array.from({length:frames},(_,i)=>getFactoryRigPose({x:0,y:0,...boss,action,actionStarted:0,actionDuration:duration},{stage:'combat',...state},i/(frames-1)*duration));
}
