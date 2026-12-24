import test from 'node:test'
import assert from 'node:assert/strict'
import {sheetSpeed} from '../docs/v21/sheet-speed.mjs'
import {baseline} from '../docs/v21/baseline.mjs'
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,[x,y].join(' vs '))
function example(input={},d=6,z=2,side=false){
 const s={group:'plastic',mat:'pom',kind:'plastic',machine:'rigid',coat:'unknown',cool:'air',mode:'auto',d:String(d),z:String(z),cut:side?'side':'slot',...input}
 const start=Object.freeze(baseline(s,d,z,side))
 const q=sheetSpeed(s,d,z,side,start)
 assert.ok(q.n>0&&q.fz>0&&!q.vc&&!q.f)
 assert.equal(q.basis,start.basis)
 assert.equal(q.type,'estimate')
 assert.doesNotMatch(q.speedNote,/https?:|Amana|Spektra|OSG|VHF/i)
 return {...q,F:q.n*q.fz*z}
}
test('DLC SH Z3 keeps the correct polymer, rpm and feed together for both operations',()=>{
 for(const [mat,n,f,ns,fs] of [['pp',4200,1010,5300,1270],['pom',3200,740,4200,950],['pa',3200,740,4200,950],['pvc',3200,740,4200,950],['abs',3200,740,4200,950],['acrylic',4200,440,5300,560],['extruded',4200,440,5300,560]]){
  const s={mat,coat:'dlcsh'}
  for(const side of [false,true]){
   const q=example(s,6,3,side)
   assert.equal(q.speedRef,'osg-t3');close(q.n,side?ns:n);close(q.F,side?fs:f)
  }
 }
 for(const patch of [{machine:'light'},{cool:'vac'},{mat:'pe'},{mat:'pc'},{coat:'dlciguss'}])
  assert.notEqual(example({coat:'dlcsh',...patch},6,3).speedRef,'osg-t3')
 assert.notEqual(example({coat:'dlcsh'},6,2).speedRef,'osg-t3')
 assert.notEqual(example({coat:'dlcsh'},6.35,3).speedRef,'osg-t3')
})
test('Panel and polymer estimates distinguish cut, rigidity and cutter shape',()=>{
 const wood={group:'wood',kind:'up',mat:'ply',cool:'vac'}
 for(const [s,d,z,side,n,f] of [
  [wood,6,2,false,19000,2400],[wood,8,1,false,18000,3600],
  [{...wood,machine:'light'},6,2,false,18000,2844],
  [wood,6,2,true,250000/(Math.PI*6),2000],
  [{mat:'acrylic'},6,2,true,200000/(Math.PI*6),6000/Math.PI/3],
  [{mat:'acrylic',kind:'o'},6,1,false,12000,660],
  [{mat:'pvc',kind:'o'},6,1,true,14000,770],
  [{mat:'pp',kind:'o'},6,1,false,20000,3300],
  [{mat:'pc',kind:'o'},6,1,false,18000,1828.8],
  [{mat:'acp',kind:'o'},6,1,false,23000,3900],
  [{mat:'pc',kind:'o',coat:'naco'},4.7625,1,false,18000,110*25.4],
  [{mat:'pc',kind:'ball',coat:'zrn'},6,2,true,18000,140*25.4],
  [{...wood,mat:'soft',kind:'ball',machine:'light'},6.35,2,true,13000,1778],
  [{...wood,mat:'hard',kind:'v',coat:'naco',included:'30',tip:'0,127',depth:'.4'},6,1,false,18000,1270]
 ]){
  const c=example(s,d,z,side)
  close(c.n,n);close(c.F,f)
 }
 assert.equal(example({mat:'acrylic',kind:'o'},6,1,false).ap,1.2)
 const special={group:'plastic',mat:'pc',kind:'o'}
 for(const p of [{type:'rigid'},{type:'portal'},{type:'manual'}])assert.equal(sheetSpeed(special,6,1,false,p),p)
})
