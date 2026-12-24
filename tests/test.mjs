import assert from 'node:assert/strict'
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,[a,b])
import {drillCalc,drills,sizes} from '../docs/v21/drill.mjs'
let count=0
for(const tool of ['hss','cobalt']){
 for(const [mat,[vc,min,max,feeds]] of Object.entries(drills[tool].rows)){
  for(const [i,[lo,hi]] of sizes.entries()){
   for(const d of [lo,hi,(lo+hi)/2]){
    const r=drillCalc({tool,mat,d})
    if(i>=feeds.length){assert.ok(r.ref.extended||r.error);continue}
    assert.equal(r.n,Math.round(vc*1000/(Math.PI*d)))
    assert.equal(r.fn,feeds[i]/1000)
    approx(r.vf,r.fn*r.n)
    assert.ok(!r.ref.extended && !r.ref.interpolated)
    count++
   }
  }
 }
}
const bit={tool:'hss',mat:'al',d:4.4}
for(const [d,fn] of [[4.4,.07],[5.2,.076],[6,.12]]){
 const r=drillCalc({...bit,d})
 assert.equal(r.fn,fn)
 assert.equal(r.vc,48)
 console.log(d,r.n,r.vf)
}
for(const d of [null,NaN,-1,0,Infinity,.9,30.01,31])assert.ok(drillCalc({...bit,d}).error)
for(const rated of [0,1.1,-1,NaN])assert.ok(drillCalc({...bit,manual:true,mode:'rpm',rated,fn:.07}).error)
const groups={steel:3,low:8,inox:13,iron:16,nodular:17,malleable:19,ti:36}
for(const [mat,vdi] of Object.entries(groups)){
 const pending=drillCalc({...bit,d:26,mat})
 assert.ok(pending.ref.extended&&pending.ref.needsGroup&&pending.error)
 assert.equal(pending.ref.extra,null)
 assert.equal(pending.vf,undefined)
 assert.ok(drillCalc({...bit,d:26,mat,vdi:99}).error)
 const checked=drillCalc({...bit,d:26,mat,vdi})
 assert.equal(checked.ref.extra[0],String(vdi))
 assert.ok(checked.ref.extended&&!checked.error)
}
for(const [mat,vdi,vc,fn] of [
 ['steel',1,30,.22],['steel',2,25,.22],['steel',3,20,.22],['steel',4,20,.12],
 ['low',6,25,.22],['low',7,20,.22],['low',8,20,.12],
 ['inox',12,20,.22],['inox',13,15,.22],['iron',15,30,.22],['iron',16,25,.12],
 ['nodular',17,30,.22],['malleable',19,25,.22],['ti',36,10,.12]
]){
 const r=drillCalc({...bit,mat,vdi:String(vdi),d:30})
 assert.equal(r.vc,vc)
 assert.equal(r.fn,fn)
 assert.equal(r.outsideRange,false)
}
for(const mat of ['nodular','malleable']){
 const c=drillCalc({...bit,tool:'cobalt',mat})
 assert.equal(c.vc,28)
 assert.equal(c.fn,.14)
 assert.equal(c.ref.extended,false)
}
assert.ok(drillCalc({...bit,mat:'nodular',vdi:19}).error)
assert.ok(drillCalc({...bit,mat:'malleable',vdi:17}).error)
assert.ok(drillCalc({...bit,mat:'ti',vdi:37}).error)
assert.ok(drillCalc({...bit,mat:'other'}).error)
assert.ok(drillCalc({...bit,manual:true}).error)
assert.equal(drillCalc({...bit,manual:true,mode:'rpm',fn:.04,rated:2200}).vf,88)
assert.equal(drillCalc({...bit,tool:'cobalt'}).fn,.11)
assert.equal(drillCalc({...bit,tool:'cobalt',d:5.2}).vc,70)
console.log(count,'primary drill tests passed')
for(const d of [1.96,4.95,13.7,15.6,17.65,19.7]){
 const r=drillCalc({...bit,d})
 assert.ok(r.ref.interpolated && !r.ref.extended)
 assert.equal(r.vc,48)
 assert.ok(r.fn>0 && r.n>0 && r.vf>0)
}
approx(drillCalc({...bit,d:4.95}).fn,.073)
for(const tool of ['hss','cobalt']){
 for(const mat of ['al','steel','low','inox','iron','wrought','foundry']){
  for(let i=mat==='wrought'||mat==='foundry'?200:100;i<=3000;i++){
   const d=i/100,r=drillCalc({tool,mat,d,vdi:groups[mat]})
   assert.ok(!r.error && r.vc>0 && r.fn>0 && r.fn<=r.ref.upper)
   assert.equal(r.n,Math.round(r.vc*1000/(Math.PI*d)))
   approx(r.vf,r.n*r.fn)
  }
 }
}
for(const [tool,d,vc,fn] of [['cobalt',13.5,70,.23],['cobalt',16,55,.18],['hss',20,48,.325],['hss',25,55,.24],['hss',30,55,.28]]){
 const c=drillCalc({...bit,tool,d})
 assert.equal(c.vc,vc);approx(c.fn,fn)
}
console.log('Continuous coverage and larger diameters passed')
// Primary charts 0001 and 811505. Supplementary chart A262.
const custom={manual:true,tool:'carbide',mat:'al',d:5.2}
for(const tool of Object.keys(drills)){
 const catalog={...custom,tool,mode:'rpm',rated:4000,fn:.075}
 assert.equal(drillCalc(catalog).vf,300)
 assert.equal(drillCalc({...catalog,rated:3000}).vf,225)
 const q=drillCalc({...catalog,mode:'feed',rate:320})
 approx(q.vf,320)
 approx(q.fn,.08)
 approx(q.actual,5.2*Math.PI*4)
 assert.equal(q.row,null)
 for(const x of [NaN,null,0,-1]){
  assert.ok(drillCalc({...catalog,rated:x}).error)
  assert.ok(drillCalc({...catalog,mode:'feed',rate:x}).error)
  assert.ok(drillCalc({...catalog,fn:x}).error)
 }
 assert.equal(drillCalc({...custom,tool,mode:'vc',vc:48,fn:.076}).n,2938)
}
console.log("Passport tests passed")
const hss44={d:4.4,mat:'al',tool:'hss'}
const reference=drillCalc(hss44)
assert.equal(reference.n,3472)
approx(reference.vf,243.04)
const preset=drillCalc({...hss44,manual:true,mode:'rpm',rated:3400,fn:.07})
approx(preset.fn,reference.fn)
approx(preset.vf,238)
assert.equal(drillCalc({...hss44,d:42,manual:true,mode:'rpm',rated:500,fn:.25}).vf,125)

