// Catalogue boundaries shared by UI and matrix checks.
import {jobList, special, setTask, toolRow} from './jobs.mjs'
import {coating,coats} from './coats.mjs'
import {readLength} from './calc.mjs'
export function validateChoice(s,sets,tools){
 if(!Object.hasOwn(sets.materials[s.group]?.[1]||{},s.mat)||!Object.hasOwn(jobList(s),s.task)||
 !tools(s).includes(s.kind)||!Object.hasOwn(coats,s.coat)||
 !['auto','own'].includes(s.mode)||!['rpm','vc'].includes(s.units)||
 !['through','blind'].includes(s.path)||!['slot','side'].includes(s.cut)||
 !Object.entries(sets).every(([k,v])=>k==='materials'||Object.hasOwn(v,s[k])))return 'Проверьте материал, операцию и исполнение инструмента.'
 const plan={}
 setTask(plan,s.task)
 if(plan.cut!==s.cut||special(s)&&plan.path!==s.path)return 'Выберите операцию заново. Тип реза и задача не совпадают.'
 if(s.kind==='burr'&&s.rasp==='core'&&!['cfrp','gfrp'].includes(s.mat))return 'Этот режим подходит для сплошного листа угле- или стеклопластика.'
 if(s.kind==='burr'&&!['ten','core','test','plain','other'].includes(s.rasp))return 'Укажите тип насечки.'
 if(s.kind==='tct'&&readLength(s.z)!==1)return 'Для ножей 1+1 укажите 1 рабочую кромку на каждом уровне.'
 return ''
}
export function evidence(s,c){
 const p=c.profile
 if(!p||c.invalid||c.manual)return null
 const name=p.source
 if(p.type==='estimate'){
  // This identifies the reference family. The estimate and its limits are
  // documented separately from actual manufacturer cards.
  const byBasis={steel:'ns',wood:'esa',contour:'esa',pe:'esa',burr:'bare',fiber:'kor',router:'step'}
  return {id:p.speedRef?'speeds':byBasis[p.basis]||'baseline',estimate:true,basis:p.basis,speedRef:p.speedRef}
 }
 if(p.type==='rigid')return {id:'ns',label:name,coat:s.group==='steel'?'mg':'bare'}
 if(p.series)return {id:s.kind==='compression'?'comp':Number.isInteger(c.d)||c.d===1.5?'metric':'inch',label:name,coat:'naco'}
 if(name.startsWith('O-фреза')){
  const metal=s.group==='nonferrous',down=s.kind==='down'
  const sku=metal?(down?'515':'514')+({3.175:'06',4.7625:'08',6.35:'02'})[c.d]+'-Z':(down?'515':'514')+(c.d===3.175?'10/11':'04/05/07')+'-K'
  return {id:metal?'zrn':'poly',label:sku+' · '+name,coat:metal?'zrn':'naco'}
 }
 if(s.group==='carbon')return {id:s.kind==='down'?'kor':s.rasp==='core'?'core':s.coat==='naco'?'nano':'bare'}
 if(s.kind==='vf')return {id:'shopbot'}
 if(toolRow(s))return {id:s.kind==='straight'?'straight':name.includes('RC-')?'insert':'idc'}
 if(name.startsWith('Группа'))return {id:'step',estimate:true}
 if(p.n)return {id:'esa',label:name,coat:s.coat==='dlc'?'dlc':'bare'}
 return {blocked:'Для этого сочетания выберите «Свой режим».'}
}
export function review(s,c){
 if(c.invalid)return c
 const ref=evidence(s,c),p=c.profile
 c.ref=ref
 const {warning,fit}=coating(s)
 if(fit?.level==='conditional'&&fit.note)c.notes.unshift(fit.note)
 if(!c.manual&&s.group==='steel')c.notes.unshift('Режим для стали до закалки. После закалки подбирайте режим по твёрдости.')
 if(warning)(c.manual?c.notes:c.issues).push(warning)
 if(ref?.blocked)return {invalid:true,issues:[ref.blocked],notes:[],d:c.d,z:c.z,side:c.side}
 if(ref&&!ref.label&&c.limited&&!ref.estimate)c.notes.unshift('Обороты и подача изменились. Сверьте их с паспортом фрезы.')
 if(ref?.label){
  if(s.coat!=='unknown'&&s.coat!==ref.coat)c.issues.push('В таблице для этой фрезы указано другое покрытие.')
  if(c.limited)c.notes.unshift('Обороты и минутная подача ниже табличных. Подача за оборот сохранена.')
 }
 if(p.outside)c.notes.unshift('Размер вне диапазона таблицы. Сверьте примерный режим с паспортом фрезы.')
 if(p.type==='estimate'&&s.kind!=='face'&&c.z>6)c.notes.unshift('Более шести зубьев. Проверьте нагрузку на станок, объём канавок и отвод стружки.')
 if(ref?.estimate)c.notes.push('Режим примерный. Перед изменением нагрузки сделайте пробный рез и сверьтесь с паспортом фрезы.')
 if(ref&&(!s.catalog||p.adjusted||c.limited))ref.estimate=true
 if(s.group==='carbon'){
  c.notes.unshift('Проверьте слои и направление волокон с обеих сторон. Сделайте пробный рез вдоль и поперёк волокон. При расслоении или нагреве остановитесь.')
  if(s.machine==='light'&&(!s.min||!s.feedMax||!s.length||!s.reach||!s.toolMax))c.notes.unshift('Лёгкий портал. Уточните пределы станка, вылет и жёсткость. Нужны защита электрики и вытяжка для этой пыли.')
  if(ref?.id==='kor')c.notes.unshift('Для этой серии рекомендуют очищенную воду под давлением. Для сухого реза нужны вытяжка и разрешение производителя.')
 }
 if((s.kind==='down'||s.kind==='burr'&&s.rasp==='core')&&s.path==='blind'&&!c.side)c.issues.push('В глухом пазу стружка не выходит вниз. Выберите отвод вверх или другой проверенный способ удаления стружки.')

 if(s.kind==='v')c.notes.push('Скорость приведена по внешней кромке на последнем проходе. У вершины и на первых проходах она ниже.')
 if(s.kind==='ball'&&c.dz){
  const h=Math.min(c.dz,c.d/2)
  c.effective=2*Math.sqrt(h*(c.d-h))
  if(c.ae>=c.effective)c.issues.push('Дорожки слишком далеко друг от друга. Уменьшите шаг и проверьте траекторию в CAM.')
  c.localSpeed=c.effective*Math.PI*c.n/1000
  c.notes.unshift('Рабочий диаметр рассчитан для плоского дна и вертикальной фрезы. На рельефе ширина контакта меняется и может отличаться от шага дорожек.')
 }
 if(s.kind==='face'||s.kind==='radius')c.notes.unshift('Скорость рассчитана по полному диаметру. При частичном контакте уточните рабочий диаметр по чертежу.')
 if(s.entry==='axial'&&['face','tct','v','vf','down','compression'].includes(s.kind))c.issues.push('Для этой формы вертикальный вход не рассчитывается. Проверьте возможность входа с края.')
 if(s.entry==='ramp'&&(!(c.run>0)||!Number.isFinite(c.run)||c.run>1e7||c.run<1e-6))c.issues.push('Проверьте угол и длину наклонного входа.')
 if(s.entry==='ramp'&&c.limited&&p.ratio&&!s.ramp)c.issues.push('Обороты снизились. Укажите подачу для наклонного входа при новых оборотах.')
 if(c.entryF&&c.entryF<.001)c.issues.push('Подача при врезании слишком мала. Проверьте единицы.')
 if(c.depth&&c.depth>c.d&&['comp','metric','inch','straight','zrn','poly','nano','bare'].includes(ref?.id))c.notes.unshift('Паз глубже диаметра фрезы. Проверьте, какая часть кромки режет за проход и как выходит стружка. При необходимости скорректируйте режим.')
 return c
}
