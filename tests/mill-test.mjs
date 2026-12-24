// Run with node --test mill-test.mjs. Values are independent of any internal arrays.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calc, defaults, toolsFor } from '../docs/v21/mill.mjs'

const near = (actual, expected) => assert.ok(
  Number.isFinite(actual) && Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)),
  `Expected ${expected} but got ${actual}`
)
function run(fields = {}, max = 24000) {
  const input = Object.freeze({ ...defaults(),task:fields.cut||'slot', ...fields })
  const row = calc(input, max)
  if (!row.invalid) {
    assert.ok(Number.isSafeInteger(row.n) && row.n > 0 && row.n <= max)
    assert.ok(Number.isFinite(row.vf) && row.vf > 0)
    near(row.actual, Math.PI * row.n * (row.groove?.width ?? row.d) / 1000)
    near(row.vf, row.perRev * row.n)
    if (row.fz !== null) near(row.vf, row.fz * row.z * row.n)
    if (row.passes) near(row.dz * row.passes, row.depth)
  }
  return row
}
function ok(fields, max) {
  const row = run(fields, max)
  assert.ok(!row.invalid, row.issues.join(' '))
  assert.deepEqual(row.issues, [])
  return row
}
function rejected(fields, max) {
  const row = run(fields, max)
  assert.ok(row.invalid && row.issues.length && row.n == null, JSON.stringify([fields, max, row]))
}
function flagged(fields, max) {
  const row = run(fields, max)
  assert.ok(row.issues.length > 0, JSON.stringify([fields, max, row]))
  return row
}

const metal = { group:'nonferrous', mat:'d16', machine:'light', d:'3', z:'2', kind:'alu', cut:'slot', cool:'air' }
const own = { ...metal, mode:'own', units:'vc', rated:'180', charge:'0,04', ap:'0.5' }
const steel = { catalog:true,coat:'mg', group:'steel', mat:'steel', machine:'rigid', kind:'steel', d:'6', z:'2', cool:'wet' }
const plastics = { group:'plastic', mat:'acrylic', kind:'o', d:'3.175', z:'1', cut:'slot', cool:'air', coat:'bare' }
const compression = { catalog:true,coat:'naco', group:'wood', mat:'ply', kind:'compression', d:'6', z:'2', cool:'vac',
  edge:'both', depth:'5.8', up:'2', zero:'pad',pad:'4',through:'0.2', length:'12', reach:'15' }
const carbon = { machine:'medium', catalog:true,coat:'bare',step:'0.5',group:'carbon', mat:'cfrp', kind:'burr', rasp:'ten', d:'3.175', cool:'vac' }

test('Fresh state and Ø3 mm, two flutes, 24 000 rpm spindle', () => {
  const a = defaults()
  a.d = '7'
  assert.notEqual(defaults().d, '7')
  ok({})
  const row = ok(metal)
  near(row.target, 500 * .3048 * .8 * 1000 / (3 * Math.PI))
  assert.equal(row.n, 12936)
  assert.equal(row.limited, false)
  near(row.fz, 0.024)
  near(row.vf, 620.928)
  near(row.ae, 3)
  near(row.dz, 0.15)
  near(ok({ ...metal, machine:'medium' }).dz, 0.6)
  near(ok({ ...metal, machine:'heavy' }).dz, 0.9)
})

test('RedLine 45° lower IPT at and between inch diameters', () => {
  for (const [d, fz] of [['3',.024], ['3,175',.0254], ['6',.02992], ['6,175',.0302], ['6.35',.03048]]) {
    near(ok({ ...metal, d }).fz, fz)
  }
})

test('Most restrictive spindle, tool and feed limits preserve chip load', () => {
  for (const max of [12000, 24000, 30000]) {
    for (const toolMax of [14000, 40000]) {
      for (const feedMax of [520, 731.1, 5000]) {
        const row = ok({ ...metal, toolMax:String(toolMax), feedMax:String(feedMax) }, max)
        assert.equal(row.n, Math.min(12936, max, toolMax, Math.floor(feedMax * 1000 / 48)))
        assert.ok(row.vf <= feedMax + 1e-8)
        near(row.fz, 0.024)
      }
    }
  }
})

