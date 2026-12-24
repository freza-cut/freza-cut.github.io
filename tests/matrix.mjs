import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {calc,materials,machines,entries,coolants,defaults,toolsFor,autoZ} from '../docs/v21/mill.mjs'
import {atlas,shapeKey} from '../docs/v21/atlas.mjs'
import {names,setTask,jobList,presets,directOnly} from '../docs/v21/jobs.mjs'
import {coats} from '../docs/v21/coats.mjs'
import {drillCalc,drills,stock,referenceFor,sizes,points,canCopyDrill} from '../docs/v21/drill.mjs'
import {sources} from '../docs/v21/sources.mjs'
const count={mill:0,ready:0,blocked:0,disallowed:0,presets:0,drill:0,drillReady:0}
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8*Math.max(1,x,y),[x,y].join(' vs '))
const kinds=[...Object.keys(atlas),'plastic','nonferrous']
const ok=r=>!r.invalid&&!r.issues.length
const shapes=new Set(),operations=new Set()
const rows=['group,material,task,kind,cut,mode,ready,blocked,source_ids']
const base={...defaults(),machine:'medium',min:'100',toolMax:'60000',feedMax:'15000',angle:'5',ramp:'75',allowed:true,seriesOK:true,extraction:true,mode:'own',units:'rpm',charge:'500',rated:'10000',ap:'.5',ae:'.4'}
const run=s=>{
 const r=calc(s,60000)
 count.mill++
 if(!ok(r)){
  assert.ok(r.issues.length>0)
  count.blocked++
  return r
 }
 count.ready++
 assert.ok(Number.isSafeInteger(r.n)&&r.n>=+s.min&&r.n<=+s.toolMax&&r.n<=60000)
 assert.ok(r.vf>0&&r.vf<=+s.feedMax+1e-8&&r.dz>0&&r.ae>0&&r.ae<=r.d)
 if(!r.manual)assert.ok(sources[r.ref?.id])
 if(s.group==='carbon')assert.ok(s.extraction&&s.cool==='vac'&&s.entry!=='axial')
 if(s.group==='wood')assert.equal(s.cool,'vac')
 if(s.group==='steel')assert.equal(s.machine,'rigid')
 if(r.side)assert.ok(r.ae<r.d)
 else if(s.kind!=='v')near(r.ae,r.d)
 if(s.kind==='burr')assert.equal(r.fz,null)
 else near(r.vf,r.n*r.z*r.fz)
 near(r.vf,r.n*r.perRev)
 near(r.actual,Math.PI*r.n*(r.groove?.width||r.d)/1000)
 if(r.passes){near(r.dz*r.passes,r.depth);assert.ok(r.dz<=r.ceiling+1e-10)}
 if(s.entry==='ramp'){near(r.run,r.dz/Math.tan(Math.PI/36));near(r.vertical,r.entryF*Math.sin(Math.PI/36))}
 return r
}
for(const [group,[,mats]] of Object.entries(materials))for(const mat in mats)for(const task in names){
 const s={...base,mat,group,machine:group==='steel'?'rigid':'medium',cool:['carbon','wood'].includes(group)?'vac':group==='steel'?'wet':'air'}
 setTask(s,task)
 Object.assign(s,{depth:'.5',up:'.15',through:'.05',step:'.5'})
 const allowed=Object.hasOwn(jobList(s),task)?toolsFor(s):[]
 for(const kind of kinds){
  const config={...s,kind}
  config.z=autoZ(config)
  if(!allowed.includes(kind)){
   for(const mode of ['auto','own']){
    assert.ok(!ok(run({...config,mode})),JSON.stringify(config));count.disallowed++
   }
   continue
  }
  assert.ok(ok(run(config)),JSON.stringify(config))
  shapes.add(shapeKey(kind));operations.add(task)
  for(const spec of presets(config)){
   const q={...config,...spec,mode:'auto'}
   const r=run(q)
   assert.ok(ok(r),JSON.stringify([q,r.issues]))
   assert.ok(!ok(run({...q,seriesOK:false})))
   count.presets++
  }
  for(const mode of ['own','auto']){
   const before={...count},ids=new Set()
   for(const machine in machines)for(const cool in coolants)for(const coat in coats)for(const entry in entries){
    const q={...config,mode,machine,cool,coat,entry,length:'6',reach:'8'}
    const r=run(q)
    if(ok(r))ids.add(r.ref?.id||'manual')
   }
   rows.push([group,mat,task,kind,s.cut,mode,count.ready-before.ready,count.blocked-before.blocked,[...ids].join('|')].join(','))
  }
 }
}
assert.deepEqual([...shapes].sort(),Object.keys(atlas).sort())
assert.equal(operations.size,Object.keys(names).length)
const dr=['tool,stock,mode,checks,ready']
const ds=[...new Set([...sizes.flat(),...points].flatMap(v=>[v-.001,v,v+.001]).concat([0,.5,4.4,30.1,NaN,Infinity]))]
for(const tool in drills)for(const mat of [...Object.keys(stock),'other'])for(const mode of ['auto','vc','rpm','feed']){
 const before={...count}
 for(const d of ds)for(const vdi of ['',...(referenceFor(tool,mat,d)?.groups||[]),'bogus']){
  const q={tool,mat,d,vdi,manual:mode!=='auto',mode,vc:35,fn:.07,rate:245,rated:3500,maxRpm:24000}
  const r=drillCalc(q)
  count.drill++
  if(canCopyDrill(r)){
   count.drillReady++
   assert.ok(r.n>0&&r.n<=24000)
   near(r.vf,r.n*r.fn);near(r.actual,Math.PI*d*r.n/1000)
   if(!q.manual)assert.ok(r.ref.fn&&r.ref.min<=d&&r.ref.max>=d)
   if(!q.manual&&r.ref.groups)assert.ok(r.ref.groups.includes(vdi))
  }else assert.ok(r.error||r.outsideRange)
 }
 dr.push([tool,mat,mode,count.drill-before.drill,count.drillReady-before.drillReady].join(','))
}
if(process.argv.includes('--csv')) for(const [name,data] of [['mill',rows],['drill',dr]])writeFileSync('tests/'+name+'.csv',data.join('\n')+'\n')
console.log({records:rows.length-1,shapes:shapes.size,operations:operations.size,...count})
