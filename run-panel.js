import {trace,jobs} from './paths.js';

const $=s=>document.querySelector(s);
const number=v=>Math.abs(v).toFixed(1).padStart(4,'0');
function clock(t){
 const n=Math.round(t);
 return [Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':');
}
export function runPanel(){
 const panel=$('#runPanel'),canvas=$('#toolpath'),g=canvas.getContext('2d');
 const phase=$('#phase'),laser=$('#powerState'),fan=$('#fanState');
 const axis=$('#coordinates'),elapsed=$('#elapsed');
 const tabs=[...panel.querySelectorAll('[data-pattern]')];
 let prev=null;
 function plot(state){
  const {x,y,job,on}=state;
  const scale=canvas.width/40;
  g.save();g.setTransform(scale,0,0,-scale,3*scale,28*scale);
  g.fillStyle='#f6f7f8';g.fillRect(-3,-3,40,31);
  g.strokeStyle='#dfe3e6';g.lineWidth=.075;g.beginPath();
  for(let i=0;i<=34;i+=2){g.moveTo(i,0);g.lineTo(i,25)}
  for(let j=0;j<=25;j+=2){g.moveTo(0,j);g.lineTo(34,j)}
  g.stroke();
  g.strokeStyle='#d4d9dd';g.strokeRect(0,0,34,25);
  g.lineCap=g.lineJoin='round';
  trace(g,job);g.strokeStyle='#b2bac2';g.lineWidth=.28;g.stroke();
  trace(g,job,state);g.strokeStyle='#252d34';g.lineWidth=.43;g.stroke();
  const color=on?'#e84617':'#45759c';
  g.strokeStyle=color;g.lineWidth=.095;g.globalAlpha=.6;
  g.beginPath();g.moveTo(x,0);g.lineTo(x,25);g.moveTo(0,y);g.lineTo(34,y);g.stroke();
  g.globalAlpha=1;g.beginPath();g.arc(x,y,.72,0,Math.PI*2);
  g.fillStyle=color;g.fill();g.lineWidth=.23;g.strokeStyle='#fff';g.stroke();
  g.restore();
 }
 return (state,playing)=>{
  const {job,time,on,phase:label}=state;
  if(prev?.job!==job){
   tabs.forEach((b,i)=>b.setAttribute('aria-pressed',jobs[i]===job));
  }
  if(prev?.job!==job||time!==prev.time)plot(state);
  prev=state;
  const set=(el,value)=>{if(el.textContent!==value)el.textContent=value};
  const ended=time>=job.duration;
  set(phase,ended?label:!playing?time?'已暂停':'准备就绪':label);
  set(laser,on?'出光':label==='空移中'||label==='回到起点'?'空移':'关闭');
  set(fan,ended||!time&&!playing?'静止':!playing?'已暂停':label==='风扇减速'?'减速中':'转动中');
  panel.classList.toggle('marking',on);
  laser.classList.toggle('on',on);fan.classList.toggle('on',playing&&!ended);
  set(axis,'X '+number(state.x)+'   Y '+number(state.y)+' mm');
  set(elapsed,clock(time)+' / '+clock(job.duration));
 };
}
