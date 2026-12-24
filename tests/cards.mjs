import {defaults,calc,toolsFor,materials} from '../docs/v21/mill.mjs'
import {setTask,jobList,presets} from '../docs/v21/jobs.mjs'
import {sources} from '../docs/v21/sources.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const list=[['material','operation','kind','diameter_mm','Z_or_rasp','angle','finish','reference','rpm','mm_min','ae_or_stepover','catalog_ap_or_limit','source']]
for(const [group,[,mats]] of Object.entries(materials))for(const mat in mats){
 const state={...defaults(),group,mat,cool:'vac',extraction:true,seriesOK:true,min:'100',feedMax:'15000',toolMax:'30000',length:'3',reach:'3.1'}
 for(const task in jobList(state)){
  setTask(state,task)
  for(const kind of toolsFor(state)){
   const s={...state,kind}
   for(const spec of presets(s)){
    const c=calc({...s,...spec,step:'.5',depth:'.5'},30000)
    assert.deepEqual(c.issues,[],JSON.stringify([s,spec]))
    list.push([mat,task,kind,c.d,kind==='burr'?spec.rasp:c.z,spec.included||'',spec.coat,spec.label,c.n,+c.vf.toFixed(6),+c.ae.toFixed(6),c.profile.catalogZ??c.profile.ap??'',sources[c.ref.id][2]])
   }
  }
 }
}
if(process.argv.includes('--csv')) writeFileSync('tests/presets.csv',list.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\n')+'\n')
console.log('Preset paths',list.length-1)
