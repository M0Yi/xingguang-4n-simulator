import * as T from 'three';
import {cablePort} from './pcb.js';
import {fixtures} from './motor.js';

const V=(...xyz)=>new T.Vector3(...xyz);
export const cableLinks={
 36:{from:18,to:31,port:'CN3',ends:['X 轴电机','转接板 CN3'],text:'X 电机 → 转接板 CN3'},
 37:{from:31,to:20,port:'CN1',ends:['转接板 CN12','主板 CN1'],text:'CN12 → CN1 · 反向 4P · 100 mm'},
 38:{from:23,to:20,port:'CN16',ends:['通风侧电机','主板 Y1 · CN16'],text:'通风侧电机 → Y1 · CN16'},
 39:{from:22,to:20,port:'CN14',ends:['风扇侧电机','主板 Y2 · CN14'],text:'风扇侧电机 → Y2 · CN14'}
};
const loopLength=100;
const steps=144;

// One texture contains both faces. The white jumper has stiffeners on opposite
// faces and 1 mm between conductor centers. The other three flex tails are amber.
function film(jumper){
 const W=200,H=512,bytes=new Uint8Array(W*H*4);
 for(let i=0;i<W;i++){
  const back=i>=W/2,x=((i%(W/2))+.5)/(W/2)*5;
  const lane=Math.abs(x-Math.round(x));
  for(let j=0;j<H;j++){
   const f=j/(H-1),end=Math.min(f,1-f);
   let rgb;
   if(jumper){
    const blue=(f<.5)===back;
    rgb=lane<.23?0xb4c9d4:0xf1f6fa;
    if(end<.062&&blue)rgb=0x1761bc;
    if(end<.031&&!blue)rgb=lane<.31?0xe2b65a:0xd4e4ed;
   }else{
    rgb=lane<.225?(back?0xffb33b:0xffca55):0xc9600b;
    if(f>.89)rgb=lane<.30?0xf8d082:0xbc6117;
   }
   if(x<.5||x>4.5)rgb=jumper?(end<.062&&((f<.5)===back)?0x1857ad:0xe7f4fc):0xb8550a;
   if(x<.075||x>4.925)rgb=jumper?0x6e94ad:0xa6450a;
   const o=(j*W+i)*4;
   bytes[o]=rgb>>16;bytes[o+1]=(rgb>>8)&255;bytes[o+2]=rgb&255;bytes[o+3]=255;
  }
 }
 const tex=new T.DataTexture(bytes,W,H);
 tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;
 tex.minFilter=T.LinearMipMapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;
 tex.needsUpdate=true;return tex;
}
function strip(tex){
 const geom=new T.BufferGeometry(),size=(steps+1)*8;
 const pos=new T.BufferAttribute(new Float32Array(3*size),3).setUsage(T.DynamicDrawUsage);
 const uv=[],idx=[];
 for(let i=0;i<=steps;i++){
  for(const u of [.004,.496,.996,.504,.004,.004,.496,.496])uv.push(u,i/steps);
  if(i===steps)continue;
  for(let side=0;side<4;side++){
   const a=i*8+side*2;idx.push(a,a+8,a+1,a+1,a+8,a+9);
  }
 }
 geom.setAttribute('position',pos);geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(idx);
 const mat=new T.MeshStandardMaterial({map:tex,roughness:.43,metalness:.11,side:T.DoubleSide,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.11});
 const mesh=new T.Mesh(geom,mat);mesh.castShadow=mesh.receiveShadow=true;
 return mesh;
}
// The two connector mouths point in the same direction. Roll a semicircle
// between their parallel runs. Solve for the bend station at each carriage position.
export function jumperPath(version,dy){
 const a=cablePort(version,'CN12').tip,b=cablePort(version,'CN1').tip;
 a.x+=dy;
 const r=(b.x-a.x)/2,arc=Math.PI*r;
 const projected=Math.sqrt(loopLength**2-(b.y-a.y)**2);
 const zTurn=(a.z+b.z+arc-projected)/2;
 const first=a.z-zTurn;
 return (f,p)=>{
  const s=f*projected,y=a.y+(b.y-a.y)*f;
  if(s<first)return p.set(a.x,y,a.z-s);
  if(s>=first+arc)return p.set(b.x,y,b.z-(projected-s));
  const u=(s-first)/r;
  return p.set(a.x+r*(1-Math.cos(u)),y,zTurn-r*Math.sin(u));
 };
}
function tailPath(version,id,seat){
 const {from,port}=cableLinks[id],spec=fixtures[from];
 const {out,mouth,tip}=cablePort(version,port);
 const motorPoint=(...v)=>V(...v).applyEuler(new T.Euler(...spec.rotation)).add(V(...spec.origin));
 const free=1-seat;
 const reach=id===36?1.95:3.7;
 const end=tip.addScaledVector(out,free*reach);
 const beyond=d=>mouth.clone().addScaledVector(out,d+free*reach);
 let pts;
 if(id===36){
  pts=[motorPoint(42.3,.05,2.55),motorPoint(42.56,.12,4.35),
   motorPoint(42.91,1.32,6.75),V(16.7,32.73,-35.48-free*1.48),
   beyond(.89),beyond(.18),end];
 }else if(id===38){
  pts=[motorPoint(42.3,0,-2.55),motorPoint(42.65,0,-4.25),V(42.56,29.28,40.05),
   V(41.25,30.15,38.62+free*1.3),V(36.05,31.67,36.86+free*2.2),beyond(2.76),beyond(.65),end];
 }else{
  pts=[motorPoint(42.3,0,-2.55),motorPoint(42.68,0,-4.3),V(42.66,28.62,-40.7),
   V(42.16,26.34,-38.29),V(40.27,21.32,-38.45-free*1.8),
   V(36.30,17.18+free,-38.65-free*2.1),beyond(4.55),beyond(.98),end];
 }
 const curve=new T.CatmullRomCurve3(pts);
 return (f,p)=>curve.getPointAt(f,p);
}
const corners=[[-1,1],[1,1],[1,-1],[-1,-1],[-1,-1],[-1,1],[1,1],[1,-1]];
function refresh(p,version,travel,seat){
 const jumper=p.id===37;
 const get=jumper?jumperPath(version,travel):tailPath(version,p.id,seat);
 const {geometry:g}=p.ribbon,attr=g.attributes.position,pts=p.centers;
 const tangent=V(),wide=V(),up=V();
 for(let i=0;i<=steps;i++)get(i/steps,pts[i]);
 for(let i=0;i<=steps;i++){
  tangent.subVectors(pts[Math.min(i+1,steps)],pts[Math.max(i-1,0)]).normalize();
  const angle=p.id===39?Math.PI/4*T.MathUtils.smoothstep(i/steps,.14,.76):0;
  wide.set(0,Math.cos(angle),Math.sin(angle));
  up.crossVectors(tangent,wide).normalize();wide.crossVectors(up,tangent);
  const mid=pts[i],thick=jumper?(i<9||i>steps-9?.138:.082):.079;
  for(let j=0;j<8;j++){
   const [w,d]=corners[j],u=w*2.5,v=d*thick;
   attr.setXYZ(i*8+j,mid.x+wide.x*u+up.x*v,mid.y+wide.y*u+up.y*v,mid.z+wide.z*u+up.z*v);
  }
 }
 attr.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 p.anchor.copy(pts[Math.round(steps*({36:.62,37:.126,38:.55,39:.58})[p.id])]);
}
export function installCables(parts,version){
 if(!parts[20])return;
 const amber=film(false),white=film(true);
 for(const id of [36,37,38,39]){
  const p=parts[id];p.cable=cableLinks[id];p.centers=Array.from({length:steps+1},()=>V());
  p.ribbon=strip(id===37?white:amber);p.obj.add(p.ribbon);
  p.route=(dy,seat)=>{
   if(id===36)p.obj.position.x=dy;
   const state=id===37?dy:seat;
   if(p.lastPath!==state){refresh(p,version,dy,seat);p.lastPath=state}
   const n=id===37?Math.round(steps*seat):steps;
   p.ribbon.geometry.setDrawRange(0,n*24);
  };
  p.route(0,1);
 }
}
