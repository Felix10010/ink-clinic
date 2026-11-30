import {drawSwordComboTrail} from './sword-fx.js';
import {drawWeaponElement,drawRotorElement,drawProjectileElement,drawAttackElement,drawElementImpact,drawElementStatuses} from './element-fx.js';
import {hasOwnedThrow} from './throw-sidearm.js';
import {drawFactoryDebris} from './factory-foreground.js';
import {drawFactoryWarehouse} from './factory-warehouse.js';
import {drawHordeFloor,drawHordeProp,drawHordeOverlay,hordeHeroPresentation} from './sewer-horde-art.js';
import {drawPixelExplosion} from './explosion-art.js';
import {drawFactoryBarracks} from './factory-barracks-art.js';
import {drawFactoryScrapWall} from './factory-scrap-walls.js';
import {drawInkWall,drawInkBomb,drawInkTurret,drawInkSpike} from './creation-art.js';
import {WEAPON_ART} from './weapon-art.js';
import {heldGunPose,gunMuzzle,heldSpinPose,heldMeleePose,weaponLocalRotation,weaponSpriteGeometry} from './held-weapon.js';
import {drawHammerImpact,drawMuzzleFlash} from './hammer-fx.js';
import {drawEnemyRoleMark} from './enemy-art.js';
import {heroAnimation,enemyAnimation,weaponAngle} from './animation.js';
import {drawJourneyBase} from './journey.js';
import {drawFieldObjects} from './field-art.js';
import {drawCounters} from './combat.js';
import {drawEncounterFloor} from './encounters.js';
import {drawActor,actorKind,ACTOR_HEIGHTS} from './actors.js';
import {drawStructure} from './decor.js';
import { clamp } from "./vendor/core.js";
const C = { cyan: "#69ffe9", pink: "#fc5189" };
let ctx;
function rect(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function line(x, y, xx, yy, c, width = 1) {
  ctx.strokeStyle = c;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(Math.round(x), Math.round(y));
  ctx.lineTo(Math.round(xx), Math.round(yy));
  ctx.stroke();
}
function text(s, x, y, c = "#98bac9", size = 7) {
  ctx.fillStyle = c;
  ctx.font = `${size}px monospace`;
  ctx.fillText(s, Math.round(x), Math.round(y));
}
function poly(points, c) {
  ctx.fillStyle = c;
  ctx.beginPath();
  points.forEach(([x, y], i) =>
    i
      ? ctx.lineTo(Math.round(x), Math.round(y))
      : ctx.moveTo(Math.round(x), Math.round(y)),
  );
  ctx.closePath();
  ctx.fill();
}
function hash(n) {
  return (((Math.sin(n * 127.1 + 47.3) * 43758.5453) % 1) + 1) % 1;
}
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.camera = { x: 216, y: 234 };
    this.shake = 0;
    this.images = new Map();
    this.boundsCache = new WeakMap();
    this.time = 0;
  }
  image(url) {
    if (!url) return null;
    if (!this.images.has(url)) {
      const im = new Image();
      im.src = url;
      this.images.set(url, im);
    }
    let im = this.images.get(url);
    return im.complete && im.naturalWidth ? im : null;
  }
  bounds(im) {
    if (this.boundsCache.has(im)) return this.boundsCache.get(im);
    const c = document.createElement("canvas");
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    const cx = c.getContext("2d", { willReadFrequently: true });
    cx.drawImage(im, 0, 0);
    const p = cx.getImageData(0, 0, c.width, c.height).data;
    let x = c.width,
      y = c.height,
      xx = 0,
      yy = 0;
    for (let j = 0; j < c.height; j++)
      for (let i = 0; i < c.width; i++)
        if (p[(j * c.width + i) * 4 + 3] > 40) {
          x = Math.min(x, i);
          y = Math.min(y, j);
          xx = Math.max(xx, i);
          yy = Math.max(yy, j);
        }
    const b = { x, y, w: Math.max(1, xx - x + 1), h: Math.max(1, yy - y + 1) };
    this.boundsCache.set(im, b);
    return b;
  }
  toWorld(x, y) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: (((x-r.left)*this.canvas.width/r.width-this.canvas.width/2)/(this.zoom||1))+this.canvas.width/2+this.camera.x,
      y: (((y-r.top)*this.canvas.height/r.height-this.canvas.height/2)/(this.zoom||1))+this.canvas.height/2+this.camera.y,
    };
  }
  draw(
    world,
    home = false,
    character = null,
    settings = { shake: 0.5, flash: 0.6 },
    draft = null,
  ) {
    ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    this.time += 1 / 60;
    const t = world?.renderTime ?? world?.time ?? this.time,
      W = this.canvas.width,
      H = this.canvas.height;
    if(world?.horde&&this.hordeOwner!==world.horde){this.hordeEntryCanvas=document.createElement('canvas');this.hordeEntryCanvas.width=W;this.hordeEntryCanvas.height=H;this.hordeEntryCanvas.getContext('2d').drawImage(this.canvas,0,0);this.hordeEntryView={camera:{...this.camera},zoom:this.zoom||1,width:W,height:H};this.hordeOwner=world.horde;}else if(!world?.horde)this.hordeOwner=null;
    rect(0, 0, W, H, "#080d1c");
    if (home) {
      this.camera = { x: 130 + Math.sin(t * 0.04) * 15, y: 170 };
      this.city(t);
      ctx.save();
      ctx.translate(480, 227);
      ctx.scale(1.18, 1.18);
      this.roof(-120, -25, 360, 190, t, true);
      this.crate(-70, 20, 43, 20, 35);
      this.crate(140, 115, 45, 22, 40);
      this.pilot(10, 53, t, 0, character, "runner", false);
      this.blade(18, 43, -0.5, null, "sword");
      ctx.restore();
      this.rain(t);
      rect(0, 0, 320, H, "#060c17a8");
      for (let x = 320; x < 410; x += 10)
        rect(x, 0, 10, H, `rgba(6,12,23,${((410 - x) / 90) * 0.65})`);
      return;
    }
    this.camera.x = clamp(world.player.x - W / 2, 15, 1200 - W + 5);
    this.camera.y = clamp(world.player.y - H / 2, 10, 900 - H + 10);
    if(world.factory?.stage==='sealed')this.camera.y=Math.min(this.camera.y,0);
    const intro=factoryIntroCamera(world,W,H,settings);if(intro){const tx=clamp(intro.x,15,1200-W+5),ty=clamp(intro.y,10,900-H+10);this.camera.x+=(tx-this.camera.x)*intro.weight;this.camera.y+=(ty-this.camera.y)*intro.weight;}
    this.shake = Math.max(this.shake,world.impactShake||0);
    world.impactShake = 0;
    this.shake *= 0.86;
    const sx = Math.round((Math.random() - 0.5) * this.shake * settings.shake),
      sy = Math.round((Math.random() - 0.5) * this.shake * settings.shake);
    if(!world.room&&!world.factory&&!world.horde)this.city(t);
    ctx.save();
    this.zoom=intro?intro.zoom:settings.bossZoom!==false&&world.factory&&world.counterEffects?.some(f=>f.time>.18)?1.12:1;
    ctx.translate(W/2,H/2);ctx.scale(this.zoom,this.zoom);ctx.translate(-W/2,-H/2);
    ctx.translate(
      -Math.round(this.camera.x) + sx,
      -Math.round(this.camera.y) + sy,
    );
    if(world.factory)drawFactoryWarehouse(ctx,world);
    else if(world.horde)drawHordeFloor(ctx,world);
    else if(world.room)drawJourneyBase(ctx,world);
    else this.roof(35,35,1130,830,t,false);
    if(world.horde?.stage==='intro'&&world.horde.timer<1.15&&this.hordeEntryCanvas){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=world.horde.timer<.7?1:1-(world.horde.timer-.7)/.45;ctx.drawImage(this.hordeEntryCanvas,0,0,W,H);ctx.restore();}
    drawFactoryFloor(ctx,world);drawFactoryDebris(ctx,world);drawFieldObjects(ctx,world);drawEncounterFloor(ctx,world);drawCounters(ctx,world);
    for (const bomb of world.bombs || []) drawInkBomb(ctx,bomb,t);
    for (const turret of world.turrets || []) drawInkTurret(ctx,turret,t);
    for (const o of world.orbs) {
      rect(o.x - 3, o.y - 2, 6, 5, "#183e4b");
      rect(o.x - 1, o.y - 4, 3, 5, C.cyan);
      rect(o.x - 2, o.y + 2, 4, 1, "#368d9c");
    }
    for (const trap of world.traps || []) drawInkSpike(ctx,trap,t);
    for (const f of world.effects)
      if (f.type === "ghost") {
        ctx.globalAlpha = (f.t / f.max) * 0.25;
        this.pilot(f.x, f.y, t, 0, character, "runner", true);
        ctx.globalAlpha = 1;
      }
    const objects = [
      ...(world.factory?.barracks||[]).map(p=>({...p,actorOwner:p,renderType:'barracks',sort:p.y+30})),
      ...world.props.map((p) => ({
        ...p,
        renderType: "crate",
        sort: p.y + p.h,
      })),
      ...world.walls.map((p) => ({ ...p, renderType: "wall", sort: p.y + 3 })),
      ...world.enemies.filter(p=>!p.factoryBarracks).map((p) => ({ ...p, actorOwner:p, renderType: "enemy", sort: p.y })),
      { ...world.player, actorOwner:world.player, renderType: "player", sort: world.player.y },
    ].sort((a, b) => a.sort - b.sort);
    for (const o of objects) {
      if (
        o.x < this.camera.x - 100 ||
        o.x > this.camera.x + W + 100 ||
        o.y < this.camera.y - 100 ||
        o.y > this.camera.y + H + 100
      )
        continue;
      if (o.renderType === "crate") {
        if(o.factoryFixture||o.factoryBarracksBlock)continue;
        ctx.globalAlpha =
          world.player.y < o.y + o.h &&
          world.player.y > o.y - o.z &&
          world.player.x > o.x - 10 &&
          world.player.x < o.x + o.w + 10
            ? 0.48
            : 1;
        if(o.sewerRubble)drawHordeProp(ctx,o);
        else if(o.factoryScrapWall)drawFactoryScrapWall(ctx,o);
        else if(world.room)drawStructure(ctx,o,world.room);else this.crate(o.x, o.y, o.w, o.h, o.z);
        ctx.globalAlpha = 1;
      }
      if (o.renderType === "wall") drawInkWall(ctx,o,t);
      if(o.renderType==='barracks'){drawFactoryBarracks(ctx,o.actorOwner||o,t);continue;}
      if (o.renderType === "enemy") {if(o.factoryPart||o.factoryGenerator)continue;if(o.factoryBoss){drawFactoryBoss(ctx,o.actorOwner||o,t,world);continue;}this.enemy(o,t,world.player);}
      if (o.renderType === "player") {
        const hordePose=hordeHeroPresentation(world);if(hordePose.hidden||world.horde?.stage==='intro'&&world.horde.timer<.7)continue;
        ctx.save();
        if(hordePose.offsetY||hordePose.tilt){ctx.translate(o.x,o.y+hordePose.offsetY);ctx.rotate(hordePose.tilt);ctx.translate(-o.x,-o.y);}
        const counter=world.counterEffects?.find(f=>f.type==='foresight'),u=counter?1-counter.time/counter.max:1,hop=u<.3?Math.sin(u/.3*Math.PI/2)*14:u<.65?14*(1-(u-.3)/.35):0,ca=counter?Math.atan2(counter.target.y-counter.origin.y,counter.target.x-counter.origin.x):0;
        ctx.translate(-Math.cos(ca)*hop,-Math.sin(ca)*hop-Math.sin(Math.min(1,u/.65)*Math.PI)*8);
        const pose=heroAnimation(o,world.weapon,t);
        const action =
          o.action ||
          (o.hp <= 0
            ? "death"
            : (o.hurtUntil||0)>t
              ? "hurt"
              : o.attack > 0
                ? "attack"
                : o.moving
                  ? "move"
                  : "idle");
        if (this.lastAction !== action) {
          this.lastAction = action;
          this.actionStart = t;
        }
        this.pilot(
          o.x,
          o.y,
          t,
          o.face,
          character,
          character?.motion || "runner",
          o.moving,
          o.invuln > 0,
          action,
          t - this.actionStart,
          o,pose,
        );
        const a=o.face+weaponAngle(world.weapon.type,o,t);
        if(world.weapon.type==='spin'){
          const spinPose=heldSpinPose(o,world.weapon),cx=spinPose.center.x,cy=spinPose.center.y;
          this.blade(spinPose.hand.x,spinPose.hand.y,o.face,spinPose.grip,'spin');
          const rotor=this.image(world.weapon.rotor),radius=world.weapon.stats.range;
          if(rotor){const bounds=world.weapon.rotorBounds||this.bounds(rotor),pivot=world.weapon.rotorAnchor?{x:world.weapon.rotorAnchor.x*rotor.naturalWidth,y:world.weapon.rotorAnchor.y*rotor.naturalHeight}:{x:bounds.x+bounds.w/2,y:bounds.y+bounds.h/2};ctx.save();ctx.translate(cx,cy);ctx.rotate(weaponLocalRotation({attackAxis:world.weapon.rotorAxis},spinPose.angle)+(o.attack>0?t*24:0));const outer=Math.max(...[[bounds.x,bounds.y],[bounds.x+bounds.w,bounds.y],[bounds.x,bounds.y+bounds.h],[bounds.x+bounds.w,bounds.y+bounds.h]].map(([x,y])=>Math.hypot(x-pivot.x,y-pivot.y))),factor=radius/Math.max(1,outer);ctx.drawImage(rotor,bounds.x,bounds.y,bounds.w,bounds.h,(bounds.x-pivot.x)*factor,(bounds.y-pivot.y)*factor,bounds.w*factor,bounds.h*factor);ctx.restore();}drawActor(ctx,'hero',{x:o.x,y:o.y,height:44,face:o.face,time:t,moving:o.moving,invuln:o.invuln>0,slots:character?.armSlots,owner:o,action:pose.action,elapsed:pose.elapsed,duration:pose.duration});
          drawRotorElement(ctx,world.weapon,{x:cx,y:cy},radius,t,o.attack>0);
        }else if(world.weapon.type==='gun'){
          const gunPose=heldGunPose(o,world.weapon,t),gx=gunPose.x,gy=gunPose.y;
          if(o.reload>0){const progress=1-o.reload/(o.reloadMax||1.5),slide=Math.sin(Math.PI*progress),weapon=world.weapon;
            this.blade(gx,gy,a,{...weapon,image:weapon.bodyImage||WEAPON_ART[weapon.handle]||weapon.image,anchor:weapon.bodyAnchor||weapon.anchor||{x:.5,y:.85}},'gun');
            const offset=(weapon.spriteBounds?0:7)+slide*13;
            this.blade(gx-Math.sin(a)*offset,gy+Math.cos(a)*offset,a+slide*.18,{...weapon,image:weapon.magazineImage||WEAPON_ART[weapon.head],scale:(weapon.scale||1)*(weapon.spriteBounds?1:.48),anchor:weapon.magazineAnchor||weapon.anchor||{x:.5,y:.60}},'gun');
          }else this.blade(gx,gy,a,world.weapon,'gun');
          if(o.reload<=0)drawWeaponElement(ctx,world.weapon,gunPose,t,{active:o.attack>0,tip:gunMuzzle(o,world.weapon,t)});
        }else if (!(world.weapon.type === "throw" && hasOwnedThrow(world,world.weapon.uid))){const melee=heldMeleePose(o,world.weapon,t);this.blade(melee.x,melee.y,melee.angle,melee.art,world.weapon.type);drawWeaponElement(ctx,world.weapon,melee,t,{active:o.attack>0,charging:o.charging});}
        if (o.charging) {
          const q = o.charge / o.chargeMax,
            rr = world.weapon.stats.range * (1 + 0.9 * q);
          for (let i = 0; i < 52; i++) {
            const an = (i / 52) * 6.28;
            rect(
              o.x + Math.cos(an) * rr,
              o.y + Math.sin(an) * rr,
              2,
              1,
              q >= 1 ? "#ffe7ab66" : "#fc518944",
            );
          }
          rect(o.x - 16, o.y - 40, 32, 3, "#29364c");
          rect(o.x - 16, o.y - 40, 32 * q, 3, q >= 1 ? "#fff1b3" : C.pink);
          if (q >= 1 && Math.floor(t * 8) % 2)
            text("MAX", o.x - 8, o.y - 47, "#fff1b3", 7);
        }
        ctx.restore();
      }
    }
    for(const e of world.enemies)drawElementStatuses(ctx,e,t);
    for (const b of world.bullets) {
      drawProjectileElement(ctx,b,t);
      if(b.projectileKind==='rocket'){const im=this.image(WEAPON_ART[b.imageId||'rocket-projectile']);if(im){ctx.save();ctx.translate(Math.round(b.x),Math.round(b.y));ctx.rotate(Math.atan2(b.vy,b.vx)+Math.PI/2);const bounds=this.bounds(im),size=26;ctx.drawImage(im,bounds.x,bounds.y,bounds.w,bounds.h,-size/2,-size/2,size,size);ctx.restore();continue;}}
      if(b.kind==='factory-missile'){
        ctx.save();ctx.translate(Math.round(b.x),Math.round(b.y));ctx.rotate(Math.atan2(b.vy,b.vx)+Math.PI/2);
        rect(-2,-8,4,3,'#ffc06b');rect(-3,-5,6,10,'#111b27');rect(-2,-5,4,7,'#d7d3bb');rect(-1,-4,2,5,'#fff1d0');rect(-4,2,2,5,'#e78b38');rect(2,2,2,5,'#a65e32');rect(-2,5,4,3,'#df6c36');rect(-1,8,2,3+Math.floor(t*24)%3,'#ffdea0');
        ctx.restore();continue;
      }
      if (!b.enemy && b.kind === "gun" && (b.image || world.weapon.bullet)) {
        let im = this.image(b.image || world.weapon.bullet);
        if (im) {
          ctx.save();
          ctx.translate(Math.round(b.x), Math.round(b.y));
          ctx.rotate(Math.atan2(b.vy, b.vx));
          const size = 16 * (b.bulletScale || 1);
          ctx.drawImage(im, -size / 2, -size / 2, size, size);
          ctx.restore();
          continue;
        }
      }
      if (b.kind === "throw") {
        ctx.save();
        ctx.translate(Math.round(b.x), Math.round(b.y - 6));
        ctx.rotate(t * 16);
        let im = this.image(b.image || world.weapon.image);
        if (im) {
          const size = 16 * (b.scale || 1),
            bounds = this.bounds(im);
          ctx.drawImage(
            im,
            bounds.x,
            bounds.y,
            bounds.w,
            bounds.h,
            -size / 2,
            -size / 2,
            size,
            size,
          );
        } else {
          rect(-7, -1, 14, 3, C.cyan);
          rect(-1, -7, 3, 14, C.pink);
        }
        ctx.restore();
      } else {
        const bulletY=b.kind==='gun'&&!b.enemy?b.y:b.y-6;
        rect(b.x - 2, bulletY-2, b.r * 2 + 1, 3, b.enemy ? b.tint||"#ff3e79" : C.cyan);
        rect(b.x - 1, bulletY-1, 2, 1, "#fffbe9");
      }
    }
    for (const f of world.effects) {
      let a = 1 - f.t / f.max;
      ctx.globalAlpha = clamp(f.t / f.max, 0, 1);
      if(f.type!=='rocketExplosion')drawAttackElement(ctx,f,t);
      if(f.type==='element-impact')drawElementImpact(ctx,f,t);
else if (f.type === "slash") {
        if(drawSwordComboTrail(ctx,f)){ctx.globalAlpha=1;continue;}
        for (let i = 0; i < 26; i++) {
          let ang = f.a - 1.2 + (i / 26) * 2.4;
          rect(
            f.x + Math.cos(ang) * f.r,
            f.y - (f.trailOrigin?0:8) + Math.sin(ang) * f.r,
            3,
            3,
            i > 20 ? "#f9fff0" : f.effect==='fire'?'#f39d47':f.effect==='electric'?'#efdb76':f.effect==='hack'?'#87d5a4':'#cfdad7',
          );
        }
        for (let i = 0; i < 16; i++) {
          let ang = f.a - 0.9 + (i / 16) * 1.8;
          rect(
            f.x + Math.cos(ang) * (f.r - 6),
            f.y - (f.trailOrigin?0:8) + Math.sin(ang) * (f.r - 6),
            2,
            2,
            f.effect==='fire'?'#a64b32':f.effect==='electric'?'#9b8743':f.effect==='hack'?'#367f6a':'#647580',
          );
        }
      } else if (f.type === "hammer-impact") {
        drawHammerImpact(ctx,f);
      } else if (f.type === "muzzle") {
        drawMuzzleFlash(ctx,f);
      } else if (f.type === "instant-shot") {
        const length=Math.hypot(f.toX-f.x,f.toY-f.y),steps=Math.max(1,Math.ceil(length/4));
        for(let i=0;i<=steps;i++){const u=i/steps;rect(f.x+(f.toX-f.x)*u,f.y+(f.toY-f.y)*u,2,1,i%3===0?'#fff0c2':'#9fc7ba');}
      } else if (f.type === "shock") {
        for (let i = 0; i < 64; i++) {
          let ang = (i / 64) * 6.28;
          rect(
            f.x + Math.cos(ang) * f.r * a,
            f.y + Math.sin(ang) * f.r * a,
            4,
            2,
            C.pink,
          );
        }
      } else if (f.type === "number") text((f.critical?"暴击 ":"")+f.value, f.x - 4, f.y, f.critical?"#ffd16b":"#f9f5b2", f.critical?11:9);
      ctx.globalAlpha = 1;
    }
    for (const f of world.particles) rect(f.x, f.y, 2, 2, f.color);
    for(const effect of world.effects)if(effect.type==='rocketExplosion'){drawPixelExplosion(ctx,{x:effect.x,y:effect.y,age:effect.max-effect.t,life:effect.max,size:effect.r*2.2});drawAttackElement(ctx,effect,t);}
    if(world.horde)drawHordeOverlay(ctx,world,{entryView:this.hordeEntryView});
    if (draft) {
      const plan = world.wallPlan(draft);
      ctx.globalAlpha = 0.6;
      for (const c of plan.cells) {
        if (world.creationMode === "bomb" || world.creationMode === "turret") {
          rect(
            c.x - 8,
            c.y - 12,
            16,
            14,
            world.creationMode === "bomb" ? "#ffb350" : "#6cfff0",
          );
        } else if (world.creationMode === "spike") {
          rect(c.x - 5, c.y - 4, 10, 8, C.pink);
          poly(
            [
              [c.x - 5, c.y],
              [c.x, c.y - 10],
              [c.x + 5, c.y],
            ],
            "#ffadc9",
          );
        } else {
          rect(c.x - 5, c.y - 17, 10, 14, C.cyan);
          rect(c.x - 4, c.y - 16, 8, 10, "#16435c");
        }
      }
      ctx.globalAlpha = 1;
      const last = plan.cells.at(-1);
      if (last) text(`INK ${plan.cost}`, last.x + 10, last.y - 20, C.cyan, 9);
    }
    ctx.restore();
    if(!world.factory&&!world.horde)this.rain(t);
    // Pixel crosshair, rendered at the same internal resolution as the arena.
    let a = world.input.aim;
    let x = a.x - this.camera.x,
      y = a.y - this.camera.y;
    line(x - 6, y, x - 3, y, C.cyan);
    line(x + 3, y, x + 6, y, C.cyan);
    line(x, y - 6, x, y - 3, C.cyan);
    line(x, y + 3, x, y + 6, C.cyan);
    if (world.player.invuln > 0.5 && settings.flash > 0) {
      rect(0, 0, W, H, `rgba(255,40,110,${0.06 * settings.flash})`);
    }
  }
  city(t) {
    let W = this.canvas.width,
      H = this.canvas.height;
    rect(0, 0, W, H, "#090f22");
    for (let layer = 0; layer < 3; layer++) {
      let count = layer === 0 ? 26 : 16;
      for (let i = 0; i < count; i++) {
        const seed = i + layer * 93,
          w = 30 + hash(seed) * 65,
          h = 60 + hash(seed + 9) * (layer === 0 ? 170 : 280),
          x =
            i * (W / count) +
            hash(seed + 2) * 20 -
            ((t * (layer + 1) * 0.3) % (W / count)),
          y = H - h + (layer === 0 ? -130 : layer === 1 ? -45 : 80);
        rect(
          x + 4,
          y,
          w,
          h,
          layer === 0 ? "#10172f" : layer === 1 ? "#131e35" : "#102136",
        );
        rect(x, y, w - 5, 4, layer === 2 ? "#25405a" : "#202b46");
        for (let row = 0; row < h / 10; row++)
          for (let col = 0; col < w / 8; col++) {
            if (hash(seed * 19 + row * 7 + col) > 0.65)
              rect(
                x + col * 8 + 4,
                y + row * 10 + 8,
                3,
                2,
                hash(seed + row) > 0.5 ? "#275c79" : "#492b58",
              );
          }
        if (layer > 0 && i % 3 === 0) {
          rect(x + w - 10, y + 16, 7, 36, i % 2 ? "#ae2e6d" : "#246a83");
          for (let k = 0; k < 5; k++)
            rect(
              x + w - 8,
              y + 19 + k * 6,
              3,
              3,
              i % 2 ? "#fa5a9a" : "#72e8e7",
            );
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      let x = 500 + i * 43;
      line(x, 0, x + 110, H, "#1b2b4133", 2);
    }
  }
  roof(x, y, w, h, t, home) {
    poly(
      [
        [x, y + h],
        [x + w, y + h],
        [x + w, y + h + 22],
        [x - 9, y + h + 22],
      ],
      "#070b14",
    );
    rect(x - 4, y - 3, w + 8, h + 6, "#30465d");
    rect(x, y, w, h, "#142438");
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    for (let j = 0; j < h / 24; j++)
      for (let i = 0; i < w / 32; i++) {
        let xx = x + i * 32,
          yy = y + j * 24;
        rect(
          xx + 1,
          yy + 1,
          30,
          22,
          hash(i * 31 + j * 5) > 0.65 ? "#192c40" : "#16283b",
        );
        rect(xx + 2, yy + 22, 29, 1, "#0c1b2c");
        if (hash(i * 47 + j * 13) > 0.92) {
          rect(xx + 3, yy + 4, 24, 3, "#21394b");
          rect(xx + 5, yy + 9, 19, 1, "#244253");
        }
      }
    // Drainage grooves, wet reflections and industrial hazard markings.
    for (let i = 0; i < Math.min(55, w / 10); i++) {
      let xx = x + hash(i * 13 + 4) * w,
        yy = y + hash(i * 9 + 3) * h;
      rect(
        xx,
        yy,
        8 + hash(i) * 30,
        1,
        hash(i + 2) > 0.5 ? "#29627a55" : "#853a6b44",
      );
    }
    for (let i = 0; i < w / 24; i++) {
      rect(x + i * 24, y + 9, 13, 2, "#467c8e");
      rect(x + i * 24, y + h - 13, 13, 2, "#37667d");
    }
    rect(x + 14, y + 30, 2, h - 60, "#225271");
    rect(x + w - 17, y + 30, 2, h - 60, "#225271");
    let rx = home ? x + 185 : 570,
      ry = home ? y + 60 : 450;
    ctx.strokeStyle = "#24516a";
    ctx.lineWidth = 2;
    ctx.strokeRect(rx - 48, ry - 35, 96, 70);
    for (let i = 0; i < 5; i++)
      rect(rx - 40 + i * 18, ry - 32, 9, 2, C.cyan + "66");
    text("07", rx - 22, ry + 15, "#2a4a60", 44);
    ctx.restore();
    rect(x - 5, y - 5, w + 10, 5, "#354c64");
    rect(x - 5, y - 7, w + 10, 2, "#55718a");
    rect(x - 5, y + h, w + 10, 5, "#25364c");
    rect(x + 15, y + h, Math.min(160, w - 30), 2, C.pink);
    rect(x + w - 100, y - 7, 80, 2, C.cyan);
    for (let i = 0; i < Math.min(12, w / 20); i++) {
      rect(x + 20 + i * 14, y + h + 8, 8, 3, "#745365");
      rect(x + 20 + i * 14, y + h + 11, 4, 3, "#28364f");
    }
    if (home) {
      rect(x + 270, y - 67, 6, 67, "#30435c");
      rect(x + 227, y - 78, 104, 44, "#171d35");
      rect(x + 225, y - 80, 104, 40, "#592754");
      rect(x + 229, y - 76, 96, 32, "#201f38");
      text("INK / 造", x + 236, y - 54, "#ff72a7", 13);
      rect(x + 225, y - 80, 104, 2, C.pink);
      line(x + 15, y - 4, x + 280, y - 65, "#192e46");
      for (let i = 0; i < 10; i++)
        rect(x + 18 + i * 13, y + 8, 7, 2, "#6f6a50");
    }
  }
  crate(x, y, w, h, z) {
    rect(x + 3, y + 5, w, h, "#08152399");
    rect(x, y - z, w, h + z, "#1d3046");
    rect(x + 3, y - z + 3, w - 6, h - 3, "#3c5065");
    rect(x + 5, y - z + 5, w - 10, h - 7, "#2d4258");
    rect(x, y - z, w, 2, "#7990a0");
    rect(x + w - 4, y - z + 2, 4, h + z - 2, "#14263b");
    rect(x, y + h - 3, w, 3, "#0b1c2c");
    for (let k = 0; k < Math.floor((w - 12) / 6); k++)
      rect(x + 6 + k * 6, y - z + 7, 3, Math.max(2, h - 14), "#142c42");
    rect(x + 6, y + 6, w - 16, 2, "#34546c");
    rect(x + 7, y + 11, 11, 2, C.cyan);
    rect(x + w - 12, y + 11, 4, 2, C.pink);
    for (let i = 0; i < 3; i++) rect(x + 7 + i * 8, y + h - 8, 5, 2, "#bd8e56");
  }
  pilot(
    x,
    y,
    t,
    face,
    art,
    motion = "runner",
    moving = false,
    invuln = false,
    action = "idle",
    actionTime = t,
    owner = null, pose = {},
  ) {
    rect(x - 8, y - 2, 16, 5, "#060c17aa");
    if(art?.actorKind==='hero'&&drawActor(ctx,'hero',{x,y,height:44,face,time:t,moving,invuln,slots:art.armSlots,owner,action:pose.action,elapsed:pose.elapsed,duration:pose.duration}))return;
    if (invuln && Math.floor(t * 20) % 2) return;
    let img = null,
      frame = null;
    let anim = art?.animations?.[action];
    if (anim?.frames?.length) {
      let index = Math.floor(actionTime * (anim.fps || 8));
      index = anim.loop
        ? index % anim.frames.length
        : Math.min(index, anim.frames.length - 1);
      frame = anim.frames[index];
      img = this.image(frame.src);
    }
    if (!img) img = this.image(art?.image);
    let inten = art?.intensity ?? 1,
      phase = moving ? t * 14 : t * 3,
      bob = moving ? Math.abs(Math.sin(phase)) * 2 : Math.sin(t * 2) * 0.7;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y - bob));
    let lean = moving ? Math.sin(phase) * 0.05 : 0;
    if (motion === "jelly")
      ctx.scale(
        1 + Math.sin(phase) * 0.12 * inten,
        1 - Math.sin(phase) * 0.1 * inten,
      );
    if (motion === "paper")
      ctx.scale(0.65 + Math.abs(Math.cos(phase * 0.5)) * 0.35, 1);
    if (motion === "chaos") lean += Math.sin(t * 32) * 0.2 * inten;
    ctx.rotate(lean);
    if (img) {
      let anchor = art?.anchor || { x: 0.5, y: 0.94 },
        size = 30,
        sc = frame?.scale || 1;
      ctx.drawImage(
        img,
        Math.round(-anchor.x * size + (frame?.x || 0)),
        Math.round(-anchor.y * size + (frame?.y || 0)),
        size * sc,
        size * sc,
      );
    } else {
      rect(-6, -24, 12, 9, "#152339");
      rect(-7, -18, 14, 3, C.cyan);
      rect(-4, -15, 9, 12, "#334960");
      rect(-3, -14, 3, 9, C.pink);
      rect(-8, -12, 4, 8, "#60758a");
      rect(5, -12, 4, 8, "#394b65");
      rect(-5, -4, 4, 5, "#102238");
      rect(2, -4, 4, 5, "#102238");
      rect(-6, 0, 5, 2, "#8ba6b1");
      rect(2, 0, 6, 2, "#5a7e8a");
      rect(-9, -15, 6, 3, "#ff568b");
      rect(-14, -12 + Math.sin(t * 6), 7, 2, "#b73e77");
    }
    ctx.restore();
    rect(x - 2, y - 1, 4, 2, "#84fff2");
  }
  blade(x, y, a, art, type) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(weaponLocalRotation(art,a));
    let im = this.image(art?.image);
    if (im) {
      const b = art.spriteBounds || this.bounds(im),geometry=weaponSpriteGeometry({...art,spriteBounds:b,spriteSize:art.spriteSize||im.naturalWidth}),factor=geometry.factor;
      ctx.drawImage(
        im,
        b.x,
        b.y,
        b.w,
        b.h,
        -(geometry.anchor.x - b.x) * factor,
        -(geometry.anchor.y - b.y) * factor,
        b.w * factor,
        b.h * factor,
      );
    } else if (type === "sword") {
      rect(-1, -24, 3, 23, C.cyan);
      rect(-1, -24, 1, 21, "#f6fff0");
      rect(-5, -3, 11, 2, C.pink);
      rect(0, -1, 2, 7, "#adb2bf");
    } else if (type === "hammer") {
      rect(-2, -24, 4, 28, "#a4c9d2");
      rect(-10, -27, 20, 9, "#6aa3bb");
      rect(-11, -27, 3, 9, C.pink);
    } else if (type === "gun") {
      rect(-6, -4, 23, 7, "#68849d");
      rect(15, -3, 5, 5, C.cyan);
      rect(-3, 2, 5, 8, "#3a4a67");
    } else {
      rect(-8, -2, 16, 4, C.cyan);
      rect(-2, -8, 4, 16, C.pink);
    }
    ctx.restore();
  }
  enemy(e, t, target) {
    rect(e.x - e.r, e.y - 2, e.r * 2, 5, "#070c1888");
    if (e.type === "dummy") {
      rect(e.x - 3, e.y - 13, 6, 15, "#52677a");
      rect(e.x - 12, e.y - 26, 24, 18, "#30445c");
      rect(e.x - 10, e.y - 24, 20, 14, "#b38365");
      rect(e.x - 6, e.y - 22, 12, 10, "#e0b08b");
      rect(e.x - 2, e.y - 19, 4, 4, C.pink);
      rect(e.x - 17, e.y - 17, 34, 3, "#51657c");
      text("DPS", e.x - 9, e.y - 33, C.cyan, 7);
      return;
    }
    if(drawActor(ctx,actorKind(e),{x:e.x,y:e.y-(e.jumpHeight||0),height:(ACTOR_HEIGHTS[actorKind(e)]||40)*(e.actorScale||1),face:Number.isFinite(e.face)?e.face:target?Math.atan2(target.y-e.y,target.x-e.x):0,time:t,moving:e.speed>0,owner:e,...enemyAnimation(e,t),ally:e.team==='ally'})){drawEnemyRoleMark(ctx,e);if(e.role==='sniper'){rect(e.x-5,e.y-57,10,2,'#d6a0ff');rect(e.x-1,e.y-61,2,10,'#d6a0ff');}if(e.hp<e.maxHp){const yy=e.y-(e.boss?83:55);rect(e.x-13,yy,26,3,'#16202d');rect(e.x-13,yy,26*e.hp/e.maxHp,2,e.team==='ally'?'#85ffca':C.pink)}return;}
    let color =
      e.hurt > 0 ? "#fbeede" : e.type === "shooter" ? "#c87aad" : "#b54b74";
    let yy = e.y + Math.sin(t * 6 + e.x) * 2;
    if (e.type === "shooter") {
      rect(e.x - 11, yy - 16, 22, 8, "#2d3657");
      rect(e.x - 6, yy - 20, 12, 13, color);
      rect(e.x - 3, yy - 17, 6, 3, "#ffb4de");
      rect(e.x - 14, yy - 15, 6, 2, C.pink);
      rect(e.x + 8, yy - 15, 6, 2, C.pink);
      rect(e.x - 2, yy - 5, 4, 3, "#e158ad");
    } else if (e.type === "brute") {
      rect(e.x - 12, yy - 24, 24, 23, "#30374c");
      rect(e.x - 8, yy - 28, 16, 10, color);
      rect(e.x - 6, yy - 25, 12, 2, "#ffd1d5");
      rect(e.x - 15, yy - 17, 6, 13, color);
      rect(e.x + 9, yy - 17, 6, 13, color);
      rect(e.x - 9, yy - 2, 6, 5, "#4d445c");
      rect(e.x + 3, yy - 2, 6, 5, "#4d445c");
    } else {
      rect(e.x - 6, yy - 20, 12, 9, color);
      rect(e.x - 7, yy - 15, 14, 3, "#ffc4cd");
      rect(e.x - 5, yy - 10, 10, 10, "#58334c");
      rect(e.x - 8, yy - 9, 3, 6, color);
      rect(e.x + 5, yy - 9, 3, 6, color);
      rect(e.x - 5, yy - 1, 3, 4, "#987489");
      rect(e.x + 2, yy - 1, 3, 4, "#987489");
    }
    if (e.hp < e.maxHp)
      rect(e.x - 10, e.y - 33, (20 * e.hp) / e.maxHp, 2, C.pink);
  }
  rain(t) {
    const W = this.canvas.width,
      H = this.canvas.height;
    for (let i = 0; i < 115; i++) {
      const x = (hash(i * 3) * W + t * 32) % W,
        y = (hash(i * 9 + 4) * H + t * 125) % H;
      line(x, y, x - 2, y + 6, i % 5 ? "#6b9bad22" : "#8fced244");
    }
    for (let i = 0; i < 14; i++) {
      let x = hash(i * 19) * W,
        y = hash(i * 13) * H,
        phase = (t * 2 + hash(i)) % 1;
      if (phase < 0.3) {
        rect(x - 3 * phase, y, 6 * phase, 1, "#7eacc344");
      }
    }
  }
}


import {drawFactoryBoss,drawFactoryFloor,factoryIntroCamera} from './factory-boss-art.js';
