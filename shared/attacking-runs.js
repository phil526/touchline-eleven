import {attackDirection} from './rules.js';
import {clamp} from './math.js';

// Assign stable, distinct jobs as a wide carrier enters the final third.
// These are movement targets, never teleports or automatic passes.
export function createBoxRuns(s,owner) {
  const dir=attackDirection(s,owner.team),x=owner.x*dir,z=owner.z*dir;
  if(s.phase!=='playing'||owner.role==='GK'||x<24||Math.abs(z)<16)return null;
  const side=Math.sign(z),base=owner.team*11,used=new Set([owner.id]);
  const take=slots=>{const id=slots.map(slot=>base+slot).find(id=>!used.has(id)&&s.players[id]);if(id!==undefined)used.add(id);return id;};
  const near=take([9,side<0?8:10,side<0?10:8]);
  const far=take([side<0?10:8,9,side<0?8:10]);
  const cutback=take([side<0?7:6,side<0?6:7]);
  const conservative=s.options.tactics[owner.team]==='defensive';
  const roles=[
    {id:near,role:'near-post',x:clamp(x+5,38,46),z:side*4.8},
    {id:far,role:'far-post',x:clamp(x+3,36,44.5),z:-side*6.2},
    {id:cutback,role:'cutback',x:clamp(x-8,28,conservative?34:39),z:-side*1.6}
  ].filter(r=>r.id!==undefined).map(r=>({...r,x:r.x*dir,z:r.z*dir}));
  return {team:owner.team,owner:owner.id,half:s.half,side,roles,releasedAt:null};
}

export function updateAttackingRuns(s) {
  s.attackSupport??=[null,null];
  const owner=s.ball.owner===null?null:s.players[s.ball.owner];
  for(let team=0;team<2;team++) {
    const plan=s.attackSupport[team];
    if(s.phase!=='playing'){s.attackSupport[team]=null;continue;}
    if(owner){s.attackSupport[team]=owner.team===team?createBoxRuns(s,owner):null;continue;}
    if(!plan)continue;
    if(plan.half!==s.half||s.passTeam!==team||s.players[s.ball.lastTouch]?.team!==team||s.ball.lastShot){s.attackSupport[team]=null;continue;}
    plan.releasedAt??=s.tick;
    if(s.tick-plan.releasedAt>144)s.attackSupport[team]=null;
  }
}

export function attackingRunTarget(s,p) {
  const plan=s.attackSupport?.[p.team];
  if(!plan||s.phase!=='playing'||plan.half!==s.half)return null;
  const owner=s.ball.owner===null?null:s.players[s.ball.owner];
  const flight=!owner&&s.passTeam===p.team&&s.players[s.ball.lastTouch]?.team===p.team&&!s.ball.lastShot&&
    (plan.releasedAt===null||s.tick-plan.releasedAt<=144);
  if(!flight&&owner?.id!==plan.owner)return null;
  const run=plan.roles.find(r=>r.id===p.id);if(!run)return null;
  if(flight)return {...run,sprint:true};
  const dir=attackDirection(s,p.team),defenders=s.players.filter(q=>q.team!==p.team).map(q=>q.x*dir).sort((a,b)=>b-a);
  const line=Math.max(0,s.ball.x*dir,defenders[1]??0);
  const margin=.9+Math.max(0,p.vx*dir)*.1;
  const x=Math.min(run.x*dir,line-margin)*dir;
  return {...run,x,sprint:(line-p.x*dir)>3&&Math.hypot(x-p.x,run.z-p.z)>5};
}
