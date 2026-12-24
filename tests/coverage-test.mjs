import {test} from 'node:test'
import assert from 'node:assert/strict'
import {defaults,calc,toolsFor,materials,autoZ,machines} from '../docs/v21/mill.mjs'
import {jobList,setTask,presets,confirmation,special} from '../docs/v21/jobs.mjs'
import {recommended,recommendations} from '../docs/v21/finishes.mjs'
import {atlas,shapeKey} from '../docs/v21/atlas.mjs'
import {advice} from '../docs/v21/advice.mjs'
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8, x+' != '+y)
function job(group,mat,task){
 const s={...defaults(),group,mat,cool:['wood','carbon'].includes(group)?'vac':group==='steel'?'wet':'air'}
 setTask(s,task)
 s.kind=toolsFor(s)[0];s.z=autoZ(s)
 return s
}
const run=(s,params={})=>calc(Object.freeze({...s,...params}),24000)
test('Every guide shape is recommended on a reachable job, with valid manual calculation',()=>{
 const seen=new Set()
 let total=0
 for(const [g,[,list]] of Object.entries(materials))for(const mat of Object.keys(list)){
  for(const key of Object.keys(jobList({group:g,mat}))){
   for(const edge of key==='slot'&&g==='wood'?['top','both','none']:['none']){
    const s=job(g,mat,key)
    s.edge=edge==='none'?s.edge:edge
    s.kind=toolsFor(s)[0];s.z=autoZ(s)
    seen.add(shapeKey(s.kind))
    assert.ok(advice(s)&&recommended(s).length>0)
    assert.doesNotMatch(recommendations(s),/undefined|NaN/)
    const r=run(s,{machine:g==='steel'?'rigid':'light',mode:'own',units:'rpm',rated:'12000',charge:'420',ap:'0.5',ae:'0.3',min:'100',feedMax:'9000',length:'5',reach:'7',toolMax:'14000',depth:'1',up:'0.3',through:'0.1',extraction:true})
    assert.deepEqual(r.issues,[],[g,mat,key,r.issues].join(' '))
    near(r.vf,420);near(r.dz,.5);assert.equal(r.passes,2)
    if(special(s))assert.equal(special(s),s.kind)
    total++
   }
  }
 }
 assert.deepEqual([...seen].sort(),Object.keys(atlas).sort())
 console.log('All',seen.size,'guide shapes reachable.',total,'job paths.')
})
test('No depth by machine name alone. Full slot and catalog Z independent of entered Z.',()=>{
 for(const mat of ['cfrp','gfrp'])for(const machine of Object.keys(machines)){
  const s={...job('carbon',mat,'slot'),machine,length:'6',reach:'8',min:'100',toolMax:'25000',feedMax:'9000',coat:'bare',seriesOK:true,extraction:true}
  assert.deepEqual(recommended(s),['cvd','dlc','naco','bare'])
  const pending=run(s,{depth:'4'})
  near(pending.ae,3); near(pending.profile.catalogZ,3)
  assert.equal(pending.dz,null);assert.equal(pending.passes,null);assert.ok(pending.issues.length)
  for(const p of [{coat:'unknown'},{seriesOK:false},{coat:'dlc'},{coat:'cvd'},{step:'3.01'},{d:'3.2'}])assert.ok(run(s,p).invalid)
  const r=run(s,{step:'0,8',depth:'3,1'})
  assert.deepEqual(r.issues,[]);near(r.dz,.775);assert.equal(r.passes,4)
  assert.ok(run(s,{step:'1',extraction:false}).issues.length)
  assert.ok(run(s,{step:'1',min:'15000'}).invalid)
 }
 const t={...job('carbon','phenolic','slot'),d:'3.175',rasp:'plain',extraction:true,step:'.5'}
 assert.deepEqual(recommended(t),['bare','dlc'])
 assert.ok(run(t,{coat:'dlc'}).invalid)
 assert.ok(run(t,{coat:'bare'}).invalid)
})
test('Catalog feeds require exact variants, IPM to mm/min once',()=>{
 for(const mat of ['gfrp','cfrp']){
  const s={...job('carbon',mat,'slot'),machine:'medium',extraction:true,seriesOK:true,step:'.5'}
  for(const fields of presets(s)){
   const row=run(s,{...fields,feedMax:'9000'})
   assert.deepEqual(row.issues,[])
   near(row.profile.catalogZ,Number(fields.d.replace(',','.')))
   if(fields.coat==='naco'){
    const small=row.d<4
    near(row.vf,(mat==='gfrp'?(small?275:225):(small?245:185))*25.4)
    assert.ok(run(s,fields).issues.length)
    assert.ok(run(s,{...fields,seriesOK:false}).invalid)
    assert.ok(run(s,{...fields,feedMax:'500'}).issues.length)
   }
  }
 }
})
test('V full angle, flat tip, over-width, presets, ball step and straight routing',()=>{
 const v=job('wood','soft','engrave')
 const a={...v,d:'6,35',z:'2',depth:'2',seriesOK:true}
 const r=run(a);assert.deepEqual(r.issues,[]);near(r.ae,4);near(r.actual,Math.PI*4*17);near(r.vf,1143)
 const q=run(a,{included:'60'})
 near(q.ae,4/Math.sqrt(3));near(q.vf,1524);near(q.dz,1)
 for(const p of [{tip:'.2'},{d:'6'},{depth:'4'},{included:'180'},{included:'-60'},{seriesOK:false},{depth:''}])assert.ok(run(a,p).invalid)
 const own=run(a,{mode:'own',tip:'.2',ap:'1',rated:'10000',charge:'250'})
 near(own.ae,4.2);near(own.vf,250)
 const ball=run(job('wood','soft','relief'),{d:'3,175',seriesOK:true})
 near(ball.ae,.05*3.175);near(ball.vf,1524)
 for(const mat of ['soft','hard','mdf','ply','dense']){
  for(const task of ['groove','engrave','relief']){
   const job1=job('wood',mat,task)
   for(const params of presets(job1)){
    if(params.coat==='tac')continue
    const state={...job1,...params,seriesOK:true,depth:'.5',step:'.5'}
    assert.ok(confirmation(state));assert.deepEqual(run(state).issues,[])
   }
  }
 }
 const straight=job('wood','ply','groove')
 assert.ok(run(straight,{d:'3',seriesOK:true}).invalid)
 near(run(straight,{d:'3.175',seriesOK:true,step:'1'}).vf,2794)
 assert.ok(run(job('wood','mdf','plane'),{mode:'own',units:'rpm',rated:'8000',charge:'600',ap:'.3',ae:'2'}).invalid)
})
