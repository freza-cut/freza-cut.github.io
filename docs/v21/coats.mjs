import {finishFit} from './finish-rules.mjs'
import {coatCatalog} from './coat-data.mjs'
const field=name=>Object.fromEntries(Object.entries(coatCatalog).map(([key,item])=>[key,item[name]]))
export const coats={unknown:'Не знаю',...field('name'),other:'Другое'}
export const purpose={
  unknown:'Проверьте код на упаковке или найдите артикул в каталоге. Цвет ненадёжен.',
  ...field('purpose'),
  other:'Найдите полное обозначение фрезы и условия применения в каталоге производителя.'
}

// Material compatibility is separate from proof that the active speed card matches.
// The calculation engine validates a card's cutting data independently.
export function coating(s={}){
 const c=Object.hasOwn(coats,s.coat)?s.coat:'unknown'
 const fit=finishFit(s,c)
 if(c==='unknown')return {fit,text:purpose[c],warning:''}
 const warning=fit.level==='unsupported'?fit.note:''
 const note=fit.level==='conditional'?fit.note:''
 return {fit,text:[purpose[c],note].filter(Boolean).join(' '),warning}
}