test('No silent speed increase past calculated rpm or a minimum/maximum conflict', () => {
  rejected({ ...metal, min:'24001' })
  rejected({ ...metal, min:'10834', feedMax:'520' })
  rejected({ ...metal, min:'10000', toolMax:'9999' })
  rejected({ ...steel, min:'3401' })
  assert.equal(ok({ ...steel, min:'3400' }).n, 3400)
  flagged(steel, 2000)
})

test('Passport Vc + fz, step and equalised passes', () => {
  const row = ok({ ...own, cut:'side', ae:'0,45', depth:'2.15', step:'0.4' })
  assert.equal(row.manual, true)
  assert.equal(row.n, Math.round(180000 / (Math.PI * 3)))
  near(row.ae, 0.45)
  near(row.vf, row.n * 0.08)
  assert.equal(row.passes, 6)
  near(row.dz, 2.15 / 6)
  near(ok({ ...own, depth:'0,1' }).dz, 0.1)
  assert.equal(ok({ ...own, depth:'0.3', step:'0.1' }).passes, 3)
  rejected({ ...own, step:'0.501' })
  for (const ae of ['', '0', '3', '3.01']) rejected({ ...own, cut:'side', ae })
})

test('Passport rpm + mm/min is already the complete table feed', () => {
  const mode = { ...own, units:'rpm', rated:'18000', charge:'1440' }
  const row = ok(mode, 12000)
  near(row.fz, 0.04)
  near(row.vf, 960)
  assert.equal(row.n, 12000)
  const capped = ok({ ...mode, feedMax:'800' })
  assert.equal(capped.n, 10000)
  near(capped.vf, 800)
  for (const field of ['rated', 'charge', 'ap']) {
    for (const raw of ['', '0', '-1', '1,2,3', 'Infinity']) rejected({ ...mode, [field]:raw })
  }
})

test('D-034, D-052–053 and D-118–119 data stay tied to material and operation', () => {
  for (const [mat, d, z, cut, n, vf, ae, dz] of [
    ['steel', 3, 2, 'slot', 6900, 140, 3, 1.05],
    ['steel', 4, 2, 'slot', 5200, 160, 4, 2],
    ['steel', 6, 4, 'side', 3400, 540, 0.6, 9],
    ['alloy', 2, 2, 'side', 9500, 170, 0.14, 3],
    ['inox', 8, 4, 'side', 2400, 380, 1.2, 12],
    ['alu', 3, 2, 'slot', 20000, 600, 3, 3],
    ['alu', 6, 2, 'side', 17500, 1400, 1.2, 9]
  ]) {
    const fields = mat === 'alu' ? { ...metal, machine:'rigid', cool:'wet',catalog:true,coat:'bare' } : steel
    const row = ok({ ...fields, mat, d:String(d), z:String(z), cut })
    assert.equal(row.n, n)
    near(row.vf, vf)
    near(row.ae, ae)
    near(row.dz, dz)
  }
  rejected({ ...steel, cut:'slot', z:'4' })
  rejected({ ...steel, machine:'light' })
  rejected({ ...steel, d:'6.35' })
  const interpolated=ok({ ...steel, catalog:false, d:'6.35' })
  assert.equal(interpolated.ref.estimate,true)
  near(interpolated.n,Math.round(3400*6/6.35))
  near(interpolated.fz,.025)
  assert.equal(ok({ ...steel,catalog:false,z:'4' }).profile.type,'estimate')
  rejected({ ...steel,coat:'bare' })
  flagged({ ...steel, cool:'air' })
})

