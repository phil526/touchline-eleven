import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {createGameServer} from '../server/index.js';
const out=resolve(process.env.QA_OUTPUT||'qa-output');await mkdir(out,{recursive:true});
const service=createGameServer({port:0});const {port}=await service.listen();
const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE,args:['--enable-unsafe-swiftshader']});
const checks=[],errors=[],mark=name=>{checks.push(name);console.log('PASS '+name);};
async function boot(viewport){
 const context=await browser.newContext({viewport,hasTouch:viewport.width<900,isMobile:viewport.width<900});
 await context.addInitScript(()=>localStorage.setItem('t11.preferences',JSON.stringify({quality:'low',master:0,shadows:false,touch:true})));
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`http://localhost:${port}/?debug=1`);await page.waitForFunction(()=>window.__T11);return {context,page};
}
async function foul(page,{awarded=0,penalty=false}={}){
 await page.evaluate(async({awarded,penalty})=>{
  await __T11.start({duration:600,humans:[true,true]});__T11.input.clear();
  const {stepMatch,neutralInput}=await import('/shared/simulation.js'),s=__T11.getState();
  s.phase='playing';s.phaseTime=0;s.restart=null;s.offside=null;
  for(const p of s.players)Object.assign(p,{x:-30+p.slot*3,z:p.team?29:-29,vx:0,vz:0,cooldown:100});
  const victim=s.players[awarded*11+9],offender=s.players[(1-awarded)*11+2],dir=awarded===0?1:-1;
  Object.assign(victim,{x:penalty?dir*43:dir*15,z:0,facing:dir>0?0:Math.PI,cooldown:0});
  Object.assign(offender,{x:victim.x-dir*.9,z:0,facing:victim.facing,cooldown:0});
  s.selected[awarded]=victim.id;s.selected[1-awarded]=offender.id;
  Object.assign(s.ball,{x:victim.x+dir*.7,z:0,y:.11,owner:victim.id,state:'controlled',lastTouch:victim.id,vx:0,vy:0,vz:0});
  const actions=[neutralInput(),neutralInput()];actions[1-awarded].tackle=true;stepMatch(s,actions);
  document.getElementById('toast').hidden=true;
 },{awarded,penalty});
 await page.waitForFunction(({awarded,penalty})=>__T11.getState().restart?.reasonCode==='foul'&&
  !document.getElementById('banner-reason').hidden&&document.getElementById('banner-title').textContent===(penalty?'PENALTY':'FREE KICK')&&
  document.getElementById('banner-top').textContent.startsWith(awarded===0?'YOUR BALL':'OPPONENT BALL'),{awarded,penalty});
}
try{
 const {page,context}=await boot({width:1366,height:900});
 await foul(page);
 assert.match(await page.locator('#banner-top').textContent(),/YOUR BALL/);
 assert.match(await page.locator('#banner-reason').textContent(),/Trip from behind:.*standing tackle.*before the ball/);
 assert.match(await page.locator('#banner-bottom').textContent(),/AIM.*PASS OR SHOOT/);
 await page.waitForFunction(()=>__T11.stats().foulMarkers.length===3);
 await page.screenshot({path:resolve(out,'foul-decision-desktop.png')});
 mark('Real foul retains named explanation, awarded team, restart controls and three pitch markers');
 await page.waitForFunction(()=>__T11.getState().phaseTime>3.3);
 assert.equal(await page.evaluate(()=>__T11.stats().foulMarkers.length),0);
 assert.equal(await page.locator('#banner-reason').isVisible(),true);
 assert.equal(await page.locator('#banner-legend').isVisible(),false);
 assert.equal(await page.evaluate(()=>__T11.getState().phase),'restart');
 await page.keyboard.press('KeyJ');await page.waitForFunction(()=>__T11.getState().phase==='playing');
 await page.waitForFunction(()=>document.getElementById('match-banner').hidden);
 assert.equal(await page.evaluate(()=>document.body.classList.contains('restart-decision')),false);
 mark('Markers expire; explanation stays while awaiting input and clears after taking the kick');
 await foul(page,{awarded:1});
 assert.match(await page.locator('#banner-top').textContent(),/OPPONENT BALL/);
 assert.match(await page.locator('#banner-bottom').textContent(),/Opponent preparing/);
 await foul(page,{penalty:true});
 assert.equal(await page.locator('#banner-title').textContent(),'PENALTY');
 assert.match(await page.locator('#banner-reason').textContent(),/before the ball/);
 assert.match(await page.locator('#banner-bottom').textContent(),/AIM/);
 await foul(page,{awarded:1,penalty:true});
 assert.match(await page.locator('#banner-top').textContent(),/OPPONENT BALL/);
 assert.match(await page.locator('#banner-bottom').textContent(),/dive/);
 assert.equal(await page.locator('#banner-reason').isVisible(),true);
 mark('Both teams and both penalty directions retain their explanation alongside relevant controls');
 await context.close();
 for(const viewport of [{width:844,height:390},{width:568,height:320}]){
  const {page:p,context:c}=await boot(viewport);
  for(const penalty of [false,true]){
   await foul(p,{penalty});
   const box=await p.locator('#match-banner').boundingBox();
   assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width&&box.y+box.height<=viewport.height);
   const shoot=await p.locator('[data-action=shoot]').boundingBox();
   assert.ok(box.x+box.width<=shoot.x||box.y+box.height<=shoot.y||box.x>=shoot.x+shoot.width||box.y>=shoot.y+shoot.height,'Decision does not cover Shoot');
   assert.equal(await p.locator('#banner-reason').isVisible(),true);
   await p.screenshot({path:resolve(out,`foul-${penalty?'penalty':'free-kick'}-phone-${viewport.width}.png`)});
  }
  mark(`${viewport.width}×${viewport.height} phone decisions fit and leave shot controls accessible`);await c.close();
 }
 assert.deepEqual(errors,[]);mark('No browser JavaScript exceptions');
 await writeFile(resolve(out,'foul-browser-report.json'),JSON.stringify({checks,errors},null,2));
}finally{await browser.close();await service.close();}
