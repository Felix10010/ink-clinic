import {EFFECTS,HANDLES,HEADS,GUN_BODIES,MAGAZINES} from './model.js';
import {CHIP_TYPES,RARITIES} from './gear.js';
import {ROLES} from './encounters.js';
import {drawActor,preloadActors,ACTOR_HEIGHTS} from './actors.js';
import {drawEnemyRoleMark} from './enemy-art.js';
import {WEAPON_ART,preloadWeaponArt} from './weapon-art.js';

const EFFECT_NOTES={
 fire:{text:'每次命中施加燃烧和惊慌。敌人持续损失生命，速度降低，并会四处乱走尝试扑火。',facts:[['燃烧','8 生命 / 秒，持续 4 秒'],['移动','降至基础速度的 72%'],['表现','燃烧与扑火动作']],quote:'“本诊所不提供灭火毯。请勿在衣兜里存放熔炉芯。”'},
 physical:{text:'流血与骨折分别计时。生物会流血；机器免疫流血，但仍会发生结构损伤。',facts:[['流血','3 生命 / 秒，持续 5 秒'],['骨折 / 结构损伤','持续 4 秒'],['移动与输出','均降至基础值的 65%']],quote:'“同一把扳手，对不同病人有不同的病历名称。”'},
 electric:{text:'每次有效命中累积电荷，充满后造成一次额外爆发。进入电击冷却后，不会连续触发爆发。',facts:[['每次充能','35 / 100'],['爆发伤害','48'],['爆发冷却','2 秒']],quote:'“暂时借用一下对方的电费。”'},
 hack:{text:'只对带有机器标签的敌人生效。协议条充满后，将普通机器以当前生命和异常状态转为友军；BOSS不能转化。',facts:[['每次骇入','34 / 100'],['普通机器','保留当前状态转为友军'],['机器首领','损失最大生命的 18%']],quote:'“欢迎加入夜班。工资？请排队向商人咨询。”'},
};
const ROLE_NOTES={
 stalker:['不断接近玩家，近身时短预警挥爪。会绕开掩体寻找通路。','只要你肯停下，它就愿意挂号。'],
 charger:['锁定方向蓄势，然后直线冲撞。侧向避开后，可在它收招时反击。','骨冠并不是门禁卡。它仍然坚持刷墙。'],
 gunner:['保持中距离，瞄准后短连射；火线被挡住时会移动换位。','工厂标准程序：先瞄准，再补填事故报告。'],
 sniper:['在更远处锁定单发射击。较长瞄准线提供闪避和借掩体接近的机会。','它在练习一支笔能签多长的请假单。'],
 medic:['回避玩家，寻找受损机器并修复；优先打断它的支援。','医疗专业不包括辨认敌我工作证。'],
 spitter:['在中距离吸气并喷射孢子，失去视线时寻找新的射击位置。','请勿向它询问花粉过敏套餐。'],
 gardener:['为附近受损生物提供治疗，靠近玩家时会后退。','园丁说所有病人都需要多晒太阳。'],
 boss:['关底典狱长。重砸、锁向冲撞和扇形弹幕交替出现；60%与30%生命切换阶段并召来有限增援。清理所有敌对单位后宝箱才出现。','夜班诊疗厅最忙的时候，连首领也要排三次队。'],
 bulwark:['举盾朝向玩家接近，正面能大幅减伤。侧背、蓄势和收招时没有这层防护。','盾牌背面的“此面朝外”已经掉漆了。'],
 breacher:['接近到短射程后发射散弹，太近会后退，冷却时尝试侧移。','它认为所有门都可以提前预约拆除。'],
 lobber:['锁定地面落点抛投爆炸物。可以越过部分掩体，但必须进入可攻击距离。','抛物线学得很好，清洁工作做得很差。'],
 suppressor:['围绕玩家侧移，用较宽的短弹幕压制通路。失去视线会换位。','本班的走廊管理员。'],
 scout:['快速环绕，发射短促单发；比维修蜂更轻巧，也更脆弱。','小心，它的“请勿触碰”贴纸有针。'],
 leaper:['压低身体预备，然后短距离跳扑，落地后有明确收招空档。','它把每次着陆都算作一次运动打卡。'],
 burstpod:['接近后膨胀，向四周释放一圈孢子弹。注意环形预警。','压力太大时，先深呼吸，再离它远一点。'],
 weaver:['有限召出小型墨螨，也会发射单发孢子。每只最多召唤两只，场内有数量限制。','“只带两位家属。”'],
 skitter:['体型小、速度快，靠近后短预警攻击。单只脆弱，成群时要留意侧面。','它跑得太快，工牌一直办不下来。'],
};
const TYPE_NAMES={sword:'挥砍',hammer:'蓄力重击',throw:'投掷 / 追踪返回',spin:'连续旋转'};
const entry=(id,category,name,tags,text,facts,quote,art)=>({id,category,name,tags,text,facts,quote,art});
export function codexEntries(){
 const list=Object.entries(EFFECTS).map(([id,e])=>{const n=EFFECT_NOTES[id];return entry('effect-'+id,'effects',e.name,['伤害效果'],n.text,n.facts,n.quote,{type:'effect',id,color:e.color});});
 list.push(
  entry('clash','combat','相杀',['重型头部','近战'], '重型近战武器实际命中与敌方近战威胁重合时触发。免除该次攻击的伤害，并对目标造成一次必定暴击；成功期间也能抵挡其他敌人的伤害。枪械和投掷武器不能触发相杀。',[['判定窗口','近战预警最后约 0.18 秒'],['成功免伤','约 0.55 秒'],['表现','金色碰撞碎光与金属撞击音']], '“两份力气只需要写一份维修单。”',{type:'mechanic',id:'clash'}),
  entry('foresight','combat','看破',['轻型近战 / 枪械','瞬时反击'], '敌方攻击将至时按下闪避，攻击者还需处于玩家武器的真实攻击范围内，且没有掩体阻挡。轻型近战瞬发两次攻击，枪械瞬发一次并消耗一发；反击不受普通攻击冷却影响。投掷武器不参与。',[['判定窗口','预警最后约 0.24 秒'],['枪械条件','有弹药且未换弹'],['成功免伤','约 0.55 秒']], '“你刚刚好像慢了一点。”',{type:'mechanic',id:'foresight'}),
  entry('critical','combat','暴击',['基础规则','可用芯片强化'],'相杀会保证暴击。其他普通攻击及看破按当前暴击率计算，概率和倍率都能通过芯片继续强化。',[['近战 / 投掷','基础 15% 暴击率'],['枪械','基础 10% 暴击率'],['基础倍率','150%']], '“多出来的百分比，不会多收挂号费。”',{type:'mechanic',id:'critical'}),
  entry('growth','combat','搜刮与芯片成长',['箱庭探索','生物 / 机器'],'击杀后尸体保留至离开当前箱庭。搜刮会使金币与可能的芯片散落，靠近后才收取。生物更倾向基础数值强化，机器更倾向武器强化；所有芯片均可插入手臂或武器。深入探索时高品质掉落逐渐增加，每间箱庭最多掉落 2 枚芯片。',[['随身背包','最多 5 枚未安装芯片'],['身体接口','4 个连续槽；拆换可回收'],['武器接口','白 / 绿 / 蓝 / 紫 / 金：1 / 2 / 3 / 4 / 6 槽；覆盖或拆除会销毁旧芯片']], '“请记得收好零件。离开后我们就要拖地了。”',{type:'chip',id:'growth'}),
  entry('tags','combat','敌人标签',['生物','机器'],'敌人可同时拥有生物与机器标签。流血不会作用于机器，骇入只作用于机器；机器首领只损失生命，不会变成友军。清场只统计存活敌对单位。',[['双标签','可能同时出现于首领'],['友军','不计入清场所需敌人数'],['异常名称','生物骨折；机器结构损伤']], '“是植物还是机器？看维修单上哪一栏比较长。”',{type:'mechanic',id:'tags'}),
 );
 for(const[id,c]of Object.entries(CHIP_TYPES)){const percent=['damage','haste','critChance','critMultiplier','armor'].includes(c.stat);list.push(entry('chip-'+id,'chips',c.name,['通用芯片','单槽'],'可安装在机械手臂或武器中。手臂芯片拔出或替换时回到背包；武器芯片覆盖或拆除时销毁，且仅在使用对应武器时生效。',[['白色基础效果',percent?`${Math.round(c.value*100)}%`:`${c.value} ${c.unit}`],['品质提升','白 / 绿 / 蓝 / 紫 / 金：1 / 1.25 / 1.5 / 1.75 / 2 倍基础效果'],['占槽规则','支持连续多槽芯片；当前掉落为 1 槽']], '小小一块电路，也有自己的夜班专长。',{type:'chip',id,color:'#83d9b2'}));}
 for(const[id,r]of Object.entries(ROLES)){const n=ROLE_NOTES[id]||['具有独立的战斗职责。','档案正在整理。'];list.push(entry('enemy-'+id,'enemies',r.name,id==='boss'?['生物','机器','首领']:[r.tag==='machine'?'机器':'生物','敌对单位'],n[0],[['基础生命',String(r.hp)],['基础移动速度',String(r.speed)],['造型规格',id==='boss'?'大型首领；保留大规格动作':'普通敌人；独立职责配件与动作']],n[1],{type:'enemy',kind:r.art,role:id,data:r}));}
 for(const h of HANDLES)list.push(entry('handle-'+h.id,'parts',h.name,['握柄',TYPE_NAMES[h.type]],'握柄决定武器类型、基础攻速和攻击动画。更换头部后，仍使用这个握柄原本的攻击方式。',[['基础攻击间隔',`${h.interval.toFixed(2)} 秒`],['基础范围',String(h.range)],['装配','可与任意近战头部组合']],h.type==='spin'?'装上大剑刃也会旋转。请保持安全距离。':'一件武器的脾气，先由握柄决定。',{type:'part',id:h.id}));
 for(const h of HEADS)list.push(entry('head-'+h.id,'parts',h.name,['武器头部',h.weightTag==='heavy'?'重型 / 相杀':'轻型 / 看破',EFFECTS[h.effect].name],'头部决定伤害类型、伤害量和范围修正。轻重标签决定适用的反击机制；它不会改变握柄的原始动作。',[['基础伤害',String(h.damage)],['范围修正',`${h.reach} 倍`],['伤害类型',EFFECTS[h.effect].name]],'请勿只凭外形判断它接上圆锯后会怎么转。',{type:'part',id:h.id}));
 for(const b of GUN_BODIES)list.push(entry('gun-'+b.id,'parts',b.name,['枪体',EFFECTS[b.effect].name],'枪体决定射速、基础弹道偏移和伤害属性。高射速枪体装上高伤害弹药时保留单发伤害，并增加弹道偏移；散布按完整扇形计算。',[['基础射速',`${(1/b.interval).toFixed(1)} 发 / 秒`],['基础散布',`${b.spread}°`],['普通散布上限','30°']],'弹夹决定每发的力道，枪体决定什么时候响。',{type:'part',id:b.id}));
 for(const m of MAGAZINES)list.push(entry('mag-'+m.id,'parts',m.name,['弹夹','R 换弹',...(m.projectileKind==='rocket'?['爆炸弹药']:[])],'弹夹决定单发伤害、弹体大小、容量和换弹时长。火箭弹飞行缓慢，命中会爆炸并造成范围伤害。',[['单发伤害',String(m.damage)],['弹体半径',String(m.bulletRadius)],['弹夹容量',`${m.capacity} 发`],['换弹时间',`${m.reload} 秒`],...(m.projectileKind==='rocket'?[['爆炸范围',String(m.blastRadius)]]:[])],'不是所有口袋都适合装一整枚重芯弹。',{type:'part',id:m.id}));
 return list;
}