test('Estimates replace unverified trials without masquerading as exact cards',()=>{
 for(const mat of ['pc','acrylic','extruded','pvc','pom','acp']){
  const r=ok({...plastics,mat})
  assert.equal(r.profile.type,'estimate')
  assert.equal(r.ref.estimate,true)
  rejected({...plastics,mat,catalog:true})
  assert.notEqual(r.vf,450)
 }
 near(ok({...plastics,catalog:true,d:'3',cut:'side'}).vf,300)
 flagged({...plastics,mat:'pc',entry:'axial',ramp:'80'})
})
test('Wood geometry selection and first / final compression pass', () => {
  for (const [edge, kind] of [['top','down'], ['bottom','up'], ['both','compression']]) {
    assert.equal(toolsFor({ ...compression, edge })[0], kind)
  }
  const row = ok(compression)
  assert.equal(row.passes, 2)
  near(row.dz, 3)
  near(row.vf, 2794)
  const unknownTransition=ok({ ...compression, up:'' })
  near(unknownTransition.vf,2794)
  assert.match(unknownTransition.notes.join(' '),/нижнего участка/)
  for (const fields of [{ depth:'' }, { up:'3' }, { through:'2' }, { step:'1.5' }]) {
    flagged({ ...compression, ...fields })
  }
  flagged({ ...compression, depth:'6.1', up:'2.2' })
  rejected({ ...compression, mat:'osb' })
  rejected({ ...compression, z:'4' })
})

test('Carbon and glass rasp feeds convert in/min to mm/min once only', () => {
  for (const [mat, d, n, vf] of [
    ['cfrp','3',12200,457.2], ['gfrp','3',9100,711.2],
    ['cfrp','3.175',12200,457.2], ['gfrp','3,175',9100,711.2],
    ['cfrp','6.35',6100,457.2], ['gfrp','12.7',2200,533.4]
  ]) {
    const row = ok({ ...carbon, mat, d, z:'10' })
    assert.equal(row.n, n)
    assert.equal(row.fz, null)
    near(row.vf, vf)
    near(row.profile.catalogZ, Number(d.replace(',', '.')))
    near(row.ae, row.profile.catalogZ)
    near(row.dz,0.5)
  }
  rejected({ ...carbon, d:'3.05' })
  near(flagged(carbon, 6100).vf, 228.6)
  rejected({ ...carbon, cut:'side' })
  rejected({ ...carbon, mat:'fr4' })
  // Dust extraction is chosen through the coolant selector alone.
  assert.equal(defaults().extraction,undefined)
  near(ok({ ...carbon, extraction:false }).vf,457.2)
  flagged({ ...carbon, cool:'air' })
  flagged({ ...carbon, entry:'axial', ramp:'100' })
  const ownBurr = ok({ ...carbon, d:'3', mode:'own', units:'rpm', rated:'12000', charge:'600', ap:'1' }, 9000)
  near(ownBurr.vf, 450)
  assert.equal(ownBurr.fz, null)
})

test('Composite rows retain their feed while a missing Z limit gets an explicit estimate', () => {
  const down = { ...carbon, coat:'cvd',kind:'down', d:'4', z:'2' }
  const row = ok(down)
  assert.equal(row.n, 7960)
  near(row.vf, 340)
  near(row.profile.catalogZ,4)
  near(row.dz,0.5)
  const glass = ok({ ...down, mat:'gfrp', cut:'side' })
  assert.equal(glass.n, 7960)
  near(glass.vf, 510)
  near(glass.profile.catalogZ,8)
  near(glass.dz,0.5)
  near(glass.ae, 1.4)
  const trial = { ...carbon, rasp:'test',step:'' }
  rejected(trial)
  rejected({ ...trial, step:'0.25' })
  const estimated=ok({...down,mat:'gfrp',step:''})
  assert.equal(estimated.profile.catalogZ,null)
  assert.equal(estimated.profile.adjusted,true)
  assert.equal(estimated.ref.estimate,true)
  near(estimated.dz,1)
  near(estimated.n,3980)
  near(estimated.vf,170)
  rejected({...down,mat:'gfrp',step:'1.01'})
  const family=ok({...trial,catalog:false})
  assert.equal(family.profile.type,'estimate')
  assert.equal(family.fz,null)
  near(family.dz,.25*3.175)
  near(ok({...down,mat:'gfrp',step:'0.5'}).dz,0.5)
})

