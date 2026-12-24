import {initMill} from './ui.mjs?v=21'
import {parseMaxRpm} from './calc.mjs'
const $=id=>document.getElementById(id)
const set=(id,value)=>$(id).textContent=value
const fmt=(x,min=0,max=9)=>x.toLocaleString('ru-RU',{minimumFractionDigits:min,maximumFractionDigits:max,useGrouping:false})
const round=x=>String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f')
import {initGuide} from './guide.mjs'
import {initDrill} from './drill-ui.mjs'
let report='',timer,inputs,drilling=false
const limitKey='freza.maxRpm.v1'
const limitField=$('maxRpm')
try{
 const savedLimit=parseMaxRpm(localStorage.getItem(limitKey)||'')
 if(savedLimit>0)limitField.value=String(savedLimit)
}catch{$('maxStorage').hidden=false}
limitField.addEventListener('input',()=>{
 const limit=parseMaxRpm(limitField.value)
 if(drilling)mill.resetEntry()
 if(limit>0){
  try{localStorage.setItem(limitKey,String(limit));$('maxStorage').hidden=true}
  catch{$('maxStorage').hidden=false}
 }
})
limitField.addEventListener('blur',()=>{
 const limit=parseMaxRpm(limitField.value)
 if(limit>0)limitField.value=String(limit)
})
const drill=initDrill(update)
const mill=initMill(update,draw)
function operation(){
 drilling=location.hash==='#drill'
 document.body.classList.toggle('drilling',drilling)
 $('millTab').setAttribute('aria-pressed',!drilling)
 $('drillTab').setAttribute('aria-pressed',drilling)
 $('drillInputs').hidden=$('drillOutput').hidden=!drilling
 $('millInputs').hidden=$('millOutput').hidden=drilling
 $('tableNav').hidden=!drilling
 mill.mountLimit(drilling)
 document.querySelector('.art').setAttribute('aria-label',drilling?'Спиральное сверло обрабатывает алюминий':'Концевая фреза обрабатывает алюминий')
 set('rpmHeading','Обороты шпинделя')
 set('feedHeading',drilling?'Подача по Z':'Скорость подачи')
 set('mathTitle',drilling?'Формулы сверления':'Формулы расчёта')
 update()
}
$('millTab').onclick=()=>{location.hash='mill'}
$('drillTab').onclick=()=>{location.hash='drill'}
window.addEventListener('hashchange',operation)
$('reset').onclick=()=>{if(drilling)drill.reset();else mill.reset();update()}
function draw(side,kind,groove){
 if(kind==='v'||kind==='ball'){
  const ball=kind==='ball'
  const w=groove?Math.min(88,54*groove.width*Math.tan(groove.a*Math.PI/360)/(groove.width-groove.tip)):52
  const h=groove?Math.min(54,(w-w*groove.tip/groove.width)/Math.tan(groove.a*Math.PI/360)):52
  const t=groove?w*groove.tip/groove.width:0
  const x=142-w,y=142+w,b=60+h
  $('scheme').innerHTML=`<defs>
   <linearGradient id="slab" x2="0" y2="1"><stop stop-color="#f2f4f6"/><stop offset="1" stop-color="#c7ced4"/></linearGradient>
   <marker id="dim" markerWidth="7" markerHeight="6" refX="6" refY="3" orient="auto-start-reverse"><path fill="#43474d" d="M0 0 7 3 0 6Z"/></marker>
  </defs>
  ${ball?`<path d="M27 88Q52 109 82 88Q112 109 142 88Q172 109 202 88Q224 106 246 88V146H27Z" fill="url(#slab)" stroke="#aab1ba"/>
   <path d="M82 88Q112 109 142 88Q172 109 202 88" stroke="#f26322" stroke-width="3" fill="none"/>
   <g stroke="#41464c" fill="none"><path d="M112 29V106M172 29V106" stroke-dasharray="4 3"/><path d="M113 35H171" marker-start="url(#dim)" marker-end="url(#dim)"/></g>
   <text x="142" y="23" text-anchor="middle" font-size="14">Шаг строк</text>`:`
   <path d="M40 60H${x}L${142-t} ${b}H${142+t}L${y} 60H244V146H40Z" fill="url(#slab)" stroke="#aab1ba"/>
   <path d="M${x} 60L${142-t} ${b}H${142+t}L${y} 60" fill="none" stroke="#f26322" stroke-width="3"/>
   <g stroke="#41464c" fill="none"><path d="M${x} 54V22M${y} 54V22M40 60H15M${142-t} ${b}H15" stroke-dasharray="4 3"/>
   <path d="M${x} 30H${y}" marker-start="url(#dim)" marker-end="url(#dim)"/>
   <path d="M21 61V${b}" marker-start="url(#dim)" marker-end="url(#dim)"/></g>
   <g font-size="14" text-anchor="middle"><text x="142" y="19">b</text><text x="20" y="${b+17}">h</text>
   <text x="142" y="137">${groove?fmt(groove.a,0,2)+'°':'V-канавка'}</text></g>`}`
  return
 }
 const x=side?119:85,y=side?187:148,h=side?42:36,t=72+h
 $('scheme').innerHTML=`<defs>
 <linearGradient id="front" x2=".95" y2=".24"><stop stop-color="#b8bec5"/><stop offset=".46" stop-color="#e1e4e9"/><stop offset="1" stop-color="#a8afb7"/></linearGradient>
 <linearGradient id="top" x1="0" x2=".2" y2="1"><stop stop-color="#d0d5da"/><stop offset="1" stop-color="#f8f9fa"/></linearGradient>
 <linearGradient id="floor" x2=".95" y2=".28"><stop stop-color="#ed540b"/><stop offset=".55" stop-color="#ff813e"/><stop offset="1" stop-color="#ffb479"/></linearGradient>
 <linearGradient id="wall" x2="0" y2="1"><stop stop-color="#ff894a"/><stop offset="1" stop-color="#c94000"/></linearGradient>
 <linearGradient id="side" x2=".7" y2="1"><stop stop-color="#b1b8bf"/><stop offset="1" stop-color="#868f99"/></linearGradient>
 <marker id="arrow" markerWidth="7" markerHeight="6" refX="6" refY="3" orient="auto-start-reverse"><path fill="#404449" d="M0 0 7 3 0 6z"/></marker>
 <filter id="shade" y="-50%" height="200%"><feGaussianBlur stdDeviation="3"/></filter></defs>
 <path d="M41 152h146l60-37H101Z" filter="url(#shade)" fill="#5b656e" opacity=".22"/>
 <g stroke="#90969c" stroke-width=".85" stroke-linejoin="round">
 <path fill="url(#top)" d="M39 72l60-37h${x-39}l-60 37z"/>
 <path fill="url(#wall)" stroke="#d65714" d="M${x} 72l60-37v${h}l-60 37z"/>
 <path fill="url(#floor)" stroke="#e36021" d="M${x} ${t}l60-37h${y-x}l-60 37Z"/>
 ${side?'':'<path fill="url(#top)" d="M148 72l60-37h39l-60 37Z"/>'}
 <path fill="url(#side)" d="M187 ${side?t:72}l60-37V112l-60 37Z"/>
 <path fill="url(#front)" d="M39 72H${x}V${t}H${y}V${side?t:72}H187V149H39Z"/>
 <path d="M40 73H${x-1}M${x+1} ${t+1}H${y-1}${side?'':'M149 73H186'}" stroke="#fff" opacity=".85"/>
 </g>
 <g fill="none" stroke="#404449" stroke-width="1">
 <path stroke-dasharray="3 3" opacity=".7" d="M${x} 72H${y}l60-37H${x+60}M${y} 72V${t}M${x} ${t}H11M39 72H11"/>
 <path d="M${x} 70V18M${y} 70V18" opacity=".8"/>
 <path marker-start="url(#arrow)" marker-end="url(#arrow)" d="M${x+1} 24H${y-1}"/>
 <path marker-start="url(#arrow)" marker-end="url(#arrow)" d="M17 73V${t-1}"/></g>
 <g fill="#282b30" font-weight="600" font-size="15" text-anchor="middle">
 <text x="${(x+y)/2}" y="16">Ae</text><text x="17" y="${t+19}">Ap</text></g>`
}
function update(){
 const maxRpm=parseMaxRpm(limitField.value)
 const bad=!(maxRpm>0)
 limitField.setAttribute('aria-invalid',String(bad))
 set('maxError',bad?'Введите целое число оборотов больше нуля.':'')
 recalculate(maxRpm)
 const c=inputs
 const spindleBound=c.limited&&(drilling?!c.zLimited:c.limiting?.includes('шпиндель'))
 $('atLimit').hidden=!c.limited
 $('maxNotice').hidden=!spindleBound
 if(bad)$('sharedLimit').open=true
 if(!spindleBound){set('maxComparison','');set('maxExplanation','')}
 if(bad)set('limits','Проверьте предел оборотов')
 set('atLimit',!c.limited?'':drilling?(c.zLimited?'Учтён предел подачи Z':'Учтён предел шпинделя'):'Предел · '+(c.limiting||'станок'))
 if(c.limited){
  const original=drilling&&c.manual&&c.mode!=='vc'?'По паспорту':'По расчёту'
  const source=round(c.target)===round(c.n)?fmt(c.target,0,3):round(c.target)
  const line=original+' '+source+' → '+round(c.n)+' об/мин'
  const keep=drilling||c.fz===null?'Подача за оборот сохранена.':'Подача на зуб сохранена.'
  const speed='Скорость резания при этих оборотах ≈ '+fmt(c.actual,0,2)+' м/мин.'
  if(spindleBound){
   set('maxComparison',line)
   set('maxExplanation',speed+' '+keep+' Проверьте, подходит ли эта скорость инструменту.')
  }
  if(report)report+='\n'+(drilling?(c.zLimited?'Учтён предел подачи Z. ':'Учтён предел шпинделя. '):'Ограничение — '+c.limiting+'. ')+line+'. '+speed+' '+keep
 }
 if(drilling)$('compactResults').classList.toggle('blocked',!!(c.error||c.outsideRange))
 set('miniRpm',$('rpm').textContent)
 set('miniFeed',$('vf').textContent)
 if(drilling?c.error||c.outsideRange:c.issues?.length)$('compactResults').setAttribute('aria-label','Проверьте параметры перед запуском')
 else $('compactResults').setAttribute('aria-label','Вернуться к результатам')
}
function recalculate(maxRpm){
 clearTimeout(timer);document.querySelector('#copy span').textContent='Скопировать расчёт'
 if(drilling){({inputs,report}=drill.render(maxRpm));return}
 ;({inputs,report}=mill.render(maxRpm))
}
document.querySelector('.form').addEventListener('input',e=>{if(drilling||e.target===limitField)update()})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-open]')
 if(!b)return
 const id=b.dataset.open
 mill.open(id,b.dataset.finish)
 if(!$(id).open)$(id).showModal()
 const scroller=$(id).querySelector('.inner,#steps,#drillData')
 if(scroller)scroller.scrollTop=0
})
document.querySelectorAll('dialog').forEach(d=>{
 d.querySelector('button').onclick=()=>d.close()
 d.onclick=e=>{const r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()}
})
$('copy').onclick=async()=>{
 if(!report||$('copy').disabled)return
 const snapshot=report
 try{
  const temp=document.createElement('textarea')
  temp.value=report;temp.style.cssText='position:fixed;top:0;left:0;opacity:0'
  document.body.append(temp);temp.select()
  let ok=false
  try{ok=document.execCommand('copy')}finally{temp.remove()}
  if(!ok)await Promise.race([navigator.clipboard.writeText(report),new Promise((_,reject)=>setTimeout(reject,1300))])
  if(report!==snapshot)return
  const label=document.querySelector('#copy span')
  label.textContent='Расчёт скопирован'
  timer=setTimeout(()=>label.textContent='Скопировать расчёт',2200)
 }catch{
  if(report!==snapshot)return
  const ta=document.querySelector('#fallback textarea')
  ta.value=report;$('fallback').showModal();ta.select()
 }
}
operation()

