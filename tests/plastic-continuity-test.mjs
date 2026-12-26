import test from 'node:test'
import assert from 'node:assert/strict'
import {autoZ,calc,defaults,machines,materials,toolsFor} from '../docs/v21/mill.mjs'
import {jobList,setTask} from '../docs/v21/jobs.mjs'
import {finishKeysFor} from '../docs/v21/finish-rules.mjs'

// Probe the public automatic calculator, including cases where an exact
// catalogue row and an estimate used to replace one another at the same D.
// The two neighbours of each anchor lie 1 µm away. Compare both with the
// anchor itself, since a one-point spike can have identical neighbours.
function anchors({kind,z,mat,machine,coat}){
 if(mat==='acp')return [3,4,6]
 if(kind==='o'||kind==='down'){
  if(coat==='naco')return [.79375,1,1.1,1.2,1.4,1.5,1.5875,1.6,1.8,2,3.175,4.7625,6.35,9.525,12.7]
  const ds=[.5,1,1.5,1.5875,2,2.38125,3,3.175,3.96875,4,4.7625,5,5.55625,6,6.35,7.14375,7.9375,8,8.334375,8.73125,9,9.525,10,12,12.7]
  if(mat==='pe'||mat==='pa')ds.push(.4,.6,.8,1.2,1.6,2.4)
  return ds
 }
 if(kind==='ball')return [.79375,1,1.5,1.5875,3.175,3.2,4.7625,6,6.35,8,9.525,12.7]
 if(kind==='plastic'&&coat==='dlcsh')return [1,1.5,2,2.5,3,4,5,6,8,10,12,16,20,25]
 if(coat==='dlciguss')return [1.001,1.5,2,2.5,3,4,5,6,8,10,11.999] // Coating option restricted to 1–12 mm.
 if(['straight','plastic','vf'].includes(kind))return [.79375,1,1.5,1.5875,2,3,3.175,4,4.7625,5,6,6.35,8,9.525,10,12,12.7]
 return machine==='light'?[1,3,3.175,6,6.35,8,12]:[3,6,8]
}
function* setups(){
 for(const mat in materials.plastic[1]){
  const s={...defaults(),group:'plastic',mat,d:'6',included:'30',tip:'.127'}
  for(const task in jobList(s)){
   setTask(s,task)
   s.depth='.2'
   for(const kind of toolsFor(s)){
    s.kind=kind
    const flutes=['o','vf'].includes(kind)?[autoZ(s)]:['1','2','3','4','5']
    for(const z of flutes)for(const machine in machines){
     Object.assign(s,{machine,z})
     for(const coat of new Set(['unknown',...finishKeysFor(s)]))yield {...s,coat}
    }
   }
  }
 }
}
const label=s=>[s.mat,s.task,s.kind,'Z'+s.z,s.coat,s.machine,'D'+s.d].join(' ')
function run(s,rpm=60000){
 const c=calc(s,rpm)
 if(c.issues.length)assert.fail(label(s)+' '+c.issues.join(' '))
 const {n,z,fz,vf,ae,ceiling}=c
 if(![n,fz,vf,ae,ceiling].every(x=>Number.isFinite(x)&&x>0)||
    !Number.isInteger(n)||n>rpm||z!==Number(s.z)||Math.abs(vf-n*z*fz)>1e-8||
    c.dz>ceiling+1e-9||Math.abs(c.dz*c.passes-Number(s.depth))>1e-8||
    (c.side?ae>=c.d:Math.abs(ae-(c.groove?.width??c.d))>1e-9)){
  assert.fail(label(s)+' '+JSON.stringify({n,z,fz,vf,ae,ceiling}))
 }
 return c
}

test('Plastic milling has no isolated RPM or feed spikes at chart diameters',()=>{
 let samples=0,failures=0
 const examples=new Map()
 for(const s of setups())for(const d of anchors(s)){
  const mid=run({...s,d:String(d)})
  samples++
  for(const delta of [-.001,.001]){
   const neighbour={...s,d:(d+delta).toFixed(5)}
   const c=run(neighbour)
   samples++
   for(const key of ['target','n','vf','fz']){
    // 1% per micron allows local slopes and whole RPM rounding.
    if(Math.abs(mid[key]-c[key])<=.01*mid[key]+(key==='n'?1:0))continue
    failures++
    const id=[s.mat,s.kind,s.coat,s.z].join('/')
    if(!examples.has(id))examples.set(id,label({...s,d})+' vs '+neighbour.d+' '+key+' '+mid[key]+' vs '+c[key])
    break
   }
  }
 }
 console.log({samples,failures})
 assert.equal(failures,0,[...examples.values()].slice(0,20).join('\n'))
})
test('Spindle, tool and axis limits preserve chip load in plastic milling',()=>{
 let cases=0
 const stock=new Set(),tools=new Set(),tasks=new Set(),finishes=new Set()
 for(const s of setups()){
  stock.add(s.mat);tools.add(s.kind);tasks.add(s.task);finishes.add(s.coat)
  const base=run(s)
  const n=Math.floor(base.n*.75)
  const feedMax=(n+.5)*base.z*base.fz
  for(const c of [run(s,n),run({...s,toolMax:String(n)}),run({...s,feedMax:String(feedMax)})]){
   cases++
   if(c.n!==n||!c.limited||Math.abs(c.fz-base.fz)>1e-10||c.vf>feedMax+1e-8)assert.fail(label(s))
  }
 }
 assert.equal(stock.size,Object.keys(materials.plastic[1]).length)
 for(const key of ['o','plastic','straight','vf','down','v','ball'])assert.ok(tools.has(key),key)
 for(const key of ['bare','unknown','dlc','naco','zrn','dlcsh','dlciguss'])assert.ok(finishes.has(key),key)
 console.log({cases,materials:stock.size,tools:tools.size,operations:tasks.size,finishes:finishes.size})
})