test('Only permitted ramps, with the selected entry feed and angle', () => {
  const ramp = { ...steel, entry:'ramp', angle:'5', ramp:'127.5' }
  flagged({ ...ramp, ramp:'' })
  flagged({ ...ramp, ramp:'',angle:'89' })
  const row = ok(ramp)
  near(row.entryF, 127.5)
  near(row.run, 3 / Math.tan(Math.PI / 36))
  near(row.vertical, 127.5 * Math.sin(Math.PI / 36))
  near(ok({ ...ramp, ramp:'45' }).entryF, 45)
  assert.equal(defaults().allowed,undefined)
  near(ok({ ...ramp, allowed:false }).entryF,127.5)
  flagged({ ...ramp, angle:'90' })
  flagged({ ...ramp, angle:'0' })
  flagged({ ...ramp, entry:'helix',ramp:'' })
  flagged({ ...ramp, ramp:'400', feedMax:'300' })
  flagged({ ...own, entry:'axial' })
  near(ok({ ...own, entry:'axial', ramp:'150' }).entryF, 150)
})

test('Sheet thickness, Z zero, and optional sacrificial material are independent',()=>{
 for(const [zero,through,pad,travel,start,end] of [
   ['bed','','',5.8,5.8,0],['top','0','',5.8,0,-5.8],
   ['pad','0,2','4',6,5.8,-.2],['topPad','.2','4',6,0,-6]
 ]){
  const row=ok({...compression,zero,through,pad})
  near(row.depth,travel)
  near(row.plan.sheet,5.8)
  near(row.plan.start,start)
  near(row.plan.end,end)
  near(row.plan.start-row.plan.end,travel)
  near(row.dz,travel/2)
 }
 for(const zero of ['bed','top','oops'])rejected({...compression,zero})
 for(const pad of ['','0','.1','.2','abc'])rejected({...compression,pad})
 rejected({...compression,length:'5.9'})
 rejected({...compression,through:'-0.2'})
 const pocket=ok({...compression,path:'blind'})
 near(pocket.plan.exit,0)
 near(pocket.depth,5.8)
 near(pocket.plan.end,-5.8)
})

test('Thickness plus exit respects exact flute length and blocks holder contact despite binary drift',()=>{
 const cutter={...compression,kind:'up',catalog:false,coat:'bare',edge:'none',pad:'2'}
 // 2.1 + .2 rounds up in binary. A flute exactly 2.3 mm long is sufficient.
 const exact=ok({...cutter,depth:'2.1',through:'.2',length:'2.3',reach:'6'})
 assert.equal(exact.depth,2.3)
 // 3.3 + .3 rounds down. A reach exactly equal to travel still collides.
 rejected({...cutter,depth:'3.3',through:'.3',length:'3.6',reach:'3.6'})
 const clear=ok({...cutter,depth:'3.3',through:'.3',length:'3.6',reach:'3.601'})
 assert.equal(clear.depth,3.6)
})

test('Cutting length, overhang, tool collision and invalid entries', () => {
  assert.equal(ok({ ...metal, length:'12' }).long, false)
  assert.equal(flagged({ ...metal, length:'12.01' }).long, true)
  flagged({ ...metal, reach:'13' })
  rejected({ ...metal, length:'10', reach:'9' })
  rejected({ ...metal, length:'5', depth:'6' })
  rejected({ ...metal, reach:'6', depth:'6' })
  rejected({ ...metal, depth:'10', step:'0.000001' })
  for (const max of [0, -1, 10.5, NaN, Infinity, '24000']) rejected(metal, max)
  for (const d of ['', '-1', '0', '1e3', 'Ø6', '3,,1', '1001']) rejected({ ...metal, d })
  for (const z of ['', '-1', '0', '2.5', '2a', '101']) rejected({ ...metal, z })
  for (const field of ['feedMax','min','toolMax','length','reach','step','depth']) {
    for (const raw of ['0', '-1', 'abc']) rejected({ ...metal, [field]:raw })
  }
})

