import {toolsFor,materials} from './mill.mjs'
import {jobList} from './jobs.mjs'
import {shapeKey} from './atlas.mjs'

// Stylised chip pockets, not dimensioned tool drawings.
const grooves=[
 ['o','O','M16 6C8 13 11 30 24 30S40 13 32 6','Округлая канавка помогает длинной пластичной стружке свернуться и выйти. Пример — полиэтилен.'],
 ['u','U','M11 6V17A13 13 0 0 0 37 17V6','Открытая канавка с округлым дном даёт место объёмной стружке. Встречается на фрезах для алюминия.'],
 ['vf','V','M9 6L24 30L39 6','Угловая канавка подходит для короткой ломкой стружки. У прямой фрезы с такой канавкой дно паза плоское.']
]
export function grooveGuide(k){
 if(!['o','u','vf','v','straight','plastic','nonferrous','alu'].includes(k))return ''
 return `<details class="grooveGuide"><summary>Чем отличаются O, U и V</summary>
 <p>Буквы описывают сечение канавки, по которой выходит стружка. На схемах показана часть фрезы.</p>
 ${grooves.map(([key,title,path,info])=>`<div class="grooveRow${key===k?' current':''}">
 <svg aria-hidden="true" viewBox="0 0 48 40"><path fill="#697784" d="${path}H45V37H3V6Z"/><path d="${path}" fill="none" stroke="#ed6828" stroke-width="2.5" stroke-linejoin="round"/></svg>
 <p><b>${title}</b> · ${info}</p></div>`).join('')}
 <p>Обозначения O и U у разных марок могут пересекаться. Сверьте чертёж, число зубьев и направление спирали. У конической V-фрезы буква обозначает форму самого резца.</p>
 <p class="guideRefs"><a href="https://onsrud.com/images/The%20Router%20Way.pdf#page=2" target="_blank" rel="noopener noreferrer">LMT Onsrud · O и V</a> · <a href="https://www.kortools.pl/3-flute-dlc-coated-carbide-end-mill-duraedge3-alu" target="_blank" rel="noopener noreferrer">KorTools · U</a></p></details>`
}

// Evaluate the same routing rules as the form, including task-specific tools.
export function stockGuide(k){
 const groups=[]
 for(const [group,[title,mats]] of Object.entries(materials)){
  const names=Object.entries(mats).filter(([mat])=>Object.keys(jobList({group,mat})).some(task=>
   toolsFor({group,mat,task}).some(kind=>shapeKey(kind)===shapeKey(k)))).map(([,name])=>name)
  if(names.length)groups.push(`<p><b>${title}</b><br>${names.join(' • ')}</p>`)
 }
 return `<details class="toolMaterials"><summary>Для каких заготовок доступна</summary>${groups.join('')}<p>Подбор зависит от операции и исполнения. Если готовой карты нет, введите данные своей серии на шаге 3.</p></details>`
}
