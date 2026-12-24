import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { calc, defaults, materials, toolsFor, autoZ } from '../docs/v21/mill.mjs'
import {coatCatalog} from '../docs/v21/coat-data.mjs'
import { coating, coats, purpose } from '../docs/v21/coats.mjs'
import { recommended, recommendations, finishKeys, coatPhoto, matchFinishes, substrate } from '../docs/v21/finishes.mjs'
import { atlas, photo, shapeKey } from '../docs/v21/atlas.mjs'
import { toolTitle } from '../docs/v21/advice.mjs'

const images=JSON.parse(readFileSync('tests/photo-records.json','utf8'))
function checkPhotos(list){
 const bytes=list.map(path=>readFileSync('docs/'+path))
 assert.ok(bytes.every(x=>x.length>1000))
 assert.equal(new Set(bytes.map(x=>createHash('sha256').update(x).digest('hex'))).size,list.length)
}
test('Every cutter shape has one distinct photo, stock and edge material',()=>{
 for(const [key,tool] of Object.entries(atlas)){
  assert.ok(tool.stock&&tool.base)
  assert.ok(images.photos.find(x=>x.id===key))
  assert.ok(!['plastic','nonferrous'].includes(key))
 }
 assert.match(images.photos.find(x=>x.id==='tct').page,/whitesiderouterbits.com\/products\/1270/)
 checkPhotos(Object.keys(atlas).map(photo))
})
test('Every finish has an explanation and source, all original photos are distinct',()=>{
 assert.deepEqual([...finishKeys].sort(),Object.keys(coats).sort())
 const real=finishKeys.filter(coatPhoto)
 assert.deepEqual(finishKeys.filter(k=>!['other','unknown'].includes(k)).sort(),Object.keys(coatCatalog).sort())
 assert.equal(new Set(Object.values(coats)).size,finishKeys.length)
 assert.ok(Object.keys(coatCatalog).length>=51)
 assert.equal(matchFinishes('tiB2')[0],'tib2')
 assert.equal(matchFinishes('TA-C')[0],'tac')
 assert.deepEqual(matchFinishes('qzqzyz'),[])
 assert.ok(matchFinishes('Mugen').includes('mgplus'))
 for(const [k,row] of Object.entries(coatCatalog)){
  assert.equal(coats[k],row.name)
  assert.ok(matchFinishes(row.name).includes(k))
  assert.ok(row.examples&&row.code&&row.source&&purpose[k]===row.purpose&&row.purpose.length>24&&row.purpose.length<250,k)
  assert.equal(new URL(row.url).protocol,'https:')
  if(row.badge){
   assert.equal(coatPhoto(k),'')
   const job={...defaults(),coat:k}
   const r=calc(job,24000)
   if(recommended(job).includes(k))assert.equal(coating(job).warning,'')
   else assert.ok(r.invalid||r.issues.length,k+' unrelated finish was accepted')
   const own=calc({...job,mode:'own',units:'rpm',rated:'12000',charge:'400',ap:'.1'},24000)
   assert.deepEqual(own.issues,[],k)
   assert.equal(own.vf,400)
  }
 }
 assert.deepEqual(real.slice().sort(),Object.keys(images.coats).sort())
 checkPhotos(real.map(coatPhoto))
 for(const k of ['other','unknown'])assert.equal(coatPhoto(k),'')
})
test('Every material shows relevant coating choices and unique tool names at either cut',()=>{
 let count=0
 for(const [group,[,mats]] of Object.entries(materials))for(const mat of Object.keys(mats)){
  count++
  for(const cut of ['side','slot'])for(const d of ['2','3','3,175','4','6','6,35'])for(const machine of ['light','rigid']){
   const job={...defaults(),group,mat,cut,d,machine}
   const kinds=toolsFor(job)
   assert.equal(new Set(kinds.map(k=>toolTitle(job,k))).size,kinds.length)
   for(const kind of kinds){
    const s={...job,kind,rasp:mat==='fr4'?'test':mat==='phenolic'?'plain':'ten'}
    s.z=autoZ(s)
    assert.ok(atlas[shapeKey(kind)]&&substrate(s))
    const rec=recommended(Object.freeze(s))
    assert.ok(rec.length>0)
    assert.ok((recommendations(s).match(/class="coatMini/g)||[]).length<=3)
    assert.equal(new Set(rec).size,rec.length)
    assert.equal((recommendations(s).match(/data-finish/g)||[]).length,rec.length)
    for(const coat of rec){
     assert.ok(coats[coat]&&(coatPhoto(coat)||coatCatalog[coat]?.badge&&coatCatalog[coat].code))
     const selected={...s,coat}
     assert.equal(coating(selected).warning,'',JSON.stringify(selected))
    }
   }
  }
 }
 assert.equal(count,32)
})
test('Coating previews account for different materials, series, cutter and tested edge quality',()=>{
 const rec=s=>recommended({...defaults(),...s})
 const o={group:'plastic',kind:'o',z:'1',mat:'pc'}
 assert.equal(rec(o)[0],'bare')
 assert.ok(rec({...o,d:'2,5'}).includes('dlc'))
 assert.ok(!rec({...o,mat:'pvc'}).includes('zrn'))
 assert.equal(rec({...o,kind:'down',d:'3.175'})[0],'naco')
 assert.equal(rec({group:'steel',mat:'alloy',kind:'steel',machine:'rigid'})[0],'mg')
 assert.equal(rec({group:'carbon',mat:'cfrp',kind:'down',d:'4'})[0],'cvd')
 assert.equal(rec({group:'wood',mat:'ply',kind:'tct'})[0],'bare')
 assert.ok(rec({group:'wood',mat:'ply',kind:'tct'}).includes('tac'))
 assert.ok(!rec({...o,kind:'vf'}).includes('naco'))
})
test('Auto Z at a 24,000 rpm limit, no geometry, entry or additional limit is needed',()=>{
 const r=calc({...defaults(),depth:'1,2'},24000)
 assert.deepEqual([r.n,r.vf,r.passes,r.dz,r.entryF],[12936,620.928,8,0.15,null])
 assert.deepEqual(r.issues,[])
 const side={...defaults(),d:'6',task:'side',cut:'side',coat:'bare'}
 assert.equal(calc({...side,depth:'.2'},24000).issues.length,0)
 const deep=calc({...side,depth:'9'},24000)
 assert.deepEqual(deep.issues,[])
 assert.equal(deep.dz*deep.passes,9)
 assert.ok(deep.dz<=deep.profile.ap&&deep.passes>1)
 const dry={...defaults(),d:'2',cool:'dry',coat:'dlc',depth:'1'}
 assert.ok(calc(dry,24000).issues.length)
 assert.ok(calc({...dry,step:'0,1'},24000).issues.length)
})
test('Every tool can specify a ceiling, insert face mill requires it',()=>{
 const html=readFileSync('docs/index.html','utf8')
 const ui=readFileSync('docs/v21/ui.mjs','utf8')
 assert.doesNotMatch(html,/data-open="sources"|>Данные</)
 assert.equal(ui.match(/input\('toolMax'/g)?.length,1)
 assert.ok(ui.includes("input('toolMax',s.kind==='face'?"))
 assert.match(ui,/optional\('[^']+',entryFields/)
 assert.match(ui,/pick\('entry','Как начать рез'/)
 assert.match(ui,/optional\('Длина заточки/)
})
