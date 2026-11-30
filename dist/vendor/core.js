import {safeMuzzleOrigin,addMuzzleFlash,heldSpinPose,meleeFacing,meleeImpactGeometry} from '../held-weapon.js';
import {gunSpreadDegrees} from '../gun-ballistics.js';
import {detonateRocket} from '../rocket-projectile.js';
import {hasOwnedThrow,throwMotionStats} from '../throw-sidearm.js';
export const TYPES = { sword: "剑", hammer: "锤", gun: "枪", throw: "投掷" };
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const PALETTE256 = Array.from({ length: 256 }, (_, i) => {
  const r = Math.round((((i >> 5) & 7) * 255) / 7),
    g = Math.round((((i >> 2) & 7) * 255) / 7),
    b = (i & 3) * 85;
  return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
});
export function bulletProperties(pixels, w, h, scale = 1) {
  const shape = analyze(pixels, w, h, "gun"),
    b = shape.bounds;
  const area = b ? (0.65 * shape.count + 0.35 * b.w * b.h) / (w * h) : 0.05;
  const size = clamp(Number(scale) || 1, 0.5, 3);
  const magazine = clamp(Math.floor(24 / (1 + 6 * area * size * size)), 3, 30);
  return {
    magazine,
    reloadTime: +(1.05 + magazine * 0.025).toFixed(2),
    bulletScale: size,
    bulletRadius: b ? Math.max(1.5, Math.max(b.w / w, b.h / h) * 8 * size) : 3,
    bulletArea: area,
  };
}
export function weaponStats(shape, type = "sword", size = 1) {
  const scale = clamp(Number(size) || 1, 0.5, 12);
  // Physical size is deliberate equipment configuration, independent from source resolution.
  const range =
    type === "gun"
      ? shape.range
      : Math.round(shape.range * (0.45 + 0.55 * scale));
  return {
    ...shape,
    scale,
    range,
    damage: Math.round(shape.damage * Math.pow(scale, 0.3)),
    cooldown: +(shape.cooldown * Math.pow(scale, 0.65)).toFixed(3),
    dps: +(
      (shape.damage * Math.pow(scale, 0.3)) /
      (shape.cooldown * Math.pow(scale, 0.65))
    ).toFixed(1),
  };
}
export function analyze(pixels, w, h, type = "sword") {
  let minX = w,
    minY = h,
    maxX = -1,
    maxY = -1,
    count = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (pixels[(y * w + x) * 4 + 3] > 40) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
        count++;
      }
  const bw = Math.max(1, maxX - minX + 1),
    bh = Math.max(1, maxY - minY + 1),
    length = Math.max(bw, bh),
    ratio = length / Math.max(1, Math.min(bw, bh));
  const slender = clamp((ratio - 1) / 7, 0, 1),
    fill = count / (bw * bh),
    mass = clamp(fill * 0.7 + (1 - slender) * 0.3, 0, 1);
  // Bounding-box ratios and fill are resolution-independent; absolute image size grants no budget.
  const bases = {
    sword: [26, 0.46, 49],
    hammer: [49, 0.95, 61],
    gun: [15, 0.22, 250],
    throw: [29, 0.61, 190],
  }[type] || [26, 0.46, 49];
  const damage = Math.round(bases[0] * (0.82 + mass * 0.3 + slender * 0.24)),
    cooldown = +(bases[1] * (0.8 + mass * 0.32 + slender * 0.3)).toFixed(3),
    range = Math.round(bases[2] * (0.9 + slender * 0.24));
  return {
    damage,
    cooldown,
    range,
    count,
    fill,
    slender,
    bounds: count ? { x: minX, y: minY, w: bw, h: bh } : null,
    dps: +(damage / cooldown).toFixed(1),
    empty: count === 0,
  };
}
export function defaultArt(type = "sword", kind = "weapon") {
  const n = 32,
    p = new Uint8ClampedArray(n * n * 4);
  function rect(x, y, w, h, hex) {
    const c = hex.match(/\w\w/g).map((v) => parseInt(v, 16));
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++)
        if (i >= 0 && i < 32 && j >= 0 && j < 32)
          p.set([...c, 255], (j * 32 + i) * 4);
  }
  if (kind === "character") {
    rect(11, 4, 10, 8, "1c273f");
    rect(10, 9, 13, 3, "63fff0");
    rect(12, 12, 9, 12, "273a58");
    rect(10, 15, 3, 8, "465773");
    rect(21, 15, 3, 7, "465773");
    rect(13, 14, 3, 7, "e95488");
    rect(12, 24, 4, 5, "111c31");
    rect(18, 24, 4, 5, "111c31");
    rect(11, 28, 6, 2, "658397");
    rect(18, 28, 6, 2, "658397");
    rect(8, 13, 5, 3, "e95488");
    rect(5, 15, 6, 3, "a72c68");
  } else if (type === "sword") {
    rect(15, 3, 3, 20, "62fff0");
    rect(18, 3, 1, 19, "209eae");
    rect(13, 22, 8, 2, "f169a1");
    rect(16, 24, 2, 6, "d2e0ed");
    rect(15, 29, 4, 2, "ed5b98");
  } else if (type === "hammer") {
    rect(7, 5, 20, 9, "415c77");
    rect(6, 5, 3, 9, "61ffee");
    rect(25, 5, 3, 9, "ff4c86");
    rect(14, 14, 4, 16, "9caec4");
    rect(13, 26, 6, 3, "f4477f");
  } else if (type === "gun") {
    rect(8, 10, 20, 7, "526d8a");
    rect(26, 11, 4, 4, "6bfff1");
    rect(13, 16, 6, 12, "293c58");
    rect(11, 9, 8, 2, "ff477b");
    rect(6, 11, 4, 7, "35435b");
  } else {
    rect(13, 4, 5, 24, "64fff1");
    rect(4, 13, 24, 5, "64fff1");
    rect(11, 11, 9, 9, "cf4b88");
    rect(14, 14, 3, 3, "f8f0e3");
  }
  return { pixels: p, width: 32, height: 32 };
}
export class World {
  constructor(
    mode = "normal",
    weapon = { type: "sword", stats: analyze(defaultArt().pixels, 32, 32) },
    onEvent = () => {},
  ) {
    this.mode = mode;
    this.weapon = weapon;
    this.event = onEvent;
    this.time = 0;
    this.enemies = [];
    this.bullets = [];
    this.walls = [];
    this.traps = [];
    this.bombs = [];
    this.turrets = [];
    this.creationMode = "wall";
    this.particles = [];
    this.effects = [];
    this.orbs = [];
    this.kills = 0;
    this.level = 1;
    this.xp = 0;
    this.nextXp = 6;
    this.pending = 0;
    this.spawnClock = 1.2;
    this.ended = false;
    this.hitstop = 0;
    this.player = {
      x: 600,
      y: 450,
      hp: 100,
      maxHp: 100,
      ink: 100,
      speed: 100,
      damage: 1,
      haste: 1,
      regen: 8,
      wallHp: 90,
      cooldown: 0,
      dash: 0,
      invuln: 0,
      face: 0,
      moving: false,
      attack: 0,
      charging: false,
      charge: 0,
      chargeMax: 2,
      ammo: weapon.stats.magazine || 18,
      reload: 0,
      reloadMax: weapon.stats.reloadTime || 1.5,
    };
    this.dps = { total: 0, last: 0, start: null };
    this.input = { x: 0, y: 0, aim: { x: 650, y: 450 }, attack: false };
    this.props = [
      { x: 370, y: 280, w: 70, h: 32, z: 34 },
      { x: 770, y: 310, w: 75, h: 36, z: 40 },
      { x: 830, y: 610, w: 86, h: 40, z: 30 },
      { x: 320, y: 600, w: 55, h: 40, z: 42 },
      { x: 560, y: 190, w: 80, h: 24, z: 24 },
      { x: 580, y: 710, w: 90, h: 25, z: 24 },
    ];
    if (mode === "lab") {
      this.dummy = { x: 680, y: 450, hp: 999999, type: "dummy", r: 12 };
      this.enemies.push(this.dummy);
    }
  }
  resetDps() {
    this.dps = { total: 0, last: 0, start: null };
  }
  clear() {
    this.impactStop = 0;
    this.impactShake = 0;
    this.enemies = this.dummy ? [this.dummy] : [];
    this.bullets = [];
    this.walls = [];
    this.traps = [];
    this.bombs = [];
    this.turrets = [];
    this.effects = [];
    this.orbs = [];
    this.particles = [];
    this.resetDps();
  }
  spawn(type = "chaser", count = 1) {
    for (let i = 0; i < Math.min(count, 50); i++) {
      if (this.enemies.length >= 160) break;
      const a = Math.random() * Math.PI * 2,
        r = 210 + Math.random() * 75;
      this.enemies.push({
        x: clamp(this.player.x + Math.cos(a) * r, 65, 1135),
        y: clamp(this.player.y + Math.sin(a) * r, 65, 835),
        r: type === "brute" ? 13 : 8,
        type,
        hp: type === "brute" ? 150 : type === "shooter" ? 44 : 34,
        maxHp: type === "brute" ? 150 : type === "shooter" ? 44 : 34,
        speed: type === "brute" ? 28 : type === "shooter" ? 34 : 43,
        cd: 1 + Math.random() * 2,
        hurt: 0,
      });
    }
  }
  circleHitsRect(x, y, r, b) {
    return (
      Math.hypot(x - clamp(x, b.x, b.x + b.w), y - clamp(y, b.y, b.y + b.h)) < r
    );
  }
  obstacle(x, y, r) {
    return (
      this.props.some((b) => this.circleHitsRect(x, y, r, b)) ||
      this.walls.some((b) => b.hp > 0 && Math.hypot(x - b.x, y - b.y) < r + 6)
    );
  }
  move(o, dx, dy, r = 7) {
    const x = clamp(o.x + dx, 50, 1150),
      y = clamp(o.y + dy, 55, 845);
    if (!this.obstacle(x, o.y, r)) o.x = x;
    if (!this.obstacle(o.x, y, r)) o.y = y;
  }
  dash() {
    const p = this.player;
    if (p.dash > 0) return false;
    let { x, y } = this.input;
    const a = Math.atan2(y, x);
    if (!x && !y) {
      x = Math.cos(p.face);
      y = Math.sin(p.face);
    } else {
      x = Math.cos(a);
      y = Math.sin(a);
    }
    for (let i = 0; i < 14; i++) {
      this.effects.push({ type: "ghost", x: p.x, y: p.y, t: 0.28, max: 0.28 });
      this.move(p, x * 6, y * 6);
    }
    p.invuln = 0.3;
    p.dash = 1.8;
    this.event("dash");
    return true;
  }
  wallPlan(points, type = this.creationMode) {
    const unitCost = { wall: 4, spike: 6, bomb: 24, turret: 35 }[type] || 4;
    if (type === "turret" && this.turrets.length >= 6)
      return { cells: [], cost: 0 };
    if (type === "bomb" || type === "turret") points = points.slice(-1);
    let cost = 0,
      last = null;
    const cells = [];
    for (const point of points) {
      const c = {
        x: Math.round(point.x / 10) * 10,
        y: Math.round(point.y / 10) * 10,
      };
      if (last && dist(last, c) < 9) continue;
      last = c;
      if (
        c.x < 55 ||
        c.y < 55 ||
        c.x > 1145 ||
        c.y > 845 ||
        dist(c, this.player) < 23 ||
        dist(c, this.player) > 190 ||
        this.props.some((b) => this.circleHitsRect(c.x, c.y, 9, b)) ||
        (type === "wall" && this.enemies.some((e) => this.targetInRadius?this.targetInRadius(e,c,9):dist(e,c)<e.r+9)) ||
        this.walls.some((w) => dist(w, c) < 9) ||
        this.traps.some((w) => dist(w, c) < 9) ||
        [...this.bombs, ...this.turrets].some((w) => dist(w, c) < 20) ||
        cells.some((w) => dist(w, c) < 9)
      )
        continue;
      if (cost + unitCost > this.player.ink) break;
      cells.push(c);
      cost += unitCost;
    }
    return { cells, cost };
  }
  build(points, type = this.creationMode) {
    const plan = this.wallPlan(points, type);
    for (const c of plan.cells) {
      if (type === "bomb")
        this.bombs.push({ ...c, fuse: 1.4, life: 1.4, cost: 24 });
      else if (type === "turret")
        this.turrets.push({ ...c, life: 25, cd: 0, angle: 0, cost: 35 });
      else if (type === "spike")
        this.traps.push({ ...c, life: 14, damage: 12, cost: 6 });
      else
        this.walls.push({
          ...c,
          hp: this.player.wallHp,
          maxHp: this.player.wallHp,
          life: 22,
          cost: 4,
        });
    }
    this.player.ink -= plan.cost;
    if (plan.cells.length) this.event("build");
    return plan;
  }
  reclaim() {
    const near = [
      ...this.walls,
      ...this.traps,
      ...this.bombs,
      ...this.turrets,
    ].filter((w) => dist(w, this.player) < 65);
    if (!near.length) return 0;
    this.walls = this.walls.filter((w) => !near.includes(w));
    this.traps = this.traps.filter((w) => !near.includes(w));
    this.bombs = this.bombs.filter((w) => !near.includes(w));
    this.turrets = this.turrets.filter((w) => !near.includes(w));
    this.player.ink = clamp(
      this.player.ink + near.reduce((n, w) => n + (w.cost || 4) / 2, 0),
      0,
      100,
    );
    this.event("build");
    return near.length;
  }
  particle(x, y, color, n = 8) {
    for (let i = 0; i < n && this.particles.length < 450; i++) {
      const a = Math.random() * 6.28,
        s = 25 + Math.random() * 85;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 20,
        color,
        t: 0.25 + Math.random() * 0.25,
      });
    }
  }
  hurt(e, damage, angle) {
    e.hp -= damage;
    e.hurt = 0.12;
    this.particle(e.x, e.y - 9, e.type === "dummy" ? "#fff4ab" : "#ffc76b", 7);
    this.effects.push({
      type: "number",
      x: e.x,
      y: e.y - 24,
      value: Math.round(damage),
      t: 0.65,
      max: 0.65,
    });
    if (e.type === "dummy") {
      if (this.dps.start === null) this.dps.start = this.time;
      this.dps.last = damage;
      this.dps.total += damage;
      e.hp = 999999;
    } else {
      const force=this.damageContext?.swordCombo?.knockback??8;this.move(e,Math.cos(angle)*force,Math.sin(angle)*force,e.r);
      if (e.hp <= 0) {
        this.kills++;
        this.orbs.push({ x: e.x, y: e.y, value: e.type === "brute" ? 4 : 1 });
        this.particle(e.x, e.y, "#65ffea", 10);
      }
    }
    this.hitstop = Math.min(0.04, this.hitstop + 0.018);
    this.event("hit", e);
  }
  cancelCharge() {
    this.player.charging = false;
    this.player.charge = 0;
  }
  reload() {
    const p = this.player,
      capacity = this.weapon.stats.magazine || 18;
    if (this.weapon.type !== "gun" || p.reload > 0 || p.ammo >= capacity)
      return false;
    p.reload = p.reloadMax = this.weapon.stats.reloadTime || 1.5;
    this.event("reload");
    return true;
  }
  equipWeapon(weapon) {
    const wasGun = this.weapon.type === "gun";
    this.cancelCharge();
    this.weapon = weapon;
    this.player.reload = 0;
    this.player.reloadMax = weapon.stats.reloadTime || 1.5;
    this.player.ammo = wasGun
      ? Math.min(this.player.ammo, weapon.stats.magazine || 18)
      : weapon.stats.magazine || 18;
  }
  attack(charge = 0) {
    const p = this.player;
    if (p.cooldown > 0) return;
    if (
      this.weapon.type === "throw" &&
      hasOwnedThrow(this,this.weapon.uid)
    )
      return;
    if (this.weapon.type === "gun") {
      if (p.reload > 0) return;
      if (p.ammo <= 0) {
        p.cooldown = 0.2;
        this.event("empty");
        return;
      }
      p.ammo--;
    }
    const { type, stats: s } = this.weapon,
      a = (type==='sword'||type==='hammer'?meleeFacing(p,this.time):p.face) + (type === "gun" ? (Math.random() - .5) * gunSpreadDegrees(s,p.damage,p.haste) * Math.PI / 180 : 0),
      q = type === "hammer" ? clamp(charge, 0, 1) : 0,
      combo = type==='sword'?this.damageContext?.swordCombo:null,
      damage = s.damage * p.damage * (1 + 1.75 * q) * (combo?.damage||1),
      range = s.range * (1 + 0.9 * q) * (combo?.range||1);
    p.cooldown = type==='throw'?s.cooldown:s.cooldown / p.haste;
    p.attack = type === "hammer" ? 0.38 : 0.22;
    this.event(type, type==='gun'?{projectileKind:s.projectileKind||'bullet',body:this.weapon.body||this.weapon.handle}:combo?{comboStep:combo.step,heavy:combo.step===3}:q);
    if (type === "sword" || type === "hammer" || type === "spin") {
      const impact=type==='spin'?null:meleeImpactGeometry(p,this.weapon,this.time,{combo}),
        center = type === "spin" ? heldSpinPose(p,this.weapon).center : type==='hammer'?impact.contact:{x:p.x,y:p.y},
        x = center.x,
        y = center.y;
      if(impact&&this.damageContext)this.damageContext.hitPoint={...impact.contact};
      this.effects.push({
        type: type === "hammer" ? "hammer-impact" : type === "spin" ? "shock" : "slash",
        x: type==='sword'?impact.trailOrigin.x:x,
        y: type==='sword'?impact.trailOrigin.y:y,
        a,
        r: type==='sword'?impact.visualRadius:range,
        damageRange:range,
        trailOrigin:type==='sword',
        strikePoint:impact?.contact,
        grounded:type==='hammer'||combo?.step===3,
        power: q,
        comboStep: combo?.step,
        effect: this.weapon.effect,
        t: type === "hammer" ? .6 + q * .15 : 0.24,
        max: type === "hammer" ? .6 + q * .15 : 0.24,
      });
      let comboHits=0,comboImpact=null;
      for (const e of this.enemies) {
        let da = Math.atan2(e.y - p.y, e.x - p.x) - a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        if (
          e.hp > 0 &&
          (this.targetInRadius?this.targetInRadius(e,{x,y},range):dist(e,{x,y})<range+e.r) &&
          (type === "hammer" || type === "spin" || Math.abs(da) < 1.25)
        )
          {const hp=e.factoryOwner?.hp??e.hp;this.hurt(e,damage,a);if(combo&&((e.factoryOwner?.hp??e.hp)<hp||e.type==='dummy')){comboHits++;comboImpact??={x:e.x,y:e.y};}}
      }
      if(combo&&comboHits){this.impactStop=Math.max(this.impactStop||0,combo.hitStop);this.impactShake=Math.max(this.impactShake||0,combo.shake);p.swordImpactAt=this.time;p.swordImpactStep=combo.step;this.particle(comboImpact.x,comboImpact.y-10,combo.step===3?'#fff0c6':'#b4ffec',combo.step===3?17:7);this.event('sword-impact',{comboStep:combo.step,heavy:combo.step===3});}
      if (type === "hammer") {
        p.hammerPower = q;
        p.hammerImpactAt = this.time;
        this.impactStop = Math.max(this.impactStop || 0, .025 + .04 * q);
        this.impactShake = Math.max(this.impactShake || 0, 8 + 7 * q);
        if (p.swingStarted !== undefined) {
          p.swingStarted = this.time - .14;
          p.swingUntil = p.swingStarted + (p.swingDuration || .42);
        }
        this.particle(
          x,
          y,
          q > 0.8 ? "#f8ddb3" : "#bd9d77",
          12 + Math.round(q * 20),
        );
      }
    } else {
      const scale = s.scale || 1,
        throwMotion=type==='throw'?throwMotionStats(this.weapon,p.haste):null,
        velocity = type === "gun" ? s.projectileSpeed||300 : throwMotion?.velocity||165 / Math.pow(scale, 0.25);
      const origin = type === "gun" ? safeMuzzleOrigin(this, s.bulletRadius || 3) : {x:p.x+Math.cos(a)*13,y:p.y+Math.sin(a)*13};
      if (type === "gun") {
        p.shotAt = this.time;
        if (origin.blocked) {if(s.projectileKind==='rocket')detonateRocket(this,{x:origin.x,y:origin.y,vx:Math.cos(a),vy:Math.sin(a),damage,blastRadius:s.blastRadius,weaponSnapshot:this.weapon,critSnapshot:this.combatStats?{...this.combatStats}:null});else this.particle(origin.x, origin.y, '#d8be96', 5);return;}
        addMuzzleFlash(this, origin.muzzle);
      }
      this.bullets.push({
        x: origin.x,
        y: origin.y,
        vx: Math.cos(a) * velocity,
        vy: Math.sin(a) * velocity,
        t: type === "gun" ? s.range/velocity+.1 : 2,
        damage,
        kind: type,
        ownerUID:this.weapon.uid,
        projectileKind: type==='gun'?(s.projectileKind||'bullet'):undefined,
        projectileSpeed:velocity,
        blastRadius:type==='gun'?s.blastRadius||0:0,
        imageId:s.projectileKind==='rocket'?'rocket-projectile':undefined,
        weaponSnapshot: this.weapon,
        critSnapshot: this.combatStats?{...this.combatStats}:null,
        r: type === "gun" ? s.bulletRadius || 3 : 6 * Math.sqrt(scale),
        bulletScale: s.bulletScale || 1,
        scale,
        enemy: false,
        a,
        image: type === "gun" ? this.weapon.bullet : this.weapon.image,
        phase: type === "throw" ? "out" : undefined,
        traveled: 0,
        outDistance: s.range,
        returnSpeed: throwMotion?.returnSpeed||200 / Math.pow(scale, 0.2),
        hitsOut: new Set(),
        hitsReturn: new Set(),
      });
    }
  }
  update(dt) {
    if (this.ended) return;
    this.time += dt;
    const p = this.player;
    if (p.reload > 0) {
      p.reload = Math.max(0, p.reload - dt);
      if (p.reload === 0) {
        p.ammo = this.weapon.stats.magazine || 18;
        this.event("reloadDone");
      }
    }
    p.cooldown = Math.max(0, p.cooldown - dt);
    p.dash = Math.max(0, p.dash - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.attack = Math.max(0, p.attack - dt);
    p.ink = clamp(p.ink + p.regen * dt, 0, 100);
    p.face = p.swingUntil>this.time&&Number.isFinite(p.swingFace)&&['sword','hammer','throw'].includes(this.weapon.type)?p.swingFace:Math.atan2(this.input.aim.y - p.y, this.input.aim.x - p.x);
    p.moving = !!(this.input.x || this.input.y);
    let speed = p.speed;
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      speed *= 0.4;
    }
    const len = Math.hypot(this.input.x, this.input.y) || 1;
    this.move(
      p,
      (this.input.x / len) * speed * dt,
      (this.input.y / len) * speed * dt,
    );
    if (this.weapon.type === "hammer") {
      if (this.input.attack && p.cooldown <= 0 && !p.charging) {
        p.charging = true;
        p.charge = 0;
        this.event("charge");
      }
      if (p.charging) {
        if (this.input.attack) p.charge = Math.min(p.chargeMax, p.charge + dt);
        else {
          const q = p.charge / p.chargeMax;
          this.cancelCharge();
          this.attack(q);
        }
      }
    } else if (this.input.attack) this.attack();
    if (this.mode !== "lab" && this.mode !== "tutorial") {
      this.spawnClock -= dt;
      if (this.spawnClock <= 0) {
        this.spawnClock = Math.max(0.18, 1.45 - this.time * 0.002);
        this.spawn(
          this.time > 30 && Math.random() < 0.23
            ? "shooter"
            : this.time > 75 && Math.random() < 0.14
              ? "brute"
              : "chaser",
          1 + Math.floor(this.time / 100),
        );
      }
    }
    if (this.mode === "normal" && this.time >= 600) {
      this.ended = true;
      this.event("win");
      return;
    }
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.team==='ally') continue;
      if (e.type === "dummy") {
        e.trapCooldown = Math.max(0, (e.trapCooldown || 0) - dt);
        const trap = this.traps.find((c) => dist(c, e) < e.r + 8);
        if (trap && e.trapCooldown <= 0) {
          e.trapCooldown = 0.7;
          this.hurt(e, trap.damage * p.damage, 0);
        }
        continue;
      }
      e.trapCooldown = Math.max(0, (e.trapCooldown || 0) - dt);
      e.hurt = Math.max(0, e.hurt - dt);
      e.cd -= dt;
      if(e.customAI){const trap=e.factoryPart||e.factoryGenerator||e.factoryBoss&&e.charge?null:this.traps.find(c=>dist(c,e)<e.r+8);if(trap&&e.trapCooldown<=0){e.trapCooldown=.7;this.hurt(e,trap.damage*p.damage,0);}if(e.hp>0&&e.team!=='ally')this.updateEnemyAI?.(e,dt);continue;}
      const d = dist(e, p),
        a = Math.atan2(p.y - e.y, p.x - e.x);
      if (e.type !== "shooter" || d > 135) {
        const ox = e.x,
          oy = e.y;
        this.move(
          e,
          Math.cos(a) * e.speed * dt,
          Math.sin(a) * e.speed * dt,
          e.r,
        );
        if (Math.hypot(e.x - ox, e.y - oy) < e.speed * dt * 0.3) {
          let nearest = this.walls
            .filter((w) => dist(w, e) < 28)
            .sort((a, b) => dist(a, e) - dist(b, e))[0];
          if (nearest) {
            nearest.hp -= dt * (e.type === "brute" ? 70 : 30);
            if (Math.random() < dt * 5)
              this.particle(nearest.x, nearest.y - 8, "#61f5ec", 2);
          } else {
            this.move(
              e,
              Math.cos(a + 1.3) * e.speed * dt,
              Math.sin(a + 1.3) * e.speed * dt,
              e.r,
            );
          }
        }
      }
      for (const other of this.enemies) {
        if (other === e || other.type === "dummy" || other.hp <= 0) continue;
        const dd = dist(e, other);
        if (dd > 0 && dd < e.r + other.r) {
          e.x += ((e.x - other.x) / dd) * dt * 8;
          e.y += ((e.y - other.y) / dd) * dt * 8;
        }
      }
      if (e.type === "shooter" && e.cd <= 0 && d < 310) {
        e.cd = 2.4;
        this.bullets.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(a) * 95,
          vy: Math.sin(a) * 95,
          t: 4,
          enemy: true,
          r: 3,
          damage: 11*(e.damageMultiplier??1),
        });
      }
      const trap = this.traps.find((c) => dist(c, e) < e.r + 8);
      if (trap && e.trapCooldown <= 0) {
        e.trapCooldown = 0.7;
        this.hurt(e, trap.damage * p.damage, a);
        if (e.hp <= 0 || e.team==='ally') continue;
      }
      if (d < e.r + 8 && p.invuln <= 0) {
        p.hp -= (e.type === "brute" ? 21 : 10)*(e.damageMultiplier??1);
        p.invuln = 0.7;
        this.particle(p.x, p.y - 10, "#ff4b77", 12);
        this.event("hurt");
        if (p.hp <= 0) {
          p.hp = 0;
          this.ended = true;
          this.event("lose");
          return;
        }
      }
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    for (const bomb of this.bombs) {
      bomb.fuse -= dt;
      if (bomb.fuse <= 0) {
        this.effects.push({
          type: "shock",
          x: bomb.x,
          y: bomb.y,
          r: 85,
          t: 0.45,
          max: 0.45,
          power: 1,
        });
        this.particle(bomb.x, bomb.y, "#ffb350", 30);
        for (const e of this.enemies)
          if (e.hp > 0 && (this.targetInRadius?this.targetInRadius(e,bomb,85):dist(e,bomb)<85+e.r))
            this.hurt(e, 80 * p.damage, Math.atan2(e.y - bomb.y, e.x - bomb.x));
        this.event("hammer", 1);
      }
    }
    this.bombs = this.bombs.filter((b) => b.fuse > 0);
    for (const turret of this.turrets) {
      turret.life -= dt;
      turret.cd -= dt;
      const target = this.enemies
        .filter((e) => e.hp > 0 && e.team!=='ally' && dist(e, turret) < 230)
        .sort((a, b) => dist(a, turret) - dist(b, turret))[0];
      if (target) {
        turret.angle = Math.atan2(target.y - turret.y, target.x - turret.x);
        if (turret.cd <= 0 && turret.life > 0) {
          turret.cd = 0.65;
          const a = turret.angle;
          this.bullets.push({
            x: turret.x + Math.cos(a) * 14,
            y: turret.y + Math.sin(a) * 14,
            vx: Math.cos(a) * 260,
            vy: Math.sin(a) * 260,
            t: 1,
            enemy: false,
            kind: "turret",
            r: 3,
            damage: 14 * p.damage,
          });
          this.event("gun");
        }
      }
    }
    this.turrets = this.turrets.filter((t) => t.life > 0);
    for (const b of this.bullets) {
      const boomerang = b.kind === "throw" && !b.enemy;
      if (boomerang) {
        b.t = 1;
        if (b.traveled >= b.outDistance) b.phase = "return";
      } else b.t -= dt;
      const rocket=b.projectileKind==='rocket'&&!b.enemy;
      if(rocket&&b.t<=0){detonateRocket(this,b);continue;}
      const speed =
        boomerang && b.phase === "return"
          ? b.returnSpeed
          : Math.hypot(b.vx, b.vy);
      const steps = Math.max(1, Math.ceil((speed * dt) / 4));
      for (let i = 0; i < steps && b.t > 0; i++) {
        if (boomerang && b.phase === "return") {
          if (dist(b, p) < 10 + b.r * 0.4) {
            b.t = 0;
            this.event("catch");
            this.particle(p.x, p.y - 8, "#6cfff0", 5);
            break;
          }
          // Use the player's current position each substep, never the throw origin.
          const angle = Math.atan2(p.y - b.y, p.x - b.x);
          b.vx = Math.cos(angle) * b.returnSpeed;
          b.vy = Math.sin(angle) * b.returnSpeed;
        }
        const previous={x:b.x,y:b.y};
        b.x += (b.vx * dt) / steps;
        b.y += (b.vy * dt) / steps;
        if (boomerang && b.phase === "out") {
          b.traveled += (Math.hypot(b.vx, b.vy) * dt) / steps;
          if (b.traveled >= b.outDistance) b.phase = "return";
        }
        // A returning weapon flies over cover so it can always reach its owner.
        if (!(boomerang && b.phase === "return")) {
          const prop = this.props.some((o) =>
            this.circleHitsRect(b.x, b.y, b.r, o),
          );
          const wall = this.walls.find((w) => w.hp > 0 && dist(w, b) < 8);
          if (prop || wall || rocket&&(b.x<40||b.x>1160||b.y<35||b.y>865)) {
            if (wall && b.enemy) wall.hp -= b.damage;
            if(rocket){b.x=previous.x;b.y=previous.y;detonateRocket(this,b);break;}
            this.particle(b.x, b.y, "#6cfff0", 4);
            if (boomerang) {
              b.phase = "return";
              continue;
            }
            b.t = 0;
            break;
          }
        }
        if (b.enemy) {
          if (dist(b, p) < 10 && p.invuln <= 0) {
            if(this.receivePlayerHit)this.receivePlayerHit(b.damage,{owner:b.owner,kind:'shot'});else {p.hp -= b.damage;p.invuln=.6;}
            b.t = 0;
            this.event("hurt");
          }
        } else {
          const hits = boomerang
            ? b.phase === "return"
              ? b.hitsReturn
              : b.hitsOut
            : null;
          const e = this.enemies.find(
            (e) =>
              e.hp > 0 && e.team!=='ally' && (this.targetInRadius?this.targetInRadius(e,b,b.r):dist(e,b)<e.r+b.r) && (!hits || !hits.has(e.factoryOwner||e)),
          );
          if (e) {
            if(rocket){detonateRocket(this,b,e);break;}
            if(this.dealWeaponHit)this.dealWeaponHit(e,b.damage,Math.atan2(b.vy,b.vx),{weapon:b.weaponSnapshot||this.weapon,crit:b.critSnapshot||this.combatStats,hitPoint:{x:b.x,y:b.y}});else this.hurt(e, b.damage, Math.atan2(b.vy, b.vx));
            if (hits) hits.add(e.factoryOwner||e);
            else b.t = 0;
          }
        }
        if(!b.enemy&&!boomerang&&b.t>0){b.traveled=(b.traveled||0)+(speed*dt)/steps;if(b.traveled>=b.outDistance){if(rocket)detonateRocket(this,b);else b.t=0;break;}}
      }
    }
    this.bullets = this.bullets.filter((b) => b.t > 0);
    if (p.hp <= 0 && !this.ended) {
      p.hp = 0;
      this.ended = true;
      this.event("lose");
    }
    for (const w of this.walls) w.life -= dt;
    this.walls = this.walls.filter((w) => w.hp > 0 && w.life > 0);
    for (const trap of this.traps) trap.life -= dt;
    this.traps = this.traps.filter((trap) => trap.life > 0);
    for (const o of this.orbs) {
      if(this.chipProgression){o.value0=true;continue;}
      let d = dist(o, p);
      if (d < 85) {
        o.x += (p.x - o.x) * dt * 6;
        o.y += (p.y - o.y) * dt * 6;
      }
      if (d < 13) {
        o.value0 = true;
        this.xp += o.value;
        p.ink = clamp(p.ink + 3, 0, 100);
        this.event("pickup");
        if (this.xp >= this.nextXp) {
          this.xp -= this.nextXp;
          this.nextXp += 4;
          this.level++;
          this.pending++;
          this.event("upgrade");
        }
      }
    }
    this.orbs = this.orbs.filter((o) => !o.value0);
    for (const f of this.effects) {
      f.t -= dt;
      if (f.type === "number") f.y -= dt * 16;
    }
    this.effects = this.effects.filter((f) => f.t > 0);
    for (const f of this.particles) {
      f.t -= dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= Math.exp(-dt * 4);
      f.vy += dt * 80;
    }
    this.particles = this.particles.filter((f) => f.t > 0);
  }
}
