import assert from 'node:assert/strict'
import {defaults,machines,materials,toolsFor,autoZ,calc} from '../docs/v21/mill.mjs'
import {setTask,jobList} from '../docs/v21/jobs.mjs'
import {baseline,slotCap} from '../docs/v21/baseline.mjs'

const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-7, x+' ≠ '+y)
const positive=x=>Number.isFinite(x)&&x>0
const kinds=new Set(),mats=new Set(),tasks=new Set(),families=new Set()
let tested=0
for(const [group,[,names]] of Object.entries(materials)){
 for(const mat of Object.keys(names)){
  for(const task of Object.keys(jobList({group,mat}))){
   const s={...defaults(),group,mat}
   setTask(s,task)
   for(const kind of toolsFor(s)){
    s.kind=kind
    const z=Number(autoZ(s)),side=s.cut==='side'
    for(const machine of Object.keys(machines)){
     s.machine=machine
     for(const d of [.1,.3,.4,.5,.9,1,1.5,2.49,3,3.175,3.5,4,4.7625,5.8,6,6.35,8,10,12,12.7,16,20,40,80]){
      s.d=String(d)
      s.z=String(z)
      const p=baseline(s,d,z,side)
      if(group==='steel'&&machine!=='rigid'){
       assert.ok(p.error)
       continue
      }
      const info=JSON.stringify({group,mat,task,kind,d,machine,p})
      assert.equal(p.type,'estimate',info)
      assert.ok(p.notice&&p.source&&!/https?:|amana|stepcraft/i.test(p.notice+p.source),info)
      assert.ok(positive(p.ap)&&positive(p.ae),info)
      assert.ok(side?p.ae<d:p.ae===d&&p.ap<=slotCap(s,d)+1e-9,info)
      assert.ok(positive(p.n)!==positive(p.vc),info)
      assert.ok(kind==='burr'?positive(p.f)&&!p.fz:positive(p.fz)&&!p.f,info)
      assert.ok(!p.ratio&&!p.entryF,info)
      // No inferred productivity multiplier can follow a coating selection.
      const coated=baseline({...s,coat:'dlc'},d,z,side)
      if(coated.speedRef===p.speedRef)assert.deepEqual(coated,p,info)
      else assert.ok(coated.speedRef&&p.speedRef,info)
      kinds.add(kind)
      mats.add(mat)
      tasks.add(task)
      families.add(p.basis)
      tested++
     }
    }
   }
  }
 }
}
assert.equal(mats.size,32)
for(const k of ['burr','v','vf','o','u','straight','face','rough','ball','radius','tct','compression'])assert.ok(kinds.has(k),k)
assert.ok(tasks.size>=10)
const wood={...defaults(),group:'wood',mat:'ply',d:'6',z:'2',kind:'up',cool:'vac',depth:'6'}
const pc={...wood,group:'plastic',mat:'pc',kind:'o',z:'1',cool:'air'}
for(const [i,machine] of Object.keys(machines).entries()){
 const w=calc({...wood,machine},24000),p=calc({...pc,machine},24000)
 close(slotCap({...wood,machine},6),[3,4.5,6,6][i])
 close(slotCap({...defaults(),machine},6),[.3,1.2,1.8,1.8][i])
 for(const c of [w,p]){
  close(c.n,i<2?18000:c===w?19000:20000)
  close(c.passes,[2,2,1,1][i])
  close(c.dz*c.passes,6)
 }
 close(w.fz,i>=2?2400/19000/2:.079)
 close(p.fz,i<2?145*25.4/18000:55*60/20000)
 close(w.vf,i>=2?2400:2844)
 close(p.vf,i<2?3683:3300)
}
const two=calc({...pc,kind:'plastic',z:'2'},24000)
// Z2 between 3/16 and 1/4 inch rows, 120 and 130 IPM.
const twoFeed=25.4*(120+(6-4.7625)/(6.35-4.7625)*10)
close(two.n,18000)
close(two.fz,twoFeed/36000)
close(two.vf,twoFeed)
const rough=baseline({...defaults(),kind:'rough'},6,2,false)
close(rough.vc,182*.8)
const roughWood=baseline({...wood,kind:'rough'},6,4,false)
close(roughWood.n,13500)
const steel={...defaults(),group:'steel',mat:'steel',kind:'steel',machine:'rigid'}
const steelSlot=baseline(steel,6,2,false)
close(steelSlot.n,3400)
close(steelSlot.fz,170/3400/2)
close(steelSlot.ap,3)
for(const z of [1,2,3,4,5,6]){
 for(const d of [.001,.1,.2,.25,.3,.7,1,2.8,3,4,13,15,20,30]){
  for(const side of [false,true])assert.ok(positive(baseline(steel,d,z,side).fz))
 }
}
const engraving={...steel,kind:'v',included:'90',tip:'0',depth:'0,1'}
close(baseline(engraving,6,1,false).n,10000)
close(baseline({...engraving,depth:'2'},6,1,false).n,60000/Math.PI/4)
const fr={...defaults(),group:'carbon',mat:'fr4',kind:'burr'}
close(baseline(fr,3,1,false).f,1600)
close(baseline(fr,3.175,1,false).f,1200)
assert.equal(baseline(fr,6,1,false).outside,true)
console.log({tested,materials:mats.size,tools:kinds.size,tasks:tasks.size,families:families.size})
