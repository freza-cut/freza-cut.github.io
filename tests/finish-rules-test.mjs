import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coatCatalog} from '../docs/v21/coat-data.mjs'
import {coating} from '../docs/v21/coats.mjs'
import {finishFit,finishKeysFor} from '../docs/v21/finish-rules.mjs'
import {recommended,recommendations} from '../docs/v21/finishes.mjs'
import {defaults,materials,toolsFor,autoZ,calc} from '../docs/v21/mill.mjs'
import {jobList,setTask} from '../docs/v21/jobs.mjs'

const setup=(group,mat,task,kind,d='3',z='2')=>{
 const s={...defaults(),group,mat,kind,d,z,machine:'rigid',cool:group==='steel'?'wet':['wood','carbon'].includes(group)?'vac':'air'}
 setTask(s,task)
 assert.ok(toolsFor(s).includes(kind),JSON.stringify(s))
 return s
}
const has=(s,key)=>finishKeysFor(s).includes(key)

test('All 50 records have an explicit outcome. No missing, duplicated or invented coating in the accessible recommendations',()=>{
 const catalog=Object.keys(coatCatalog).filter(k=>k!=='bare')
 const reached=new Set()
 let checked=0,runs=0
 assert.equal(catalog.length,50)
 for(const [group,[,mats]] of Object.entries(materials))for(const mat in mats){
  for(const task in jobList({group,mat})){
   const s={...defaults(),group,mat,cool:group==='steel'?'wet':['wood','carbon'].includes(group)?'vac':'air',machine:'rigid',rasp:mat==='fr4'?'test':mat==='phenolic'?'plain':'ten'}
   setTask(s,task)
   for(const kind of toolsFor(s)){
    s.kind=kind
    for(const [d,z] of [['3',autoZ(s)],['0.1','2'],['1.8','2'],['6.35','5'],['4',autoZ(s)],['4','3'],['12','4']]){
     if(['vf','o','burr','tct'].includes(kind)&&z!=='1'||kind==='u'&&z>3||kind==='straight'&&group==='nonferrous'&&z!=='2')continue
     s.z=z;s.d=d
     const list=recommended(s)
     assert.ok(list.length)
     assert.equal(new Set(list).size,list.length)
     const html=recommendations(s)
     assert.doesNotMatch(html,/href=|undefined|NaN|https?:/)
     assert.equal((html.match(/data-finish=/g)||[]).length,list.length)
     for(const key of list){
      assert.ok(coatCatalog[key],key)
      const fit=finishFit(s,key)
      assert.ok(['preferred','candidate','conditional'].includes(fit.level))
      if(fit.level==='conditional')assert.ok(fit.note.length>8)
      assert.equal(coating({...s,coat:key}).warning,'')
      const c=calc({...s,coat:key,toolMax:'24000',depth:kind==='v'?String(Number(d)*.03):''},24000)
      assert.deepEqual(c.issues,[],[mat,kind,d,z,key].join(' '))
      assert.ok(c.n>0&&c.n<=24000&&c.vf>0)
      runs++
      if(key!=='bare')reached.add(key)
     }
     checked++
    }
   }
  }
 }
 assert.deepEqual(catalog.filter(k=>!reached.has(k)).sort(),['baldct','optura'])
 console.log('Finish snapshots',checked,'numeric runs',runs,'recommended coatings',reached.size)
})
test('Exact conditions are enforced without deriving speeds from a coating alone',()=>{
 const s=setup('steel','alloy','side','steel','12','4')
 assert.ok(has(s,'tisin')&&has(s,'duarise')&&has(s,'ticn'))
 assert.ok(!has({...s,cool:'dry'},'ticn'))
 assert.ok(!has({...s,z:'2'},'tisin'))
 assert.ok(!has(s,'baldct')&&!has(s,'optura'))
 const small=setup('steel','inox','relief','ball','.1','2')
 assert.ok(has(small,'mgmicro')&&has(small,'altinos')&&has(small,'mpx'))
 assert.ok(!has({...small,d:'.101'},'mgmicro'))
 assert.ok(!has({...small,mat:'alloy'},'mpx'))
 assert.equal(finishFit(small,'mpx').level,'conditional')
 const corner=setup('steel','steel','corner','radius','6,35','5')
 assert.ok(has(corner,'wxs'))
 assert.ok(!has({...corner,d:'6'},'wxs'))
 assert.ok(!has({...corner,z:'4'},'wxs'))
 for(const key of ['cvd','cvd9','tib2','tac','dlc','amorphous','dlciguss','baldvar'])assert.ok(!has(s,key))
 const alu=setup('nonferrous','wrought','slot','alu','6','3')
 for(const key of ['dlc','dlciguss','dlcsh','tib2','tac','zenit'])assert.ok(has(alu,key),key)
 assert.ok(!has(alu,'altin')&&!has(alu,'mg'))
 const cast={...alu,mat:'cast'}
 assert.ok(!has(cast,'tib2'))
 for(const key of ['nacro','baldcomp'])assert.match(finishFit(cast,key).note,/12 %/)
 const cloth={...setup('carbon','phenolic','slot','burr'),rasp:'plain'}
 assert.ok(!has(cloth,'xceed')&&!has(cloth,'baldvar'))
 const fr4={...setup('carbon','fr4','slot','burr','4'),rasp:'test'}
 assert.ok(has(fr4,'xceed')&&!has({...fr4,d:'3'},'xceed'))
 const cf={...setup('carbon','cfrp','slot','burr'),rasp:'ten'}
 assert.ok(has(cf,'naco')&&!has({...cf,rasp:'plain'},'naco'))
 assert.ok(has(cf,'baldvar')&&!has(cf,'baldct'))
 assert.ok(!has(setup('wood','mdf','slot','vf'),'naco'))
 assert.ok(has({...setup('wood','hard','engrave','v'),included:'30'},'naco'))
 assert.ok(!has({...setup('wood','hard','engrave','v'),included:'90'},'naco'))
})
test('Selection respects passport data and has no outgoing links in the rendered picker',()=>{
 const src=readFileSync('docs/v21/finishes.mjs','utf8')
 assert.doesNotMatch(src,/<a\s|https?:\/\//)
 const s={...setup('nonferrous','d16','slot','alu'),mode:'own',units:'rpm',rated:'10000',charge:'650',ap:'.1'}
 for(const coat of recommended(s)){
  const c=calc({...s,coat},24000)
  assert.deepEqual(c.issues,[],coat)
  assert.equal(c.n,10000)
  assert.equal(c.vf,650)
  assert.equal(c.dz,.1)
 }
})
