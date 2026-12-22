import * as T from 'three';

// Independent illustrative layout. Coordinates are animation anchors in scene units.
export const mounting=[[32,-12,53],[16,-13,65]];
const ports={
 CN1:[39,36,90],CN3:[95,46,90],CN12:[66,38,90],CN14:[84,20,135],
 CN16:[26,44,-90],CN7:[35,46,180],U10:[94,5,0]
};
const child=id=>id==='CN3'||id==='CN12';
const V=(...v)=>new T.Vector3(...v);
function port(id){
 const [u,v,deg]=ports[id],r=deg*Math.PI/180,[x,y,z]=mounting[+child(id)];
 return {base:V(x+1.6,y+v,z-u),out:V(0,-Math.cos(r),-Math.sin(r))};
}
export function cablePort(version,id){
 const {base,out}=port(id);
 const mouth=base.add(V(1.25,0,0)).addScaledVector(out,4.6);
 return {mouth,out,tip:mouth.clone().addScaledVector(out,-2.55)};
}
export function leadPort(version,id){
 const {base,out}=port(id),small=id==='U10';
 const d=small?4.5:6.7,w=small?7.8:9.65,pitch=small?2:2.54;
 return {mouth:base.add(V(d/2,0,0)).addScaledVector(out,small?3.6:4.4),out,d,w,pitch};
}
function paint(color,metalness=0){
 return new T.MeshStandardMaterial({color,roughness:.53,metalness});
}
function mask(childBoard){
 const c=document.createElement('canvas');c.width=1200;c.height=624;
 const g=c.getContext('2d');g.scale(12,12);
 g.fillStyle='#14605b';g.fillRect(0,0,100,52);
 g.lineWidth=.17;g.strokeStyle='#36867c';
 for(let i=0;i<15;i++){
  const a=i*.8;
  g.beginPath();g.moveTo(1,14+a);g.lineTo(19+a,14+a);
  g.lineTo(35+a,30+a);g.lineTo(80,30+a);g.lineTo(90,20+a);g.lineTo(99,20+a);g.stroke();
 }
 for(const [id,[u,v]] of Object.entries(ports)){
  if(child(id)!==childBoard)continue;
  g.fillStyle='#efbc65';
  for(let i=-1.5;i<=1.5;i++)g.fillRect(u+i*1.5,52-v-.57,.85,1.14);
 }
 g.fillStyle='#f1f5df';g.font='bold 2px sans-serif';
 g.fillText(childBoard?'X   /   LINK':'4N    •    DEMO',childBoard?72:4,childBoard?11:50);
 const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m;
}
export function installBoards(parts,version){
 if(!parts[20])return;
 const dark=paint(0x262b31),white=paint(0xfff5da),gold=paint(0xd7a64e,.45);
 const metal=paint(0xd7dadf,.5),red=paint(0xb22c36),blue=paint(0x145191);
 for(const small of [false,true]){
  const p=parts[small?31:20],model=new T.Group();
  model.position.set(...mounting[+small]);model.rotation.y=Math.PI/2;p.obj.add(model);
  const shape=new T.Shape();
  const poly=small?[[60,31],[100,31],[100,52],[60,52]]:[[0,3],[3,0],[97,0],[100,3],[100,26],[97,29],[49,29],[45,33],[45,49],[42,52],[20,52],[17,49],[17,33],[13,29],[0,29]];
  shape.moveTo(...poly[0]);for(const v of poly.slice(1))shape.lineTo(...v);shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:1.5,bevelSize:.05,bevelThickness:.05,bevelOffset:-.05,bevelSegments:1});
  const {uv,position}=geo.attributes;
  for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/100,position.getY(i)/52);
  const surf=paint(0xffffff);surf.map=mask(small);
  model.add(new T.Mesh(geo,[surf,paint(0xedd199)]));
  const devices=p.devices=new T.Group();model.add(devices);
  function box(x,y,z,w,h,d,mat,angle=0,parent=devices){
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.rotation.z=angle;
   m.position.set(x,y,z);parent.add(m);m.castShadow=m.receiveShadow=true;
  }
  for(const [id,[u,v,deg]] of Object.entries(ports)){
   if(child(id)!==small)continue;
   const g=new T.Group();g.position.set(u,v,1.6);g.rotation.z=deg*Math.PI/180;devices.add(g);
   if(id==='CN7'||id==='U10'){
    const {w,d,pitch}=leadPort(version,id),h=id==='U10'?5.6:7.2;
    for(const s of [-1,1]){
     box(s*(w/2-.4),-.8,d/2,.8,h,d,white,0,g);
     box(0,-.8,d/2+s*(d/2-.35),w,h,.7,white,0,g);
     box(s*pitch/2,.5,d/2,.52,h,.52,gold,0,g);
    }
    box(0,h/2-1,d/2,w,.7,d,white,0,g);
   }else{
    box(0,-.1,1.25,10,6.7,2.5,white,0,g);
    box(0,-3.75,2.1,9.4,1.7,1.36,dark,0,g);
    for(const q of [-1.5,-.5,.5,1.5])box(q,3.6,.4,.48,2,.8,gold,0,g);
   }
  }
  if(small)continue;
  for(const [x,w,mat] of [[24,35,blue],[55,17,red],[76,17,red]]){
   box(x,13,5,w,17,1.6,mat);
   box(x,13,6.9,8,7,2.1,dark);
   for(let i=0;i<Math.floor((w-1)/2.5);i++)for(const y of [6.4,19.6]){
    const px=x-w/2+2+i*2.5;
    box(px,y,4.35,.63,.65,4.8,gold);
   }
   for(let j=0;j<4;j++)box(x-3+2*j,8.85,6.45,.85,1.2,1,metal);
  }
  box(6,13,7,8,9,5,metal);box(3,13,7,2.2,6,3,dark);
  if(version==='6.46'){
   box(46,24,3,15,7,1.6,blue);box(46,24,4.35,7,5,1.25,metal);
  }
 }
}
// The accessible connection key uses the same six endpoints as the 3D scene.
export function projectPicture(){
 const c=document.createElement('canvas');c.width=1280;c.height=674;
 const g=c.getContext('2d');g.fillStyle='#f5f7f8';g.fillRect(0,0,c.width,c.height);
 const rows=[['X 轴电机','CN3 · 转接板'],['X 轴转接板 CN12','CN1 · 主板'],['通风侧 Y1','CN16 · 主板'],['风扇侧 Y2','CN14 · 主板'],['激光头','CN7 · 主板'],['涡轮风扇','U10 · 主板']];
 rows.forEach(([a,b],i)=>{
  const y=90+99*i;g.fillStyle='#23313a';g.font='600 31px sans-serif';g.textAlign='left';g.fillText(a,78,y+10);
  g.textAlign='right';g.fillText(b,1202,y+10);
  g.strokeStyle=i>3?'#de534a':i===1?'#5d8796':'#e59520';g.lineWidth=7;
  g.beginPath();g.moveTo(437,y);g.lineTo(835,y);g.stroke();
  for(const x of [437,835]){g.fillStyle='#23665e';g.fillRect(x-8,y-19,16,38)}
 });
 return c.toDataURL();
}
