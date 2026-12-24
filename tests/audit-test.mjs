import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {drillCalc,drillGeometry,canCopyDrill} from '../docs/v21/drill.mjs'
import {readLength,parseMaxRpm} from '../docs/v21/calc.mjs'
import {calc,defaults,materials} from '../docs/v21/mill.mjs'
import {sources,materialLinks} from '../docs/v21/sources.mjs'
const run=(s,max=24000)=>calc({...defaults(),...s},max)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b)
const own={mode:'own',units:'rpm',rated:'12000',charge:'720',ap:'.5'}
test('Drill through stock and collision envelope',()=>{
 const g={point:90,thickness:5,exit:.25,flute:8,reach:9}
 near(drillGeometry(4,g).travel,7.25)
 near(drillGeometry(4.4,{...g,point:118}).tip,2.2/Math.tan(59*Math.PI/180))
 for(const patch of [{point:0},{point:180},{exit:-1},{thickness:NaN},{reach:7.25},{flute:7},{flute:9.1},{point:null},{point:1e-40}])assert.ok(drillGeometry(4,{...g,...patch}).error)
 assert.deepEqual(drillGeometry(4),{})
})
test('CoreHog CFRP-002 exact imperial columns, no inheritance by Amana',()=>{
 const s={group:'carbon',mat:'cfrp',rasp:'core',kind:'burr',cool:'vac',seriesOK:true,extraction:true,machine:'medium',step:'.5'}
 for(const mat of ['cfrp','gfrp'])for(const [i,d] of [3.175,6.35,9.525,12.7,19.05].entries())for(const task of ['side','slot']){
  const side=task==='side',q={...s,task,cut:task,mat,d:String(d)}
  const r=run(q)
  assert.deepEqual(r.issues,[])
  assert.equal(r.n,(side?[18000,18000,18000,18000,15000]:[18000,18000,17250,15000,12000])[i])
  near(r.ae,d*(side?.5:1))
  near(r.vf,25.4*(side?[70,90,120,150,150]:[20,30,80,100,100])[i])
  for(const bad of [{mat:'fr4'},{seriesOK:false},{extraction:false},{step:String(d+.001)},{entry:'axial',allowed:true,ramp:'20'},{machine:'light'},{cool:'air'},{d:'3.17499'}])assert.ok(run({...q,...bad}).issues.length)
 }
})
test('Strict input, incompatible jobs and stale parameters',()=>{
 for(const d of ['-1','0','1e6','NaN','1.2,3','4 5','Infinity','0.0000000001','9'.repeat(400),'2<b>'])assert.ok(run({...own,d}).invalid)
 for(const f of ['min','rated','toolMax'])assert.ok(run({...own,[f]:'1000,1'}).invalid)
 for(const bad of [{kind:'straight'},{task:'engrave'},{mat:'cfrp'},{machine:'bad'},{entry:'unknown'},{units:'wrong'},{mode:'bad'},{cut:'side'},{coat:'foo'},{group:'other'}])assert.ok(run({...own,...bad}).invalid)
 assert.equal(readLength(',5'),.5);assert.equal(readLength('4,4'),4.4)
 assert.equal(parseMaxRpm('24 000'),24000)
 for(const invalid of ['24 00','2,4','24000.5','1e3','-100','0','9007199254740992'])assert.ok(Number.isNaN(parseMaxRpm(invalid)))
 const r=run({...own,min:'12000',feedMax:'720',depth:'1.0000001'})
 assert.equal(r.passes,3)
 assert.ok(run({...own,min:'12000',feedMax:'719.999999'}).invalid)
 assert.ok(run({...own,depth:'1.5',reach:'1.5'}).invalid)
 assert.equal(run({...own,depth:'1.5',length:'1.5',reach:'1.6'}).passes,3)
})
test('Ball contact, V and entry components',()=>{
 const s={...own,task:'relief',cut:'side',path:'blind',kind:'ball',ae:'.1',d:'6',depth:'1.5',ap:'1'}
 const b=run(s)
 near(b.effective,2*Math.sqrt(.75*5.25));near(b.localSpeed,b.effective*Math.PI*12)
 assert.ok(run({...s,ae:'5.8'}).issues.length)
 const v=run({...own,task:'engrave',path:'blind',kind:'v',tip:'0,1',included:'90',depth:'1'})
 near(v.ae,2.1);near(v.actual,2.1*Math.PI*12)
 for(const angle of ['0','90','-1','xx','0.000000000001'])assert.ok(run({...own,entry:'ramp',angle,allowed:true,ramp:'55'}).issues.length)
})
test('Drill mode equivalence and limits',()=>{
 const q={d:4.4,tool:'hss',mat:'al',manual:true,rated:3500,rate:245,fn:.07,vc:3500*Math.PI*4.4/1000,maxRpm:3000}
 for(const mode of ['vc','rpm','feed']){
  const a=drillCalc({...q,mode});near(a.vf,210);near(a.fn,.07)
  for(const patch of [{minRpm:3001},{d:0},{d:1e-18},{maxFeedZ:0},{minRpm:1.5},{maxRpm:0}])assert.ok(!canCopyDrill(drillCalc({...q,mode,...patch})))
 }
})
test('Source links and catalogue consent',()=>{
 for(const [, ,url] of Object.values(sources))assert.equal(new URL(url).protocol,'https:')
 for(const [,m] of Object.values(materials))for(const mat in m)assert.match(materialLinks(mat),/href="https:/)
 for(const q of [{task:'side',cut:'side',coat:'bare',step:'.1'},{group:'wood',kind:'up',mat:'ply',coat:'naco',cool:'vac'},{mat:'alu',coat:'bare',machine:'rigid',cool:'wet'}]){
  assert.ok(run(q).issues.length);assert.deepEqual(run({...q,seriesOK:true}).issues,[])
 }
})
test('All tabulated NS TOOL diameters preserve paired n and F for standard engagement',()=>{
 const base={machine:'rigid',seriesOK:true,cool:'wet',coat:'mg',group:'steel',kind:'steel'}
 let rows=0
 for(const [z,ds] of [[2,[.1,.2,.3,.4,.5,.8,1,1.5,2,2.5,3,3.5,4,5,6,7,8,9,10,11,12]],[4,[1,2,3,4,5,6,7,8,9,10,12,14,15,16,18,20]]]){
  for(const mat of ['steel','alloy','inox'])for(const d of ds)for(const cut of ['slot','side']){
   const c=run({...base,mat,d:String(d),z:String(z),cut,task:cut},60000)
   if(z===4&&cut==='slot'||cut==='side'&&d<.3){assert.ok(c.invalid);continue}
   assert.equal(c.ref.id,'ns');near(c.n,c.profile.n);near(c.vf,c.profile.f)
   if(c.actual<c.profile.vcMin)assert.ok(c.issues.length)
   else assert.deepEqual(c.issues,[])
   rows++
  }
 }
 for(const d of [1,1.5,2,2.5,3,4,5,6,7,8,9,10,11,12])for(const cut of ['slot','side']){
  const c=run({...base,group:'nonferrous',kind:'alu',mat:'alu',coat:'bare',d:String(d),cut,task:cut})
  assert.deepEqual(c.issues,[]);near(c.vf,c.profile.f);near(c.ae,d*(cut==='side'?.2:1));rows++
 }
 assert.equal(rows,196)
})
test('O-flute SKU maps to correct inch diameter in both directions',()=>{
 for(const kind of ['down','o'])for(const [d,suffix] of [['3.175','06'],['4.7625','08'],['6.35','02']]){
  const a=run({kind,d,z:'1',coat:'zrn',seriesOK:true,cool:'mql'})
  assert.deepEqual(a.issues,[]);assert.ok(a.ref.label.includes((kind==='o'?'514':'515')+suffix+'-Z'))
 }
})
