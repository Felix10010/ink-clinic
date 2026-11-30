// One shared lower passage for drawing, navigation and room transitions.
export const ROOM_EXIT=Object.freeze({x:600,y:810,halfWidth:85,triggerY:800});
export function roomExitAvailable(world){
 return !!(world&&!world.ended&&!world.horde&&!world.tutorial&&world.room?.kind!=='tutorial'&&world.canExit?.());
}
export function canWalkThroughExit(world){
 const player=world?.player;
 return !!(player&&roomExitAvailable(world)&&Math.abs(player.x-ROOM_EXIT.x)<=ROOM_EXIT.halfWidth&&player.y>=ROOM_EXIT.triggerY&&(world.input?.y||0)>0);
}
