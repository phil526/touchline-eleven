import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,stepMatch,neutralInput} from '../shared/simulation.js';
import {attackDirection} from '../shared/rules.js';
import {createBoxRuns,updateAttackingRuns,attackingRunTarget} from '../shared/attacking-runs.js';
import {formationTarget,selectPressers} from '../shared/ai.js';
import {startOneTwo,oneTwoTarget} from '../shared/one-two.js';

function setup(team=0,half=1,side=-1,slot=side<0?8:10){
 const s=createMatch({humans:[true,true]});s.phase='playing';s.half=half;
 const dir=attackDirection(s,team);
 for(const p of s.players)Object.assign(p,{x:(p.team===team?28:44)*dir,z:(p.slot-5)*5*dir,vx:0,vz:0,cooldown:100,actionTime:0});
 const owner=s.players[team*11+slot];Object.assign(owner,{x:43*dir,z:side*24*dir,facing:dir>0?0:Math.PI,cooldown:0});
 s.selected[team]=owner.id;Object.assign(s.ball,{x:owner.x+.4*dir,z:owner.z,y:.11,owner:owner.id,state:'controlled',lastTouch:owner.id});
 updateAttackingRuns(s);return {s,owner,dir};
}

test('either wing and either end assign distinct near, far and cutback runs with midfield cover',()=>{
 for(const team of [0,1])for(const half of [1,2])for(const side of [-1,1]){
  const {s,owner,dir}=setup(team,half,side),plan=s.attackSupport[team];
  assert.equal(new Set(plan.roles.map(r=>r.id)).size,3);assert.ok(plan.roles.every(r=>r.id!==owner.id));
  const [near,far,cut]=plan.roles.map(r=>attackingRunTarget(s,s.players[r.id]));
  assert.ok(near.z*dir*side>3);assert.ok(far.z*dir*side<-5);
  assert.ok(cut.x*dir<near.x*dir-5&&Math.abs(cut.z)<3);
  const pressers=selectPressers(s),cover=s.players.filter(p=>p.team===team&&[5,6,7].includes(p.slot)&&!plan.roles.some(r=>r.id===p.id));
  assert.equal(cover.length,2);
  for(const p of cover)assert.ok(formationTarget(s,p,pressers).x*dir<owner.x*dir-5);
 }
});

test('a striker or midfielder carrying wide does not assign a run to themselves',()=>{
 for(const slot of [6,7,9]){const {s,owner}=setup(0,1,1,slot);assert.equal(s.attackSupport[0].roles.length,3);assert.ok(s.attackSupport[0].roles.every(r=>r.id!==owner.id));}
});

test('run targets respect the ball or second-last defender before release and continue afterwards',()=>{
 const {s,owner,dir}=setup();
 for(const p of s.players.filter(p=>p.team===1))p.x=30;
 const near=s.players[s.attackSupport[0].roles[0].id];near.vx=7;
 assert.ok(attackingRunTarget(s,near).x<=s.ball.x-1.5);
 s.ball.owner=null;s.passTeam=0;s.ball.lastTouch=owner.id;s.ball.vx=-1;s.ball.vz=15;
 s.receiver[0]=s.attackSupport[0].roles[1].id;updateAttackingRuns(s);
 assert.equal(attackingRunTarget(s,near).x,46*dir);
 const receiver=s.players[s.receiver[0]],target=formationTarget(s,receiver,selectPressers(s));
 assert.ok(target.z>s.ball.z,'the intended receiver follows the real ball flight');
 assert.equal(formationTarget(s,near,selectPressers(s)).attackingRun,'near-post');
});

test('runs clear when the carrier turns inside, possession changes, play stops or the flight expires',()=>{
 for(const change of ['inside','turnover','restart','shot','expiry']){
  const {s,owner}=setup();
  if(change==='inside')owner.z=10;
  if(change==='turnover')s.ball.owner=20;
  if(change==='restart')s.phase='restart';
  if(change==='shot'||change==='expiry'){s.ball.owner=null;s.passTeam=0;s.ball.lastTouch=owner.id;updateAttackingRuns(s);}
  if(change==='shot')s.ball.lastShot={team:0,tick:s.tick};
  if(change==='expiry')s.tick+=145;
  updateAttackingRuns(s);assert.equal(s.attackSupport[0],null,change);
 }
});

test('a requested one-two takes priority over automatic box movement',()=>{
 const {s,owner}=setup(),runner=s.players[9];startOneTwo(s,runner,owner);
 const expected=oneTwoTarget(s,runner),actual=formationTarget(s,runner,selectPressers(s));
 assert.equal(actual.x,expected.x);assert.equal(actual.z,expected.z);assert.equal(actual.attackingRun,null);
});

test('actual simulation moves runners towards separate passing options without moving the human carrier',()=>{
 const {s,owner}=setup(),ids=s.attackSupport[0].roles.map(r=>r.id),start=ids.map(id=>({...s.players[id]})),at={x:owner.x,z:owner.z};
 for(const p of s.players.filter(p=>p.team===1))Object.assign(p,{x:-30,z:29});
 for(let i=0;i<120;i++)stepMatch(s,[neutralInput(),neutralInput()]);
 assert.equal(s.ball.owner,owner.id);assert.ok(Math.hypot(owner.x-at.x,owner.z-at.z)<.01);
 for(let i=0;i<ids.length;i++){
  const p=s.players[ids[i]],r=attackingRunTarget(s,p);
  assert.ok(Math.hypot(p.x-start[i].x,p.z-start[i].z)>2);
  assert.ok(Math.hypot(p.x-r.x,p.z-r.z)<Math.hypot(start[i].x-r.x,start[i].z-r.z));
 }
 assert.equal(s.stats.passes[0],0,'the carrier still chooses when to pass');
});

test('central buildup and dead balls do not trigger box runs; defensive tactics retain a deeper cutback',()=>{
 const {s,owner}=setup();owner.x=10;assert.equal(createBoxRuns(s,owner),null);
 owner.x=43;owner.z=0;assert.equal(createBoxRuns(s,owner),null);
 owner.z=-24;s.phase='restart';assert.equal(createBoxRuns(s,owner),null);
 s.phase='playing';s.options.tactics[0]='defensive';assert.ok(createBoxRuns(s,owner).roles.find(r=>r.role==='cutback').x<=34);
});
