import test from 'node:test'
import assert from 'node:assert/strict'
import {drillCalc,canCopyDrill} from '../docs/v21/drill.mjs'

const calc=options=>drillCalc({tool:'hss',mat:'al',d:4.4,maxRpm:24000,...options})
test('Сверление по Д16 с заданными и пустыми пределами',()=>{
 const a=calc({})
 assert.equal(a.n,3472)
 assert.equal(a.fn,.07)
 assert.ok(canCopyDrill(a))
 assert.deepEqual(calc({minRpm:null,maxFeedZ:null}),a)
 for(const limits of [{minRpm:6000},{minRpm:3001,maxFeedZ:210},{minRpm:3500,maxRpm:3499},{maxFeedZ:.05}]){
  const r=calc(limits)
  assert.ok(r.error)
  assert.equal(r.n,undefined)
  assert.equal(r.vf,undefined)
  assert.ok(!canCopyDrill(r))
 }
})
test('Подача за оборот сохраняется при совместных ограничениях',()=>{
 const a=calc({maxFeedZ:238,minRpm:3400})
 assert.equal(a.n,3400)
 assert.ok(a.zLimited&&a.limited&&canCopyDrill(a))
 assert.ok(Math.abs(a.vf-238)<1e-9)
 assert.ok(!calc({maxFeedZ:238,maxRpm:3350}).zLimited)
 const b=calc({maxFeedZ:210.02,maxRpm:3100,minRpm:3000})
 assert.equal(b.n,3000)
 assert.ok(b.zLimited&&b.outsideRange)
 assert.ok(!canCopyDrill(b))
 assert.ok(!canCopyDrill(calc({maxRpm:3000})))
})
test('Ограничения Z для паспорта и расширенного справочника',()=>{
 const a=calc({manual:true,mode:'feed',rated:4000,rate:320,maxFeedZ:215})
 assert.equal(a.fn,.08)
 assert.equal(a.n,2687)
 assert.ok(a.zLimited&&a.vf<=215&&canCopyDrill(a))
 const b=calc({d:25,maxFeedZ:120})
 assert.ok(b.ref.extended&&b.zLimited&&b.n===500&&b.vf===120)
 for(const bad of [NaN,0,-1,Infinity]){
  assert.ok(calc({minRpm:bad}).error)
  assert.ok(calc({maxFeedZ:bad}).error)
 }
 assert.ok(calc({minRpm:12.5}).error)
})
