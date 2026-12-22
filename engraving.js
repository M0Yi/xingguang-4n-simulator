import * as T from 'three';
import {trace} from './paths.js';

// The laser is at (-6.05 + dy, 4.3, -16.8 + dx). On the work face,
// positive diagram X is +Z and positive diagram Y is +X in world space.
const width=50,height=40,surface=-62.15,scale=12;
function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function woodgrain(){
 const c=canvas(width*scale,height*scale),g=c.getContext('2d');
 const data=g.createImageData(c.width,c.height);
 let seed=6251;
 function noise(){seed=seed*16807%2147483647;return seed/2147483647-.5}
 for(let j=0;j<c.height;j++){
  const fiber=noise()*6;
  for(let i=0;i<c.width;i++){
   const x=i/scale,y=j/scale;
   const phase=y+Math.sin(.156*x+.26*y)*.56+Math.sin(x*.24-.71*y)*.13;
   const stripe=Math.sin(phase*2.7+.6*Math.sin(phase*1.3));
   const grain=3.6*stripe-10*Math.pow(.5*stripe+.5,8)+2.1*Math.sin(phase*17)+fiber+noise()*11;
   const k=(j*c.width+i)*4;
   data.data[k]=227+grain;data.data[k+1]=184+grain;data.data[k+2]=124+grain;data.data[k+3]=255;
  }
 }
 g.putImageData(data,0,0);return c;
}
function workpiece(group){
 const base=woodgrain(),c=canvas(base.width,base.height),g=c.getContext('2d');
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const plank=new T.Group();plank.rotation.y=-Math.PI/2;plank.position.set(-18.55,surface,.2);group.add(plank);
 const s=new T.Shape(),w=width/2,h=height/2,r=2;
 s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);
 s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);
 s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h);
 const geom=new T.ExtrudeGeometry(s,{depth:3.78,bevelSize:.15,bevelThickness:.14,bevelOffset:-.15,bevelSegments:2,curveSegments:8});
 const {uv,position}=geom.attributes;
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/width+.5,position.getY(i)/height+.5);
 const piece=new T.Mesh(geom,[new T.MeshStandardMaterial({map,roughness:.9}),new T.MeshStandardMaterial({color:0xc88e57,roughness:.88})]);
 piece.rotation.x=-Math.PI/2;piece.position.y=-3.92;piece.receiveShadow=piece.castShadow=true;plank.add(piece);
 let prev;
 return state=>{
  if(prev?.job===state.job&&prev.index===state.index&&(!state.on||prev.time===state.time))return;
  prev=state;
  g.drawImage(base,0,0);g.save();
  g.translate(c.width/2,c.height/2);g.scale(scale,-scale);g.translate(-17,-12.5);
  trace(g,state.job,state);g.lineJoin=g.lineCap='round';
  for(const [size,color] of [[.93,'#80370e28'],[.62,'#74331280'],[.41,'#492612'],[.21,'#301f18']]){
   g.lineWidth=size;g.strokeStyle=color;g.stroke();
  }
  g.restore();map.needsUpdate=true;
 };
}
function glow(){
 const c=canvas(128,128),g=c.getContext('2d'),gradient=g.createRadialGradient(64,64,0,64,64,64);
 for(const [r,color] of [[0,'#fffbed'],[.083,'#fffacb'],[.19,'#ff6027dc'],[.43,'#ff180c63'],[1,'#f5180000']])gradient.addColorStop(r,color);
 g.fillStyle=gradient;g.fillRect(0,0,128,128);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}
export function engraving(scene){
 const group=new T.Group(),laser=new T.Group();
 group.visible=false;scene.add(group);group.add(laser);
 const draw=workpiece(group),len=4.3-surface;
 for(const [r,color,opacity] of [[.16,0xff1815,1],[.34,0xff160e,.38],[.64,0xff0000,.12],[1.1,0xff280b,.046]]){
  const beam=new T.Mesh(new T.CylinderGeometry(r,r*.84,len,12),new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false}));
  beam.position.y=len/2;beam.renderOrder=4;laser.add(beam);
 }
 const map=glow();
 const spot=new T.Mesh(new T.PlaneGeometry(9,9),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
 spot.rotation.x=-Math.PI/2;spot.position.y=.055;spot.renderOrder=5;laser.add(spot);
 for(const [y,size] of [[.23,3.6],[len-.12,2.65]]){
  const flare=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}));
  flare.scale.set(size,size,1);flare.position.y=y;flare.renderOrder=6;laser.add(flare);
 }
 return state=>{
  group.visible=!!state;
  if(!state)return;
  draw(state);laser.visible=state.on;
  laser.position.set(-6.05+state.dy,surface,-16.8+state.dx);
 };
}
