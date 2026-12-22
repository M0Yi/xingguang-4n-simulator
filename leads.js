import * as T from 'three';
import {leadPort} from './pcb.js';

const V=(...v)=>new T.Vector3(...v);
const N=100,sides=10;
const links={
 40:{from:16,to:20,port:'CN7',ends:['激光头出线口','主板 CN7'],text:'激光头 → CN7 · 播放或拖动查看随动'},
 41:{from:21,to:20,port:'U10',ends:['涡轮风扇出线口','主板 U10'],text:'涡轮风扇 → U10 · 固定走线'}
};
const polymer=color=>new T.MeshStandardMaterial({color,roughness:.46});
function solid(parent,geo,mat,x,y,z){
 const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;
 parent.add(mesh);return mesh;
}
function plug(p,port){
 const {w,d,pitch}=port;
 const holder=new T.Group(),nylon=polymer(0xfff4d8),dark=polymer(0x383736);
 const h=p.id===40?4.8:3.45;
 const box=(x,y,z,a,b,c)=>solid(holder,new T.BoxGeometry(a,b,c),nylon,x,y,z);
 box(0,-.9,0,d-1.9,2.1,w-2.25);
 box(0,h/2,0,d-.43,h,w-.65);
 box((d-.35)/2,h*.34,0,.65,h*.94,w*.49);
 box(d/2,h*.68,0,.94,.52,w*.49);
 for(const s of [-1,1]){
  const z=s*pitch/2;
  solid(holder,new T.CylinderGeometry(.87,.87,.18,20),dark,0,h,z);
  box(0,h*.61,z+s*.81,d-.55,h*.70,.27);
 }
 holder.rotation.x=Math.atan2(port.out.z,port.out.y);
 p.obj.add(holder);
 return {holder,h};
}
// Reuse the indexed surface and transport the cross section along each conductor.
function conductor(p,color,r){
 const g=new T.BufferGeometry(),idx=[];
 for(const name of ['position','normal']){
  const attr=new T.BufferAttribute(new Float32Array((N+1)*sides*3),3);
  g.setAttribute(name,attr.setUsage(T.DynamicDrawUsage));
 }
 for(let i=0;i<N;i++)for(let j=0;j<sides;j++){
  const a=i*sides+j,b=i*sides+(j+1)%sides;
  idx.push(a,b,a+sides,b,b+sides,a+sides);
 }
 g.setIndex(idx);
 const mesh=solid(p.obj,g,polymer(color),0,0,0),pts=Array.from({length:N+1},()=>V());
 const circle=Array.from({length:sides},(_,i)=>[Math.cos(i*2*Math.PI/sides),Math.sin(i*2*Math.PI/sides)]);
 function update(){
  const {position,normal}=g.attributes,t=V(),u=V(1,0,0),v=V(),normalAt=V();
  for(let i=0;i<=N;i++){
   t.subVectors(pts[Math.min(i+1,N)],pts[Math.max(i-1,0)]).normalize();
   v.crossVectors(t,u).normalize();u.crossVectors(v,t);
   for(let j=0;j<sides;j++){
    const [a,b]=circle[j],k=i*sides+j;
    normalAt.copy(u).multiplyScalar(a).addScaledVector(v,b);
    normal.setXYZ(k,normalAt.x,normalAt.y,normalAt.z);
    position.setXYZ(k,pts[i].x+r*normalAt.x,pts[i].y+r*normalAt.y,pts[i].z+r*normalAt.z);
   }
  }
  position.needsUpdate=normal.needsUpdate=true;
  g.computeBoundingBox();g.computeBoundingSphere();
 }
 return {mesh,pts,update};
}
// The free loop stays above the carriage and below the lid. Vary the bow in
// the horizontal plane until the length is restored, even on a diagonal move.
function serviceLoop(start,end,pts){
 const controls=[start,V(start.x,47.7,start.z),V(),V(),V(),V(),V(),V(end.x,49.1,end.z),end];
 const curve=new T.CatmullRomCurve3(controls),prev=V(),next=V();
 function bow(amount){
  for(const [i,f,y] of [[2,.075,53.4],[3,.246,56.1],[4,.505,56.8],[5,.747,55.6],[6,.923,53.9]]){
   const a=controls[i].lerpVectors(start,end,f);
   a.y=y;a.z-=amount*Math.sin(Math.PI*f);
  }
 }
 let lo=0,hi=52;
 for(let k=0;k<14;k++){
  const mid=(lo+hi)/2;bow(mid);
  let length=0;prev.copy(start);
  for(let i=1;i<=48;i++){
   curve.getPoint(i/48,next);length+=prev.distanceTo(next);prev.copy(next);
  }
  if(length<104)lo=mid;else hi=mid;
 }
 bow((lo+hi)/2);
 for(let i=0;i<=N;i++)curve.getPoint(i/N,pts[i]);
}
function fanPath(start,end,pts){
 const curve=new T.CatmullRomCurve3([start,V(3.5,-15.4,-39.3),V(10,-16.5,-36.6),
  V(18,-25.5,-39.9),V(25.5,-30,-42.5),V(33.2,-26.8,-42.2),V(end.x,end.y-4,end.z),end]);
 for(let i=0;i<=N;i++)curve.getPoint(i/N,pts[i]);
}
function splitPair(p,pitch){
 const pts=p.centers,t=V(),wide=V(),normal=V(),laser=p.id===40;
 for(let i=0;i<=N;i++){
  const f=i/N,mid=pts[i];
  t.subVectors(pts[Math.min(i+1,N)],pts[Math.max(i-1,0)]).normalize();
  if(laser){
   // Keep the pair side by side as it turns, with straight entries at both ends.
   const a=Math.atan2(t.z,Math.max(.01,t.x))*T.MathUtils.smoothstep(Math.min(f,1-f),.105,.26);
   wide.set(-Math.sin(a),0,Math.cos(a));
  }else{
   const a=Math.PI/2*T.MathUtils.smoothstep(f,.12,.57);
   wide.set(0,Math.cos(a),Math.sin(a));
  }
  normal.crossVectors(t,wide).normalize();wide.crossVectors(normal,t);
  const r=T.MathUtils.lerp(laser?.84:.75,pitch/2,T.MathUtils.smoothstep(f,.81,.975));
  for(let j=0;j<2;j++)p.pair[j].pts[i].copy(mid).addScaledVector(wide,r*(j?1:-1)*(laser?1:-1));
 }
 for(const wire of p.pair)wire.update();
}
export function installLeads(parts,version){
 if(!parts[20])return;
 for(const id of [40,41]){
  const p=parts[id],laser=id===40,port=leadPort(version,links[id].port);
  p.cable=links[id];p.lead=true;
  const boot=polymer(0x292f35);
  const {holder,h}=plug(p,port);
  p.pair=[0xe82820,0x19212d].map(c=>conductor(p,c,laser?.675:.59));
  p.centers=Array.from({length:N+1},()=>V());
  const relief=new T.Group();p.obj.add(relief);
  if(laser){
   solid(relief,new T.CylinderGeometry(1.91,2.45,2.65,28),boot,0,-1.3,0);
   for(const y of [-1.9,-1.2,-.55])solid(relief,new T.CylinderGeometry(2.28,2.28,.28,28),boot,0,y,0);
  }else solid(relief,new T.BoxGeometry(3.6,4.6,1.10),boot,0,0,-.55);
  const start=V(),end=V();
  p.route=(dy,seat,dx=0)=>{
   if(!laser)dx=dy=0;
   if(p.dx===dx&&p.dy===dy&&p.seat===seat)return;
   p.dx=dx;p.dy=dy;p.seat=seat;
   holder.position.copy(port.mouth).addScaledVector(port.out,(1-seat)*3.3);
   end.copy(holder.position).addScaledVector(port.out,h);
   if(laser)start.set(-6.05+dy,42.72,-16.8+dx);
   else start.set(3.5,-15.4,-41.02);
   relief.position.copy(start);
   if(laser)serviceLoop(start,end,p.centers);
   else fanPath(start,end,p.centers);
   splitPair(p,port.pitch);
   p.anchor.copy(p.centers[laser?43:49]);
  };
  p.route(0,1);
 }
}
