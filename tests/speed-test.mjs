import test from 'node:test'
import assert from 'node:assert/strict'
import {calc,defaults} from '../docs/v21/mill.mjs'
const run=(p={},max=24000)=>calc({...defaults(),...p},max)
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,[x,y].join(' vs '))
const checkPair=(p,n,F)=>{
 const r=run(p)
 assert.ok(!r.invalid)
 assert.deepEqual(r.issues,[])
 assert.equal(r.n,n)
 close(r.vf,F)
 close(r.vf,r.perRev*r.n)
}
const side={task:'side',cut:'side',path:'blind'}
const wet={machine:'rigid',cool:'wet'}
test('D16 slot uses the starting SFM for a 45° mill and diameter, even on a fast spindle',()=>{
 for(const [d,n] of [[3,12936],[4,9702],[5,7762],[6,6468],[8,4851],[10,3881]]){
  for(const coat of ['unknown','bare','zrn']){
   const r=run({d:String(d),coat})
   assert.equal(r.profile.speedRef,'rl45')
   close(r.target,(coat==='zrn'?650:500)*304.8*.8/Math.PI/d)
   assert.equal(r.n,coat==='zrn'?Math.round(r.target):n)
   assert.equal(r.limited,false)
  }
 }
 close(run().vf,620.928)
 assert.equal(run({d:'6',coat:'zrn'}).n,8408)
})
test('RL45 uses actual depth per pass and correct nonferrous series',()=>{
 const cut={...side,d:'6',coat:'zrn'}
 const a=run({...cut,depth:'2'}),b=run({...cut,depth:'4'}),c=run({...cut,depth:'4',step:'2'})
 assert.equal(a.n,10511)
 assert.equal(b.n,a.n)
 close(b.vf,a.vf*.75)
 close(c.vf,a.vf)
 for(const [mat,bare,zrn] of [['cast',500,600],['copper',400,520],['brass',300,390],['bronze',300,390]]){
  for(const coat of ['unknown','zrn']){
   const r=run({mat,kind:mat==='cast'?'alu':'nonferrous',d:'6',coat})
   close(r.profile.vc,(coat==='zrn'?zrn:bare)*.3048*.8)
  }
 }
})
test('Only binding limits are reported and a spindle minimum never raises a target',()=>{
 for(const [max,limits,n,reason] of [
  [12936,{},12936,''],[9000,{},9000,'шпиндель'],[9000,{toolMax:'8000'},8000,'оснастка'],
  [9000,{feedMax:'288'},6000,'подача осей'],[6000,{feedMax:'288'},6000,'шпиндель, подача осей'],
  [9000,{toolMax:'9000'},9000,'шпиндель, оснастка']]){
  const r=run(limits,max)
  assert.equal(r.n,n)
  assert.equal(r.limiting,reason)
  assert.equal(r.limited,!!reason)
  close(r.vf,n*.048)
 }
 assert.match(run({d:'6',min:'8000'}).issues[0],/недостижимы/)
 const own=run({mode:'own',units:'rpm',rated:'16000',charge:'960',ap:'0.2'},12000)
 assert.equal(own.n,12000);close(own.vf,720)
})
test('Rigid wet machining follows a matching paired row without a universal coating bonus',()=>{
 const q={d:'6',...wet}
 for(const coat of ['unknown','dlc','bare'])checkPair({...q,coat},12500,750)
 checkPair({...q,mat:'cast'},8500,500)
 checkPair({...q,mat:'copper',kind:'nonferrous'},3950,310)
 checkPair({...q,kind:'rough',z:'3'},8000,600)
 checkPair({...q,...side,kind:'rough',z:'3'},14800,1100)
 assert.notEqual(run({...q,reach:'19'}).profile.speedRef,'ns-al')
})
test('Automatic selection reaches wood and polymer charts with matching machine and operation',()=>{
 const pom={group:'plastic',mat:'pom',kind:'plastic',z:'3',d:'6',coat:'dlcsh',machine:'rigid'}
 const ply={group:'wood',mat:'ply',kind:'up',d:'6',cool:'vac'}
 checkPair(pom,3200,740)
 checkPair({...pom,...side},4200,950)
 checkPair(ply,18000,2844)
 checkPair({...ply,machine:'heavy'},19000,2400)
})
test('Automatic selection reaches carbon composite and steel geometry charts',()=>{
 const c={group:'carbon',mat:'cfrp',kind:'compression',d:'6',z:'4',coat:'cvd',cool:'vac',machine:'rigid'}
 checkPair(c,5310,531)
 checkPair({...c,...side},7960,1114)
 checkPair({...side,...wet,group:'steel',mat:'steel',task:'relief',kind:'ball',d:'6',coat:'mg'},8000,930)
})
test('A single diameter cannot select the feed of a specific desktop spindle, and AL3D needs short reach',()=>{
 for(const coat of ['bare','unknown']){
  const p={mat:'wrought',z:'1',coat}
  const a=run({...p,d:'3.174'}),b=run({...p,d:'3.175'}),c=run({...p,d:'3.176'})
  close(b.n,21300);close(b.vf,277.5)
  assert.ok(Math.abs(a.vf-c.vf)<1)
 }
 const q={...wet,mat:'alu',coat:'bare',d:'6',length:'24'}
 assert.equal(run(q).profile.speedRef,'rl45')
 assert.ok(run().profile.outside)
 assert.ok(!run({d:'3.175'}).profile.outside)
})
