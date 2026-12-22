import {engraving} from './engraving.js';
import {contactPass} from './shading.js';
import * as T from 'three';
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";
import {RoomEnvironment} from "three/examples/jsm/environments/RoomEnvironment.js";
import {mounting} from './pcb.js';
import {motorLabels,turnScrew} from './motor.js';
import {machine,stages} from './machine.js';

const V=(...a)=>new T.Vector3(...a);
export const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
export function ease(t){const u=clamp(t);return u*u*(3-2*u)}
const spacious=[
 [125,[-1,9,-17]],[183,[10,26,25]],[235,[-28,26,0]],[290,[10,-22,0]],
 [296,[0,-6,0]],[253,[0,-6,0]],[310,[0,-6,0]],[327,[0,24,0]]
];
const pathTable={
 31:[42,0,0],
 1:[-53,0,0],4:[53,0,0],5:[-17,0,0],8:[17,0,0],16:[0,-37,0],13:[47,0,0],
 17:[0,0,77],18:[24,0,0],11:[0,0,-22],12:[0,0,22],19:[-81,0,0],
 6:[0,-42,0],20:[56,0,0],14:[0,0,58],15:[0,0,-58],21:[0,0,-58],
 22:[0,0,-58],23:[0,0,58],3:[0,0,45],10:[0,0,-45],7:[0,0,51],9:[0,0,-51],
 24:[-47,0,0],25:[47,0,0],26:[0,46,0],2:[0,62,0],27:[-69,0,0],28:[69,0,0],29:[0,0,-47],30:[0,0,47]
};
export function createScene(canvas){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,1,3500);
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setClearColor(0,0);
 const orbit=new OrbitControls(cam,canvas);
 orbit.minDistance=38;orbit.maxDistance=1900;orbit.enableDamping=true;orbit.dampingFactor=.105;orbit.rotateSpeed=.72;orbit.zoomSpeed=1.06;
 orbit.minPolarAngle=.045;orbit.maxPolarAngle=Math.PI-.045;orbit.autoRotateSpeed=1.25;orbit.screenSpacePanning=true;
 const room=new RoomEnvironment(),gen=new T.PMREMGenerator(renderer);
 const env=gen.fromScene(room,.035);scene.environment=env.texture;scene.environmentIntensity=.43;
 gen.dispose();room.dispose();
 const hemi=new T.HemisphereLight(0xfafcff,0xe4e1db,1.01);
 const sun=new T.DirectionalLight(0xfffbf4,1.93);sun.position.set(-186,295,55);
 const fill=new T.DirectionalLight(0xeaf3ff,.59);fill.position.set(-25,75,-155);
 const rim=new T.DirectionalLight(0xfefaff,1.25);rim.position.set(84,110,147);
 scene.add(sun,hemi,fill,rim);
 const shadow=sun.shadow;sun.castShadow=true;shadow.mapSize.set(1536,1536);
 Object.assign(shadow.camera,{left:-125,right:125,top:125,bottom:-125,near:10,far:750});
 shadow.normalBias=.22;shadow.bias=-.00022;shadow.radius=3;
 const ground=new T.Group();
 const floor=new T.Mesh(new T.PlaneGeometry(2100,2100),new T.ShaderMaterial({
  uniforms:{opacity:{value:1},contact:{value:1}},
  vertexShader:'varying vec2 v; void main(){v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform float opacity,contact;
  void main(){
    vec2 p=v/22.;vec2 g=abs(fract(p-.5)-.5)/max(fwidth(p),vec2(.001));
    float grid=1.-min(min(g.x,g.y),1.);
    float falloff=(1.-smoothstep(95.,360.,length(v)));
    float q=length(max(abs(v)-vec2(48.,49.),0.));
    float s=contact*(.21*exp(-.035*q*q)+.15*exp(-.0020*q*q)+.09*exp(-.00032*dot(v,v)));
    gl_FragColor=vec4(vec3(.045,.059,.078),opacity*(grid*.084*falloff+s));
  }`,transparent:true,depthWrite:false}));
 floor.rotation.x=-Math.PI/2;floor.renderOrder=-1;ground.add(floor);
 const catcher=new T.Mesh(new T.PlaneGeometry(565,565),new T.ShadowMaterial({opacity:.105,color:0x35404d,depthWrite:false}));
 catcher.receiveShadow=true;catcher.rotation.x=-Math.PI/2;ground.add(catcher);scene.add(ground);
 const updateWork=engraving(scene);
 const axisCanvas=document.querySelector('#axes'),ctx=axisCanvas.getContext('2d');
 function drawAxes(){
  ctx.clearRect(0,0,180,180);
  const q=cam.quaternion.clone().invert();
  const axes=[['X',V(0,0,1),'#d76350'],['Y',V(1,0,0),'#44967c'],['Z',V(0,1,0),'#5485ce']];
  axes.forEach(x=>x[1].applyQuaternion(q));
  ctx.font='bold 22px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const [n,p,col] of axes.sort((a,b)=>a[1].z-b[1].z)){
   ctx.beginPath();ctx.moveTo(90,90);ctx.lineTo(90+p.x*50,90-p.y*50);
   ctx.strokeStyle=col;ctx.lineWidth=3.6;ctx.stroke();ctx.fillStyle=col;ctx.fillText(n,90+p.x*69,90-p.y*69);
  }
  ctx.fillStyle='#fff';ctx.strokeStyle='#64717c';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(90,90,7,0,2*Math.PI);ctx.fill();ctx.stroke();
 }
 const ray=new T.Raycaster();
 let parts={},W=0,H=0;
 function versions(ver){
  for(const p of Object.values(parts)){
   scene.remove(p.obj,p.guide);
   p.obj.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat())if(m){m.map?.dispose();m.dispose()}});
   p.guide.geometry.dispose();p.guide.material.dispose();
  }
  parts=machine(ver);
  for(const p of Object.values(parts)){
   scene.add(p.obj);
   p.guide=new T.Line(new T.BufferGeometry().setFromPoints([p.anchor,p.anchor.clone().add(V(1,0,0))]),new T.LineDashedMaterial({color:0x657981,dashSize:2.1,gapSize:1.6,transparent:true,opacity:.54,depthWrite:false}));
   scene.add(p.guide);p.guide.frustumCulled=false;
  }
 }
 function thumbnails(){
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,2000);
  const angles=[[-1,.35,-1.48],[-1,.58,-.48],[1,.5,-1],[1,1,-.58],[-.6,.5,-1],[-.55,.54,-1],[-1,.47,-.55],[-.85,1.1,-1]];
  const ids=[[5,8,16],[13,17,18],[11,12,13,19,31],[6,20],[15,9,21,22],[7,3],[1,24],[2,26]];
  ground.visible=false;
  renderer.setPixelRatio(1);renderer.setSize(174,162,false);
  for(const [i,set] of ids.entries()){
   const bounds=new T.Box3();
   for(const p of Object.values(parts)){
    p.guide.visible=false;p.obj.visible=set.includes(p.id);
    if(p.obj.visible)bounds.expandByObject(p.obj);
   }
   const center=bounds.getCenter(V());
   camera.position.copy(center).addScaledVector(V(...angles[i]).normalize(),580);
   camera.lookAt(center);camera.updateMatrixWorld();
   const rect=new T.Box3();
   for(const key of set)parts[key]?.obj.traverse(o=>{
    if(!o.isMesh)return;
    const arr=o.geometry.attributes.position;
    for(let j=0;j<arr.count;j++)rect.expandByPoint(V().fromBufferAttribute(arr,j).applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse));
   });
   const size=rect.getSize(V()),mid=rect.getCenter(V()),r=Math.max(size.y,size.x*162/174)*.6;
   camera.top=mid.y+r;camera.bottom=mid.y-r;camera.left=mid.x-r*174/162;camera.right=mid.x+r*174/162;camera.updateProjectionMatrix();
   renderer.render(scene,camera);
   const c=document.querySelectorAll('.thumb canvas')[i];
   c.width=174;c.height=162;c.getContext('2d').drawImage(canvas,0,0);
  }
  ground.visible=true;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 }
 function resize(){
  const b=canvas.parentNode.getBoundingClientRect();W=Math.max(1,b.width);H=Math.max(1,b.height);
  renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(2.7e6/(W*H))));
  renderer.setSize(W,H,false);
  cam.aspect=W/H;cam.updateProjectionMatrix();
 }
 function frame(mode,t,spread,bare=false,drive=0,focus=0,view=0){
  const mobile=W<640;
  if(mode==='run'){
   const [center,dir,screenY,screenX]=[
    [[0,0,0],[-1,.41,-.78],242,222],
    [[-18.55,-59,.2],[-.69,1,0],57,68],
    [[-14.21,-33,-46.9],[-.24,.18,-1],84,84]
   ][view];
   const target=V(...center),fit=Math.max(screenY,screenX/cam.aspect)*(H<430?1.13:1);
   const dist=fit/(2*Math.tan(cam.fov*Math.PI/360));
   return {pos:target.clone().addScaledVector(V(...dir).normalize(),dist),target};
  }
  if(mode==='motor'){
   const dy=-12.5*(1-Math.cos(t*Math.PI/4));
   const detail=drive===3&&parts[focus]?.cable?{
    36:[[13+dy,31,-29],[.61,.44,-1],36,53],
    37:[[26.7+dy/2,21,-6],[1,1.16,-.115],92,123],
    38:[[39,30,37],[1,.38,.13],41,49],
    39:[[39,19,-37],[1,.36,-.15],51,60],
    40:[[8,31,1],[.48,.87,-1],123,146],
    41:[[11,-22,-38],[.37,-.38,1],113,142]
   }[focus]:null;
   const [center,view,screenY,screenX]=detail||[
    [[7.2,29.8,0],[-1,.53,-.48],58,94],
    [[5,28,0],[-1,.43,-.24],109,131],
    [[0,23,0],[-.48,1.4,-.84],170,176],
    [[4,1,0],[1,.72,-.72],180,185]
   ][drive];
   const target=V(...center),fit=Math.max(screenY,screenX/cam.aspect)*(H<430?1.13:1);
   const dist=fit/(2*Math.tan(cam.fov*Math.PI/360));
   return {pos:target.clone().addScaledVector(V(...view).normalize(),dist),target};
  }
  if(mode==='pcb'){
   const target=V(33.5,13.895,2.707);
   const fit=Math.max(96,135/cam.aspect)*(H<440?1.18:1);
   const dist=fit/(2*Math.tan(cam.fov*Math.PI/360));
   return {pos:target.clone().addScaledVector((bare?V(1,0,0):V(1,.26,.10)).normalize(),dist),target};
  }
  function pose(n,expand=0){
   let [,,,a,target,fit]=stages[n];
   const whole=mode==='whole';
   if(mode!=='steps'){
    a=whole?[-1,.556,-.745]:[-.92,.76,-1.04];
    target=whole?[0,1,0]:[0,4,0];fit=whole?238:240+spread*237;
   }
   if(mode==='steps'){
    const [maxFit,center]=spacious[n];
    fit=T.MathUtils.lerp(fit,maxFit,expand);
    target=V(...target).lerp(V(...center),expand).toArray();
   }
   const factor=Math.max(1,(mode==='whole'?.99:1.07)/cam.aspect);
   const margin=H<400?1.12:H<660?1.065:1;
   const dist=fit*factor*margin/(2*Math.tan(cam.fov*Math.PI/360));
   const look=V(...target);look.y+=mobile?-fit*.021:-fit*.012;
   return {pos:V(...a).normalize().multiplyScalar(dist).add(look),target:look};
  }
  let n=clamp(Math.ceil(t)-1,0,7);
  const p=pose(n,1-ease((t-n-.32)/.59));
  if(mode==='steps'&&n>0){
   const last=pose(n-1);const a=ease((t-n)/.205);
   p.pos.lerp(last.pos,1-a);p.target.lerp(last.target,1-a);
  }
  return p;
 }
 function takePose(p){
  cam.position.copy(p.pos);orbit.target.copy(p.target);cam.lookAt(orbit.target);cam.updateMatrixWorld();
 }
 const driven=[
  new Set([18]),
  new Set([5,8,13,16,17,18,20,31,36,37,40]),
  new Set([5,8,11,12,13,16,17,18,19,20,22,23,31,36,37,38,39,40]),
  new Set([16,18,20,21,22,23,31,36,37,38,39,40,41])
 ];
 // A cutaway is purely a viewing aid. Board, frame and motor mounts stay put.
 const carriage=new Set([5,8,11,12,13,16,17,18,31]);
 const shellOpacity={1:.15,9:.038,10:.54,15:.135,24:.045,26:.16};
 function reveal(p,cut){
  if(!(p.id in shellOpacity))return;
  const pane=p.id>=24,m=p.obj.children[0].material;
  const alpha=cut?shellOpacity[p.id]:pane?.92:1;
  if(!pane&&m.transparent!==cut){
   m.transparent=cut;m.depthWrite=!cut;m.needsUpdate=true;
  }
  if(!pane){
   p.obj.children[1].visible=!cut;
   p.obj.children[0].castShadow=!cut;
  }
  m.opacity=alpha;
 }
 function arrange(mode,t,spread,hw,bare,drive=0,focus=0,run=null,view=0,seeThrough=true){
  const motion=mode==='motor',cut=!!run&&(view!==0||seeThrough);
  parts[21].impeller.rotation.z=run?-run.angle:0;
  updateWork(run);
  const solo=motion&&drive===3&&parts[focus]?.cable;
  const f=.5-.5*Math.cos(t*Math.PI/4);
  // Conservative demonstration strokes, within both the threaded lengths and frame.
  const dx=run?run.dx:motion?(drive===1?34*f:drive===3?17*(1-Math.cos(t*Math.PI/2)):0):0;
  const dy=run?run.dy:motion&&drive>=2?-25*f:0;
  turnScrew(parts[18],motion&&drive===0?-18*t/8:-dx);
  for(const i of [22,23])turnScrew(parts[i],dy);
  const zoomPCB=mode==='pcb';
  if(zoomPCB)ground.visible=false;
  sun.position.set(zoomPCB||(motion&&drive===3)?206:-186,295,55);
  const exploded=mode==='apart',build=mode==='steps';
  const phase=clamp(Math.ceil(t),1,8);
  for(const p of Object.values(parts)){
   reveal(p,cut);
   if(p.loose)for(const m of p.loose)m.visible=true;
   if(p.cable){
    const {from,to}=p.cable;
    const start=({36:2.74,37:3.68,38:4.78,39:4.72,40:3.73,41:4.86})[p.id];
    const seat=build?ease((t-start)/(p.step-.015-start)):1;
    p.guide.visible=false;
    p.obj.visible=!!(hw&&parts[from].obj.visible&&parts[to].obj.visible&&
     (!motion||driven[drive].has(p.id))&&!zoomPCB&&spread<.004&&seat>0);
    if(p.obj.visible){
     if(parts[from].loose)for(const m of parts[from].loose)m.visible=false;
     p.route(dy,seat,dx);
    }
    continue;
   }
   if(p.bolts){
    p.bolts.visible=motion?(drive!==0&&p.id===18):!exploded&&(!build||p.step<phase||t-phase+1>(p.id===18?.42:.39));
   }
   if(p.devices)p.devices.visible=!(zoomPCB&&bare);
   if(motion||run){
    if(run){
     p.obj.visible=!(view===1&&[1,24,27].includes(p.id)||view===2&&[9,10,15].includes(p.id));
    }else p.obj.visible=solo?p.id===solo.from||p.id===solo.to:driven[drive].has(p.id);
    p.guide.visible=false;
    p.obj.scale.setScalar(1);p.obj.position.set(carriage.has(p.id)?dy:0,0,[5,8,16].includes(p.id)?dx:0);
    continue;
   }
   if(zoomPCB){
    p.obj.visible=!!p.devices;p.guide.visible=false;
    p.obj.scale.setScalar(1);p.obj.position.set(0,0,0);
    if(p.id===31)p.obj.position.set(...mounting[0]).sub(V(...mounting[1]));
    continue;
   }
   const current=build&&p.step===phase;
   p.obj.visible=(!build||p.step<=phase)&&(hw||!p.aux);
   p.guide.visible=false;
   if(!p.obj.visible)continue;
   const offset=p.obj.position;
   if(current){
    const local=t-(phase-1),start=(phase===1?.06:.25)+p.delay;
    const f=ease((local-start)/(.86-start));
    offset.set(...pathTable[p.id]).multiplyScalar(1-f);
    if(p.id===31||p.id===20)offset.x=pathTable[p.id][0]*(1-ease((local-.33)/(p.id===31?.41:.35)));
    if(p.id===16)offset.x=parts[5].obj.position.x;
    // Seat the motor on the beam before bringing their assembly to the carriage.
    if(phase===2&&(p.id===13||p.id===18)){
     const seated=47*(1-ease((local-.425)/.235));
     offset.x=seated-(p.id===18?23*(1-ease((local-.24)/.18)):0);
    }
    if(p.id===17)offset.z=77*(1-ease((local-.65)/.28));
    if([14,15,22,23].includes(p.id)){
     const motor=p.id>=22,side=p.id===14||p.id===23?1:-1;
     const paired=58*(1-ease((local-.40-(side===1?.06:0))/.32));
     offset.z=side*(paired-(motor?18*(1-ease((local-.24)/.15)):0));
    }
    if(phase>1&&local<.235){
     p.obj.visible=local>.135;
     p.obj.scale.setScalar(Math.max(.001,ease((local-.135)/.1)));
     p.obj.position.addScaledVector(p.anchor,1-p.obj.scale.x);
    }else p.obj.scale.setScalar(1);
   }else{
    p.obj.scale.setScalar(1);offset.copy(p.sep).multiplyScalar(build?0:spread);
   }
   if((current||exploded)&&offset.length()>2&&p.obj.visible&&(!p.aux||p.devices)&&p.obj.scale.x>.99){
    const l=p.guide;
    l.visible=true;
    l.geometry.attributes.position.setXYZ(1,...p.anchor.clone().add(offset).toArray());l.geometry.attributes.position.needsUpdate=true;l.computeLineDistances();
   }
  }
  if(motion||zoomPCB){ground.visible=false;return}
  const base=parts[6].obj;
  ground.position.y=-66.23+base.position.y;
  ground.visible=(!build||t>=3.18)&&cam.position.y>ground.position.y;
  floor.material.uniforms.opacity.value=build?ease((t-3.18)/.34):1;
  floor.material.uniforms.contact.value=exploded?clamp(1-spread*1.15):build?ease((t-5.2)/1.8):1;
  catcher.material.opacity=.042*clamp(1-spread*1.6);
 }
 function highlight(id){
  for(const p of Object.values(parts)){
   if(p.cable){
    const active=p.id===id;
    if(p.lead){
     for(const {mesh} of p.pair){
      mesh.material.emissive.copy(mesh.material.color);
      mesh.material.emissiveIntensity=active?.3:0;
     }
     continue;
    }
    const mat=p.ribbon.material;mat.emissive.setHex(active?0xffb444:0xffffff);
    mat.emissiveIntensity=active?.31:.11;
   }else if(p.devices){
    for(const mat of p.obj.children[0].children[0].material.slice(0,2)){
     mat.emissive.setHex(id===p.id?0xffdf80:0xffffff);mat.emissiveIntensity=id===p.id?.74:.16;
    }
   }else if(!p.aux){
    const m=p.obj.children[0].material;
    m.emissive.setHex(id===p.id?0xff6915:0);m.emissiveIntensity=id===p.id?.46:0;
    const edge=p.obj.children[1].material;
    edge.opacity=id===p.id?.86:.13;edge.color.setHex(id===p.id?0xf05e18:0x525456);
   }
  }

 }
 function pick(x,y){
  const b=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(x-b.left)/W-1,y:1-2*(y-b.top)/H},cam);
  const nodes=Object.values(parts).filter(p=>p.obj.visible).map(p=>p.obj);
  const hit=ray.intersectObjects(nodes,true).find(h=>h.object.isMesh&&h.object.parent.visible&&!(h.object.material.opacity<.24));
  return hit?.object.userData.part||0;
 }
 const shaded=contactPass(renderer,cam);
 function render(){shaded(scene);drawAxes()}
 function project(id,end=-1){
  const tag=motorLabels[id],p=parts[tag?tag[0]:id],v=tag?V(...tag[2]):p.anchor.clone();
  if(p.cable&&end>=0){
   const near=p.lead?(end===0?.01:.99):end===0?(id===37?.04:.08):id===37?.96:id===36?.76:.86;
   v.copy(p.centers[Math.round(near*(p.centers.length-1))]);
  }
  if(id===1||id===4)v.z=cam.position.z<orbit.target.z?49.7:-49.7;
  if(id===16)v.set(-6.05,8,-16.8);
  if(id===21)v.set(-25,-53.5,-51.7);
  if(id===17)v.z=29.75;
  if(id===2)v.x=cam.position.x<orbit.target.x?-41:41;
  v.applyMatrix4((tag?p.motor:p.obj).matrixWorld).project(cam);
  return {x:(v.x+1)*W/2,y:(1-v.y)*H/2,visible:p.obj.visible&&v.z<1&&v.z>-1&&p.obj.scale.x>.98};
 }
 return {cam,orbit,versions,thumbnails,resize,frame,takePose,arrange,highlight,pick,render,project,part:id=>parts[id],get size(){return [W,H]}};
}
