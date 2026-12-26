import {test} from 'node:test'
import assert from 'node:assert/strict'
import {calc,autoZ,materials,toolsFor,defaults,priorities} from '../docs/v21/mill.mjs'
import {jobList,setTask} from '../docs/v21/jobs.mjs'
import {recommended} from '../docs/v21/finishes.mjs'
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,[a,b].join(' vs '))
test('All available operations and legal tools produce finite automatic figures at a working size',()=>{
 const by={},kinds=new Set(),ops=new Set(),stock=new Set(),errors=[]
 let n=0,rows=0
 for(const [group,[,mats]] of Object.entries(materials))for(const mat in mats)for(const task in jobList({group,mat})){
  const s={...defaults(),group,mat,cool:group==='steel'?'wet':['wood','carbon'].includes(group)?'vac':'air',
    rasp:mat==='fr4'?'test':mat==='phenolic'?'plain':'ten',depth:'.5'}
  setTask(s,task)
  const paths=!['steel','carbon'].includes(group)&&['slot','side'].includes(task)?['through','blind']:[s.path]
  for(const path of paths)for(const machine of group==='steel'?['rigid']:['light','medium','heavy','rigid']){
   Object.assign(s,{path,machine,depth:'.5',d:mat==='fr4'?'3':'6'})
   assert.ok(toolsFor(s).length,mat+' '+task)
   for(const edge in priorities(s))assert.ok(toolsFor({...s,edge}).length)
   for(const kind of toolsFor(s)){
    const state={...s,kind,d:kind==='face'?'40':s.d,toolMax:kind==='face'?'8000':'',up:['compression','tct'].includes(kind)?'.15':''}
    state.z=autoZ(state)
    rows++
    for(const coat of new Set(['unknown',...recommended(state)])){
     const q={...state,coat}
     const c=calc(q,24000)
     if(c.issues.length){
      by[c.issues[0]]=(by[c.issues[0]]||0)+1
      if(errors.length<6)errors.push([mat,kind,task,machine,coat,c.issues[0]])
      continue
     }
     for(const k of ['n','vf','perRev','actual','dz','ae','passes','target','ceiling'])assert.ok(Number.isFinite(c[k])&&c[k]>0,k+JSON.stringify(q))
     near(c.dz*c.passes,Number(q.depth))
     near(c.n*c.perRev,c.vf)
     if(c.fz)near(c.n*c.z*c.fz,c.vf)
     near(c.actual,Math.PI*(c.groove?.width||c.d)*c.n/1000)
     assert.ok(c.n<=24000&&(!q.toolMax||c.n<=Number(q.toolMax)))
     assert.ok(c.dz<=c.ceiling+1e-9)
     if(path==='through')assert.equal(c.plan.end,0)
     stock.add(mat);kinds.add(kind);ops.add(task);n++
    }
   }
  }
 }
 assert.deepEqual(by,{},JSON.stringify(errors))
 assert.deepEqual([stock.size,kinds.size,ops.size],[32,18,10])
 console.log({rows,automatic:n,materials:stock.size,tools:kinds.size,operations:ops.size})
})
test('6 mm sheet, PC O Z1 and plywood Z2, table zero and three independent speed limits',()=>{
 for(const [group,mat,kind,z,cool,fz] of [['plastic','pc','o','1','air',145*25.4/18000],['wood','ply','up','2','vac',.079]]){
  const q={...defaults(),group,mat,kind,z,cool,d:'6',depth:'6'}
  for(const [machine,cap,passes] of [['light',3,2],['medium',4.5,2],['heavy',6,1]]){
   const c=calc({...q,machine},24000)
   assert.deepEqual(c.issues,[])
   const firm=machine==='heavy'
   const [rpm,chip]=group==='wood'?[19000,2400/19000/2]:[20000,55*60/20000]
   assert.equal(c.n,firm?rpm:18000);near(c.fz,firm?chip:fz)
   assert.equal(c.passes,passes);near(c.dz,6/passes);near(c.ceiling,cap)
   assert.equal(c.plan.end,0);assert.ok(c.ref.estimate)
  }
  for(const [fields,max,n,reason] of [[{},12000,12000,'шпиндель'],[{toolMax:'9000'},24000,9000,'оснастка'],[{feedMax:'700'},24000,Math.floor(700/(Number(z)*fz)),'подача осей']]){
   const c=calc({...q,...fields},max)
   assert.deepEqual(c.issues,[])
   assert.equal(c.limiting,reason);assert.equal(c.n,n);near(c.vf,n*Number(z)*fz)
  }
 }
})
