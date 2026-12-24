import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {calc,defaults} from '../docs/v21/mill.mjs'
import {directions,pairDrawing} from '../docs/v21/compression.mjs'
import {showFlutes} from '../docs/v21/flutes.mjs'
const wood={...defaults(),group:'wood',mat:'ply',kind:'compression',edge:'both',d:'6',length:'12',reach:'15',depth:'6',through:'.2',up:'2',cool:'vac'}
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
  assert.match(r.notes[0],/1 мм ниже верха.*1,8 мм выше низа/)
  const partial=job({...setup,depth:'6.1',up:'2.2'})
  assert.equal(partial.passes,3)
  assert.match(partial.issues[0],/Первый проход 2,03333 мм/)
  assert.match(job({...setup,up:'3'}).issues[0],/нижний участок/)
  assert.match(job({...setup,through:'2'}).issues[0],/низа или ниже/)
  assert.equal(job({...setup,through:'',path:'blind'}).issues.length,0)
  assert.equal(job({...setup,depth:'3'}).passes,1)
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
  assert.ok(job({kind,mat,path:'blind',depth:'3',coat:kind==='straight'?'tac':'naco',z:kind==='straight'?'3':'4',breaker:true}).invalid)
 }
 for(const [d,coat] of [['3','zrn'],['2.5','bare'],['3.175','dlc'],['3.175','bare']]){
  const c=calc({...defaults(),kind:'o',group:'plastic',mat:'pc',cool:'air',z:'1',d,coat},24000)
  assert.ok(c.invalid||c.ref.estimate)
 }
})