initGuide(()=>inputs)

const compact=$('compactResults')
compact.onclick=()=>$(compact.classList.contains('blocked')?(drilling?'drillOutput':'millDetails'):'results').scrollIntoView({block:'start'})
new IntersectionObserver(([entry])=>{
 compact.hidden=entry.intersectionRatio>=0.7||entry.boundingClientRect.top>=0
},{threshold:[0,0.7,1]}).observe($('results'))

// Native select boxes truncate long Russian names on narrow displays.
const measure=document.createElement('canvas').getContext('2d')
function showSelections(){
 for(const el of document.querySelectorAll('.field select')){
  if(!el.clientWidth)continue
  const style=getComputedStyle(el)
  measure.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily
  const name=el.selectedOptions[0]?.text||''
  const clipped=measure.measureText(name).width+name.length*(parseFloat(style.letterSpacing)||0)>el.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)+1
  const field=el.closest('.field')
  let note=field.nextElementSibling
  if(!note?.classList.contains('fullChoice')){
   if(!clipped)continue
   note=document.createElement('p')
   note.className='fullChoice'
   note.setAttribute('aria-hidden','true')
   field.after(note)
  }
  note.hidden=!clipped
  if(note.textContent!==name)note.textContent=name
 }
}
let scheduled
function scheduleLabels(){
 cancelAnimationFrame(scheduled)
 scheduled=requestAnimationFrame(showSelections)
}
document.fonts.ready.then(scheduleLabels)
for(const e of ['input','click','change'])document.addEventListener(e,scheduleLabels)
for(const e of ['hashchange','resize'])window.addEventListener(e,scheduleLabels)
