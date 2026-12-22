import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Local x runs along the screw toward the motor can. z points at the mounting face.
// Reuse the illustrative stepper in all three orientations.
export const fixtures={
 18:{origin:[7.2,28.95,7.55],rotation:[0,Math.PI/2,0],face:5.6,groove:18.61535},
 22:{origin:[0,28.95,-48],rotation:[Math.PI,0,0],face:5.4,groove:11.3002},
 23:{origin:[0,28.95,48],rotation:[0,0,0],face:5.4,groove:11.3002}
};
export const pitch=3;
const tau=2*Math.PI;
const steel=0xb4bbc2,bright=0xdee2e5,band=0x808890,dark=0x363a40,brass=0xc9a55d,flex=0xdb7919,trace=0xffbf52;
const surface=(color,roughness=.36,metalness=.66)=>new T.MeshStandardMaterial({color,roughness,metalness});

// Sweep a single continuous helical groove. Both lands and root rotate as one solid.
function screwSurface(){
 const g=new T.BufferGeometry(),vertices=[],idx=[],colors=[];
 const rings=810,divs=48,start=-25.38,end=29.1;
 for(let i=0;i<=rings;i++){
  const q=start+(end-start)*i/rings;
  for(let j=0;j<divs;j++){
   const delta=j/divs,ang=tau*(q/pitch+delta)-Math.PI/2;
   const d=Math.min(delta,1-delta)*pitch;
   const x=T.MathUtils.clamp((d-.78)/.232,0,1),r=.945+.70*x*x*(3-2*x);
   vertices.push(q,Math.cos(ang)*r,Math.sin(ang)*r);
   const lit=.35+.55*x;colors.push(.84*lit,.81*lit,.73*lit);
   if(i===rings)continue;
   const a=i*divs+j,b=i*divs+(j+1)%divs;
   idx.push(a,b,a+divs,b,b+divs,a+divs);
  }
 }
 g.setIndex(idx);
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.computeVertexNormals();
 return g;
}
function sheet(shape,depth=.48){
 // Form the face and soften the stamped edges without changing the extents.
 return new T.ExtrudeGeometry(shape,{depth:depth-.06,bevelEnabled:true,bevelSize:.03,bevelSegments:1,bevelOffset:-.03,bevelThickness:.03,curveSegments:12}).translate(0,0,.03);
}
function aperture(s,x,y,r){
 const hole=new T.Path();hole.absarc(x,y,r,0,tau,false);s.holes.push(hole);
}
function stamp(){
 const s=new T.Shape();
 s.moveTo(-26.24,-3.52);s.lineTo(-23.5,-3.52);s.lineTo(-22.7,-3.05);
 s.lineTo(26.3,-3.05);s.lineTo(27.3,-4.14);s.lineTo(29.74,-4.14);
 s.lineTo(29.74,4.14);s.lineTo(27.3,4.14);s.lineTo(26.02,3.16);
 for(const q of [23.70,-16.45]){
  s.lineTo(q+2.24,3.16);s.lineTo(q+2.24,4.9);
  s.absarc(q,4.9,2.24,0,Math.PI,false);s.lineTo(q-2.24,3.16);
  aperture(s,q,4.9,1.12);
 }
 s.lineTo(-24.4,3.16);s.lineTo(-25,3.52);s.lineTo(-26.24,3.52);s.closePath();
 return s;
}
function bend(x,z,width,side){
 const s=new T.Shape();
 s.absarc(0,0,1.02,0,Math.PI/2,false);
 s.absarc(0,0,.54,Math.PI/2,0,true);s.closePath();
 const geo=sheet(s,width).translate(0,0,-width/2).rotateX(Math.PI/2);
 if(side<0)geo.rotateZ(Math.PI);
 return geo.translate(x,0,z);
}
function endStamp(large,h){
 const s=new T.Shape(),radius=large?4.88:3.52;
 s.moveTo(radius,h-1.02);s.lineTo(radius,0);
 s.absarc(0,0,radius,0,-Math.PI,true);s.lineTo(-radius,h-1.02);s.closePath();
 aperture(s,0,0,large?2.42:1.8);
 if(large)for(const y of [-3.67,3.67])aperture(s,y,.3,.53);
 return sheet(s).rotateX(Math.PI/2).rotateZ(Math.PI/2);
}
function flexStrip(points,width,thickness){
 const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
 const g=new T.BufferGeometry(),v=[],ix=[],count=36;
 for(let i=0;i<=count;i++){
  const t=i/count,center=line.getPoint(t),tan=line.getTangent(t);
  const l=new T.Vector3(0,1,0).cross(tan).normalize();
  const w=new T.Vector3().crossVectors(tan,l).normalize();
  for(const [a,b] of [[1,1],[1,-1],[-1,-1],[-1,1]])v.push(...center.clone().addScaledVector(w,a*width/2).addScaledVector(l,b*thickness/2).toArray());
  if(i===count)continue;
  for(let k=0;k<4;k++){
   const a=4*i+k,b=4*i+(k+1)%4;
   ix.push(a,b,a+4,b,b+4,a+4);
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();
 return g;
}
// Approximate the two low-profile heads on the inner face of each support.
function fixings(h){
 const geos=[];
 function piece(geo,color,x,y,z){
  const g=geo.index?geo.toNonIndexed():geo;
  g.translate(x,y,z);
  g.deleteAttribute('uv');
  const col=new T.Color(color),a=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<a.length;i+=3)col.toArray(a,i);
  g.setAttribute('color',new T.BufferAttribute(a,3));geos.push(g);
 }
 for(const q of [-16.45,23.7]){
  piece(new T.CylinderGeometry(.92,.92,2.95,22).rotateX(Math.PI/2),band,q,4.9,h+.96);
  piece(new T.CylinderGeometry(1.97,1.90,.47,32).rotateX(Math.PI/2),band,q,4.9,h-.71);
  piece(new T.SphereGeometry(1.92,32,14).scale(1,1,.305),steel,q,4.9,h-.89);
  for(const a of [.42,.42+Math.PI/2])piece(new T.BoxGeometry(2.34,.42,.17).rotateZ(a),0x24272b,q,4.9,h-1.435);
 }
 const group=new T.Mesh(mergeGeometries(geos),new T.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.54}));
 group.castShadow=group.receiveShadow=true;
 return group;
}
export function addMotors(parts){
 const helix=screwSurface();
 const thread=new T.MeshStandardMaterial({vertexColors:true,metalness:.58,roughness:.31});
 for(const key of [18,22,23]){
  const p=parts[key],m=fixtures[key],h=m.face;
  const frame=p.motor=new T.Group();
  p.obj.add(frame);frame.position.set(...m.origin);frame.rotation.set(...m.rotation);
  const solid=new Map();let batches=solid;
  function add(geo,c,x=0,y=0,z=0){
   const shape=geo.index?geo.toNonIndexed():geo;
   shape.deleteAttribute('uv');shape.translate(x,y,z);
   if(!batches.has(c))batches.set(c,[]);
   batches.get(c).push(shape);
  }
  const box=(x,y,z,a,b,d,c,ang=0)=>add(new T.BoxGeometry(a,b,d).rotateX(ang),c,x,y,z);
  const disc=(x,r,len,c,y=0,z=0)=>add(new T.CylinderGeometry(r,r,len,48).rotateZ(-Math.PI/2),c,x,y,z);
  const rim=(x,r,t,c)=>add(new T.TorusGeometry(r,t,8,48).rotateY(Math.PI/2),c,x,0,0);
  // Stamped steel back with two offset fixing ears and folded end supports.
  add(sheet(stamp()),steel,0,0,h-.48);
  add(bend(-26.24,h-1.02,7.04,-1),steel);
  add(bend(29.74,h-1.02,8.28,1),steel);
  add(endStamp(false,h),steel,-27.26);
  add(endStamp(true,h),steel,30.28);
  for(const y of [-3.67,3.67])disc(30.27,.51,.52,band,y,.3);
  // Drawn reinforcing bead, bushing, thrust washer and short bare journals.
  box(1,0,h-.56,43,1.04,.17,band);
  box(1,.02,h-.656,42.5,.68,.06,steel);
  disc(-26.52,1.76,1.66,brass);disc(-26.04,2.10,.40,band);
  disc(-25.6,1.76,.48,brass);rim(-25.4,1.45,.09,bright);
  disc(-25.15,.925,1.6,steel);disc(-27.41,1.27,.28,band);disc(-27.61,.82,.22,bright);
  disc(29.31,.94,1.1,steel);disc(29.58,1.91,.98,band);
  disc(30.05,2.29,.60,steel);rim(29.8,1.95,.14,bright);
  // Compact optical drive stepper, seam rings and crimped rear cover.
  disc(31.14,4.96,.76,bright);disc(36.18,4.87,9.42,steel);
  for(const q of [31.72,36.3,40.83]){
   disc(q,4.91,.17,band);rim(q+.14,4.86,.08,bright);
  }
  disc(41.16,4.69,.56,dark);disc(41.62,4.7,.52,bright);
  disc(41.99,2.56,.34,band);disc(42.2,1.43,.35,brass);disc(42.39,.76,.13,steel);
  for(let i=0;i<6;i++){
   const a=(i+.5)*tau/6;
   const radial=(q,r,w,l,d,c)=>box(q,r*Math.cos(a),r*Math.sin(a),w,l,d,c,a);
   radial(41.22,4.61,1.26,.38,1.26,steel);
   radial(39.98,4.862,.86,.064,1.13,band);
   radial(32.42,4.862,.52,.064,.89,band);
   radial(41.9,3.74,.12,.78,.58,band);
  }
  // Keep short free ends for disconnected states and the V6.5 shell.
  const cross=key===18;
  const path=cross?[[42.16,.08,2.1],[42.67,.25,4.6],[42.93,1.04,6.46],[43.08,2.91,8.32],[42.67,3.89,10.75],[40.72,3.89,11.26]]:
   [[42.16,0,-2.1],[42.72,0,-4.25],[42.67,0,-5.86],[41.34,0,-7.3],[38.36,0,-7.8],[35.22,0,-7.8]];
  const sg=cross?1:-1;
  box(42.08,0,sg*3.32,.36,5.36,2.23,flex);
  const loose=new Map();p.loose=[];
  batches=loose;add(flexStrip(path,4.85,.11),flex);
  for(const y of [-1.5,-.5,.5,1.5]){
   batches=solid;box(42.32,y,sg*3.1,.18,.52,1.18,bright);batches=loose;
   const route=path.map(([q,j,k],i)=>[q+(i<4?.061:0),j+y,k+(i>=4?sg*.064:0)]);
   add(flexStrip(route,.26,.027),trace);
   if(!cross)box(36.12,y,-7.878,1.86,.55,.045,brass);
  }
  for(const batch of [solid,loose])for(const [color,geos] of batch){
   const ribbon=color===flex||color===trace;
   const mat=surface(color,ribbon?.49:.35,ribbon?.12:.64);
   if(ribbon)mat.side=T.DoubleSide;
   const piece=new T.Mesh(mergeGeometries(geos),mat);
   piece.castShadow=piece.receiveShadow=true;frame.add(piece);
   if(batch===loose)p.loose.push(piece);
  }
  p.rotor=new T.Mesh(helix,thread);p.rotor.castShadow=p.rotor.receiveShadow=true;
  p.bolts=fixings(h);
  frame.add(p.rotor,p.bolts);
  turnScrew(p,0);
 }
}
export function turnScrew(p,travel){
 // The printed tooth advances in local x by one pitch per negative rotation.
 p.rotor.rotation.x=-tau*(fixtures[p.id].groove+travel)/pitch;
}
export const motorLabels={
 32:[18,'光驱步进电机',[36.6,1.1,-4.65]],33:[18,'58 mm 丝杆',[7,.2,-1.46]],
 34:[18,'金属支架',[-17.98,4.5,5.12]],35:[18,'尾座',[-26.3,0,-1.84]]
};
