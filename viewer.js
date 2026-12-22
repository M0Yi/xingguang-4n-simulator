import {jobs,sample} from './paths.js';
import {runPanel} from './run-panel.js';
import {motorLabels} from './motor.js';
import {projectPicture} from './pcb.js';
import {stages,definitions} from './machine.js';
import {createScene,ease,clamp} from './stage.js';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const paths={
 run:"M4 8V4h4m8 0h4v4m0 8v4h-4m-8 0H4v-4M10 8l6 4-6 4Z",
 motor:"M3 8h5v8H3zM8 12h13M21 9v6M10 15l2-6m2 6 2-6",
 pcb:"M3 3h18v18H3zM7 7h5v5H7zM17 7v5m0 4h-5m-5 0h.2",
 down:"m6 9 6 6 6-6",right:"m9 6 6 6-6 6",close:"m6 6 12 12M6 18 18 6",
 video:"M21 8q0-4-4-4H7Q3 4 3 8v8q0 4 4 4h10q4 0 4-4Z M10 9v6l5-3Z",
 external:"M14 4h6v6M20 4l-10 10M10 5H5v14h14v-5", help:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.3c-1.4 1.2-2 1.2-2 2.7M12 17h.01",
 cube:"M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10",layers:"m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5",
 steps:"M3 5h3v3H3zM10 6.5h11M3 11h3v3H3zM10 12.5h11M3 17h3v3H3zM10 18.5h11",
 tag:"M3 4h9l9 9-8 8-10-10zM9 8.5a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
 turn:"M7 8c-3 .9-5 2.2-5 4 0 2.8 4.5 5 10 5s10-2.2 10-5c0-2.7-4.5-5-10-5M15 4l-3 3 3 3M12 14v6",
 full:"M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5",small:"M8 4v5H3m13-5v5h5M8 20v-5H3m13 5v-5h5",
 plus:"M5 12h14M12 5v14",minus:"M5 12h14",reset:"M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v5M12 18v5M1 12h5M18 12h5M12 12h.01",
 drag:"M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3",
 pointer:"M4 3l5.4 17L12 13l7-2.5zM13 14l7 7",mouse:"M5 10a7 7 0 0 1 14 0v4a7 7 0 0 1-14 0ZM12 7v3",
 play:"M5 3.5q0-1.5 1.5-.7L21 11.2q1 .8 0 1.6L6.5 21.2Q5 22 5 20z",pause:"M5 4h4v16H5zM15 4h4v16h-4z",prev:"M5 5v14M19 5 9 12l10 7z",next:"M19 5v14M5 5l10 7-10 7z",
 replay:"M3 5v6h6M3.5 11a8.4 8.4 0 1 1 2 7",check:"M4 12l5 5L20 6",
 parts:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
all('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i));
const pad=n=>String(n).padStart(2,'0');
const container=$('#steps'),slider=$('#seek'),distance=$('#distance'),app=$('#app'),canvas=$('#scene'),more=$('#instructions');
container.innerHTML=stages.map(([name,sub,detail],i)=>
 '<div class="step"><button aria-label="第'+(i+1)+'步 '+name+'"><span class="num">'+pad(i+1)+'</span><span class="thumb"><canvas aria-hidden="true"></canvas></span><span class="words"><b>'+name+'</b><small>'+sub+'</small></span>'+icon('right').replace('<svg ','<svg class="arr" ')+'</button><div hidden class="detail">'+detail+'</div></div>').join('');
$('.tracks').innerHTML='<i></i>'.repeat(8);
const rows=all('.step'),tracks=all('.tracks i');
let stage;
try{
 stage=createScene(canvas);stage.versions('6.46');stage.thumbnails();
}catch(e){
 $('#loader').textContent='3D 视图加载失败，请使用开启硬件加速的新版 Chrome、Edge 或 Safari。';console.error(e);throw e
}
const {cam,orbit}=stage;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let bare=false,mode='whole',t=0,playing=false,single=false,speed=1,marks=true,hardware=true,selected=0;
let lastStep=-1,lastMode='',displayStep=0,autoView=true,move=null,spread=0,targetSpread=0,dirty=true;
let lastTime,drive=0,runView=0,pattern=0,seeThrough=true;
const updatePanel=runPanel();
const running=()=>mode==='run';
const animation=()=>running()||motorMode();
const motorMode=()=>mode==='motor';
const progress=$('#progress'),stepsProgress=progress.innerHTML;
const frameKeys=['电机特写','X 轴滑块','双 Y 轴','排线与引线'];
const step=()=>mode==='steps'?clamp(Math.ceil(t),1,8):0;
const dirtyScene=()=>{dirty=true};
const pose=()=>stage.frame(mode,t,targetSpread,bare,drive,selected,runView);
const stopTurn=()=>{orbit.autoRotate=false;$('#turn').setAttribute('aria-pressed',false)};
function fly(duration=.58){
 const goal=pose();
 if(reduce||duration===0){move=null;stage.takePose(goal)}
 else move={pos:cam.position.clone(),target:orbit.target.clone(),elapsed:0,duration};
 dirty=true;
}
function select(id){
 const was=selected;selected=id;stage.highlight(id);
 if(motorMode()&&drive===3&&was!==id&&(was>=36||id>=36)){
  autoView=true;stopTurn();fly(.38);
 }
 $('#inspect').hidden=!id;
 if(id){
  const p=stage.part(id);
  $('#inspect b').textContent=p.name;$('#inspect em').textContent=p.cable?p.cable.text:p.devices?'PCB V'+$('#version').value:p.aux?'辅助件示意':'结构示意';
  $('#jump').innerHTML='第 '+p.step+' 步 '+icon('right');
 }
 $('#driveTools').hidden=!!id||!motorMode();
 $('#pcbTools').hidden=!!id||mode!=='pcb';$('#hint').hidden=!!id||animation()||mode==='apart'||mode==='pcb';$('#spread').hidden=!!id||mode!=='apart';dirty=true;
}
function sync(){
 const n=step();
 if(lastMode!==mode||lastStep!==n){
  if(n>1&&playing&&!autoView&&lastStep!==n){autoView=true;stopTurn();fly(.35)}
  rows.forEach((row,i)=>{
   const on=n===i+1;
   row.classList.toggle('active',on);row.querySelector('.detail').hidden=!on;
   row.querySelector('.num').innerHTML=i+1<n?icon('check'):pad(i+1);
   row.querySelector('button').setAttribute('aria-current',on?'step':'false');
  });
  all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
  $('#mobileInfo').hidden=!n;$('#mobileInfo').textContent=n?stages[n-1][2]:'';
  for(const [sel,normal,alt] of [['#prev','上一步 (←)','上一种传动视图'],['#next','下一步 (→)','下一种传动视图'],['#again','重播当前步骤','重新演示传动']]){
   const btn=$(sel);btn.title=running()?({'#prev':'上一个视角','#next':'下一个视角','#again':'重新演示雕刻'})[sel]:motorMode()?alt:normal;btn.setAttribute('aria-label',btn.title);
  }
  $('#prev').disabled=!animation()&&n<2;$('#next').disabled=!animation()&&n===8;
  progress.innerHTML=animation()?'<b></b>':stepsProgress;
  if(!animation())$('#progress b').textContent=pad(n);
  slider.setAttribute('aria-label',running()?'雕刻演示进度':motorMode()?'传动演示进度':'拼装进度');
  if(!n)container.scrollTo({top:0,left:0,behavior:'instant'});
  if(n){
   const row=rows[n-1],narrow=container.scrollWidth>container.clientWidth+1;
   if(narrow)container.scrollTo({left:row.offsetLeft+row.offsetWidth/2-container.clientWidth/2,behavior:reduce?'instant':'smooth'});
   else if(row.getBoundingClientRect().bottom>container.getBoundingClientRect().bottom-2||row.getBoundingClientRect().top<container.getBoundingClientRect().top)row.scrollIntoView({block:'nearest',inline:'nearest',behavior:reduce?'instant':'smooth'});
  }
  lastMode=mode;lastStep=n;
 }
 const value=mode==='steps'||animation()?t:0;
 const percent=Math.round(value*12.5)+'%';
 if(animation())$('#progress b').textContent=percent;
 slider.value=value;slider.setAttribute('aria-valuetext',running()?jobs[pattern].name+' '+percent:motorMode()?frameKeys[drive]+percent:n?'第 '+n+' 步 '+stages[n-1][0]:'准备拼装');
 tracks.forEach((bar,i)=>bar.style.setProperty('--val',clamp(value-i)*100+'%'));
 $('#handle').style.left=(value/8*100)+'%';
}
function playUI(){
 if(running())updatePanel(sample(jobs[pattern],t),playing);
 const title=running()?(playing?'暂停运行':t>=8?'重新运行':t?'继续运行':'开始运行'):motorMode()?(playing?'暂停传动':'播放传动'):playing?'暂停拼装':mode!=='steps'?'播放拼装':t>=8?'重新播放':'继续拼装';
 $('#play').innerHTML=icon(playing?'pause':'play')+'<span>'+title+'</span>';$('#play').setAttribute('aria-label',title);$('#play').title=title;
}
function change(next,v=0){
 mode=next;t=v;
 app.classList.toggle('driving',animation());
 $('#assemblyPanel').hidden=running();
 $('#runPanel').hidden=$('#runTools').hidden=!running();
 if(running())setRunView(0,false);
 $('#hardware').disabled=mode==='pcb'||animation();
 if(mode==='pcb'||animation()){
  hardware=true;$('#hardware').setAttribute('aria-checked',true);
  spread=0;
 }playing=false;single=false;stopTurn();autoView=true;
 targetSpread=mode==='apart'?+distance.value/100:0;
 if(mode==='steps')spread=0;
 if(animation())playing=!reduce;
 select(0);fly(mode==='pcb'||animation()?0:mode==='steps'?.45:.6);sync();playUI();
}
function motorView(k){
 const count=$('#version').value==='6.5'?3:4;
 drive=(k+count)%count;
 all('[data-drive]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.drive===drive));
 change('motor');
}
function setRunView(i,animate=true){
 runView=(i+3)%3;
 all('[data-run-view]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.runView===runView));
 $('.runSettings').hidden=runView!==0;
 autoView=true;stopTurn();
 if(animate)fly(.48);
 dirty=true;
}
function navigate(amount){
 if(running())return setRunView(runView+amount);
 if(motorMode())motorView(drive+amount);else runStep(step()+amount);
}
function runStep(n){
 n=clamp(n,1,8);change('steps',n-1+.001);
 single=true;playing=true;playUI();displayStep=n;
}
const keepLead=()=>motorMode()&&drive===3&&selected===40;
function toggle(){
 if(running()){
  if(t>=8)t=0;
  playing=!playing;sync();playUI();dirty=true;return;
 }
 if(motorMode()){
  if(selected&&!keepLead())select(0);
  playing=!playing;playUI();dirty=true;return;
 }
 if(playing){playing=false;single=false}
 else{
  if(mode!=='steps'||t>=8)change('steps',0);
  else if(selected)select(0);
  single=false;playing=true;
 }
 playUI();dirty=true;
}
document.addEventListener('visibilitychange',()=>{lastTime=undefined});
function manual(){
 autoView=false;move=null;stopTurn();dirty=true;
}
function button(sel,action){$(sel).addEventListener('click',action)}
rows.forEach((r,i)=>r.querySelector('button').onclick=()=>runStep(i+1));
all('[data-mode]').forEach(b=>b.onclick=()=>{if(b.dataset.mode==='steps')runStep(step()||1);else change(b.dataset.mode)});
button('#boardWiring',()=>motorView(3));
all('[data-drive]').forEach(b=>b.onclick=()=>motorView(+b.dataset.drive));
all('[data-run-view]').forEach(b=>b.onclick=()=>setRunView(+b.dataset.runView));
all('[data-pattern]').forEach(b=>b.onclick=()=>{
 pattern=+b.dataset.pattern;t=0;playing=!reduce;sync();playUI();dirty=true;
});
button('#seeThrough',()=>{
 seeThrough=!seeThrough;$('#seeThrough').setAttribute('aria-checked',seeThrough);dirty=true;
});
button('#play',toggle);button('#prev',()=>navigate(-1));button('#next',()=>navigate(1));
button('#again',()=>{
 if(!animation())return runStep(step()||1);
 t=0;playing=true;if(!keepLead())select(0);sync();playUI();
});
button('#clear',()=>select(0));button('#jump',()=>{if(selected)runStep(stage.part(selected).step)});
button('#home',()=>{autoView=true;stopTurn();select(0);fly()});
button('#turn',()=>{move=null;autoView=false;orbit.autoRotate=!orbit.autoRotate;$('#turn').setAttribute('aria-pressed',orbit.autoRotate);dirty=true});
button('#labels',()=>{marks=!marks;$('#labels').setAttribute('aria-pressed',marks);dirty=true});
button('#hardware',()=>{hardware=!hardware;$('#hardware').setAttribute('aria-checked',hardware);select(0)});
button('#help',()=>{playing=false;dirty=true;playUI();more.showModal()});button('#close',()=>more.close());
more.addEventListener('click',e=>{if(e.target===more&&e.clientX!==0){let r=more.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)more.close()}});
button('#full',()=>{
 const on=app.classList.toggle('wide');const title=on?'还原视图':'展开视图';
 $('#full').innerHTML=icon(on?'small':'full');$('#full').title=title;$('#full').setAttribute('aria-label',title);
});
for(const [sel,ratio] of [['#plus',.83],['#minus',1.2]])button(sel,()=>{
 manual();cam.position.sub(orbit.target).multiplyScalar(ratio).add(orbit.target);orbit.update();
});
$('#speed').onchange=e=>{speed=+e.target.value;$('.speed span').textContent=speed+'×'};
const stepText=stages.map(s=>s.slice(0,3));
const diagram=$('#design');
function showMask(on){
 bare=on;select(0);if(autoView)fly(.3);$('#bare').setAttribute('aria-pressed',on);$('#loaded').setAttribute('aria-pressed',!on);
}
button('#loaded',()=>showMask(false));button('#bare',()=>showMask(true));
button('#original',()=>{
 const v=$('#version').value;
 $('#eda').src=projectPicture(v);
 $('#desTitle').textContent='星光 4N V'+v+' · 接口示意';
 $('#edaver').textContent=v==='6.46'?'V6.46 示意版包含蓝牙模块。':'V6.45 示意版省略蓝牙模块。';
 stopTurn();diagram.showModal();
});
button('#closeDesign',()=>diagram.close());
$('#version').onchange=e=>{
 const v=e.target.value;$('#ver').textContent='V'+v;
 const noPCB=v==='6.5';
 $('.sidefoot small').textContent=noPCB?'含光轴、电机等':'含 PCB、光轴、电机等';
 $('#pcb').disabled=noPCB;$('#pcb').title=noPCB?'该版本仅展示结构':'查看主板和 X 轴转接板';
 $('#wiring').hidden=noPCB;
 if(noPCB&&drive===3){
  drive=2;
  all('[data-drive]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.drive===drive));
  if(motorMode()){stopTurn();autoView=true;move=null}
 }
 for(const i of [2,3,4]){
  const text=noPCB?(i===2?['安装导向件','弹性连接片、长光轴','两端连接片一高一低，长光轴穿过横梁两端的导向孔。']:i===4?['合拢两侧框架','两台 Y 轴电机、侧框','两侧电机圆筒端朝后窗。侧框套入长光轴，横梁两端弹性片对准丝杆槽。']:['定位底框','底框','底框开口偏向激光头一侧。此版本省略电路板。']):stepText[i];
  stages[i].splice(0,3,...text);
  rows[i].querySelector('b').textContent=text[0];rows[i].querySelector('small').textContent=text[1];rows[i].querySelector('.detail').textContent=text[2];
  rows[i].querySelector('button').setAttribute('aria-label','第'+(i+1)+'步 '+text[0]);
 }
 if(noPCB&&mode==='pcb')change('whole');
 stage.versions(v);stage.thumbnails();resize();lastStep=-1;tagKeys='';select(0);sync();dirty=true;
};
distance.oninput=()=>{targetSpread=+distance.value/100;$('#spread output').textContent=distance.value+'%';dirty=true};
slider.oninput=()=>{
 if(!animation()&&mode!=='steps')change('steps',+slider.value);
 playing=false;single=false;t=+slider.value;if(!keepLead())select(0);sync();playUI();move=null;
 if(autoView)stage.takePose(pose());dirty=true;
};
slider.addEventListener('keydown',e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();e.stopPropagation();slider.value=clamp(+slider.value+(e.key==='ArrowRight'?.05:-.05),0,8);slider.oninput()
 }
});
orbit.addEventListener('change',dirtyScene);orbit.addEventListener('start',manual);orbit.addEventListener('end',dirtyScene);
let press=null;
canvas.addEventListener('pointerdown',e=>{press=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null});
canvas.addEventListener('pointerup',e=>{
 if(press&&Math.hypot(e.clientX-press[0],e.clientY-press[1])<5)inspect(stage.pick(e.clientX,e.clientY));
 press=null;
});
function inspect(id){
 if(running()){
  if(id===16||id===21||id===5||id===9)setRunView(id===21||id===9?2:1);
  return;
 }
 if(id){playing=false;stopTurn();playUI()}
 select(id===selected?0:id);
}
window.addEventListener('keydown',e=>{
 if(diagram.open||more.open||['SELECT','INPUT'].includes(e.target.tagName)||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.code==='Space'&&(e.target.tagName!=='BUTTON'||e.target.closest('.step'))){e.preventDefault();toggle()}
 if(e.key==='ArrowLeft'&&(animation()||step()>1))navigate(-1);
 if(e.key==='ArrowRight'&&(animation()||step()<8))navigate(1);
 if(e.key.toLowerCase()==='r')$('#home').click();
 if(e.key==='Escape'){if(selected)select(0);else if(app.classList.contains('wide'))$('#full').click()}
});
const labelSets=[[5,8],[18,13,17],[31,11,19],[6,20],[14,15],[9,10,7],[1,4],[2,26]];
const panel=$('#tags'),lines=$('#lines');
let tagKeys='';
function labels(){
 const [w,h]=stage.size,big=w>620;
 const front=cam.position.x<orbit.target.x,left=cam.position.z<orbit.target.z;
 let items=selected?[selected]:!marks?[]:running()?(runView===0&&big?[16,21]:[]):motorMode()?(drive===0?(big?[32,33,34,35]:[32,33,35]):drive===1?[18,8,17,40]:drive===2?[22,23,13,40]:[36,37,38,39,40,41]):mode==='pcb'?[20,31]:mode==='whole'?[2,left?9:7,front?1:4]:mode==='apart'?[2,6,13,left?9:7,front?1:4]:labelSets[step()-1];
 items=items.filter(id=>stage.part(motorLabels[id]?.[0]||id)?.obj.visible);
 const ends=motorMode()&&drive===3&&stage.part(selected)?.cable?.ends;
 if(ends)items=[selected,selected];
 const key=items.join('-')+':'+runView+':'+selected+':'+mode+':'+big+':'+drive;
 if(key!==tagKeys){
  tagKeys=key;panel.innerHTML='';lines.innerHTML='';
  items.forEach((id,i)=>{
   const btn=document.createElement('button');btn.textContent=ends?.[i]||motorLabels[id]?.[1]||definitions[id][0]+(mode==='pcb'&&big?(id===20?' · 100 × 52 mm':' · 40 × 21 mm'):'');btn.onclick=()=>inspect(motorLabels[id]?.[0]||id);
   if(selected)btn.className='selected';panel.append(btn);
   lines.insertAdjacentHTML('beforeend','<g><path fill="none" stroke="#7f898f"/><circle r="4.2" stroke="#fff" stroke-width="1.7" fill="#fb6922"/></g>');
  });
 }
 const used=[];
 for(const [i,id] of items.entries()){
  const p=stage.project(id,ends?i:-1),btn=panel.children[i],g=lines.children[i];
  const bw=btn.offsetWidth,bh=btn.offsetHeight;
  const minY=h<450?59:big?83:66,maxY=h-(big?75:60)-bh;
  const hide=()=>{g.style.display='none';btn.style.visibility='hidden'};
  if(!p.visible||p.x<8||p.x>w-8||p.y<28||p.y>h-15||maxY<minY){hide();continue}
  let right=p.x>w/2;
  if(mode==='whole'&&id===2)right=front===left;
  if(mode==='steps'&&Math.abs(p.x-w/2)<40)right=!!(i%2);
  if(mode==='steps'&&step()===8)right=id===2;
  if(mode==='pcb')right=id===31;
  const gap=big?clamp(h*.16,74,148):32,margin=big?32:10;
  let x=right?Math.min(w-bw-margin,p.x+gap):Math.max(margin,p.x-bw-gap);
  let shift=mode==='whole'?(id===2?-.106:id===9||id===7?.074:-.086):(p.y>h*.54?.09:-.09);
  let y=clamp(p.y+shift*h-bh/2,minY,maxY);
  if(running()){
   right=id===16;x=right?w-bw-margin:margin;
   y=clamp(h*(id===16?.31:.65)-bh/2,minY,maxY);
  }
  if(mode==='pcb'){
   x=right?w-bw-margin:margin;
   y=clamp(right?p.y-h*.12:p.y-h*.13,minY,maxY);
  }
  if(motorMode()&&drive===3&&id>=36){
   if(ends){
    right=p.x>=w/2;
    x=right?w-bw-margin:margin;
    y=clamp(h*(i===0?.19:.70)-bh/2,minY,maxY);
   }else{
    right=id===36||id===39||id===41;
    x=right?w-bw-margin:margin;

    y=clamp(h*({36:.255,37:.36,38:.63,39:.47,40:.155,41:.70})[id]-bh/2,minY,maxY);
   }
  }
  if(motorMode()&&drive===0&&!selected){
   right=id===35||id===34;
   x=right?w-bw-margin:margin;
   y=clamp(h*(id===32?.735:id===33?.24:id===34?.17:.52)-bh/2,minY,maxY);
  }
  if(motorMode()&&drive===1&&!selected){
   right=id===17||id===8;
   x=right?w-bw-margin:margin;
   y=clamp(h*(id===18?.68:id===17?.39:.17)-bh/2,minY,maxY);
  }
  if(!big&&mode==='whole'&&id===2)y=minY;
  if(right&&x+bw>w-78&&y+bh>h-154)y=h-154-bh;
  if(!right&&x<86&&y+bh>h-90)y=h-90-bh;
  for(let tries=0;tries<3;tries++){
   const other=used.find(a=>x+bw+10>a.x&&x<a.x+a.bw+10&&Math.abs(y-a.y)<bh+8);
   if(!other)break;
   y=other.y+bh+12<=maxY?other.y+bh+12:other.y-bh-12;
  }
  if(y<minY||y>maxY||used.some(a=>Math.abs(y-a.y)<bh+7&&Math.abs(x-a.x)<bw+8)){hide();continue}
  used.push({x,y,bw});btn.style.visibility='visible';g.style.display='';
  btn.style.left=Math.round(x)+'px';btn.style.top=Math.round(y)+'px';
  const ex=right?x:x+bw,ey=y+bh/2,mid=ex+(right?-1:1)*Math.min(Math.abs(p.x-ex)*.45,big?39:15);
  g.children[0].setAttribute('d','M'+p.x+' '+p.y+'L'+mid+' '+ey+'H'+ex);
  g.children[1].setAttribute('cx',p.x);g.children[1].setAttribute('cy',p.y);
 }
}
function resize(){
 stage.resize();if(autoView&&!move)stage.takePose(pose());dirty=true;
}
resize();sync();playUI();stage.takePose(pose());orbit.update();
new ResizeObserver(resize).observe($('#view'));
if(location.hash==='#run')change('run');
else if(location.hash==='#cables')motorView(3);
else if(location.hash==='#motor')motorView(0);
else if(location.hash==='#pcb')change('pcb');
else if(!reduce){
 spread=.14;cam.position.applyAxisAngle(cam.up,-.21);fly(1.05);
}
function draw(now){
 // The first RAF timestamp can predate synchronous shader compilation.
 const dt=lastTime===undefined?0:clamp((now-lastTime)/1000,0,.14);lastTime=now;
 if(playing&&running()){
  t=Math.min(8,t+8*dt*speed/jobs[pattern].duration);
  if(t>=8){playing=false;playUI()}
  sync();dirty=true;
 }else if(playing&&motorMode()){
  t=(t+dt*speed)%8;sync();dirty=true;
 }else if(playing){
  const end=single?displayStep:8;
  t=Math.min(end,t+dt*speed/3.55);
  if(t>=end){playing=false;single=false;playUI()}
  sync();dirty=true;
 }
 if(Math.abs(spread-targetSpread)>.00005){
  spread=reduce?targetSpread:spread+(targetSpread-spread)*(1-Math.exp(-dt*7));
  if(Math.abs(spread-targetSpread)<.0001)spread=targetSpread;
  dirty=true;
 }
 if(move){
  move.elapsed+=dt;
  const f=ease(move.elapsed/move.duration),goal=pose();
  const dest=move.pos.clone().lerp(goal.pos,f);
  const target=move.target.clone().lerp(goal.target,f);
  // Interpolate distance separately to avoid cutting through the assembly.
  dest.sub(target).setLength((1-f)*move.pos.distanceTo(move.target)+f*goal.pos.distanceTo(goal.target)).add(target);
  stage.takePose({pos:dest,target});
  if(f===1)move=null;dirty=true;
 }else if(autoView&&dirty){
  stage.takePose(stage.frame(mode,t,spread,bare,drive,selected,runView));
 }
 orbit.update(dt);
 if(dirty){
  const run=running()?sample(jobs[pattern],t):null;
  if(run)updatePanel(run,playing);
  stage.arrange(mode,t,spread,hardware,bare,drive,selected,run,runView,seeThrough);
  stage.render();labels();dirty=false;
  $('#loader').hidden=true;
 }
 requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
