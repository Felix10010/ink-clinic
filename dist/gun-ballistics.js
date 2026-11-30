// All spread values are the COMPLETE cone angle in degrees, never a half-angle.
// Damage and reload belong to ammunition; cadence and base stability belong to the body.
export const GUN_SPREAD_REFERENCE=Object.freeze({damage:18,rate:6,penalty:8,limit:30});
export function gunSpreadDegrees(stats,damageMultiplier=1,hasteMultiplier=1){
 const base=Math.max(0,Number(stats.baseSpread??stats.spread)||0),damage=Math.max(0,Number(stats.ammoDamage??stats.damage)||0)*Math.max(0,damageMultiplier),rate=Math.max(0,hasteMultiplier)/Math.max(.01,Number(stats.cooldown)||.2);
 const penalty=GUN_SPREAD_REFERENCE.penalty*Math.max(0,damage/GUN_SPREAD_REFERENCE.damage-1)*Math.sqrt(rate/GUN_SPREAD_REFERENCE.rate);
 return Math.min(Math.max(0,Number(stats.spreadLimit)||GUN_SPREAD_REFERENCE.limit),Math.hypot(base,penalty));
}
