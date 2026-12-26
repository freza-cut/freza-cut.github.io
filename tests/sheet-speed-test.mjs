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
 const mid=example({coat:'dlcsh'},6.35,3)
 assert.equal(mid.speedRef,'osg-t3')
 close(mid.n,1/(.825/3200+.175/2600))
 close(mid.F,740)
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
  [{mat:'pc',kind:'o'},6,1,false,20000,3300],
  [{mat:'pc',kind:'o',machine:'light'},6,1,false,18000,3683],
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

test('Check plastic geometry, tool direction, coating and units against chart anchors',()=>{
 const pc={mat:'pc',machine:'light',coat:'bare'}
 for(const [kind,z,d,coat,n,f,ref] of [
  ['o',1,3,'bare',18000,1778,'o-spiral'],['o',1,4,'bare',18000,2794,'o-spiral'],
  ['o',1,6,'unknown',18000,3683,'o-spiral'],['down',1,4.7625,'naco',18000,2794,'o-resin'],
  ['down',2,6.35,'bare',18000,3683,'o-down-two'],
  ['straight',1,3.175,'bare',18000,18000*.1016,'straight-o'],
  ['straight',2,3.175,'bare',18000,36000*.1016,'straight-o'],
  ['plastic',2,3.175,'naco',18000,110*25.4,'o-multi'],
  ['plastic',3,6.35,'naco',18000,180*25.4,'o-multi'],
  ['ball',2,6.35,'zrn',18000,140*25.4,'sph-zrn'],
  ['ball',3,3.175,'zrn',18000,50*25.4,'sph-zrn'],
  ['ball',4,1.5,'bare',18000,30*25.4,'sph-zrn']
 ]){
  const q=example({...pc,kind,coat},d,z,kind==='ball')
  close(q.n,n);close(q.F,f);assert.equal(q.speedRef,ref)
 }
 const v=example({...pc,mat:'acrylic',kind:'vf'},6.35,1)
 close(v.n,16000);close(v.fz,.1016)
 for(const [a,tip,coat,ipm] of [[30,.127,'naco',50],[120,.381,'naco',40],[60,.127,'bare',70]]){
  const v=example({...pc,kind:'v',included:String(a),tip:String(tip),coat,depth:'.1'},6,1)
  close(v.n,18000);close(v.F,ipm*25.4)
 }
})
test('PVC and PMMA stay in the selected upcut family on both sides of 6 mm',()=>{
 for(const mat of ['pvc','acrylic','extruded'])for(const coat of ['unknown','bare']){
  const s={mat,coat,kind:'o',machine:'light'}
  const low=example(s,5.99,1),mid=example(s,6,1),high=example(s,6.01,1)
  close(low.n,1/(.01/14000+.99/12000));close(low.ap,1.198)
  close(mid.n,12000);close(mid.F,660);close(mid.ap,1.2)
  close(high.n,12000*6/6.01);close(high.fz,.055);close(high.ap,1.2)
  assert.ok(!low.outside&&!mid.outside&&high.outside)
  const edge=example(s,.5,1,true)
  close(edge.n,24000);close(edge.F,120);close(edge.ae,.1)
 }
 for(const mat of ['pa','pe']){
  const s={mat,kind:'o',machine:'light'}
  close(example(s,3.175,1,true).F,500)
  close(example(s,3.176,1,true).n,10000*3.175/3.176)
  assert.notEqual(example(s,3.175,1).speedRef,'esa-pe')
 }
})
test('OSG coating, rigidity, cut and material select the appropriate short-tool data',()=>{
 for(const [mat,n,f,nSide,fSide] of [['pp',4800,1150,5300,1270],['abs',3700,830,4200,950],
   ['acrylic',4800,500,5300,560],['pom',3700,830,4200,950],['pc',3700,1110,8000,2880]]){
  const s={mat,coat:'dlciguss'}
  const a=example(s,6,3),b=example(s,6,3,true)
  close(a.n,n);close(a.F,f);close(b.n,nSide);close(b.F,fSide)
  if(mat==='pc')close(b.ae,1.2)
 }
 const sh={mat:'pom',coat:'dlcsh'}
 close(example(sh,16,3).n,1600);close(example(sh,16,3).ap,8)
 close(example(sh,25,3,true).F,570)
 const light=example({...sh,machine:'light'},6,3)
 close(light.ap,3);close(light.n,3200);assert.equal(light.speedRef,'osg-t3-trial')
})
