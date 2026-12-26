import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {calc,defaults} from '../docs/v21/mill.mjs'
import {directions,pairDrawing} from '../docs/v21/compression.mjs'
import {showFlutes} from '../docs/v21/flutes.mjs'
const wood={...defaults(),group:'wood',mat:'ply',kind:'compression',edge:'both',d:'6',length:'12',reach:'15',depth:'5.8',zero:'pad',pad:'4',through:'.2',up:'2',cool:'vac'}
const job=(s={},n=24000)=>calc({...wood,...s},n)
test('No orphan example or machine-fit controls in either mode',()=>{
 const html=readFileSync('docs/index.html','utf8')
 assert.match(html,/class="machineNote"/)
 for(const src of [html,...readdirSync('docs/v21/').filter(t=>t.endsWith('.mjs')).map(t=>readFileSync('docs/v21/'+t,'utf8'))]){
  assert.doesNotMatch(src,/machineFit|fitBody|fitLink|casesBody|Примеры обработки|Подойдёт ли режим моему|Начните на отходе|Вход лучше вынести/)
 }
})
test('Transition of both compression geometries is measured from the tip at actual equalized depth',()=>{
 for(const kind of ['compression','tct']){
  const setup={kind,z:kind==='tct'?'1':'2',mode:'own',units:'rpm',rated:'12000',charge:'900',ap:'3'}
  const r=job(setup)
  assert.equal(r.issues.length,0)
  assert.equal(r.depth,6)
  assert.equal(r.passes,2)
  assert.equal(r.dz,3)
  assert.equal(r.plan.sheet,5.8)
  assert.equal(r.plan.end,-.2)
  assert.match(r.notes[0],/1 мм ниже верха.*1,8 мм выше низа/)
  const partial=job({...setup,depth:'5.9',up:'2.2'})
  assert.equal(partial.passes,3)
  assert.match(partial.issues[0],/Первый проход 2,03333 мм/)
  assert.match(job({...setup,up:'3'}).issues[0],/нижний участок/)
  assert.match(job({...setup,through:'2'}).issues[0],/низа или ниже/)
  assert.equal(job({...setup,through:'',path:'blind'}).issues.length,0)
  assert.equal(job({...setup,depth:'2.8'}).passes,1)
  assert.equal(job({...setup,depth:'3'}).passes,2)
  assert.match(pairDrawing(kind),/Первый проход.*Сквозной рез/s)
  assert.match(directions(kind),/несколько проходов/)
 }
})
test('No material example or job mutation in Z1–5. Highlight one of Z equal distances',()=>{
 for(const s of [defaults(),wood,{...wood,kind:'burr',group:'carbon',mat:'cfrp'}]){
  const buttons=Array.from({length:5},()=>({setAttribute(k,v){this[k]=v}}))
  const content={},body={querySelector(){return content},querySelectorAll(){return buttons}}
  showFlutes(body,Object.freeze(s))
  for(const [i,b] of buttons.entries()){
   b.onclick()
   assert.equal((content.innerHTML.match(/<i>/g)||[]).length,i+1)
   assert.doesNotMatch(body.innerHTML+content.innerHTML,/алюмин|фанер|карбон|Д16|об\/мин/i)
  }
 }
})
test('Retired trial data cannot be used for other cutting tools',()=>{
 for(const mat of ['ldsp','hpl'])for(const kind of ['straight','rough']){
  const fields={kind,mat,path:'blind',depth:'3',coat:kind==='straight'?'tac':'naco',z:kind==='straight'?'3':'4'}
  const r=job(fields)
  if(mat==='hpl'&&kind==='rough'){
   assert.equal(r.invalid,true)
   continue
  }
  assert.equal(r.profile.type,'estimate')
  assert.equal(r.ref.estimate,true)
  assert.equal(r.profile.basis,'wood')
  assert.equal(r.n,kind==='straight'?18000:13500)
  assert.equal(r.dz,3)
  assert.equal(job({...fields,catalog:true}).invalid,true)
 }
 for(const [d,coat] of [['3','zrn'],['2.5','bare'],['3.175','dlc'],['3.175','bare']]){
  const c=calc({...defaults(),kind:'o',group:'plastic',mat:'pc',cool:'air',z:'1',d,coat},24000)
  assert.equal(c.profile.type,'estimate')
  assert.equal(c.ref.estimate,true)
  assert.equal(c.n,18000)
  const ipm=d==='2.5'?55+(2.5-2.38125)/(3-2.38125)*15:70
  assert.ok(Math.abs(c.vf-ipm*25.4)<1e-8)
  assert.equal(c.profile.speedRef,'o-spiral')
  if(coat==='zrn')assert.match(c.issues.join(' '),/покрытие/)
 }
})
