// Catalogue boundaries shared by UI and matrix checks.
import {jobList, special, setTask, confirmation} from './jobs.mjs'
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
 if(s.kind==='burr'&&s.rasp==='core'&&!['cfrp','gfrp'].includes(s.mat))return 'Эта карта рассчитана на сплошной ламинат CFRP или GFRP.'
 if(s.kind==='burr'&&!['ten','core','test','plain','other'].includes(s.rasp))return 'Укажите тип насечки.'
 if(s.kind==='tct'&&readLength(s.z)!==1)return 'Для ножей 1+1 укажите одну эффективную кромку на каждом уровне.'
 return ''
}
export function evidence(s,c){
 const p=c.profile
 if(!p||c.invalid||c.manual)return null
 const name=p.source
 if(p.type==='rigid')return {id:'ns',label:name,coat:s.group==='steel'?'mg':'bare'}
 if(p.series)return {id:s.kind==='compression'?'comp':Number.isInteger(c.d)||c.d===1.5?'metric':'inch',label:'Amana Spektra · '+name,coat:'naco'}
 if(name.startsWith('O-фреза')){
  const metal=s.group==='nonferrous',down=s.kind==='down'
  const sku=metal?(down?'515':'514')+({3.175:'06',4.7625:'08',6.35:'02'})[c.d]+'-Z':(down?'515':'514')+(c.d===3.175?'10/11':'04/05/07')+'-K'
  return {id:metal?'zrn':'poly',label:'Amana '+sku+' · '+name,coat:metal?'zrn':'naco'}
 }
 if(s.group==='carbon')return {id:s.kind==='down'?'kor':s.rasp==='core'?'core':s.coat==='naco'?'nano':'bare'}
 if(s.kind==='vf')return {id:'shopbot'}
 if(confirmation(s))return {id:s.kind==='straight'?'straight':name.includes('RC-')?'insert':'idc'}
 if(name.startsWith('Группа'))return {id:'step',estimate:true}
 if(p.n)return {id:'esa',label:'ESATEC · '+name+' · '+p.notice,coat:s.coat==='dlc'?'dlc':'bare'}
 return {blocked:'Нет проверенной строки. Введите свой режим.'}
}
export function review(s,c){
 if(c.invalid)return c
 const ref=evidence(s,c),p=c.profile
 c.ref=ref
 const {warning}=coating(s)
 if(warning)(c.manual?c.notes:c.issues).push(warning)
 if(ref?.blocked)return {invalid:true,issues:[ref.blocked],notes:[],d:c.d,z:c.z,side:c.side}
 if(ref&&!ref.label&&c.limited&&!ref.estimate)c.notes.unshift('Обороты и подача пересчитаны. Сверьте новую пару с производителем.')
 if(ref?.label){
  if(ref.id==='esa'&&p.upperOnly&&s.machine!=='rigid'&&s.machine!=='light'&&c.dz>=p.ap)c.issues.push('Для портала укажите проверенный шаг ниже табличного максимума.')
  if(!s.seriesOK||s.coat!==ref.coat)c.issues.push('Подтвердите серию и покрытие на шаге 3 или введите свой режим.')
  if(c.limited)c.notes.unshift('Обороты изменены ограничителем. Пересчёт сохраняет подачу за оборот, но выходит за исходную пару таблицы.')
 }
 if(ref?.estimate)c.notes.unshift('Оценка по группе STEPCRAFT. Класс портала, глубина и отнесение материала к группе приблизительны. Сверьте с паспортом.')
 if(s.group==='carbon'){
  c.notes.unshift('Проверьте раскладку слоёв и направление волокон на обеих сторонах. Пройдите пробный контур вдоль и поперёк волокон. При расслоении или нагреве остановитесь.')
  if(s.machine==='light'&&(!s.min||!s.feedMax||!s.length||!s.reach||!s.toolMax))c.issues.push('Лёгкий портал и композит. Задайте минимум оборотов, предел подачи, допуск оборотов фрезы, заточку и вылет. Проверьте жёсткость крепления.')
  if(ref?.id==='kor')c.notes.unshift('KORLOY рекомендует мокрую обработку под давлением с очищенной водой. Сухой рез с вытяжкой требует отдельного допуска.')
 }
 if((s.kind==='down'||s.kind==='burr'&&s.rasp==='core')&&s.path==='blind'&&!c.side&&!c.manual)c.issues.push('Для глухого паза фрезой вниз нужны свои данные и проверенный отвод стружки.')

 if(s.kind==='v')c.notes.push('Скорость приведена по внешней кромке на последнем проходе. У вершины и на первых проходах она ниже.')
 if(s.kind==='ball'&&c.dz){
  const h=Math.min(c.dz,c.d/2)
  c.effective=2*Math.sqrt(h*(c.d-h))
  if(c.ae>=c.effective)c.issues.push('Шаг строк слишком велик для контакта сферы на плоскости. Проверьте траекторию в CAM.')
  c.localSpeed=c.effective*Math.PI*c.n/1000
  c.notes.unshift('Расчёт Dэфф для сферы предполагает плоское дно, ось перпендикулярна поверхности. На рельефе контакт меняется, шаг строк не равен ширине контакта.')
 }
 if(s.kind==='face'||s.kind==='radius')c.notes.unshift('Скорость номинальная. При неполном контакте проверьте рабочий диаметр по чертежу инструмента.')
 if(s.entry==='axial'&&['face','tct','v','vf','down','compression'].includes(s.kind))c.issues.push('Для этой формы вертикальный вход не рассчитывается. Проверьте возможность входа с края.')
 if(s.entry==='ramp'&&(!(c.run>0)||!Number.isFinite(c.run)||c.run>1e7||c.run<1e-6))c.issues.push('Проверьте угол и длину наклонного входа.')
 if(s.entry==='ramp'&&c.limited&&p.ratio&&!s.ramp)c.issues.push('После ограничения оборотов укажите подачу рампы для новых оборотов.')
 if(c.entryF&&c.entryF<.001)c.issues.push('Слишком малая подача входа. Проверьте единицы.')
 if(c.depth&&c.depth>c.d&&['comp','metric','inch','straight','zrn','poly','nano','bare'].includes(ref?.id))c.notes.unshift('Общая глубина больше D. В таблицах Amana указаны поправки для глубокого реза. Проверьте фактическое зацепление и отвод стружки.')
 return c
}
