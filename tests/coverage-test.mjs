import {test} from 'node:test'
import assert from 'node:assert/strict'
import {defaults,calc,toolsFor,materials,autoZ,machines,priorities} from '../docs/v21/mill.mjs'
import {jobList,setTask,presets,toolRow,special} from '../docs/v21/jobs.mjs'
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
function estimate(s,params={}){
 const r=run(s,{...params,catalog:false})
 assert.deepEqual(r.issues,[])
 assert.equal(r.profile.type,'estimate')
 assert.equal(r.ref.estimate,true)
 assert.ok(r.n>0&&r.n<=24000&&r.vf>0&&r.dz>0&&r.dz<=r.profile.ap+1e-9)
 return r
}
test('Every guide shape is recommended on a reachable job, with valid manual calculation',()=>{
 const seen=new Set()
 let total=0
 for(const [g,[,list]] of Object.entries(materials))for(const mat of Object.keys(list)){
  for(const key of Object.keys(jobList({group:g,mat}))){
   for(const edge of Object.keys(priorities(job(g,mat,key)))){
    const s=job(g,mat,key)
    s.edge=edge==='none'?s.edge:edge
    s.kind=toolsFor(s)[0];s.z=autoZ(s)
    seen.add(shapeKey(s.kind))
    assert.ok(advice(s)&&recommended(s).length>0)
    assert.doesNotMatch(recommendations(s),/undefined|NaN/)
    const r=run(s,{machine:g==='steel'?'rigid':'light',mode:'own',units:'rpm',rated:'12000',charge:'420',ap:'0.5',ae:'0.3',min:'100',feedMax:'9000',length:'5',reach:'7',toolMax:'14000',depth:'1',up:'0.3'})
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
test('Full slot preserves catalog depth while machine, stock and optional lower step limit passes',()=>{
 for(const mat of ['cfrp','gfrp'])for(const machine of Object.keys(machines)){
  const s={...job('carbon',mat,'slot'),machine,length:'6',reach:'8',min:'100',toolMax:'25000',feedMax:'9000',coat:'bare',catalog:true}
  assert.deepEqual(recommended(s).slice(0,4),['cvd','dlc','naco','bare'])
  const auto=run(s,{depth:'4'})
  near(auto.ae,3);near(auto.profile.catalogZ,3)
  const cap={light:.375,medium:.75,heavy:1.5,rigid:1.5}[machine]
  near(auto.profile.ap,cap)
  assert.deepEqual(auto.issues,[])
  assert.equal(auto.passes,Math.ceil(4/cap))
  near(auto.dz*auto.passes,4)
  for(const p of [{coat:'unknown'},{coat:'dlc'},{coat:'cvd'},{step:'3.01'},{d:'3.2'},{step:String(cap+.001)}])assert.ok(run(s,p).invalid)
  const group=estimate(s,{coat:'dlc',depth:'4'})
  near(group.dz,auto.dz)
  const r=run(s,{step:'0,3',depth:'3,1'})
  assert.deepEqual(r.issues,[]);near(r.dz,3.1/11);assert.equal(r.passes,11)
  assert.ok(run(s,{cool:'air'}).issues.length)
  assert.ok(run(s,{min:'15000'}).invalid)
 }
 const t={...job('carbon','phenolic','slot'),d:'3.175',rasp:'plain'}
 assert.deepEqual(recommended(t).slice(0,2),['bare','dlc'])
 for(const coat of ['bare','dlc']){
  const r=estimate(t,{coat})
  near(r.dz,3.175/8)
  assert.ok(run(t,{coat,catalog:true}).invalid)
 }
})
test('Catalog feeds require exact variants, IPM to mm/min once',()=>{
 for(const mat of ['gfrp','cfrp']){
  const s={...job('carbon',mat,'slot'),machine:'medium',catalog:true,step:'.5'}
  for(const fields of presets(s)){
   const row=run(s,{...fields,feedMax:'9000'})
   assert.deepEqual(row.issues,[])
   near(row.profile.catalogZ,Number(fields.d.replace(',','.')))
   if(fields.coat==='naco'){
    const small=row.d<4
    near(row.vf,(mat==='gfrp'?(small?275:225):(small?245:185))*25.4)
    const uncapped=run(s,fields)
    assert.deepEqual(uncapped.issues,[])
    near(uncapped.vf,row.vf)
    const group=estimate(s,fields)
    assert.notEqual(group.vf,row.vf)
    const limited=run(s,{...fields,feedMax:'500'})
    assert.ok(limited.issues.length&&limited.limited&&limited.vf<=500)
    near(limited.perRev,row.perRev)
   }
  }
 }
})
test('V full angle, flat tip, over-width, presets, ball step and straight routing',()=>{
 const v=job('wood','soft','engrave')
 const a={...v,d:'6,35',z:'2',depth:'2',catalog:true}
 const r=run(a);assert.deepEqual(r.issues,[]);near(r.ae,4);near(r.actual,Math.PI*4*17);near(r.vf,1143)
 const q=run(a,{included:'60'})
 near(q.ae,4/Math.sqrt(3));near(q.vf,1524);near(q.dz,1)
 for(const p of [{tip:'.2'},{d:'6'},{depth:'4'},{included:'180'},{included:'-60'},{depth:''}])assert.ok(run(a,p).invalid)
 const auto=estimate(a,{tip:'.2',d:'6'})
 near(auto.ae,4.2);near(auto.dz*auto.passes,2)
 assert.ok(run(a,{catalog:false,depth:'4'}).invalid)
 const own=run(a,{mode:'own',tip:'.2',ap:'1',rated:'10000',charge:'250'})
 near(own.ae,4.2);near(own.vf,250)
 const ball=run(job('wood','soft','relief'),{d:'3,175',catalog:true})
 near(ball.ae,.05*3.175);near(ball.vf,1524)
 for(const mat of ['soft','hard','mdf','ply','dense']){
  for(const task of ['groove','engrave','relief']){
   const job1=job('wood',mat,task)
   for(const params of presets(job1)){
    if(params.coat==='tac')continue
    const state={...job1,...params,catalog:true,depth:'.5'}
    const result=run(state)
    assert.ok(toolRow(state));assert.deepEqual(result.issues,[])
    near(result.dz*result.passes,.5)
    assert.ok(result.dz<=result.profile.ap+1e-9)
   }
  }
 }
 const straight=job('wood','ply','groove')
 assert.ok(run(straight,{d:'3',catalog:true}).invalid)
 near(run(straight,{d:'3.175',catalog:true,step:'1'}).vf,2794)
 near(estimate(straight,{d:'3'}).ae,3)
 const face={...job('wood','mdf','plane'),mode:'own',units:'rpm',rated:'8000',charge:'600',ap:'.3',ae:'2'}
 assert.match(run(face).issues.join(' '),/корпуса/)
 const limited=run(face,{toolMax:'7500'})
 assert.deepEqual(limited.issues,[])
 near(limited.n,7500);near(limited.vf,562.5)
})

test('Stock eligibility of O/U/V is independent of a conical engraving task',()=>{
 const permitted={
  o:'d16 alu wrought pc acrylic extruded pvc pom pa pe pp abs acp',
  u:'d16 alu wrought copper',
  vf:'hard dense ply mdf ldsp acrylic extruded pvc'
 }
 for(const [group,[,mats]] of Object.entries(materials))for(const mat in mats){
  for(const task of ['slot','side']){
   const s=job(group,mat,task),list=toolsFor(s)
   assert.ok(!list.includes('v'))
   for(const [kind,values] of Object.entries(permitted)){
    const valid=values.split(' ').includes(mat)
    assert.equal(list.includes(kind),valid,[task,mat,kind].join('/'))
    if(!valid)assert.ok(run(s,{mode:'own',kind,z:'1',units:'rpm',rated:'12000',charge:'400',ap:'.3',ae:'.2'}).invalid)
   }
  }
 }
 assert.deepEqual(toolsFor(job('plastic','acp','slot')),['o'])
 for(const mat of ['brass','bronze']){
  const s=job('nonferrous',mat,'slot')
  assert.deepEqual(toolsFor(s),['nonferrous','straight'])
  const straight={...s,kind:'straight',z:'2'}
  const r=estimate(straight)
  near(r.vf,Math.round(61*.8*1000/Math.PI/3)*.025*2);near(r.ae,3)
  assert.ok(run(straight,{z:'1'}).invalid)
  assert.ok(run(straight,{catalog:true}).invalid)
 }
 for(const mat of ['soft','hard','dense','osb'])assert.ok(!toolsFor(job('wood',mat,'slot')).includes('tct'))
 assert.ok(!toolsFor(job('carbon','phenolic','slot')).includes('compression'))
 assert.ok(toolsFor(job('carbon','fr4','slot')).includes('down'))
 assert.ok(!toolsFor(job('wood','hpl','slot')).includes('rough'))
 assert.deepEqual(toolsFor(job('wood','mdf','engrave')),['v'])
})
test('U uses group or passport data. An O-series feed cannot be inherited by another geometry',()=>{
 const u={...job('nonferrous','d16','slot'),kind:'u',d:'3.175',z:'1',catalog:true,coat:'zrn',cool:'mql'}
 assert.ok(run(u).invalid)
 const auto=estimate(u)
 near(auto.vf,277.5);near(auto.dz,3.175*.05)
 assert.equal(run(u,{kind:'o'}).ref.id,'zrn')
 assert.notEqual(run(u,{kind:'alu'}).ref?.id,'zrn')
 assert.equal(presets(u).length,0)
 const manual={...u,mode:'own',coat:'dlc',units:'vc',rated:'100',charge:'.03',ap:'.5'}
 for(const z of ['1','2','3']){
  const r=run(manual,{z})
  assert.deepEqual(r.issues,[])
  near(r.vf,r.n*Number(z)*.03)
 }
 assert.ok(run(manual,{z:'4'}).invalid)
})
test('Flat-ended V flute uses a specific single-tooth row, never the engraver width',()=>{
 for(const mat of ['hard','dense','ldsp','mdf']){
  const s={...job('wood',mat,'slot'),kind:'vf',z:'1',step:'1',depth:'4',d:'6,35',coat:'bare',catalog:true}
  const r=run(s)
  assert.deepEqual(r.issues,[])
  assert.equal(r.ref.id,'shopbot')
  assert.equal(r.n,18000)
  near(r.vf,mat==='ldsp'?2743.2:2286)
  near(r.ae,6.35)
  assert.ok(!r.groove)
  assert.equal(run(s,{depth:'22.225'}).issues.length,0)
  for(const fields of [{depth:'22.226'},{d:'6'},{z:'2'},{coat:'dlc'},{mat:'soft'},{task:'side',cut:'side'},{step:'6.36'}])assert.ok(run(s,fields).invalid)
  const auto=run(s,{step:''})
  assert.deepEqual(auto.issues,[]);near(auto.dz,2);assert.equal(auto.passes,2)
  const group=estimate(s,{d:'6',step:''})
  near(group.ae,6);assert.ok(!group.groove)
 }
 const mdf=job('wood','mdf','groove')
 assert.ok(!presets(mdf).some(v=>v.z==='1'))
})
