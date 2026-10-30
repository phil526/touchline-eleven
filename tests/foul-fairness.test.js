import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,stepMatch,neutralInput} from '../shared/simulation.js';
import {challengeContacts,cleanStandingChallenge} from '../shared/rules.js';

function fixture({ai=false,x=-1.2,z=0,facing=0}={}) {
  const s=createMatch({humans:[true,!ai],seed:1972});s.phase='playing';
  for(const p of s.players)Object.assign(p,{x:-35+p.slot*3,z:p.team?29:-29,vx:0,vz:0,cooldown:100});
  const owner=s.players[9],defender=s.players[13];
  Object.assign(owner,{x:0,z:0,facing:0,cooldown:0});
  Object.assign(defender,{x,z,facing,cooldown:0});
  s.selected=[9,13];Object.assign(s.ball,{x:.7,y:.11,z:0,owner:9,state:'controlled',lastTouch:9,vx:0,vy:0,vz:0});
  return {s,owner,defender};
}
const tick=(s,input={})=>stepMatch(s,[neutralInput(),{...neutralInput(),...input}]);

test('glancing standing and sliding contact plays on without stealing the ball',()=>{
  for(const slide of [false,true]){
    const {s}=fixture({x:slide?-2:-1,z:slide?.46:.37});
    tick(s,slide?{slide:true,mx:1}:{tackle:true});
    for(let i=0;i<35&&s.phase==='playing';i++)tick(s);
    assert.equal(s.phase,'playing');assert.equal(s.stats.fouls[1],0);
    assert.equal(s.stats.tackles[1],0);assert.equal(s.ball.owner,9);
  }
});

test('near-simultaneous ball contact has a bounded distance tolerance at different sweep lengths',()=>{
  for(const length of [1,2,4]){
    const {s,owner,defender}=fixture();Object.assign(owner,{x:0,z:.24});
    Object.assign(s.ball,{owner:null,x:-.004,z:-.24});
    const start={x:-length,z:0},end={x:length,z:0};
    const marginal=challengeContacts(s,defender,start,end);
    assert.ok(marginal.ballTime>marginal.opponentTime);assert.equal(marginal.ballFirst,true);
    s.ball.x=.12;
    assert.equal(challengeContacts(s,defender,start,end).ballFirst,false);
  }
});

test('clear trips still award free kicks and penalties with attributed incident metadata',()=>{
  for(const slide of [false,true])for(const penalty of [false,true]){
    const {s,owner,defender}=fixture({x:slide?-2:-.9});
    if(penalty){owner.x+=43;defender.x+=43;s.ball.x+=43;}
    tick(s,slide?{slide:true,mx:1}:{tackle:true});
    for(let i=0;i<40&&s.phase==='playing';i++)tick(s);
    assert.equal(s.restart.type,penalty?'penalty':'freeKick');
    assert.match(s.restart.reason,/from behind.*before the ball/);
    assert.deepEqual(s.restart.foul,{offenderId:13,victimId:9,offender:13,victim:9,x:owner.x,z:owner.z,kind:slide?'slideBehind':'trip',label:slide?'Slide from behind':'Trip from behind',challengeKind:slide?'slide':'standing',fromBehind:true});
    const copy=JSON.parse(JSON.stringify(s));assert.deepEqual(copy.restart.foul,s.restart.foul);
    assert.equal(s.stats.fouls[1],1);
  }
});

test('AI only sees a clean tackle when the ball is exposed, low and ahead of its foot',()=>{
  const {s,defender}=fixture({x:1.5,facing:Math.PI});
  assert.equal(cleanStandingChallenge(s,defender),true);
  defender.x=-1.2;defender.facing=0;assert.equal(cleanStandingChallenge(s,defender),false);
  defender.x=1.5;defender.facing=Math.PI;s.ball.y=1;assert.equal(cleanStandingChallenge(s,defender),false);
  s.ball.y=.11;defender.facing=0;assert.equal(cleanStandingChallenge(s,defender),false);
});

test('AI jockeys around a shielding body instead of attempting a blocked tackle',()=>{
  const {s,defender}=fixture({ai:true});
  stepMatch(s,[{...neutralInput(),jockey:true},null]);
  assert.equal(s.phase,'playing');assert.equal(s.stats.fouls[1],0);assert.equal(defender.aiChallenge,null);
  assert.notEqual(defender.anim,'tackle');assert.ok(Number.isFinite(defender.defensiveFacing));
  assert.ok(Math.abs(defender.targetZ)>.3);assert.ok(defender.targetX<0);
});

test('AI commits before striking, can win an exposed ball and can genuinely foul if the carrier turns',()=>{
  for(const turn of [false,true]){
    const {s,owner,defender}=fixture({ai:true,x:1.5,facing:Math.PI});
    stepMatch(s,[neutralInput(),null]);
    assert.ok(defender.aiChallenge?.remaining>0);assert.equal(s.stats.tackles[1],0);
    for(let i=0;i<15&&defender.aiChallenge?.remaining>.045;i++)stepMatch(s,[neutralInput(),null]);
    assert.ok(defender.aiChallenge);
    if(turn){owner.x=.6;owner.facing=Math.PI;s.ball.x=.1;}
    for(let i=0;i<20&&s.phase==='playing'&&s.stats.tackles[1]===0;i++)stepMatch(s,[neutralInput(),null]);
    if(turn){assert.equal(s.phase,'restart');assert.equal(s.stats.fouls[1],1);}
    else {assert.equal(s.stats.tackles[1],1);assert.equal(s.stats.fouls[1],0);}
  }
});

test('switching to a defender cancels their queued AI tackle',()=>{
  const {s,defender}=fixture({ai:true,x:1.5,facing:Math.PI});
  stepMatch(s,[neutralInput(),null]);assert.ok(defender.aiChallenge);
  s.options.humans[1]=true;
  for(let i=0;i<20;i++)tick(s);
  assert.equal(defender.aiChallenge,null);assert.equal(s.stats.tackles[1],0);assert.equal(s.stats.fouls[1],0);
});