const CATEGORIES=[['effects','异常档案'],['combat','作战机制'],['chips','芯片目录'],['enemies','生物与机器'],['parts','武器配件']];
export function mountCodexUI(){
 const dialog=document.getElementById('diagnosis');if(!dialog)return {render(){},destroy(){}};
 if(!document.getElementById('codex-styles')){const link=document.createElement('link');link.id='codex-styles';link.rel='stylesheet';link.href=new URL('codex-ui.css',import.meta.url).href;document.head.append(link);}
 const entries=codexEntries(),tabs=dialog.querySelector('#codex-tabs'),list=dialog.querySelector('#codex-list'),search=dialog.querySelector('#codex-search'),title=dialog.querySelector('#codex-name'),tags=dialog.querySelector('#codex-tags'),facts=dialog.querySelector('#codex-facts'),description=dialog.querySelector('#codex-description'),quote=dialog.querySelector('#codex-quote'),canvas=dialog.querySelector('#codex-art');
 let category='effects',selected=entries[0].id,paintId=0;
 for(const[id,name]of CATEGORIES){const b=document.createElement('button');b.type='button';b.dataset.category=id;b.textContent=name;b.onclick=()=>{category=id;selected=entries.find(e=>e.category===id).id;search.value='';render();};tabs.append(b);}
 function drawSymbol(c,e){const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};c.save();c.translate(126,63);const color=e.art.color||'#e1bd79';if(e.art.type==='chip'){r(8,8,56,66,'#173b3c');r(12,12,48,58,color);r(20,22,32,34,'#173b3c');for(let i=0;i<6;i++){r(2,15+i*9,8,3,'#b08c4a');r(62,15+i*9,8,3,'#b08c4a');}r(30,29,12,20,color);}else if(e.art.id==='fire'){r(17,42,42,33,color);r(23,25,31,26,color);r(30,9,17,30,color);r(23,57,23,18,'#e1cc9a');}else if(e.art.id==='electric'){for(let i=0;i<8;i++)r(35-i*3,5+i*8,14,11,color);r(15,39,40,10,color);}else if(e.art.id==='physical'){r(29,7,13,60,color);r(21,53,29,8,color);r(32,60,7,21,'#7f9b81');}else if(e.art.id==='hack'){r(5,15,62,46,'#285853');r(11,21,50,31,color);r(31,49,10,15,'#72937e');r(20,65,31,5,'#72937e');r(20,32,8,8,'#173b3c');r(43,32,8,8,'#173b3c');}else{r(8,18,56,48,'#31534b');r(13,23,46,38,'#a6b58c');r(25,16,7,56,'#d9c58b');r(8,35,57,7,'#e0b776');r(38,2,6,70,'#e0b776');}c.restore();}
 async function paint(e,id){const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,canvas.width,canvas.height);c.fillStyle='#1c332d';c.fillRect(0,0,canvas.width,canvas.height);c.fillStyle='#294b3b';for(let y=0;y<canvas.height;y+=16)for(let x=(y/16)%2*8;x<canvas.width;x+=16)c.fillRect(x,y,1,1);c.fillStyle='#12281f';c.fillRect(54,175,212,3);if(e.art.type==='enemy'){await preloadActors();if(id!==paintId)return;const r=e.art.data,h=ACTOR_HEIGHTS[e.art.kind]||40,scale=Math.min(3,145/h);c.save();c.translate(160,174);c.scale(scale,scale);drawActor(c,e.art.kind,{x:0,y:0,height:h,face:.4,time:0,action:'idle'});drawEnemyRoleMark(c,{...r,x:0,y:0,hp:1,face:.4,roleMark:r.mark,roleColor:r.color,actorScale:1});c.restore();}else if(e.art.type==='part'){await preloadWeaponArt();if(id!==paintId)return;const im=new Image();im.onload=()=>{if(id!==paintId)return;c.imageSmoothingEnabled=false;c.drawImage(im,96,36,128,128);};im.src=WEAPON_ART[e.art.id];}else drawSymbol(c,e);}
 function show(e){selected=e.id;title.textContent=e.name;dialog.querySelector('#codex-number').textContent=`档案 ${String(entries.indexOf(e)+1).padStart(3,'0')} / ${String(entries.length).padStart(3,'0')}`;tags.replaceChildren(...e.tags.map(t=>{const span=document.createElement('span');span.textContent=t;return span;}));description.textContent=e.text;facts.replaceChildren(...e.facts.map(([k,v])=>{const row=document.createElement('div'),term=document.createElement('dt'),value=document.createElement('dd');term.textContent=k;value.textContent=v;row.append(term,value);return row;}));quote.textContent=e.quote;paint(e,++paintId).catch(()=>{});for(const b of list.querySelectorAll('button'))b.classList.toggle('selected',b.dataset.entry===selected);}
 function render(){for(const b of tabs.querySelectorAll('button')){const on=b.dataset.category===category;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));}const term=search.value.trim().toLocaleLowerCase(),visible=entries.filter(e=>e.category===category&&(!term||(e.name+e.tags.join('')+e.text).toLocaleLowerCase().includes(term)));list.replaceChildren();for(const e of visible){const b=document.createElement('button');b.type='button';b.dataset.entry=e.id;b.className=e.id===selected?'selected':'';const num=document.createElement('small');num.textContent=String(entries.indexOf(e)+1).padStart(3,'0');const name=document.createElement('span');name.textContent=e.name;b.append(num,name);b.onclick=()=>show(e);list.append(b);}dialog.querySelector('#codex-count').textContent=`${visible.length} 项 / 已归档`;const e=visible.find(e=>e.id===selected)||visible[0];if(e)show(e);else{paintId++;const empty=document.createElement('p');empty.className='codex-empty';empty.textContent='没有匹配的档案';list.append(empty);title.textContent='未找到档案';tags.replaceChildren();facts.replaceChildren();description.textContent='请尝试其他名称或标签。';quote.textContent='';dialog.querySelector('#codex-number').textContent='档案检索 / 0 项';const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);}}
 search.oninput=render;
 const observer=new MutationObserver(()=>{if(dialog.open)render();else paintId++;});observer.observe(dialog,{attributes:true,attributeFilter:['open']});render();
 return {render,destroy(){observer.disconnect();paintId++;}};
}
