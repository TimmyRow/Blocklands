import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const browser=await chromium.launch({headless:true,args:['--enable-webgl']});
const context=await browser.newContext({viewport:{width:393,height:851},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
const cdp=await context.newCDPSession(page),points=new Map();
async function down(id,x,y){points.set(id,{id,x,y,radiusX:5,radiusY:5,force:1});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...points.values()]});}
async function move(id,x,y){Object.assign(points.get(id),{x,y});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[...points.values()]});}
async function up(id){const point=points.get(id);points.delete(id);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[point]});}
async function center(selector){const r=await page.locator(selector).boundingBox();assert.ok(r,selector);return {x:r.x+r.width/2,y:r.y+r.height/2};}
async function press(id,selector){const p=await center(selector);await down(id,p.x,p.y);}
async function shot(name){await page.screenshot({path:'test-results/mobile-'+name+'.png'});}
async function fits(){assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
fs.mkdirSync('test-results',{recursive:true});
try{
 await page.goto('http://127.0.0.1:5187/?qa');await page.waitForFunction(()=>window.__game);
 assert.equal(await page.evaluate(()=>__game.touch.enabled),true);await fits();await shot('title');
 await page.tap('#play');await page.waitForSelector('#pause:not(.hidden)');await page.tap('#resume');
 assert.equal(await page.evaluate(()=>document.pointerLockElement),null);assert.equal(await page.evaluate(()=>__game.screen),'play');
 await page.evaluate(()=>{const g=__game.game;g.mobs=[];g.time=240;for(let x=60;x<71;x++)for(let z=30;z<59;z++){for(let y=29;y<40;y++)g.world.set(x,y,z,0);g.world.set(x,29,z,3);}Object.assign(g.player,{x:64.5,y:30.005,z:54.5,yaw:0,pitch:0,vy:0,grounded:true});});
 await shot('portrait');
 const pad=await center('#touch-pad');await down(1,pad.x,pad.y-42);await down(2,245,250);await move(2,280,265);await press(3,'#touch-jump');
 await page.waitForFunction(()=>__game.game.player.y>30.25&&__game.game.player.z<54.4);
 assert.ok(await page.evaluate(()=>__game.game.player.yaw<-.1));
 await up(3);await up(2);assert.equal(await page.evaluate(()=>__game.touch.keys.has('KeyW')),true);await up(1);assert.equal(await page.evaluate(()=>__game.touch.keys.size),0);
 console.log('PASS simultaneous real touch movement, camera look, and jump; independent releases');
 await page.tap('#touch-sprint');assert.equal(await page.getAttribute('#touch-sprint','aria-pressed'),'true');
 await press(1,'#touch-mine');await press(2,'#touch-pause');await up(2);await up(1);await page.waitForSelector('#pause:not(.hidden)');
 assert.equal(await page.evaluate(()=>__game.touch.keys.size||__game.touch.mining||__game.touch.placing),false);
 await page.tap('#resume');
 await page.evaluate(()=>{const g=__game.game;Object.assign(g.player,{x:64.5,y:30.005,z:54.5,yaw:0,pitch:0,vy:0});g.world.set(64,31,51,4);g.bag=Array(36).fill(null);__game.select(0);});
 await page.waitForFunction(()=>__game.game.target?.id===4);await press(1,'#touch-mine');await page.waitForFunction(()=>__game.game.world.get(64,31,51)===0,null,{timeout:20000});await up(1);
 await page.evaluate(()=>{const g=__game.game;g.world.set(64,31,51,3);g.bag[0]={id:8,n:6};__game.select(0);});await page.waitForFunction(()=>__game.game.target?.id===3);await page.tap('#touch-use');await page.waitForFunction(()=>__game.game.world.get(64,31,52)===8);
 assert.equal(await page.evaluate(()=>__game.game.bag[0].n),5);
 console.log('PASS touch mining, placement, and pause clears all held actions');
 await page.tap('#touch-inventory');await page.waitForSelector('#inventory:not(.hidden)');
 await page.tap('[data-touch-mode="split"]');await page.locator('#inv-hotbar [data-slot="0"]').tap();assert.equal(await page.evaluate(()=>__game.inv.cursor.n),3);
 await page.tap('[data-touch-mode="move"]');await page.locator('#bag [data-slot="9"]').tap();assert.equal(await page.evaluate(()=>__game.game.bag[9].n),3);
 await page.tap('[data-touch-mode="quick"]');await page.locator('#bag [data-slot="9"]').tap();assert.equal(await page.evaluate(()=>__game.game.bag[9]),null);assert.equal(await page.evaluate(()=>__game.game.bag[0].n),5);
 await page.tap('[data-touch-mode="move"]');await page.locator('#recipes').getByRole('button',{name:'Stick',exact:true}).tap();await page.tap('#craft-output');assert.equal(await page.evaluate(()=>__game.inv.cursor.id),30);
 await fits();await page.locator('#inv-title').scrollIntoViewIfNeeded();await shot('inventory');
 await page.tap('#inv-close');assert.equal(await page.evaluate(()=>__game.game.bag.some(s=>s?.id===30)),true);
 console.log('PASS touch inventory split, move, quick transfer, recipe crafting, and returning held items');
 await press(1,'#touch-jump');await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});points.clear();assert.equal(await page.evaluate(()=>__game.touch.keys.has('Space')),false);
 await down(1,pad.x,pad.y-40);await page.setViewportSize({width:851,height:393});await page.waitForTimeout(200);points.clear();await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert.equal(await page.evaluate(()=>__game.touch.keys.size),0);
 await fits();await shot('landscape');
 await page.evaluate(()=>{__game.game.mode='creative';});await page.waitForSelector('#touch-fly:not(.hidden)');await page.tap('#touch-fly');assert.equal(await page.evaluate(()=>__game.game.flying),true);await page.tap('#touch-sneak');assert.equal(await page.evaluate(()=>__game.touch.keys.has('ShiftLeft')),true);
 await page.tap('#touch-pause');await page.waitForSelector('#pause:not(.hidden)');await page.locator('#pause-worlds').tap();await page.waitForSelector('#worlds:not(.hidden)');await shot('worlds-landscape');await page.tap('#worlds-close');await page.tap('#resume');
 console.log('PASS touch cancellation, rotation reset, Creative flight, and world menu in landscape');
 await page.evaluate(()=>{__game.game.saveTimer=9.9;});await page.waitForFunction(()=>__game.game.saveTimer<1);await page.reload();await page.waitForFunction(()=>window.__game);await page.tap('#continue');await page.waitForSelector('#pause:not(.hidden)');assert.equal(await page.evaluate(()=>__game.game.world.get(64,31,52)),8);
 console.log('PASS mobile autosave and reload preserve edits');
 assert.deepEqual(errors,[]);console.log('PASS no browser errors');
}finally{await browser.close();}
