import test from 'node:test'
import assert from 'node:assert/strict'
import {baseline} from '../docs/v21/baseline.mjs'
import {hardSpeed} from '../docs/v21/hard-speed.mjs'
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,[a,b].join(' vs '))
const steel={group:'steel',mat:'steel',kind:'steel',machine:'rigid',coat:'mg',mode:'auto',cool:'wet'}
const carbon={group:'carbon',mat:'cfrp',kind:'burr',machine:'heavy',coat:'bare',rasp:'ten',mode:'auto',cool:'vac'}
function get(q,d,z,side=false){
 const s={...q,d:String(d),z:String(z),cut:side?'side':'slot',path:'through'}
 const p=Object.freeze(baseline(s,d,z,side))
 const r=hardSpeed(s,d,z,side,p)
 assert.equal(r.basis,p.basis)
 assert.equal(r.type,'estimate')
 assert.equal(Boolean(r.n),!r.vc)
 assert.equal(Boolean(r.f),!r.fz)
 assert.ok(r.speedNote&&r.speedRef)
 return r
}
test('MG sphere reads D as 2R. Rounded corner uses either slot or side feed, with corner correction once',()=>{
 for(const [mat,n,f] of [['steel',8000,930],['inox',6400,540],['alloy',6400,540]]){
  const b=get({...steel,mat,kind:'ball'},6,2,true)
  close(b.n,n);close(b.n*2*b.fz,f)
 }
 const c={...steel,kind:'radius'}
 for(const [z,side,n,f] of [[2,false,4300,220],[2,true,4300,600],[4,true,4300,780]]){
  const q=get(c,6,z,side)
  close(q.n,n);close(q.fz*z*n,f)
  close(q.ae,side?.6:6)
 }
 close(get({...c,task:'corner'},6,2,true).fz*2*4300,300)
 close(get({...c,mat:'inox'},4,2,false).fz*2*4800,80)
 assert.equal(get(c,6,4,false).speedRef,'MSE-form')
})
test('TiAlN Z4 candidates are gated by diameter, grade, finish, tool and operation',()=>{
 const q={...steel,coat:'tialn'}
 for(const [mat,sfm,ipt] of [['steel',460,.0018],['alloy',390,.0015],['inox',300,.0015]]){
  for(const side of [false,true]){
   const r=get({...q,mat},6.35,4,side)
   close(r.vc,sfm*.3048);close(r.fz,ipt*25.4*(side?1:.8))
  }
 }
 assert.equal(get(q,6,4,true).speedRef,'MSE')
 assert.equal(get({...q,coat:'altin'},6.35,4,true).speedRef,'MSE')
 const rough={...q,kind:'rough'}
 close(get(rough,6,4,false).vc,85)
 close(get(rough,10,4,true).fz,.08)
 assert.notEqual(get({...rough,mat:'inox'},6,4,true).speedRef,'203038')
})
test('Composite teeth, coating, engagement and machine affect the selected comparison family',()=>{
 for(const [mat,ns,fs,na,fa] of [['cfrp',5310,531,7960,1114],['gfrp',3710,371,3980,557]]){
  const c={...carbon,mat,kind:'compression',coat:'cvd'}
  const slot=get(c,6,4),side=get(c,6,4,true)
  close(slot.n,ns);close(slot.fz*ns*4,fs);close(side.n,na);close(side.fz*na*4,fa)
  assert.notEqual(get({...c,coat:'dlc'},6,4).speedRef,'CCDR')
  assert.notEqual(get(c,6,2).speedRef,'CCDR')
 }
 const bare=get(carbon,3,1,true)
 close(bare.n,15200);close(bare.f,32*25.4)
 const light=get({...carbon,machine:'light'},3,1,true)
 close(light.n,12200);close(light.f,18*25.4)
 const coated=get({...carbon,coat:'naco'},3,1,true)
 close(coated.n,15200);close(coated.f/coated.n,light.f/light.n)
 const core=get({...carbon,rasp:'core'},12.7,1,true)
 close(core.n,18000);close(core.f,150*25.4)
 const fr={...carbon,mat:'fr4',coat:'cvd',rasp:'plain'}
 close(get(fr,3,1,true).n,19000);close(get(fr,3,1,true).f,800)
 assert.notEqual(get({...fr,rasp:'test'},3,1,true).speedRef,'GCT60')
 assert.notEqual(get(fr,3,1,false).speedRef,'GCT60')
 assert.equal(get({...fr,mat:'phenolic',coat:'bare'},3,1,true).speedRef,'phenolic')
})
test('No adjustment to a selected series, manual data, incompatible steel machine, or unrelated group',()=>{
 const p={type:'rigid',n:3400,f:170}
 assert.equal(hardSpeed(steel,6,2,false,p),p)
 const e={type:'estimate',n:3400,fz:.025}
 for(const q of [{mode:'own'},{group:'plastic'},{machine:'heavy'}])assert.equal(hardSpeed({...steel,...q},6,2,false,e),e)
})
