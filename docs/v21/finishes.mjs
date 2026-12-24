import {coats,purpose,reference} from './coats.mjs'
import {compositeChoices,whyFinish,seriesFor,textile} from './composites.mjs'
import {photo} from './atlas.mjs'

// One list drives the material preview, the scrollable gallery and the selector.
export const finishKeys=Object.keys(coats).filter(k=>k!=='unknown').concat('unknown')
const examples={
 bare:'Полированные кромки для алюминия и пластика, острые фрезы для дерева',
 dlc:'Алюминий, медь, пластики и специальные фрезы по композитам',
 tac:'Цветные металлы, специальные фрезы для фанеры и плит',
 zrn:'Алюминий, латунь, некоторые термопласты',
 tib2:'Алюминиевые сплавы, склонные к налипанию',
 altin:'Сталь и нержавеющая сталь',
 tialn:'Стали и жаропрочные сплавы',
 tialsin:'Легированные и закалённые стали',
 naco:'Специальные серии для дерева, плит, пластика, композитов и металлов',
 mg:'Концевые фрезы для обработки стали',
 tin:'Сталь и чугун, в том числе инструмент из быстрорежущей стали',
 ticn:'Сталь, чугун и другие материалы, вызывающие износ кромки',
 crn:'Специальные фрезы для медных сплавов и цветных металлов',
 cvd:'Карбон, стеклопластик, графит и кремнистый алюминий',
 other:'Другая маркировка на упаковке',unknown:'Если покрытие неизвестно'
}
const short=k=>({bare:'Без слоя',cvd:'CVD',unknown:'Не знаю'})[k]||coats[k]
export function coatPhoto(k){
 if(k==='other'||k==='unknown')return ''
 if(k==='bare')return photo('alu')
 return 'v21/cuts/'+k+(['tib2','tialn','tin','ticn','crn','cvd'].includes(k)?'.jpg':k==='mg'?'.png':'.webp')
}
export function recommended(s){
 const {group:g,mat:m,kind:k}=s
 const slot=s.cut==='slot', d=Number(String(s.d).replace(',','.')), z=Number(s.z)
 const ref=reference(s)
 if(['face','ball','v','radius'].includes(k))return g==='steel'?['altin','tialn']:g==='nonferrous'?['bare','dlc']:['bare']
 if(g==='steel')return ref==='mg'?['mg']:['altin','tialn']
 if(compositeChoices(s))return compositeChoices(s)
 if(g==='carbon'){
  if(k==='burr'&&s.rasp==='test'&&m==='fr4')return ['naco']
  if(k==='burr'&&s.rasp==='plain')return ['bare']
  if(k==='burr'&&s.rasp==='ten')return ['bare']
  return ['cvd']
 }
 if(g==='wood'){
  if(k==='tct')return ['bare']
  if(k==='straight')return ref==='tac'||['hpl','ldsp'].includes(m)?['tac']:m==='ply'?['bare','tac']:['bare']
  if(k==='rough'&&['ldsp','dense'].includes(m))return ['naco']
  if(k==='compression'||['down','up'].includes(k)&&['ldsp','hpl'].includes(m))return ['naco']
  if(['down','up'].includes(k)&&['mdf','ply','dense'].includes(m))return ['naco','bare']
  return ['bare','naco']
 }
 if(g==='plastic'){
  if(k==='down'&&m!=='acp')return ['naco']
  if(k==='o'&&slot&&z===1&&m!=='acp'&&d===6.35)return ['naco']
  if(k==='o'&&slot&&z===1&&['pc','acrylic','extruded','pvc','pom','acp'].includes(m)){
   if(d===2.5)return ['bare']
   if(d===3.175)return m==='acp'?['bare','dlc']:['bare','dlc','naco']
   if(d===3&&['pc','pom','acp'].includes(m))return ['zrn']
   if(d===3)return m==='pvc'?['bare','dlc']:['bare','dlc','zrn']
  }
  if(k==='o'&&slot&&z===1&&d===3.175)return ['bare','naco']
  return m==='acp'?['bare','dlc']:['bare']
 }
 if(k==='down'&&['d16','alu','wrought'].includes(m))return ['zrn']
 if(s.cool==='dry'&&z===2&&slot&&[1.5,2].includes(d)&&['d16','copper','brass'].includes(m))return ['dlc']
 if(m==='cast')return ['cvd','dlc']
 if(m==='alu'&&s.machine==='rigid'&&k==='alu'&&z===2)return ['bare']
 if(m==='copper')return ['bare','dlc','crn']
 if(['brass','bronze'].includes(m))return ['bare','dlc','zrn']
 if(z===1&&['alu','o'].includes(k)&&[1,1.5,2,3,4,5,6].includes(d))return d<=3||!slot&&[4,6].includes(d)?['bare','dlc']:['bare']
 if(z===1&&['alu','o'].includes(k)&&slot&&[3.175,4.7625,6.35].includes(d))return ['zrn','bare','dlc']
 return ['bare','zrn','dlc']
}
export function substrate(s){
 if(s.kind==='face')return 'Сменные пластины под материал'
 if(s.kind==='v')return 'Твёрдый сплав или сменная пластина'
 if(s.kind==='straight'&&s.mat==='pc')return 'Твердосплавные напайки или HSS'
 if(s.kind==='tct')return 'Твердосплавные напайки'
 if(s.kind==='straight'&&s.group==='wood')return 'Твёрдый сплав или напайки'
 if(s.group==='carbon')return 'Твёрдый сплав для композитов'
 if(s.group==='plastic')return 'Твёрдый сплав, острая кромка'
 if(s.group==='nonferrous'&&s.mat!=='cast')return 'Твёрдый сплав, гладкие канавки'
 return 'Цельный твёрдый сплав'
}
function tile(k,full=false){
 const src=coatPhoto(k)
 return `<span class="coatCrop ${k}">${src?'<img src="'+src+'" alt="" draggable="false">':'<i>'+(k==='other'?'···':'?')+'</i>'}</span><span>${full&&k==='bare'?coats[k]:short(k)}</span>`
}
export function recommendations(s){
 const keys=recommended(s)
 const many=keys.length===4
 return `<div class="recTitle"><strong>Варианты для проверки</strong><button type="button" data-open="coating" class="textLink">Все ›</button></div>
 <div class="recs${many?' four':''}">${keys.map(k=>`<button type="button" data-open="coating" data-finish="${k}" aria-label="Подробнее · ${coats[k]}" aria-haspopup="dialog" class="coatMini${s.coat===k?' chosen':''}">${tile(k,true)}</button>`).join('')}</div>`
}
export function showCoat(r,initial,s,apply){
 const suggestions=recommended(s)
 const key=Object.hasOwn(coats,initial)?initial:suggestions[0]
 r.innerHTML=`<div class="field"><select aria-label="Покрытие">${finishKeys.map(k=>`<option value="${k}" ${k===key?'selected':''}>${coats[k]}</option>`).join('')}</select><svg><use href="#down"/></svg></div>
 <div class="finishRail">
 <button class="slideArrow" aria-label="Предыдущие покрытия"><svg><use href="#down"/></svg></button>
 <div class="finishBar" role="group" aria-label="Все варианты покрытия">${finishKeys.map(k=>`<button class="coatMini" type="button" data-item="${k}" aria-label="${coats[k]}">${tile(k)}</button>`).join('')}</div>
 <button class="slideArrow" aria-label="Следующие покрытия"><svg><use href="#down"/></svg></button></div>
 <div class="finishInfo" aria-live="polite"></div>
 <small class="finishNote">На фото пример покрытия. Форма фрезы может отличаться. Сверьте маркировку.</small>
 ${apply?'<button type="button" class="confirmCoat"></button>':''}`
 const select=r.querySelector('select'), rail=r.querySelector('.finishBar'), [back,forth]=r.querySelectorAll('.slideArrow')
 function limits(){
  back.disabled=rail.scrollLeft<=1
  forth.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-1
 }
 function draw(k){
  select.value=k
  const btn=rail.querySelector('[data-item="'+k+'"]')
  for(const b of rail.children)b.setAttribute('aria-pressed',String(b===btn))
  const pic=coatPhoto(k)
  r.querySelector('.finishInfo').innerHTML=`
   ${pic?'<div class="coatingPhoto '+k+'"><img src="'+pic+'" alt="Пример фрезы · '+coats[k]+'"></div>':''}
   <div class="caption"><strong>${whyFinish(s,k)?(textile(s)?'Тканевый текстолит':s.mat==='cfrp'?'Карбон · CFRP':'Стеклопластик · GFRP'):examples[k]}</strong>
   <p>${whyFinish(s,k)||purpose[k]}</p>${whyFinish(s,k)?'<div class="coatMatch">'+(seriesFor({...s,coat:k})?'Сверьте артикул на шаге 3':textile(s)&&k==='bare'?'Сверьте исполнение насечки':'Для расчёта нужны данные вашей фрезы')+'</div>':suggestions.includes(k)?'<div class="coatMatch">В рекомендациях для выбранной фрезы</div>':''}</div>`
  if(apply){
   const use=r.querySelector('.confirmCoat')
   use.hidden=!pic
   use.disabled=k===s.coat
   use.textContent=(use.disabled?'Уже выбрано':'Моя фреза')+' · '+coats[k]
   use.onclick=()=>{r.closest('dialog').close();apply(k)}
  }
  requestAnimationFrame(()=>{
   if(!btn.isConnected)return
   const start=btn.offsetLeft-rail.offsetLeft
   if(start<rail.scrollLeft+1||start+btn.offsetWidth>rail.scrollLeft+rail.clientWidth-1)rail.scrollLeft=start-(rail.clientWidth-btn.offsetWidth)/2
   limits()
  })
 }
 function move(dir){
  rail.scrollBy({left:dir*Math.max(80,rail.clientWidth-65),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
 rail.onscroll=limits
 rail.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  e.preventDefault()
  const i=finishKeys.indexOf(e.target.closest('button').dataset.item),last=finishKeys.length-1
  const j=e.key==='Home'?0:e.key==='End'?last:Math.max(0,Math.min(last,i+(e.key==='ArrowRight'?1:-1)))
  rail.children[j].focus({preventScroll:true});draw(finishKeys[j])
 }
 back.onclick=()=>move(-1)
 forth.onclick=()=>move(1)
 select.onchange=()=>draw(select.value)
 rail.onclick=e=>{const k=e.target.closest('button')?.dataset.item;if(k)draw(k)}
 draw(key)
}
