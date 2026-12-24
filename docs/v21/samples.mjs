import {materialLinks} from './sources.mjs'
import {materials} from './mill.mjs'
import {metal} from './photos-metal.mjs'
import {board} from './photos-board.mjs'
import {plastic} from './photos-plastic.mjs'
import {metalProps} from './props-metal.mjs'
import {boardProps} from './props-board.mjs'
import {plasticProps} from './props-plastic.mjs'
const properties={...boardProps,...metalProps,...plasticProps}
const photos={...metal,...board,...plastic}
const titleFor=id=>Object.values(materials).map(m=>m[1][id]).find(Boolean)
const safe=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const loupe='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6M7 10h6M10 7v6"/></svg>'
function thumbnail(id){
 const p=photos[id]
 return `<button type="button" class="matTeaser" data-open="samples" aria-haspopup="dialog"><img src="${p.src}" alt=""><span><b>${safe(p.subject)}</b><small>Фото и свойства материала</small></span><span aria-hidden="true">${loupe}</span></button>`
}
function showSamples(id){
 const body=document.getElementById('samplesBody'),p=photos[id]
 const {vs,diff,cut}=properties[id]
 body.innerHTML=`<div class="field"><select id="sample" aria-label="Материал на фото">${Object.values(materials).map(([title,group])=>`<optgroup label="${title}">${Object.entries(group).map(([m,t])=>`<option value="${m}"${id===m?' selected':''}>${t}</option>`).join('')}</optgroup>`).join('')}</select><svg><use href="#down"/></svg></div>
 <figure><button type="button" class="photoExpand" aria-label="Увеличить фото" aria-haspopup="dialog"><img class="specimen" src="${p.src}" alt="${safe(p.subject)}. ${safe(p.look)}"><span>${loupe}</span></button>${p.attribution?'<figcaption>'+safe(p.credit)+'</figcaption>':''}</figure>
 <h3>${safe(p.subject)}</h3><p>${safe(p.look)}</p>
 <div class="callout"><b>Как проверить</b><p>${safe(p.verify)}</p></div>
 <details><summary>Сравнить с другой заготовкой</summary>
 <div class="materialPair">${[id,vs].map(key=>`<button type="button" data-check="${key}" aria-haspopup="dialog"><img src="${photos[key].src}" alt=""><span>${safe(photos[key].subject)}</span></button>`).join('')}</div>
 <p>${safe(diff)}</p><button class="textLink" id="compareMat" type="button">Открыть · ${safe(titleFor(vs))}</button></details>
 <details><summary>На что смотреть при обработке</summary><p>${safe(cut)}</p></details>
 <p class="subline">На фото один образец. Точную марку и состояние заготовки сверяйте по документам партии.</p>`+materialLinks(id)
 body.querySelector('.photoExpand').onclick=()=>openPhoto(p)
 for(const b of body.querySelectorAll('[data-check]'))b.onclick=()=>openPhoto(photos[b.dataset.check])
 document.getElementById('compareMat').onclick=()=>{showSamples(vs);document.getElementById('sample').focus({preventScroll:true})}
 document.getElementById('sample').onchange=e=>{showSamples(e.target.value);document.getElementById('sample').focus({preventScroll:true})}
 body.scrollTop=0
}

// Fit the whole photo first. Zoom the original file, keeping the centre of the view.
function openPhoto(p){
 const box=document.getElementById('stockPhoto'), view=box.querySelector('.stockViewport')
 const img=view.querySelector('img'), stage=img.parentElement
 const [less,reset,more]=box.querySelectorAll('.photoControls button')
 box.querySelector('h2').textContent=p.subject
 const credit=box.querySelector('small')
 credit.textContent=p.attribution?p.credit:''
 credit.hidden=!p.attribution
 const levels=[1,1.5,2,3]
 let level=0,drag=null
 function change(n,x=.5,y=.5){
  level=Math.min(levels.length-1,Math.max(0,n))
  const z=levels[level]
  const cx=(view.scrollLeft+x*view.clientWidth)/view.scrollWidth
  const cy=(view.scrollTop+y*view.clientHeight)/view.scrollHeight
  const ratio=img.naturalWidth/img.naturalHeight||1
  const viewRatio=view.clientWidth/view.clientHeight
  stage.style.width=Math.max(1,z*Math.min(1,ratio/viewRatio))*100+'%'
  stage.style.height=Math.max(1,z*Math.min(1,viewRatio/ratio))*100+'%'
  view.scrollLeft=view.scrollWidth*cx-x*view.clientWidth
  view.scrollTop=view.scrollHeight*cy-y*view.clientHeight
  less.disabled=level===0
  more.disabled=level===levels.length-1
  reset.textContent=z*100+' %'
  view.classList.toggle('zoomed',!!level)
 }
 more.onclick=()=>change(level+1)
 less.onclick=()=>change(level-1)
 reset.onclick=()=>change(0)
 box.onkeydown=e=>{
  if(['+','=','-','0'].includes(e.key)){
   e.preventDefault();change(e.key==='0'?0:level+(e.key==='-'?-1:1))
  }
 }
 view.onpointerdown=e=>{
  if(e.pointerType!=='mouse'||e.button!==0||!level)return
  drag=[e.clientX,e.clientY,view.scrollLeft,view.scrollTop]
  view.setPointerCapture(e.pointerId)
 }
 view.onpointermove=e=>{
  if(!drag)return
  view.scrollLeft=drag[2]-e.clientX+drag[0];view.scrollTop=drag[3]-e.clientY+drag[1]
 }
 view.onpointerup=view.onlostpointercapture=view.onpointercancel=()=>{drag=null}
 view.onclick=e=>{
  if(level)return
  const b=view.getBoundingClientRect()
  change(2,(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height)
 }
 img.onload=()=>change(level)
 img.src=p.src;img.alt=p.look
 const resize=new ResizeObserver(()=>change(level))
 resize.observe(view)
 box.onclose=()=>resize.disconnect()
 box.showModal()
 change(0)
}
export {thumbnail,showSamples}