import {materials,machines,coolants,autoZ} from '../docs/v21/mill.mjs'
import {metal as metalPhotos} from '../docs/v21/photos-metal.mjs'
import {plastic} from '../docs/v21/photos-plastic.mjs'
import {board} from '../docs/v21/photos-board.mjs'
import {boardProps} from '../docs/v21/props-board.mjs'
import {metalProps} from '../docs/v21/props-metal.mjs'
import {plasticProps} from '../docs/v21/props-plastic.mjs'
import {readFileSync} from 'node:fs'
import {advice} from '../docs/v21/advice.mjs'
import {coating} from '../docs/v21/coats.mjs'
import {atlas,illustration,photo,shapeKey} from '../docs/v21/atlas.mjs'
const refs=JSON.parse(readFileSync('tests/technical-records.json','utf8'))
import {origin,compare} from '../docs/v21/resources.mjs'
test('All sample photos and properties have private reference records',()=>{
 const photos={...metalPhotos,...board,...plastic},props={...metalProps,...boardProps,...plasticProps}
 const mats=Object.values(materials).flatMap(([,g])=>Object.keys(g))
 assert.equal(mats.length,32)
 for(const id of mats){
  const a=photos[id],p=props[id]
  const record=refs.images[id]
  assert.ok(a.credit&&record?.credit&&a.subject&&a.look&&a.verify,id)
  assert.equal(record.subject,a.subject)
  assert.equal(new URL(record.url).protocol,'https:')
  if(a.attribution){
   assert.equal(new URL(record.url).hostname,'commons.wikimedia.org')
   assert.equal(record.credit,a.credit)
  }else{
   assert.ok(record.title&&record.imageUrl&&record.imageUrl.startsWith('https://'),id)
  }
  assert.ok(readFileSync('docs/'+a.src).length>1000,id)
  assert.ok(p.diff&&p.cut&&photos[p.vs]&&p.vs!==id,id)
 }
 for(const [t,url] of refs.materials)assert.ok(t&&/^https?:/.test(url))
 assert.equal(Object.keys(atlas).length,16)
 for(const key of Object.keys(atlas))assert.ok(!/undefined|NaN/.test(illustration(key)))
})
test('Mode, coating and operation determine which source applies',()=>{
 const brass={...defaults(),mat:'brass',kind:'nonferrous',z:'1',coat:'bare'}
 near(calc(brass,24000).vf,240)
 near(calc({...brass,task:'side',cut:'side',coat:'dlc',d:'4'},24000).vf,800)
 near(calc({...brass,task:'side',cut:'side',coat:'bare',d:'4'},24000).vf,400)
 const plain={...defaults(),mat:'ply',group:'wood',kind:'straight',coat:'tac',d:'2',cool:'vac'}
 const straight=ok(plain)
 assert.equal(straight.profile.type,'estimate')
 near(straight.vf,900)
 rejected({...plain,catalog:true})
 const tct={...plain,kind:'tct',z:'1',up:'0.4',depth:'1.5',step:'.75'}
 const knives=ok(tct)
 assert.equal(knives.profile.type,'estimate')
 near(knives.dz,.75)
 near(knives.vf,450)
 assert.equal(knives.passes,2)
 rejected({...tct,catalog:true})
 rejected({...tct,up:'3',through:'0.1'})
 assert.ok(calc({...tct,up:'.8'},24000).issues.length>0)
 for(const job of [plain,tct]){
  const selected={...job,coat:'dlc'}
  const warning=coating(selected).warning
  assert.ok(warning)
  const r=flagged(selected)
  assert.ok(r.issues.includes(warning))
  near(r.fz,straight.fz)
 }
})
test('Material, machine and cooling matrix',()=>{
 let total=0,supported=0
 for(const [group,[,mats]] of Object.entries(materials)) for(const mat of Object.keys(mats)){
  const job={...defaults(),group,mat}
  for(const kind of toolsFor(job))for(const machine of Object.keys(machines))for(const cut of ['slot','side'])for(const cool of Object.keys(coolants))for(const d of ['1.5','2','3','3.175','6','12']){
   const s={...job,kind,machine,task:cut,cut,cool,d}
   s.z=autoZ(s)
   const c=calc(s,24000)
   total++
   assert.ok(advice(s)&&atlas[shapeKey(kind)])
   assert.ok(coating(s).text)
   if(group==='steel'&&machine!=='rigid'){
    assert.equal(c.invalid,true)
    assert.ok(c.issues.length)
    continue
   }
   assert.ok(!c.invalid,JSON.stringify({group,mat,kind,machine,cut,cool,d,issues:c.issues}))
   supported++
   assert.ok(c.vf>0&&c.n>0&&c.n<=24000&&c.ae>0&&c.ae<=Number(d))
   assert.ok(c.dz>0)
   assert.ok(cut==='slot'?c.ae===Number(d):c.ae<Number(d))
   if(kind==='burr')assert.equal(c.fz,null)
   else near(c.vf,c.n*c.fz*Number(s.z))
   assert.ok(!/undefined|NaN|https?:undefined/.test(origin(s,c)+compare(s,c)))
  }
 }
 console.log('Matrix',total,'valid arithmetic',supported)
})


