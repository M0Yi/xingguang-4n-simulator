import assert from 'node:assert/strict';
import {jobs,sample,trace} from './paths.js';

// Test the actual timeline, including partial strokes and non-marking travel.
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} ≠ ${b}`);
for(const job of jobs){
 let span=.72,prev=sample(job,0),length=0,transfers=0;
 const get=time=>sample(job,8*time/job.duration);
 for(const s of job.segments){
  const pos=get(s.begin),mid=get(s.begin+s.duration*.5),end=get(s.begin+s.duration);
  near(s.begin,span);span+=s.duration;
  assert.equal(mid.on,s.on);
  near(pos.x,s.x);near(pos.y,s.y);
  near(end.x,s.x+s.ux*s.length);near(end.y,s.y+s.uy*s.length);
  near(.5*s.duration*(s.enter+s.exit),s.length);
  if(s.on)length+=s.length;else transfers++;
 }
 near(span,job.finish);
 for(let k=1;k<=4000;k++){
  const state=sample(job,k/500);
  assert(state.dx>=-1e-8&&state.dx<=34&&state.dy<=1e-8&&state.dy>=-25);
  assert(state.angle>prev.angle);
  if(k%29===0){
   let x=0,y=0,drawn=0;
   trace({beginPath(){},moveTo(a,b){x=a;y=b},lineTo(a,b){drawn+=Math.hypot(a-x,b-y);x=a;y=b}},job,state);
   if(state.on){near(state.x,x);near(state.y,y)}
   if(state.time>=job.finish)near(length,drawn);
   assert.deepEqual(state,get(state.time));
  }
  prev=state;
 }
 assert(!prev.on&&!prev.fan);near(prev.dx,0);near(prev.dy,0);
 assert(transfers>0&&length>0);
 console.log(job.name,job.duration.toFixed(2)+' s',job.strokes.length+' strokes',job.segments.length+' moves, passed');
}
