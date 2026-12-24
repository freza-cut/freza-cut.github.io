import {toolsFor,materials} from './mill.mjs'
import {jobList} from './jobs.mjs'
import {shapeKey} from './atlas.mjs'

// Stylised chip pockets, not dimensioned tool drawings.
const grooves=[
 ['o','O','M16 6C8 13 11 30 24 30S40 13 32 6','В округлой канавке длинная стружка, например от полиэтилена, сворачивается и выходит.'],
 ['u','U','M11 6V17A13 13 0 0 0 37 17V6','В широкой канавке с округлым дном больше места для стружки. Такую форму используют для алюминия.'],
 ['vf','V','M9 6L24 30L39 6','Угловая канавка подходит для короткой ломкой стружки. У прямой фрезы с такой канавкой дно паза плоское.']
]
export function grooveGuide(k){
 if(!['o','u','vf','v','straight','plastic','nonferrous','alu'].includes(k))return ''
 return `<details class="grooveGuide"><summary>Чем отличаются O, U и V</summary>
 <p>Буквы показывают форму канавки для отвода стружки в разрезе.</p>
 ${grooves.map(([key,title,path,info])=>`<div class="grooveRow${key===k?' current':''}">
 <svg aria-hidden="true" viewBox="0 0 48 40"><path fill="#697784" d="${path}H45V37H3V6Z"/><path d="${path}" fill="none" stroke="#ed6828" stroke-width="2.5" stroke-linejoin="round"/></svg>
 <p><b>${title}</b> · ${info}</p></div>`).join('')}
 <p>Производители могут по-разному называть канавки O и U. Сверьте чертёж, число зубьев и направление спирали. У конической V-фрезы буква описывает форму резца.</p>
</details>`
}

// Evaluate the same routing rules as the form, including task-specific tools.
export function stockGuide(k){
 const groups=[]
 for(const [group,[title,mats]] of Object.entries(materials)){
  const names=Object.entries(mats).filter(([mat])=>Object.keys(jobList({group,mat})).some(task=>
   toolsFor({group,mat,task}).some(kind=>shapeKey(kind)===shapeKey(k)))).map(([,name])=>name)
  if(names.length)groups.push(`<p><b>${title}</b><br>${names.join(' • ')}</p>`)
 }
 return `<details class="toolMaterials"><summary>Какие материалы можно обрабатывать</summary>${groups.join('')}<p>Выбор зависит от операции и типа фрезы. Если готового режима нет, введите данные из каталога на шаге 3.</p></details>`
}