test('Sources distinguish limits, depth estimates and unsupported finishes',()=>{
 assert.equal(ok({}).limiting,'')
 assert.equal(ok({},9000).limiting,'шпиндель')
 assert.equal(ok({toolMax:'9000'}).limiting,'оснастка')
 assert.equal(ok({feedMax:'520'}).limiting,'подача осей')
 const light={...defaults(),task:'side',cut:'side'}
 // Aluminium side milling is based on a 20% radial engagement.
 near(ok(light).ae,.6)
 near(ok({...light,d:'1'}).ae,.2)
 near(ok({...light,d:'6'}).ae,1.2)
 assert.match(origin(defaults(),ok({})),/0,05 × 3 = 0,15 мм/)
 assert.ok(ok(light).ref.estimate)
 const extrapolated=run({...metal,d:'16'})
 assert.equal(extrapolated.profile.outside,true)
 assert.match([...extrapolated.notes,...extrapolated.issues].join(' '),/экстраполяц|вне диапазона/)
 assert.equal(ok({...metal,d:'12'}).profile.outside,false)
})
test('Pressure, face quality and chip exit are separate cut priorities',()=>{
 const sel=(group,mat,edge,path='through')=>toolsFor({...defaults(),mat,group,edge,path})[0]
 for(const [edge,first] of Object.entries({none:'up',thin:'down',top:'down',bottom:'up',both:'compression'})){
  assert.equal(sel('wood','ply',edge),first)
 }
 assert.equal(sel('wood','ply','both','blind'),'up')
 for(const [group,mat,kind] of [['plastic','pc','o'],['nonferrous','d16','alu']]){
  assert.equal(sel(group,mat,'none'),kind)
  assert.equal(sel(group,mat,'thin'),'down')
  assert.notEqual(sel(group,mat,'thin','blind'),'down')
 }
 const thin={catalog:true,...plastics,mat:'pc',kind:'down',coat:'naco'}
 const al={catalog:true,...metal,kind:'down',coat:'zrn',cool:'mql',d:'3.175',z:'1'}
 near(ok(thin).vf,1778)
 near(ok(al).vf,889)
 for(const opt of [thin,al]){
  rejected({...opt,path:'blind'})
  rejected({...opt,coat:'bare'})
  rejected({...opt,cut:'side'})
  rejected({...opt,d:'3'})
 }
})
test('Blind slots exclude downcut spirals but retain other cutter options',()=>{
 for(const [group,mat,cool] of [
  ['wood','ply','vac'],['plastic','pc','air'],['nonferrous','d16','mql'],['carbon','cfrp','vac']
 ]){
  const fields={...defaults(),group,mat,cool,d:'4',kind:'down',path:'blind'}
  fields.z=autoZ(fields)
  const permitted=toolsFor(fields)
  assert.ok(permitted.length>0)
  assert.ok(!permitted.includes('down'))
  rejected(fields)
  assert.ok(toolsFor({...fields,path:'through'}).includes('down'))
  const side={...fields,cut:'side',task:'side'}
  assert.ok(toolsFor(side).includes('down'))
  const row=ok(side)
  assert.ok(row.ae<row.d)
 }
})
test('Metric wood Z2/Z3 ramp, through exit and carbon toolRow',()=>{
 const job={...compression,entry:'ramp',angle:'2',coat:'naco',kind:'down'}
 near(ok({...job,d:'3',length:'8',reach:'10'}).entryF,1800)
 near(ok({...job,z:'3'}).entryF,2300)
 flagged({...job,z:'3'},9000)
 const noExit=ok({...compression,through:'',zero:'bed'})
 near(noExit.depth,5.8)
 near(noExit.dz,2.9)
 near(noExit.plan.end,0)
 flagged({...compression,through:'2.1'})
 ok({...compression,path:'blind',through:''})
 const copperClad={...carbon,mat:'fr4',rasp:'test',d:'1.5',step:'0.2',coat:'naco'}
 rejected(copperClad)
 const fr4=ok({...copperClad,catalog:false,coat:'bare'})
 assert.equal(fr4.profile.basis,'fr4')
 near(fr4.n,24000)
 near(fr4.vf,810)
 assert.equal(fr4.fz,null)
})

