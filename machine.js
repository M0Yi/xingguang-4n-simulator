import * as T from "three";
import {toCreasedNormals} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {addMotors} from './motor.js';
import {installBoards} from './pcb.js';
import {installLeads} from './leads.js';
import {installCables} from './cables.js';
import {illustration} from './parts.js';
const vec=(...a)=>new T.Vector3(...a);
export const stages=[
 ["组合激光头滑块","夹具、滑块","将激光头放入夹具，让夹具与滑块一同沿光轴移动。",[-.95,.35,-.86],[-2,28,-17],67],
 ["安装 X 轴电机与横梁","光驱电机、横梁、短光轴","将电机固定在横梁内，圆筒端朝风扇侧。滑块沿丝杆方向运动，上下各穿一根 82 mm 光轴。",[-1,.39,-.36],[2,28,0],115],
 ["安装转接板与导向件","X 轴转接板、长光轴","转接板装在横梁背面，X 电机短排线接 CN3。两端连接片一高一低，穿入长光轴。",[1.28,.56,-.68],[0,28,0],176],
 ["定位主板与底框","异形主板、底框","主板元件朝后窗。白色反向排线连接 CN12 与 CN1。激光头引线从横梁上方绕到 CN7，留出活动余量。",[1.65,.57,.61],[10,-3,0],203],
 ["合拢两侧框架","两台 Y 轴电机、侧框","两台电机的圆筒端朝后窗。通风侧排线接 Y1（CN16），风扇侧接 Y2（CN14）。风扇引线接主板下沿的 U10。",[1.42,.61,1.07],[0,-4,0],227],
 ["嵌入格栅和饰条","两块格栅、两根饰条","两侧的格栅大小不同。窄格栅对应风扇侧，宽格栅嵌入对侧，饰条位于格栅上方。",[-.42,.28,-1],[0,-7,0],204],
 ["固定前后窗框","窗框、观察窗片","长圆孔朝上，大窗口朝下。对齐两侧螺孔，前后窗框与侧框围成外壳。",[-1,.36,-.49],[0,-4,0],226],
 ["盖上顶部窗盖","顶盖、顶部窗片","把顶部窗片放在盖框内侧，再沿侧框上缘放下顶盖。转动整机，查看四周的接缝。",[-1,.64,-.75],[0,3,0],229]
];
export const definitions={
 // name, stage, separation vector, stagger
 1:["前窗框",7,[-69,0,0],.02],2:["顶部窗盖",8,[0,82,0],.07],
 3:["通风侧饰条",6,[0,0,105],.19],4:["后窗框",7,[69,0,0],.16],
 5:["激光头夹具",1,[-26,0,0],0],6:["底框",4,[0,-59,0],0],
 7:["宽格栅",6,[0,0,108],.09],8:["X 轴滑块",1,[-6,0,0],.16],
 9:["风扇格栅",6,[0,0,-111],0],10:["风扇侧饰条",6,[0,0,-103],.12],
 11:["左弹性连接片",3,[0,0,-24],0],12:["右弹性连接片",3,[0,0,24],.12],
 13:["X 轴横梁",2,[23,0,0],0],14:["通风侧框",5,[0,0,69],.11],15:["风扇侧框",5,[0,0,-69],0],
 16:["激光头",1,[-26,-23,0],.23],17:["X 轴光轴",2,[0,0,0],.27],
 18:["X 轴光驱电机",2,[10,0,0],0],19:["Y 轴光轴",3,[0,0,0],.25],
 20:["控制主板",4,[58,-8,0],.15],21:["涡轮风扇",5,[0,0,-47],.03],
 22:["Y 轴电机 · 风扇侧",5,[0,0,-47],0],23:["Y 轴电机 · 通风侧",5,[0,0,47],.11],
 24:["前窗片",7,[-49,0,0],0],25:["后窗片",7,[49,0,0],.13],
 26:["顶部窗片",8,[0,56,0],0],27:["前框螺钉",7,[-91,0,0],.31],
 28:["后框螺钉",7,[91,0,0],.34],29:["左侧螺钉",7,[0,0,-87],.36],
 30:["右侧螺钉",7,[0,0,87],.37],
 31:["X 轴转接板",3,[44,12,-2],.15],
 36:["X 电机排线",3,[0,0,0],0],
 37:["X 转接排线",4,[0,0,0],0],
 38:["Y1 排线",5,[0,0,0],0],
 39:["Y2 排线",5,[0,0,0],0],
 40:["激光头引线",4,[0,0,0],0],
 41:["风扇引线",5,[0,0,0],0]
};
function plastic(color,roughness=.62,metalness=0){
 return new T.MeshStandardMaterial({color,roughness,metalness});
}
function mesh(parent,shape,mat,at=[0,0,0],axis='y'){
 const m=new T.Mesh(shape,mat);
 if(axis==='z')m.rotation.x=Math.PI/2;
 if(axis==='x')m.rotation.z=-Math.PI/2;
 m.position.set(...at);m.castShadow=!mat.transparent;m.receiveShadow=!mat.transparent;
 parent.add(m);return m;
}
const chrome=plastic(0xd2d6db,.26,.78), aluminum=plastic(0xb7c4cb,.4,.57),brass=plastic(0xc8944a,.28,.62),rubber=plastic(0x20252a,.6,.03),ink=plastic(0x11151a),slate=plastic(0x41484f,.35,.3);
function cylinder(g,r,len,at,mat,axis='y',n=32){return mesh(g,new T.CylinderGeometry(r,r,len,n),mat,at,axis)}
function box(g,size,at,mat){return mesh(g,new T.BoxGeometry(...size),mat,at)}
function fan(part){
 const g=part.obj;
 const p=new T.Group();p.position.set(-14.21,-34.26,-46.9);g.add(p);
 // 5010 blower. The cable exits the solid back, opposite the intake.
 function housing(z,thickness,bore){
  const s=new T.Shape();s.moveTo(-25,0);
  if(bore){
   // The three corner bosses of the printed side frame extend to Z = -44.3.
   s.lineTo(-25,-19.2);s.lineTo(-22,-19.2);s.quadraticCurveTo(-19.2,-19.2,-19.2,-22);
   s.lineTo(-19.2,-25);s.lineTo(19.2,-25);s.lineTo(19.2,-22);
   s.quadraticCurveTo(19.2,-19.2,22,-19.2);s.lineTo(25,-19.2);
   s.lineTo(25,19.2);s.lineTo(22,19.2);s.quadraticCurveTo(19.2,19.2,19.2,22);
   s.lineTo(19.2,25);
  }else{
   s.lineTo(-25,-21.8);s.quadraticCurveTo(-25,-25,-21.8,-25);
   s.lineTo(21.8,-25);s.quadraticCurveTo(25,-25,25,-21.8);
   s.lineTo(25,21.8);s.quadraticCurveTo(25,25,21.8,25);
  }
  s.lineTo(0,25);
  s.bezierCurveTo(-13.807,25,-25,13.807,-25,0);
  if(bore){
   const hole=new T.Path();hole.absarc(0,0,bore,0,Math.PI*2,true);s.holes.push(hole);
  }
  const geo=new T.ExtrudeGeometry(s,{depth:thickness-.12,curveSegments:20,bevelSegments:1,bevelThickness:.06,bevelSize:.06,bevelOffset:-.06});
  mesh(p,geo,rubber,[0,0,z+.06]);
 }
 housing(-4.8,1.05,18.7);housing(-3.75,6.39,22.2);housing(2.64,2.16,0);
 const rotor=part.impeller=new T.Group();p.add(rotor);
 cylinder(rotor,8.8,6.39,[0,0,-.555],ink,'z');
 cylinder(rotor,6.85,.24,[0,0,-3.84],slate,'z');
 cylinder(rotor,2.25,.38,[0,0,-4],rubber,'z');
 // Contrasting index marks make the rotation of the repeated blades legible.
 const index=plastic(0xffa040);
 box(rotor,[3.4,1.35,.16],[4.4,0,-4.02],index);
 for(let i=0;i<22;i++){
  const a=i*Math.PI/11;
  const blade=box(rotor,[12,1.4,6.3],[15*Math.cos(a),15*Math.sin(a),-.555],slate);
  blade.rotation.z=a-.39;
  const edge=box(rotor,[8.75,1.1,.13],[15*Math.cos(a)-1.6*Math.cos(a-.39),15*Math.sin(a)-1.6*Math.sin(a-.39),-3.75],i===0?index:aluminum);
  edge.rotation.z=blade.rotation.z;
 }
 for(const [x,y] of [[22,22],[22,-22],[-22,-22]]){
  cylinder(p,1.95,.56,[x,y,5.08],chrome,'z');
  for(const a of [0,Math.PI/2])box(p,[2.5,.46,.12],[x,y,5.38],ink).rotation.z=a+.15;
 }
 box(p,[.16,14,7],[25,10,0],ink);
 for(const y of [6.5,10,13.5])box(p,[.4,.55,7],[25,y,0],slate);
 cylinder(p,14.4,.26,[0,0,4.93],slate,'z',52);
 cylinder(p,13.25,.22,[0,0,5.1],aluminum,'z',52);
 const label=new T.Shape();label.moveTo(-7,2);label.lineTo(-3,7);label.lineTo(1,2);label.closePath();
 mesh(p,new T.ShapeGeometry(label),slate,[0,0,5.24]);
 for(const [y,w] of [[-1,15],[-3,12],[-5,10]])box(p,[w,.75,.08],[0,y,5.24],slate);
}
function screw(g,pos,axis,sign){
 const p=new T.Group();p.position.set(...pos);g.add(p);
 p.rotation.y=(axis==='x'?Math.PI/2:0)+(sign<0?Math.PI:0);
 cylinder(p,1.16,7.7,[0,0,-3.65],chrome,'z');
 cylinder(p,2.52,.72,[0,0,.4],chrome,'z');
 const dome=mesh(p,new T.SphereGeometry(2.53,20,10),chrome,[0,0,.67]);dome.scale.z=.35;
 for(const r of [.3,.3+Math.PI/2])box(p,[2.8,.48,.16],[0,0,1.47],slate).rotation.z=r;
}
function glazing(g,axis,coord,cx,cy,w,h,corner){
 const glass=new T.MeshPhysicalMaterial({color:0x00644e,metalness:.22,roughness:.13,transparent:true,opacity:.92,depthWrite:false,side:T.DoubleSide,clearcoat:1,clearcoatRoughness:.16,envMapIntensity:1.05});
 glass.forceSinglePass=true;
 glass.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 vPane;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPane=position.xy;');
  s.fragmentShader='varying vec2 vPane;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float band = vPane.x*.011-vPane.y*.009+normal.x*.56;
   float sheen=1.-smoothstep(.025,.19,abs(band+.14));
   float gloss=1.-smoothstep(.001,.018,abs(band+.38));
   float bevel=1.-smoothstep(.0,.13,abs(abs(vPane.x)*.023-1.));
   outgoingLight=outgoingLight*vec3(.24,.66,.6)+vec3(.0,.027,.018)+vec3(.64,1.,.93)*(.039*sheen+.017*gloss+.022*bevel+.012*smoothstep(-35.,40.,vPane.y));
   #include <opaque_fragment>`);
 };
 const s=new T.Shape(),a=w/2,b=h/2,d=corner;
 s.moveTo(-a+d,-b);for(const pt of [[a-d,-b],[a,-b+d],[a,b-d],[a-d,b],[-a+d,b],[-a,b-d],[-a,-b+d]])s.lineTo(...pt);s.closePath();
 const face=mesh(g,new T.ShapeGeometry(s),glass,axis==='x'?[coord,cy,cx]:[cx,coord,cy]);
 if(axis==='x')face.rotation.y=Math.PI/2;else face.rotation.x=-Math.PI/2;
 face.renderOrder=2;
}
function auxiliary(parts,version){
 const g=i=>parts[i].obj;
 cylinder(g(16),5.75,29,[-6.05,24.5,-16.8],brass);
 for(const [r,h,y,c] of [[5.85,3,11,slate],[4.6,4.3,7.75,brass],[4.8,1.5,5.6,slate],[3.25,1.2,4.9,ink],[4.8,2,39.1,slate]])cylinder(g(16),r,h,[-6.05,y,-16.8],c);
 for(const y of [15.95,41.95])cylinder(g(17),1.5,82,[5.8,y,0],chrome,'z');
 addMotors(parts);
 for(const [y,z] of [[36.45,-40],[21.45,39.65]])cylinder(g(19),1.5,100,[0,y,z],chrome,'x');
 installBoards(parts,version);
 installCables(parts,version);
 fan(parts[21]);
 installLeads(parts,version);
 for(const side of [-1,1]){
  for(const y of [35.95,21.95])for(const z of [49.4,-49.4])screw(g(side<0?27:28),[55*side,y,z],'x',side);
  for(const x of [-45.8,45.8])screw(g(side<0?29:30),[x,-56.05,56*side],'z',side);
  glazing(g(side<0?24:25),'x',50.75*side,0,-21,95,78,5);
 }
 glazing(g(26),'y',63.4,0,0,87,85,2);
}
export function machine(version){
 const parts={};
 const white=0xfaf9f4, mango=0xff811f;
 for(const [id,[name,step,sep,delay]] of Object.entries(definitions)){
  if(version==='6.5'&&(+id===20||+id>=31))continue;
  const obj=new T.Group();
  obj.userData.id=+id;obj.name=name;
  parts[id]={id:+id,obj,step,sep:vec(...sep),delay,name,aux:+id>15,anchor:new T.Vector3()};
  if(+id>15)continue;
  const base=illustration(+id,version);
  const geom=toCreasedNormals(base,Math.PI/5);base.dispose();
  const accent=[2,3,5,7,9,10,13].includes(+id);
  const paint=plastic(accent?mango:white,.57);
  paint.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 vLocal;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal=position;');
   s.fragmentShader='varying vec3 vLocal;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float f=1.-smoothstep(.025,.20,fwidth(vLocal.y));
    float layers=cos(vLocal.y*31.416)*.027*f;
    float grain=fract(sin(dot(floor(vLocal*17.),vec3(41.721,3.17,62.16)))*13744.53);
    outgoingLight *= .97+.07*grain+layers;
    #include <opaque_fragment>`);
  };
  mesh(obj,geom,paint);
  const fine=new T.LineSegments(new T.EdgesGeometry(geom,38),new T.LineBasicMaterial({color:accent?0x7d3609:0x4b5256,transparent:true,opacity:accent?.15:.13,depthWrite:false}));
  fine.renderOrder=1;obj.add(fine);
 }
 auxiliary(parts,version);
 for(const part of Object.values(parts)){
  if(!part.cable)new T.Box3().setFromObject(part.obj).getCenter(part.anchor);
  part.obj.traverse(m=>{if(m.isMesh)m.userData.part=part.id});
 }
 const anchors={1:[-55,-6,49.7],2:[-41,65,20],3:[-14,8,55.6],4:[55,9,-48],5:[-10,31,-18],6:[-43,-65,-21],7:[-11,-33,56],8:[5.8,42.6,-26.95],9:[-22,-33,-55.2],10:[-25,8,-55.5],12:[12.8,41,46],11:[12.8,17,-46],13:[-5,37,-40],14:[-36,-1,56],15:[28,-20,-56],17:[5.8,42,17],18:[3,29,-28.6],22:[36.2,29,-44],23:[36.2,29,44],19:[-31,36,-40],20:[33.5,13.1,44.1],31:[17.4,36.4,-20.8],24:[-51,-23,20],25:[51,-24,3],26:[0,64,0]};
 for(const [id,p] of Object.entries(anchors))parts[id]?.anchor.set(...p);
 return parts;
}
