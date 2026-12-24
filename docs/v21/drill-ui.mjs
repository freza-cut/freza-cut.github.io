import {referencePanel,sources} from './sources.mjs'
import {drillGeometry,drills,stock,sizes,points,referenceFor,drillCalc,canCopyDrill} from './drill.mjs?v=21'
import {block,fraction,unit,limitBlock} from './display.mjs'
import {readLength,parseMaxRpm} from './calc.mjs'
const $=id=>document.getElementById(id)
const set=(id,value)=>$(id).textContent=value
const fmt=(x,p=6)=>x.toLocaleString('ru-RU',{maximumFractionDigits:x>0&&x<10**(-p)?12:p}).replace(/\u00a0/g,'\u202f')
const val=id=>readLength($(id).value)
const range=([lo,hi])=>lo===hi?fmt(lo):fmt(lo)+'–'+fmt(hi)
const groupTip='Найдите группу материала в таблице VDI 3323 для вашей марки и состояния заготовки. Если группы нет или она неизвестна, выберите «Паспорт сверла».'
const cobaltTip='Данные для HSS-E серии 811505 с канавками типа Worm Pattern. Для другого исполнения проверьте паспорт.'
function sourceLine(ref){
 if(ref.needsGroup)return 'Уточните группу VDI.'
 const source=ref.extended?'Доп. справочник · VDI '+ref.extra[0]:'Основной справочник'
 if(ref.interpolated)return `${source}. Оценка по Ø ${fmt(ref.span[0])} и ${fmt(ref.span[1])} мм.`
 return `${source} · Ø ${range(ref.span)} мм.`
}
function explainSelection(ref){
 const [lo,hi]=ref.span
 const bounds=ref.interpolated?'Подача оценена по двум диаметрам — '+fmt(lo)+' и '+fmt(hi)+' мм. ':''
 if(ref.extended)return (ref.row?'Свыше Ø '+fmt(ref.primaryMax)+' мм используется другая серия свёрл. ':'')+bounds+'VDI '+ref.extra[0]+'. Взята нижняя граница '+range([ref.fn,ref.upper])+' мм/об.'
 if(ref.interpolated)return bounds
 if(lo===hi)return 'Для этого диаметра взята отдельная строка таблицы.'
 return 'Для Ø '+range(ref.span)+' мм скорость резания и подача за оборот одинаковы. Обороты и подача по Z зависят от точного диаметра.'
}
function showDrillSource(tool,mat,c,ref){
 const {manual,mode}=c
 set('drillTitle',manual?'Паспортные данные':'Справочник сверления')
 if(manual){
  $('drillData').innerHTML=`<strong>${drills[tool].name}</strong>
  <p>Возьмите два значения из одной строки паспорта для вашего материала, диаметра и глубины отверстия.</p>
  <p>${mode==='vc'?'Скорость резания в м/мин и подачу за оборот в мм/об.':mode==='rpm'?'Обороты в об/мин и подачу в мм/об.':'Обороты в об/мин и соответствующую подачу в мм/мин.'}</p>
  <p>Если в паспорте указаны другие единицы, измените формат в разделе «Паспорт сверла».</p>`
  return
 }
 if(ref.needsGroup){
  $('drillData').innerHTML='<strong>Уточните группу заготовки</strong><p>'+groupTip+'</p>'
  return
 }
 const {row,extra,primaryMax,extended,index,interpolated}=ref
 const table=(title,desc,rows,active)=>`<h3>${title}</h3><p>${desc}</p>
 <table><thead><tr><th>Диаметр, мм</th><th>Подача, мм/об</th></tr></thead><tbody>${rows.map(([diam,f],i)=>`<tr class="${active&&(i===index||(interpolated&&i===index-1))?'selected':''}"><td>${diam}</td><td>${f}</td></tr>`).join('')}</tbody></table>`
 const basic=row?table('Основной справочник',`${tool==='cobalt'?cobaltTip+' ':''}Скорость резания ${row[0]} м/мин (${row[1]}–${row[2]} м/мин).`+(mat==='al'?' Для Д16 использована группа алюминиевых сплавов с Si менее 12 %.':''),row[3].map((v,i)=>[range(sizes[i]),fmt(v/1000)]),!extended):''
 const supplemental=extra&&(!ref.groups||extended)?table('Дополнительный справочник · А262',`Группа VDI ${extra[0]} · ${extra[1]} м/мин. ${row?'Используется для диаметров больше '+fmt(primaryMax)+' мм.':''} Для расчёта выбрана нижняя граница подачи.`,extra[2].map((pair,i)=>[fmt(points[i]),range(pair.map(x=>x/1000))]),extended):''
 $('drillData').innerHTML=`<strong>${drills[tool].name} · ${stock[mat].replaceAll('<','&lt;')}</strong>
 ${c.error?'':`<p>${sourceLine(ref)} ${ref.interpolated?'Подача рассчитана линейно между выделенными строками.':''}</p>`}
 ${extended?supplemental+basic:basic+supplemental}
 <p>Справочные значения зависят от исполнения сверла и условий обработки. Если есть паспорт вашего сверла, используйте его данные.</p>`
}
function math(c){
 const {error,n,d,vc,vf,fn,actual,ideal,mode,manual,ref}=c
 const speed='n = '+fraction('V<sub>c</sub> × 1000','π × D')
 const feed='V<sub>f</sub> = f<sub>n</sub> × n'
 const fromRpm=manual&&mode!=='vc'
 const fromFeed=manual&&mode==='feed'
 $('steps').innerHTML=error?'<div class="invalid">Заполните параметры сверления для подстановки чисел.</div>'+block('Обороты','',fromRpm?'n — из паспорта':speed,'')+block('Подача по Z','',feed,''):
 `<div class="calcMode"><b>Сверление · Ø ${fmt(d)} мм</b><span>${manual?'Паспорт сверла':sourceLine(ref)}</span></div>`+
 (fromRpm&&c.limited?block('Обороты из паспорта',unit(fmt(c.target),'об/мин'),'n = '+fmt(c.target),'Исходное значение до ограничения'):fromRpm?block('Скорость резания',unit(fmt(actual,3),'м/мин'),'V<sub>c</sub> = '+fraction('π × D × n','1000'),fraction('π × '+fmt(d)+' × '+fmt(n),'1000')+' ≈ '+fmt(actual,3)):
 block(c.limited?'Расчётные обороты':'Обороты шпинделя',unit(fmt(c.target),'об/мин'),speed,fraction(fmt(vc)+' × 1000','π × '+fmt(d))+' ≈ '+fmt(ideal,2)))+
 (c.zLimited?block('Предел подачи Z',unit(fmt(n),'об/мин'),'n ≤ '+fraction('Предел Z','f<sub>n</sub>'),fraction(fmt(c.maxFeedZ),fmt(fn))+' → '+fmt(n)+' об/мин · '+fmt(actual,3)+' м/мин'):c.limited?limitBlock(c):'')+
 (fromFeed?block('Подача за оборот',unit(fmt(fn),'мм/об'),'f<sub>n</sub> = '+fraction('V<sub>f</sub>','n'),fraction(fmt(c.rate),fmt(c.rated))+' ≈ '+fmt(fn)):
 block('Подача за оборот',unit(fmt(fn),'мм/об'),'f<sub>n</sub> = '+fmt(fn),manual?'Из паспорта сверла':sourceLine(ref)+(ref.extended?' Использована нижняя граница подачи.':'')))+
 block('Подача по Z',unit(fmt(vf,3),'мм/мин'),feed,fmt(fn)+' × '+fmt(n)+' ≈ '+fmt(vf,3))+
 `<div class="calcFoot">Для подачи используем ${c.zLimited?'обороты с учётом предела Z':c.limited?'предел шпинделя':fromRpm?'обороты из паспорта':'округлённые до целого обороты'}. Подача задана за полный оборот сверла. Число кромок в формулу не входит.</div>`
}
function initDrill(update){
 for(const [id,t] of Object.entries(drills))$('tool').add(new Option(t.name,id))
 for(const [id,name] of Object.entries(stock))$('stock').add(new Option(name,id))
 $('stock').add(new Option('Другой материал','other'))
 const limits=document.createElement('details')
 limits.className='optional'
 limits.innerHTML=`<summary>Ограничения для сверления</summary><div class="stack">
 <div class="pair cutting">
 <div><label for="drillMinRpm">Мин. обороты</label><div class="field"><input id="drillMinRpm" inputmode="numeric" maxlength="12" autocomplete="off" aria-describedby="drillError"><span>об/мин</span></div></div>
 <div><label for="drillMaxFeedZ">Макс. подача Z</label><div class="field"><input id="drillMaxFeedZ" inputmode="decimal" maxlength="12" autocomplete="off" aria-describedby="drillError"><span>мм/мин</span></div></div>
 </div><p class="subline">Поля необязательны. Для оси Z укажите предел рабочей подачи при сверлении.</p></div>`
 $('drillInputs').prepend(limits)
 const geo=document.createElement('details')
 geo.className='optional'
 const fields={thickness:'Толщина детали',point:'Полный угол вершины',exit:'Выход полной кромки',flute:'Рабочая длина от вершины',reach:'Вылет до патрона'}
 geo.innerHTML='<summary>Сквозное отверстие · ход по Z</summary><div class="stack"><p class="subline">Только для конической вершины. Введите толщину и угол по чертежу сверла. Дополнительный выход по умолчанию 0 мм. Остальные поля необязательны.</p>'+Object.entries(fields).map(([k,t])=>'<div><label for="hole-'+k+'">'+t+'</label><div class="field"><input id="hole-'+k+'" inputmode="decimal" autocomplete="off" maxlength="12"><span>'+(k==='point'?'°':'мм')+'</span></div></div>').join('')+'<button type="button" class="textLink" id="clearHole">Убрать расчёт хода</button></div>'
 $('drillInputs').append(geo)
 function clearHole(){for(const k in fields)$('hole-'+k).value='';geo.open=false}
 $('clearHole').onclick=()=>{clearHole();update()}
 $('tool').addEventListener('input',clearHole)
 $('bit').addEventListener('input',clearHole)
 $('stock').addEventListener('input',clearHole)
 const choice=document.createElement('div')
 choice.hidden=true
 choice.innerHTML='<label for="drillVdi">Группа заготовки по VDI 3323</label><div class="field"><select id="drillVdi" aria-describedby="groupTip"></select></div><p class="hint" id="groupTip"></p>'
 $('drillNotice').parentElement.before(choice)
 const selector=$('drillVdi')
 selector.parentElement.append($('stock').parentElement.querySelector('svg').cloneNode(true))
 set('groupTip',groupTip)
 let passport=false,activeKey='',previousMode='',saved='',current='',lastManual=false
 const drafts=new Map()
 function reset(){
  passport=false;activeKey='';previousMode='';drafts.clear();selector.value='';selector.dataset.mat=''
  $('tool').value='hss';$('stock').value='al';$('bit').value='4,4'
  for(const id of ['otherStock','cutSpeed','perRev','drillMinRpm','drillMaxFeedZ'])$(id).value=''
  limits.open=false;clearHole()
  $('format').value='vc'
 }
 reset()
 $('passport').onclick=()=>{passport=true;update()}
 $('reference').onclick=()=>{passport=false;update()}
 function persist(clear){
  try{
   if(clear)localStorage.removeItem(activeKey)
   else localStorage.setItem(activeKey,current)
   saved=clear?'':current
   update()
   if(clear)set('saveStatus','Паспорт удалён из браузера. Значения остались в полях.')
  }catch{set('saveStatus','Хранение в этом браузере недоступно. Расчёт работает без сохранения.')}
 }
 $('saveBit').onclick=()=>persist(false)
 $('forgetBit').onclick=()=>persist(true)
 function configure(id,label,unit,key){
  const field=$(id).closest('.field')
  field.querySelector('span').textContent=unit
  field.parentElement.querySelector('label').textContent=label
  const help=field.parentElement.querySelector('button')
  help.dataset.help=key;help.setAttribute('aria-label','Что значит «'+label+'»?')
 }
 function render(maxRpm){
  set('heading','Расчёт режимов сверления')
  const tool=$('tool').value,mat=$('stock').value,d=val('bit')
  if(selector.dataset.mat!==mat||selector.dataset.tool!==tool){
   selector.dataset.tool=tool
   selector.dataset.mat=mat
   selector.replaceChildren(new Option('Выберите группу',''))
  }
  const vdi=selector.value
  const ref=referenceFor(tool,mat,d,vdi)
  const unavailable=!ref||(d>0&&!ref.fn&&!ref.needsGroup)
  const manual=passport||unavailable
  choice.hidden=manual||!ref?.groups
  if(!choice.hidden&&selector.options.length===1){
   for(const id of ref.groups)selector.add(new Option('VDI '+id,id))
  }
  $('reference').disabled=unavailable
  $('reference').setAttribute('aria-pressed',!manual)
  $('passport').setAttribute('aria-pressed',manual)
  $('otherStock').hidden=mat!=='other'
  $('formatRow').hidden=$('remember').hidden=$('manualData').hidden=!manual
  $('autoData').hidden=manual
  set('bitRange',ref?'Справочник Ø '+range([ref.min,ref.max])+' мм':'По паспорту')
  $('drillNotice').hidden=!unavailable
  set('drillNotice',!unavailable?'':(ref?'Для Ø '+fmt(d)+' мм нет строки в справочнике.':!drills[tool].rows?'Для этого типа сверла нужны данные производителя.':'Для этого сверла и материала нет справочных значений.')+' Введите данные из паспорта ниже.')
  if(unavailable&&mat==='alloys'&&ref&&d>ref.max&&d<=30)set('drillNotice','Для этого диаметра уточните материал. Выберите деформируемый или литейный алюминий, если знаете группу сплава, либо введите данные из паспорта.')
  const name=stock[mat]||$('otherStock').value.trim()
  const key='drill.passport.1.'+JSON.stringify([tool,mat,name.toLowerCase(),d])
  if(key!==activeKey||lastManual!==manual){
   activeKey=key;lastManual=manual;saved=''
   if(manual){
    try{saved=localStorage.getItem(key)||''}catch{}
    let data
    try{data=JSON.parse(drafts.get(key)||saved)}catch{}
    if(!Array.isArray(data)||data.length!==3||!data.every(v=>typeof v==='string')||!['vc','rpm','feed'].includes(data[0]))data=[$('format').value,'','']
    ;[$('format').value,$('cutSpeed').value,$('perRev').value]=data
    previousMode=data[0]
   }
  }
  const mode=manual?$('format').value:'vc'
  if(manual&&previousMode!==mode){
   if((previousMode==='vc')!==(mode==='vc'))$('cutSpeed').value=''
   if((previousMode==='feed')!==(mode==='feed'))$('perRev').value=''
   previousMode=mode
  }
  const rated=mode!=='vc',rate=mode==='feed'
  configure('cutSpeed',rated?'Обороты по паспорту':'Скорость резания',rated?'об/мин':'м/мин',rated?'rpm':'cutSpeed')
  configure('perRev',rate?'Подача по паспорту':'Подача за оборот',rate?'мм/мин':'мм/об',rate?'vf':'perRev')
  const minimum=$('drillMinRpm').value.trim(),minRpm=minimum?parseMaxRpm(minimum):null,maxFeedZ=val('drillMaxFeedZ')
  const c=drillCalc({tool,mat,d,vdi,manual,mode,maxRpm,minRpm,maxFeedZ,vc:val('cutSpeed'),fn:val('perRev'),rated:val('cutSpeed'),rate:val('perRev')})
  limits.querySelector('summary').textContent='Ограничения для сверления'+(minRpm!==null||maxFeedZ!==null?' · заданы':'')
  if(!name)c.error='Укажите материал заготовки.'
  const hole=drillGeometry(d,Object.fromEntries(Object.keys(fields).map(k=>[k,val('hole-'+k)])))
  if(hole.error){c.error=hole.error;geo.open=true}
  if(c.error)c.limited=false
  const path=hole.travel&&!c.error?'Ход вершины от поверхности '+fmt(hole.travel)+' мм. Высота конуса '+fmt(hole.tip)+' мм. Проверьте длину канавок, отвод стружки и свободное место в подложке.':''
  geo.querySelector('summary').textContent='Сквозное отверстие · ход по Z'+(path?' · '+fmt(hole.travel)+' мм':'')
  const source=manual?'drill':ref.extended?'extra':tool==='cobalt'?'gold':'hss'
  $('drillRefs').innerHTML=referencePanel(source,true)
  set('holePath',c.outsideRange?'':path)
  c.drilling=true
  const {n,fn,vf,actual,error}=c
  const pending=!manual&&ref.needsGroup
  const warning=error?'':c.outsideRange?'Скорость '+fmt(actual,3)+' м/мин вне диапазона '+range([ref.row[1],ref.row[2]])+' м/мин. Выберите другой режим по паспорту.':
   c.limited&&(manual||ref.extended)?'Скорость после ограничения — '+fmt(actual,3)+' м/мин. Допустимый диапазон неизвестен. Сверьте скорость с паспортом сверла.':''
  const tip=manual?'':ref.extended?'A262 — отдельная карта. Сверьте исполнение, группу и охлаждение.':tool==='cobalt'?cobaltTip:'Групповая оценка Europa HSS. Сверьте марку, серию сверла и охлаждение.'
  if(warning){
   $('drillNotice').hidden=false
   set('drillNotice',warning)
  }
  const empty=manual&&!$('cutSpeed').value&&!$('perRev').value&&d>0&&name
  if(manual){
   current=JSON.stringify([mode,$('cutSpeed').value,$('perRev').value])
   drafts.set(key,current)
   $('saveBit').disabled=!!error||saved===current
   $('forgetBit').hidden=!saved
   set('saveBit',saved===current?'Паспорт сохранён':saved?'Обновить паспорт':'Сохранить паспорт')
   set('saveStatus',saved===current?'Сохранено для '+name+' · Ø '+fmt(d)+' мм. Сверьте серию сверла и глубину отверстия.':saved?'Есть сохранённый паспорт. Сверьте серию сверла и глубину отверстия.':'Один паспорт на тип, диаметр и материал в этом браузере.')
  }else{
   set('autoVc',error?'—':fmt(c.vc))
   set('autoFn',error?'—':fmt(fn))
   set('referenceInfo',pending?'Выберите группу заготовки.':error?'Проверьте диаметр и предел оборотов.':[tip,explainSelection(ref)].filter(Boolean).join(' '))
  }
  $('copy').disabled=!canCopyDrill(c)
  if(!manual&&!error){
   const label=sources[source][0]
   const series=sources[source][1]
   set('referenceInfo',label+' · '+series+' '+explainSelection(ref))
  }
  set('drillError',hole.error|| (c.badLimit||pending||empty||!$('bit').value.trim()?'':error||''))
  document.querySelector('.summary').classList.toggle('wide',!error&&(vf>9999||n>99999))
  set('rpmHeading','Обороты шпинделя')
  set('rpm',error||c.outsideRange?'—':fmt(n))
  set('vf',error||c.outsideRange?'—':fmt(vf,3))
  const origin=manual?'Ручной ввод':ref.interpolated?'Оценка подачи':ref.extended?'Оценка A262':tool==='cobalt'?'811505':'Оценка HSS'
  set('limits',error?(!(d>0)?'Введите диаметр':pending?'Уточните группу VDI':empty?'Нужны данные сверла':'Проверьте параметры'):c.outsideRange?'Вне диапазона · не для запуска':'Ø '+fmt(d)+' мм · '+origin)
  set('drillDetailTitle',error?'Данные для расчёта':manual?'Параметры сверления':'Расчёт оборотов и подачи')
  $('feedMath').hidden=!!error
  $('feedMath').innerHTML=error?'':[
   ...(c.limited?[
    ['Обороты до ограничения',rated?'Из паспорта':'1 000 × '+fmt(c.vc)+' / (π × '+fmt(d)+')',fmt(c.target)+' об/мин'],
    ...(rate?[['Подача за оборот',fmt(c.rate)+' / '+fmt(c.rated),fmt(fn)+' мм/об']]:[]),
    ['Подача по Z с ограничением',fmt(n)+' × '+fmt(fn),fmt(vf,3)+' мм/мин']
   ]:[
   [rated?'Скорость резания':'Обороты шпинделя',rated?'π × '+fmt(d)+' × '+fmt(n)+' / 1 000':'1 000 × '+fmt(c.vc)+' / (π × '+fmt(d)+')',rated?fmt(actual,3)+' м/мин':fmt(n)+' об/мин'],
   [rate?'Подача за оборот':'Подача по Z',rate?fmt(c.rate)+' / '+fmt(c.rated):fmt(n)+' × '+fmt(fn),rate?fmt(fn)+' мм/об':fmt(vf,3)+' мм/мин']
   ])
  ].map(([label,expr,value])=>`<div><span>${label}</span><b>${value}</b><small>${expr}</small></div>`).join('')
  set('drillResult',warning||(pending?'Выберите группу VDI для этой заготовки.':error?(!(d>0)?'Введите диаметр в миллиметрах.':empty?'Возьмите два значения из одной строки паспорта для вашего диаметра и материала.':error):manual?'В программе с подачей в мм/мин используйте значение «Подача по Z».':ref.extended?'Использована группа материала VDI '+ref.extra[0]+'. Проверьте её и режим по паспорту сверла.':'Перед работой сверьте справочные значения с паспортом сверла.'))
  showDrillSource(tool,mat,c,ref)
  math(c)
  if(c.outsideRange){
   $('feedMath').hidden=true
   $('steps').textContent=warning
   c.limited=false
  }
  if(path&&!c.outsideRange)$('steps').insertAdjacentHTML('beforeend',block('Ход вершины',unit(fmt(hole.travel),'мм'),'H = толщина + D / (2 × tg(α/2)) + выход',path))
  return {inputs:{...c,drilling:true},report:!canCopyDrill(c)?'':[
   'Сверление · '+drills[tool].name+' · Ø '+fmt(d)+' мм',name,manual?origin:sourceLine(ref)+(ref.extended?' Нижняя граница подачи.':''),
   ...[tip,warning,path,sources[source][2]].filter(Boolean),
   'Исходная скорость резания ≈ '+fmt(c.vc,3)+' м/мин · подача за оборот ≈ '+fmt(fn)+' мм/об',
   'Обороты шпинделя = '+fmt(n)+' об/мин',
   'Подача по Z = '+fmt(vf,3)+' мм/мин','Проверьте ограничения станка и паспорт сверла.'
  ].join('\n')}
 }
 return {reset,render}
}
export {initDrill}
