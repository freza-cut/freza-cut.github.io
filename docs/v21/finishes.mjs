import {coats,purpose} from './coats.mjs'
import {finishFit,finishKeysFor} from './finish-rules.mjs'
import {coatCatalog} from './coat-data.mjs'
import {photo} from './atlas.mjs'

// One list drives the material preview, the scrollable gallery and the selector.
export const finishKeys=Object.keys(coats).filter(k=>k!=='unknown').concat('unknown')
const short=k=>coatCatalog[k]?.code||coats[k]
export function coatPhoto(k){
 if(!Object.hasOwn(coatCatalog,k)||coatCatalog[k].badge)return ''
 if(k==='bare')return photo('alu')
 return 'v21/cuts/'+k+(['tib2','tialn','tin','ticn','crn','cvd'].includes(k)?'.jpg':k==='mg'?'.png':'.webp')
}
export const recommended=finishKeysFor
export function substrate(s){
 if(s.kind==='u')return 'Твёрдый сплав, открытая канавка'
 if(s.kind==='vf')return 'Твёрдый сплав или напайка'
 if(s.kind==='straight'&&s.group==='nonferrous')return 'Прямая фреза по металлу из твёрдого сплава'
 if(s.kind==='face')return 'Сменные пластины под материал'
 if(s.kind==='v')return 'Твёрдый сплав или сменная пластина'
 if(s.kind==='straight'&&s.mat==='pc')return 'Цельный твёрдый сплав для пластика'
 if(s.kind==='tct')return 'Твердосплавные напайки'
 if(s.kind==='straight'&&s.group==='wood')return 'Твёрдый сплав или напайки'
 if(s.group==='carbon')return 'Твёрдый сплав для композитов'
 if(s.group==='plastic')return 'Твёрдый сплав, острая кромка'
 if(s.group==='nonferrous'&&s.mat!=='cast')return 'Твёрдый сплав, гладкие канавки'
 return 'Цельный твёрдый сплав'
}
function tile(k,full=false){
 const src=coatPhoto(k)
 const icon=coatCatalog[k]?.badge?'<i class="coatCode">'+(coatCatalog[k].source.split(' · ')[0]||short(k))+'</i>':'<i>'+(k==='other'?'···':'?')+'</i>'
 return `<span class="coatCrop ${k}">${src?'<img src="'+src+'" alt="" draggable="false">':icon}</span><span>${full&&k==='bare'?coats[k]:short(k)}</span>`
}
const matchTitle={
 preferred:'Подходит для выбранной фрезы и материала.',
 candidate:'Подходит по группе материалов.',
 conditional:'При определённых условиях.',
 unknown:'',unsupported:''
}
export function recommendations(s){
 const keys=recommended(s)
 const main=keys.filter(k=>finishFit(s,k).level!=='conditional').slice(0,3)
 const rest=keys.filter(k=>!main.includes(k))
 function links(choices,heading){
  return choices.length?`<p><strong>${heading}</strong></p><div class="finishLinks">${choices.map(k=>
    `<button type="button" class="textLink" data-open="coating" data-finish="${k}" aria-haspopup="dialog">${s.coat===k?'✓ ':''}${coats[k]}</button>`).join('')}</div>`:''
 }
 return `<div class="recTitle"><strong>Покрытия под эту фрезу</strong><button type="button" data-open="coating" class="textLink">Все ›</button></div>
 <div class="recs">${main.map(k=>`<button type="button" data-open="coating" data-finish="${k}" aria-label="Подробнее · ${coats[k]}" aria-haspopup="dialog" class="coatMini${s.coat===k?' chosen':''}">${tile(k,true)}</button>`).join('')}</div>
 ${rest.length?`<details class="extraFinishes"><summary>Ещё варианты · ${rest.length}</summary>
 ${links(rest.filter(k=>finishFit(s,k).level!=='conditional'),'По материалу и типу фрезы')}
 ${links(rest.filter(k=>finishFit(s,k).level==='conditional'),'С ограничениями. Нажмите для уточнения')}</details>`:''}`
}
const norm=value=>value.normalize('NFKC').toLowerCase().replace(/[^a-zа-яё0-9]/gu,'')
export function matchFinishes(query){
 const q=norm(query)
 if(!q)return finishKeys
 const matches=k=>[coats[k],coatCatalog[k]?.code,coatCatalog[k]?.examples,coatCatalog[k]?.source,purpose[k]].some(v=>v&&norm(v).includes(q))
 const rank=k=>norm(coats[k])===q?0:norm(coats[k]).startsWith(q)?1:2
 return finishKeys.filter(matches).sort((a,b)=>rank(a)-rank(b))
}
export function showCoat(r,initial,s,apply){
 const suggestions=recommended(s)
 const key=Object.hasOwn(coats,initial)?initial:suggestions[0]
 const order=[...suggestions,...finishKeys.filter(k=>!suggestions.includes(k))]
 let visible=order
 const options=()=>visible.map(k=>`<option value="${k}">${coats[k]}</option>`).join('')
 r.innerHTML=`<div class="coatSearch"><input type="search" aria-label="Найти покрытие" autocomplete="off" spellcheck="false" placeholder="Маркировка, материал или фирма"><span role="status"></span></div>
 <div class="field"><select aria-label="Покрытие">${options()}</select><svg><use href="#down"/></svg></div>
 <div class="finishRail">
 <button class="slideArrow" aria-label="Предыдущие покрытия"><svg><use href="#down"/></svg></button>
 <div class="finishBar" role="group" aria-label="Все варианты покрытия">${order.map(k=>`<button class="coatMini" type="button" data-item="${k}" aria-label="${coats[k]}">${tile(k)}</button>`).join('')}</div>
 <button class="slideArrow" aria-label="Следующие покрытия"><svg><use href="#down"/></svg></button></div>
 <div class="finishInfo" aria-live="polite"></div>
 <small class="finishNote">На фото пример покрытия. Форма фрезы может отличаться. Сверьте маркировку.</small>
 ${apply?'<button type="button" class="confirmCoat"></button>':''}`
 const select=r.querySelector('select'), rail=r.querySelector('.finishBar'), [back,forth]=r.querySelectorAll('.slideArrow')
 const search=r.querySelector('.coatSearch input')
 search.oninput=()=>{
  visible=search.value.trim()?matchFinishes(search.value):order
  for(const k of visible)rail.append(rail.querySelector('[data-item="'+k+'"]'))
  const keep=visible.includes(select.value)?select.value:visible[0]
  select.innerHTML=options()
  r.querySelector('.coatSearch span').textContent=visible.length?'Найдено '+visible.length:'Ничего не найдено. Уточните маркировку или очистите поле.'
  for(const b of rail.children)b.hidden=!visible.includes(b.dataset.item)
  for(const e of r.querySelectorAll('.field,.finishRail,.finishInfo,.finishNote,.confirmCoat'))e.hidden=!visible.length
  if(keep)draw(keep)
 }
 function limits(){
  back.disabled=rail.scrollLeft<=1
  forth.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-1
 }
 function draw(k){
  select.value=k
  const btn=rail.querySelector('[data-item="'+k+'"]')
  for(const b of rail.children)b.setAttribute('aria-pressed',String(b===btn))
  const pic=coatPhoto(k),info=coatCatalog[k]
  const useCase=info?.examples||(k==='other'?'Другая маркировка на упаковке':'Покрытие неизвестно')
  const fit=finishFit(s,k)
  const match=[matchTitle[fit.level],fit.note].filter(Boolean).join(' ')
  r.querySelector('.finishNote').textContent=pic?'На фото пример покрытия. Форма фрезы может отличаться. Сверьте маркировку.':'Сверьте маркировку и артикул. У разных серий с похожим покрытием режимы могут отличаться.'
  r.querySelector('.finishInfo').innerHTML=`
   ${pic?'<div class="coatingPhoto '+k+'"><img src="'+pic+'" alt="Пример фрезы · '+coats[k]+'"></div>':info?'<div class="coatingPhoto coatBadge"><span>'+info.code+'</span></div>':''}
   <div class="caption"><strong>${useCase}</strong>
   <p>${purpose[k]}</p>
   ${match?'<div class="coatMatch">'+match+'</div>':''}</div>`
  if(apply){
   const use=r.querySelector('.confirmCoat')
   use.hidden=!info
   use.disabled=k===s.coat
   use.textContent=(use.disabled?'Уже выбрано':'Моя фреза')+' · '+coats[k]
   use.onclick=()=>{r.closest('dialog').close();apply(k)}
  }
  requestAnimationFrame(()=>{
   if(!btn.isConnected||btn.hidden||select.value!==k)return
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
  const i=visible.indexOf(e.target.closest('button').dataset.item),last=visible.length-1
  const j=e.key==='Home'?0:e.key==='End'?last:Math.max(0,Math.min(last,i+(e.key==='ArrowRight'?1:-1)))
  rail.querySelector('[data-item="'+visible[j]+'"]').focus({preventScroll:true});draw(visible[j])
 }
 back.onclick=()=>move(-1)
 forth.onclick=()=>move(1)
 select.onchange=()=>draw(select.value)
 rail.onclick=e=>{const k=e.target.closest('button')?.dataset.item;if(k)draw(k)}
 draw(key)
}
