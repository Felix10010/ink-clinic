export const STATIONS=[{id:'forge',name:'电焊工作台',x:.33,y:.48},{id:'diagnosis',name:'终端图鉴',x:.64,y:.55},{id:'storage',name:'配件冷藏柜',x:.79,y:.40},{id:'workshop',name:'自定义工坊',x:.28,y:.75},{id:'tutorial',name:'训练终端',x:.73,y:.74},{id:'start',name:'离开诊所 · 箱庭行动',x:.50,y:.86}];
export const FURNITURE=[{x:.20,y:.25,w:.25,h:.17},{x:.59,y:.27,w:.13,h:.23},{x:.82,y:.12,w:.12,h:.24},{x:.08,y:.63,w:.18,h:.15},{x:.81,y:.66,w:.12,h:.16},{x:.68,y:.60,w:.10,h:.075}];
export class HubWalker{
 constructor(){this.x=.50;this.y=.76;this.moving=false;this.facing=1;this.face=Math.PI/2;}
 blocked(x,y){return x<.12||x>.88||y<.39||y>.88||FURNITURE.some(r=>x>r.x-.012&&x<r.x+r.w+.012&&y>r.y-.008&&y<r.y+r.h+.008)}
 update(dt,x,y){const len=Math.hypot(x,y)||1,speed=.26;this.moving=!!(x||y);if(this.moving)this.face=Math.atan2(y,x);if(x)this.facing=x<0?-1:1;const nx=this.x+x/len*speed*dt,ny=this.y+y/len*speed*dt;if(!this.blocked(nx,this.y))this.x=nx;if(!this.blocked(this.x,ny))this.y=ny;}
 nearest(){const station=[...STATIONS].sort((a,b)=>Math.hypot(a.x-this.x,a.y-this.y)-Math.hypot(b.x-this.x,b.y-this.y))[0];return Math.hypot(station.x-this.x,station.y-this.y)<.085?station:null;}
}
