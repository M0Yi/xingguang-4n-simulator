// Local diagram coordinates. X points right and Y points up on the workpiece.
// All timings are for the illustration only. No commands are sent to hardware.
const pi=Math.PI;
function arc(x,y,r,a=0,b=2*pi,n=64){
 return Array.from({length:n+1},(_,i)=>[x+r*Math.cos(a+(b-a)*i/n),y+r*Math.sin(a+(b-a)*i/n)]);
}
function star(x,y,r){
 return Array.from({length:9},(_,i)=>{
  const k=i%2?r*.28:r;
  return [x+k*Math.cos(i*pi/4),y+k*Math.sin(i*pi/4)];
 });
}
const mountain=[
 [[1.9,8],[10.8,19.1],[16,12.8],[21,17.6],[32.1,8],[1.9,8]],
 [[7.8,15.35],[10,14.45],[11.3,15.62],[13.7,15.57]],
 [[16,12.8],[18.9,9.45]],
 [[18.7,15.39],[20.6,14.8],[22,15.5],[24.6,14.48]],
 arc(16.55,19.7,2.22),
 [[22.7,21],[24.6,21]],[[26.1,20],[29.6,20]],
 [[29,5.95],[16,5.95]],[[14,5.95],[5,5.95]],
 [[9,4.04],[23,4.04]],[[18.9,2.2],[14.2,2.2]]
];
function orbit(a,b,n){
 return Array.from({length:n+1},(_,i)=>{
  const t=a+(b-a)*i/n,x=15.45*Math.cos(t),y=2.28*Math.sin(t);
  return [17+x*.915-y*.403,12.5+x*.403+y*.915];
 });
}
const planet=[
 arc(17,12.5,8.4,.25,pi+.51,75),
 arc(17,12.5,8.4,pi+.75,2*pi-.015,50),
 orbit(pi-.96,2*pi+.96,128),
 star(5.35,17.8,2.55),star(26.4,4.7,2.16),star(28.4,12.45,1.27),
 arc(17,12.5,6.7,1.94,2.69,18)
];
const bloom=[Array.from({length:401},(_,i)=>{
 const theta=2*pi*i/400,r=8.15+2.9*Math.cos(10*theta);
 return [17+r*Math.cos(theta),12.5+r*Math.sin(theta)];
}),Array.from({length:321},(_,i)=>{
 const theta=2*pi*i/320,r=5.3+2.35*Math.cos(10*theta);
 return [17+r*Math.cos(theta),12.5+r*Math.sin(theta)];
}),arc(17,12.5,1.4),star(3.4,12.5,1.7),star(30.6,12.5,1.7)];

// Each stroke is broken into small straight moves. Limit speed at bends,
// then propagate acceleration and braking limits both ways along the stroke.
const launch=.72,coast=1.25;
export function plan(name,strokes){
 const segments=[],home=[0,25];
 let elapsed=launch,position=home;
 function move(line,on,stroke){
  const first=segments.length;
  for(const to of line){
   const x=to[0]-position[0],y=to[1]-position[1],length=Math.hypot(x,y);
   if(length<.0001)continue;
   const count=Math.max(2,Math.ceil(length/(on?.58:1.2)));
   for(let i=0;i<count;i++){
    segments.push({x:position[0]+x*i/count,y:position[1]+y*i/count,
     ux:x/length,uy:y/length,length:length/count,on,stroke});
   }
   position=to;
  }
  const limit=on?10:34,acceleration=on?92:155;
  let speed=0;
  for(let i=first;i<segments.length;i++){
   const s=segments[i],n=segments[i+1];
   const dot=n?s.ux*n.ux+s.uy*n.uy:-1;
   const bend=Math.sqrt(Math.max(0,(1+dot)/2));
   const corner=Math.sqrt(.16*acceleration*bend/Math.max(1-bend,.00001));
   speed=s.exit=Math.min(limit,corner,Math.sqrt(speed*speed+2*acceleration*s.length));
  }
  for(let i=segments.length-1;i>first;i--){
   const s=segments[i],prev=segments[i-1];
   prev.exit=Math.min(prev.exit,Math.sqrt(s.exit*s.exit+2*acceleration*s.length));
  }
  for(let i=first;i<segments.length;i++){
   const s=segments[i];
   s.enter=i===first?0:segments[i-1].exit;
   s.begin=elapsed;
   s.duration=2*s.length/(s.exit+s.enter);
   elapsed+=s.duration;
  }
 }
 strokes.forEach((line,i)=>{move([line[0]],false,i);move(line.slice(1),true,i)});
 move([home],false,strokes.length);
 return {name,strokes,segments,finish:elapsed,duration:elapsed+coast};
}
export const jobs=[plan('山水',mountain),plan('星环',planet),plan('繁花',bloom)];
export function sample(job,t){
 const {segments:list,finish,duration}=job;
 const time=duration*Math.min(1,Math.max(0,t/8));
 let lo=0,hi=list.length;
 while(lo<hi){
  const m=(lo+hi)>>1;
  if(list[m].begin+list[m].duration<=time)lo=m+1;else hi=m;
 }
 const segment=list[lo],working=time>=launch&&time<finish;
 const on=working&&!!segment?.on;
 let x=0,y=25;
 if(working&&segment){
  const s=segment,dt=time-s.begin;
  const d=dt*(s.enter+(s.exit-s.enter)*.5*dt/s.duration);
  x=s.x+s.ux*d;y=s.y+s.uy*d;
 }
 // Integrate angular speed analytically so seeking backwards is deterministic.
 const decel=Math.max(0,time-finish);
 const turns=time<launch?time*time/(2*launch):time-launch*.5-decel*decel/(2*coast);
 const phase=time<launch?'风扇启动':on?'雕刻中':working?(segment?.stroke===job.strokes.length?'回到起点':'空移中'):time<duration?'风扇减速':'雕刻完成';
 return {job,x,y,dx:x,dy:y-25,time,phase,on,index:lo,angle:turns*2*pi*1.12,fan:time>0&&time<duration};
}
// Draw only the portion already visited. A new moveTo prevents transfer marks.
export function trace(ctx,job,state){
 ctx.beginPath();
 if(!state){
  for(const line of job.strokes){ctx.moveTo(...line[0]);for(const pt of line.slice(1))ctx.lineTo(...pt)}
  return;
 }
 const list=job.segments;
 for(let i=0;i<=state.index&&i<list.length;i++){
  const s=list[i];
  if(!s.on)continue;
  if(!list[i-1]?.on)ctx.moveTo(s.x,s.y);
  if(i===state.index)ctx.lineTo(state.x,state.y);
  else ctx.lineTo(s.x+s.ux*s.length,s.y+s.uy*s.length);
 }
}