import {parseMaxRpm} from '../docs/v21/calc.mjs'
for(const raw of ['24000','24 000','24 000','24 000'])assert.equal(parseMaxRpm(raw),24000)
const slowDrill=drillCalc({...bit,maxRpm:3000})
assert.equal(slowDrill.target,3472)
approx(slowDrill.n,3000)
approx(slowDrill.vf,210)
approx(slowDrill.fn,.07)
assert.equal(slowDrill.outsideRange,true)
assert.equal(reference.outsideRange,false)
assert.equal(drillCalc({...bit,maxRpm:3400}).outsideRange,false)
assert.equal(drillCalc({...bit,tool:'cobalt',d:1,maxRpm:6000}).outsideRange,true)
assert.equal(drillCalc({...bit,tool:'cobalt',d:14,maxRpm:500}).outsideRange,false)
assert.equal(drillCalc({...bit,manual:true,vc:48,fn:.07,maxRpm:1200}).outsideRange,false)
for(const mode of ['feed','rpm','vc']){
 const passport=drillCalc({...custom,mode,vc:120,fn:.08,rated:4000,rate:320,maxRpm:2500})
 assert.equal(passport.n,2500)
 approx(passport.vf,200)
 approx(passport.fn,.08)
 approx(passport.actual,Math.PI*5.2*2.5)
}
for(const raw of ['','0','-1','-1000.25','123.2','1e2','4 50','24,000','x']){
 const maxRpm=parseMaxRpm(raw)
 assert.ok(Number.isNaN(maxRpm))
 assert.ok(drillCalc({...bit,maxRpm}).error)
}
