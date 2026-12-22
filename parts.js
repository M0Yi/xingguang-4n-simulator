// Parametric teaching model. These are graphic primitives, not print meshes.
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const pi=Math.PI;
function outline(w,h,r,x=0,y=0){
 const l=x-w/2,b=y-h/2,u=y+h/2,q=x+w/2,s=new T.Shape();
 s.moveTo(l+r,b);s.lineTo(q-r,b);s.quadraticCurveTo(q,b,q,b+r);
 s.lineTo(q,u-r);s.quadraticCurveTo(q,u,q-r,u);s.lineTo(l+r,u);s.quadraticCurveTo(l,u,l,u-r);
 s.lineTo(l,b+r);s.quadraticCurveTo(l,b,l+r,b);return s;
}
export function illustration(id,version){
 const shapes=[];
 const add=g=>shapes.push(g.index?g.toNonIndexed():g);
 function plate(axis,at,w,h,d,r,holes=[],bevel=.25){
  const s=outline(w,h,r);
  for(const [x,y,a,b,c] of holes)s.holes.push(outline(a,b,c,x,y));
  const g=new T.ExtrudeGeometry(s,{depth:d-2*bevel,bevelEnabled:true,bevelSegments:2,
   bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,curveSegments:6}).translate(0,0,bevel-d/2);
  if(axis==='x')g.rotateY(pi/2);
  if(axis==='y')g.rotateX(-pi/2);
  add(g.translate(...at));
 }
 function rod(x,y,z,r,len,axis='z'){
  const g=new T.CylinderGeometry(r,r,len,28);
  if(axis==='z')g.rotateX(pi/2);
  if(axis==='x')g.rotateZ(pi/2);
  add(g.translate(x,y,z));
 }
 const side=[9,10,11,15].includes(id)?-1:1;
 switch(id){
  case 1:case 4:{
   const x=id===1?-53:53;
   plate('x',[x,0,0],112,132,4,7,[[0,-21,91,73,12],[0,42,79,22,10]]);
   for(const y of [10,14,18])plate('x',[x*1.042,y,0],31,1.25,1,.6,[],.12);
   break;
  }
  case 2:
   plate('y',[0,64,0],104,111,5,8,[[0,0,79,79,14]]);
   break;
  case 3:case 10:
   plate('z',[0,7,side*54.6],66,7,2,3);
   break;
  case 5:
   for(const y of [18,38])plate('y',[-6, y,-16.8],17,18,9,5,[[0,0,12.1,12.1,6]]);
   plate('x',[1.2,28,-16.8],16,28,3,2.5);
   break;
  case 6:
   plate('y',[0,-64,0],102,100,4,5,[[0,0,87,86,4]]);
   break;
  case 7:case 9:{
   const fan=id===9,x=fan?-14:0,w=fan?55:80;
   const vents=[];
   for(let j=-5;j<=5;j++){
    const ww=fan?2*Math.sqrt(23.5**2-(j*4.22)**2):w-12-(j%2?8:0);
    vents.push([0,j*4.22,ww,2.7,1.3]);
   }
   plate('z',[x,-34,side*54.4],w,54,2.4,7,vents,.17);
   break;
  }
  case 8:
   for(const y of [15.95,41.95])rod(5.8,y,-16.8,3.3,18);
   plate('x',[3,29,-16.8],17.5,27.5,2.6,3,[[0,0,10,13,3]]);
   break;
  case 11:case 12:
   plate('z',[5,29,side*44],25,10,2.4,2);
   rod(5,side===1?21.45:36.45,side===1?39.65:-40,3.35,11,'x');
   break;
  case 13:
   for(const z of [-38,38])plate('z',[8,29,z],15,34,4,2.7);
   for(const y of [14,44])plate('x',[13,y,0],79,5,4,2);
   plate('x',[14,29,0],78,29,2.6,4,[[0,0,55,15,5]]);
   break;
  case 14:case 15:{
   const holes=[[id===15?-14:0,-34,id===15?52:77,51,6]];
   for(let k=0;k<(version==='6.5'?6:5);k++)holes.push([-32+12*k,41,6,21,2.9]);
   plate('z',[0,-2,side*52.6],102,126,2.3,4,holes);
   for(const x of [-48,48])plate('z',[x,0,side*49],5,128,6,2);
   break;
  }
 }
 return mergeGeometries(shapes);
}
