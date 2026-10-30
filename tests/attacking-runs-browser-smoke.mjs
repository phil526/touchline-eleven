import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {createGameServer} from '../server/index.js';
const out=resolve(process.env.QA_OUTPUT||'qa-output');await mkdir(out,{recursive:true});
const service=createGameServer({port:0});const {port}=await service.listen();
const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE,args:['--enable-unsafe-swiftshader']});
const checks=[],errors=[],mark=name=>{checks.push(name);console.log('PASS '+name);};
try{
 for(const viewport of [{width:1366,height:900},{width:844,height:390}]){
  const context=await browser.newContext({viewport,hasTouch:viewport.width<900,isMobile:viewport.width<900});
  await context.addInitScript(()=>localStorage.setItem('t11.preferences',JSON.stringify({quality:'low',shadows:false,master:0,touch:true,cameraMode:'telebroadcast'})));
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://localhost:${port}/?debug=1`);await page.waitForFunction(()=>window.__T11);
  for(const side of [-1,1]){
   await page.evaluate(async side=>{
    await __T11.start({duration:600,humans:[true,true]});const s=__T11.getState();s.phase='playing';s.restart=null;s.offside=null;
    for(const p of s.players)Object.assign(p,{x:p.team?-30:28,z:p.team?29:(p.slot-5)*4,vx:0,vz:0,cooldown:100,actionTime:0});
    const id=side<0?8:10;s.selected[0]=id;Object.assign(s.players[id],{x:43,z:side*24,facing:0,cooldown:0});
    Object.assign(s.ball,{owner:id,state:'controlled',lastTouch:id,x:43.4,z:side*24,y:.11,vx:0,vy:0,vz:0});
    window.__runStart=s.tick;document.getElementById('toast').hidden=true;
   },side);
   await page.waitForFunction(()=>__T11.getState().tick-window.__runStart>180);
   const run=await page.evaluate(()=>{const s=__T11.getState();return {owner:s.ball.owner,passes:s.stats.passes[0],players:s.attackSupport[0].roles.map(r=>({...r,actual:{x:s.players[r.id].x,z:s.players[r.id].z},target:{x:s.players[r.id].targetX,z:s.players[r.id].targetZ}}))};});
   assert.equal(run.owner,side<0?8:10);assert.equal(run.passes,0);assert.equal(new Set(run.players.map(p=>p.id)).size,3);
   assert.ok(run.players[0].actual.x>35&&run.players[0].actual.z*side>1);
   assert.ok(run.players[1].actual.z*side<-3);
   assert.ok(run.players[2].target.x<run.players[0].target.x-5);
   await page.screenshot({path:resolve(out,`attacking-runs-${viewport.width}-${side<0?'left':'right'}.png`)});
   if(viewport.width>900){
    const key=side<0?'KeyS':'KeyW';await page.keyboard.down(key);await page.keyboard.press('KeyL');await page.keyboard.up(key);
    await page.waitForFunction(()=>__T11.getState().stats.passes[0]===1&&__T11.getState().attackSupport[0]?.releasedAt!==null);
    assert.equal(await page.evaluate(()=>__T11.getState().ball.owner),null);
   }
  }
  mark(`${viewport.width}×${viewport.height}: both wings produce separate near-post, far-post and cutback movement`);await context.close();
 }
 mark('Actual keyboard crosses preserve supporting runs after release');assert.deepEqual(errors,[]);mark('No browser JavaScript exceptions');
 await writeFile(resolve(out,'attacking-runs-browser-report.json'),JSON.stringify({checks,errors},null,2));
}finally{await browser.close();await service.close();}
