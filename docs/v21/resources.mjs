import {compresses,pairDrawing,directions as useCompression} from './compression.mjs'
import {showFlutes} from './flutes.mjs'
import {atlas,illustration,photo,shapeKey} from './atlas.mjs'
import {trial} from './trial.mjs'
import {initQuality} from './quality.mjs'
import {showCoat} from './finishes.mjs'
import {fmt} from './mill.mjs'
import {grooveGuide,stockGuide} from './grooves.mjs'
const $=id=>document.getElementById(id)
export function origin(s,c){
 if(!c||c.invalid||c.manual)return ''
 const p=c.profile,a=[]
 if(p.machineZ)a.push('Предел по классу станка взят по аналогии. Для паза '+fmt(p.machineZ/c.d)+' × '+fmt(c.d)+' = '+fmt(p.machineZ,5)+' мм.')
 if(p.lightSide)a.push('Ширина для лёгкого портала оценена по станку с алюминиевой рамой.')
 if(p.ap===null&&!p.verifiedStep)a.push('В испытании нет точного шага. Нужна глубина по данным вашей фрезы.')
 if(c.passes)a.push('Вся глубина разделена на '+c.passes+' равных проходов.')
 return a.map(t=>'<p>'+t+'</p>').join('')
}
export function compare(s,c){
 if(!c||c.invalid||c.manual)return ''
 if(c.profile.type==='test')return '<p>Качество кромки в опыте относится к конкретной фрезе и установке.</p>'
 return ''
}
const selector=(title,items,k)=>`<div class="field"><select aria-label="${title}">${items.map(([v,t])=>`<option value="${v}" ${String(v)===String(k)?'selected':''}>${t}</option>`).join('')}</select><svg><use href="#down"/></svg></div>`
const tabs=(list,key,style='')=>`<div class="strip ${style}">${list.map(([id,name])=>`<button data-item="${id}" aria-pressed="${key===id}">${name}</button>`).join('')}</div>`
function showTool(k,anim=false,selectTool){
 k=shapeKey(k)
 const a=atlas[k],r=$('atlasBody'),action=selectTool?.(k)
 const directions=[['up','Вверх'],['down','Вниз'],['compression','Компрессия'],['straight','Прямая']]
 r.innerHTML=selector('Вид фрезы',Object.entries(atlas).map(([i,x])=>[i,x.name]),k)+
 tabs(directions,k)+
 `<div class="feature">${anim?'<div class="atlasPic">'+(compresses(k)?pairDrawing(k):illustration(k))+'</div>':'<img class="toolView '+k+'" src="'+photo(k)+'" alt="'+a.name+'">'}
 </div>
 ${k==='tct'&&!anim?'<p class="tctCaption">На фото хвостовик снизу, кончик фрезы сверху. Видны два прямых ножа на разных уровнях.</p>':''}
 ${tabs([['pic','Фото'],['diagram','Как режет']],anim?'diagram':'pic','modeSwitch')}
 ${action?'<button class="confirmCoat atlasApply" type="button">'+action.title+' →</button>':selectTool?'<p class="subline">Для текущей заготовки эта форма не предлагается. Смените материал на шаге 1.</p>':''}
 <dl class="toolFacts"><div><dt>Заготовка</dt><dd>${a.stock}</dd></div><div><dt>Режущая часть</dt><dd>${a.base}</dd></div></dl>
 ${compresses(k)?useCompression(k):`<div class="caption"><strong>${a.use}</strong><p>${a.why}</p><p class="note">${a.avoid}</p></div>`}
 ${grooveGuide(k)}
 ${stockGuide(k)}
 <button data-open="flutes" class="textLink" aria-haspopup="dialog">Как выбрать число зубьев ›</button>
 <details><summary>Как понять направление?</summary><p>«Вверх» означает к хвостовику, «вниз» — к торцу при штатном вращении. На упаковке ищите Upcut, Downcut или Compression. Попутный и встречный проходы описывают движение вдоль кромки. Направление отвода задаёт сама фреза.</p></details>`
 if(action)r.querySelector('.atlasApply').onclick=()=>{
  for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close()
  action.apply()
 }
 r.querySelector('select').onchange=e=>showTool(e.target.value,anim,selectTool)
 r.onclick=e=>{
  const v=e.target.closest('[data-item]')?.dataset.item
  if(v)showTool(atlas[v]?v:k,v==='diagram'||!!atlas[v]&&anim,selectTool)
 }
 r.scrollTop=0
}
export function initResources(state,applyCoat,selectTool){
 initQuality($('qualityBody'))
 return function open(id,finish){
  const s=state()
  if(id==='trial')$('trialBody').innerHTML=trial(location.hash==='#drill')
  if(id==='flutes')showFlutes($('flutesBody'),s)
  if(id==='atlas')showTool(s.kind,false,location.hash!=='#drill'?selectTool:null)
  if(id==='coating')showCoat($('coatingBody'),finish??(s.coat==='unknown'?null:s.coat),s,location.hash!=='#drill'?applyCoat:null)
 }
}