test('Reference links are isolated in sources.mjs, illustrations and photos are local',()=>{
 for (const name of ['flutes','atlas','resources','trial','quality','ui','guide','drill-ui','samples','compression','app']){
  const src=readFileSync('docs/v21/'+name+'.mjs','utf8')
  assert.doesNotMatch(src,/<a\s|target="_blank"|https:\/\//i)
  if(name==='quality')assert.doesNotMatch(src,/проверьте|осмотрите|измерьте|нажмите|<details/i)
 }
 assert.doesNotMatch(readFileSync('docs/index.html','utf8'),/<a\s|target="_blank"|https:\/\//i)
 for(const key of Object.keys(atlas))assert.ok(readFileSync('docs/'+photo(key)).length>5000)
 for(const key of ['naco','dlc','tac','zrn','altin','tialsin'])assert.ok(readFileSync('docs/v21/cuts/'+key+'.webp').length>5000)
})
test('Specific O-flute profiles by coating and diameter',()=>{
 for(const kind of ['down','o']){
  const job={...defaults(),catalog:true,d:'4.7625',coat:'zrn',kind,z:'1',cool:'mql'}
  near(ok(job).vf,1397)
  near(ok(job).n,18000)
 }
 for(const kind of ['down','o']){
  const job={...defaults(),...plastics,catalog:true,mat:'pc',z:'1',kind,coat:'naco',d:'6.35'}
  near(ok(job).vf,3683)
  assert.ok(!coating(job).warning)
 }
})

import {count,toothTip,showFlutes} from '../docs/v21/flutes.mjs'

test('Flute guide covers each choice and never alters the job',()=>{
 let descriptions=0
 for(const [group,[,options]] of Object.entries(materials)){
  for(const mat of Object.keys(options))for(const cut of ['slot','side']){
   const base={...defaults(),mat,group,cut}
   for(const kind of toolsFor(base))for(const z of ['1','2','3','4','5','6','12']){
    const s=Object.freeze({...base,kind,z})
    assert.equal(count(s),Number(z))
    const notes=[toothTip(s),toothTip(s,Number(z))]
    for(const value of notes){
     assert.ok(value.length>10)
     assert.doesNotMatch(value,/undefined|NaN|<a |https?:/)
     descriptions++
    }
   }
  }
 }
 for(const z of ['','0','2.2','1.2.3','-1','aaa','<b>','101'])assert.equal(count({z}),0)
 const s=Object.freeze(defaults()),c=Object.freeze(calc(s,24000))
 const controls=[1,2,3,4,5].map(i=>({setAttribute(k,v){this[k]=v}}))
 const body={'.zexample':{},'.zcopy':{},querySelector(q){return this[q]},querySelectorAll(){return controls}}
 showFlutes(body,s,c)
 assert.match(body.innerHTML,/Z5\+/)
 assert.equal(controls[1]['aria-pressed'],'true')
 controls[3].onclick()
 assert.match(body['.zcopy'].innerHTML,/Z4 · ¼ пути на зуб/)
 assert.doesNotMatch(body.innerHTML + body['.zcopy'].innerHTML,/алюмин|д16|24000|0,026|сталь/i)
 assert.equal(s.z,'2')
 near(c.vf,620.928)
 assert.equal(c.n,12936)
 assert.equal(controls[3]['aria-pressed'],'true')
 assert.equal(controls[1]['aria-pressed'],'false')
 for(const b of controls)b.onclick()
 assert.match(body['.zcopy'].innerHTML,/Пять зубьев/)
 assert.ok(descriptions>2000)
 console.log('Flute hints',descriptions)
})

test('Z3 uncoated side cut is not copied from Z2 and not used for a slot',()=>{
 for(const [mat,kind] of [['d16','alu'],['brass','nonferrous'],['copper','nonferrous']]){
  for(const [d,n,f] of [[1,24000,470],[2,23900,930],[3,15900,930],[4,11900,930],[5,9500,930],[6,8000,940],[8,6000,940],[10,4800,940],[12,4000,940]]){
   const input={...metal,catalog:true,mat,kind,d:String(d),z:'3',coat:'bare',cut:'side'}
   const r=ok(input)
   assert.equal(r.ref.estimate,true)
   assert.equal(r.profile.adjusted,true)
   near(r.dz,d)
   near(r.vf,f)
   assert.equal(r.profile.upperOnly,true)
   const ready=ok({...input,step:'0.05'})
   assert.equal(ready.n,n)
   near(ready.vf,f)
   near(ready.ae,.2*d)
   near(ready.dz,.05)
   assert.notEqual(run({...input,cut:'slot'}).profile?.upperOnly,true)
  }
 }
 const z4=ok({...metal,z:'4'})
 assert.equal(z4.profile.type,'estimate')
 near(z4.vf,Math.round(182*.8*1000/Math.PI/3)*4*.013)
 rejected({...metal,z:'4',catalog:true})
 rejected({...plastics,z:'2',mode:'own',rated:'150',charge:'0.05',ap:'0.4'})
 ok({...plastics,kind:'plastic',z:'2',mode:'own',rated:'150',charge:'0.05',ap:'0.4'})
})
test('Z3 compression uses the tested series and its rounded ramp feed',()=>{
 for(const [d,f,ramp,mf,mr] of [[3.175,80,27,160,54],[6,170,57,330,110],[6.35,170,57,330,110],[9.525,300,100,400,133],[12,350,117,450,150],[12.7,350,117,450,150]]){
  const tool={...compression,entry:'ramp',angle:'2',coat:'naco',d:String(d),length:'6',reach:'8',up:'.4',depth:'3',z:'3'}
  for(const [mat,ipm,entry] of [['ply',f,ramp],['mdf',mf,mr]]){
   const r=ok({...tool,mat})
   near(r.vf,ipm*25.4)
   near(r.entryF,entry*25.4)
   flagged({...tool,mat},9000)
  }
  rejected({...tool,coat:'bare'})
  rejected({...tool,coat:'unknown'})
 }
})
