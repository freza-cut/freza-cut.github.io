import {referencePanel,sources} from './sources.mjs'
import {names as ops,jobList,setTask,special,directOnly,confirmation,presets} from './jobs.mjs'
import {fiber} from './composites.mjs'
import {thumbnail,showSamples} from './samples.mjs'
import {coatCatalog} from './coat-data.mjs'
import {coats,coating} from './coats.mjs'
import {calc,defaults,toolsFor,materials,machines,autoZ,priorities,entries,coolants,fmt,dust,label,caution} from './mill.mjs'
import {grooveGuide} from './grooves.mjs'
import {photo,shapeKey} from './atlas.mjs'
import {block,fraction,unit} from './display.mjs'
import {advice,toolTitle} from './advice.mjs'
import {toothTip} from './flutes.mjs'
import {initResources,origin,compare} from './resources.mjs'
import {recommendations,substrate} from './finishes.mjs'
const $=id=>document.getElementById(id)
const set=(id,v)=>$(id).textContent=v
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const textLink=(id,t)=>`<button data-open="${id}" class="textLink">${t} ›</button>`
const help=(id,t)=>id==='z'?'<button data-open="flutes" class="zHelp" aria-label="Как выбрать число зубьев" aria-haspopup="dialog">?</button>':`<button data-help="${id}" aria-label="Подсказка. ${t}" aria-haspopup="dialog">?</button>`
const rpmOnly=s=>['burr','v','ball'].includes(s.kind)
const needsLimit=s=>!s.step&&s.mode==='auto'&&(fiber(s)||confirmation(s)?.verifiedStep||['fr4','phenolic'].includes(s.mat))
const opt=(items,key)=>Object.entries(items).map(([v,name])=>`<option value="${v}" ${key===v?'selected':''}>${name}</option>`).join('')
const lessons={
 air:'Струя убирает стружку, но не смазывает кромку. Направляйте её только в защищённой зоне. Пыль листовых материалов не раздувайте.',
 mql:'Минимальная подача масла уменьшает налипание. Масляный туман требует штатной системы, ограждения и удаления аэрозоля.',
 wet:'Подавайте совместимую жидкость по инструкции станка и фрезы. Проверьте непрерывность струи и удаление тумана.',
 dry:'Только при разрешённом сухом резе и организованном отводе стружки. Следите за нагревом.',
 vac:'Местная вытяжка забирает пыль в зоне резания. Система должна быть рассчитана на конкретную пыль.'
}
const machineHints={
 light:'Небольшой портал по дереву и пластику. Алюминий — только если станок на это рассчитан.',
 medium:'Более жёсткий портал с опорными направляющими. Проверьте люфт и прогиб под нагрузкой.',
 heavy:'Промышленный портал с жёстким закреплением листа и достаточным моментом на рабочих оборотах.',
 rigid:'Для обработки металла в жёстком закреплении. Важны биение, момент и мощность на нужных оборотах.'
}
const entryHints={
 none:'Подача реза относится к движению вдоль детали. Не используйте её для погружения.',
 open:'Фреза опускается в свободном месте, затем подходит к заготовке сбоку.',
 ramp:'Фреза идёт вперёд и плавно опускается. Это называют рампой. Для спуска нужна свободная длина.',
 helix:'Фреза идёт по кругу и постепенно опускается. Диаметр круга и глубину за один виток задают в CAM.',
 axial:'Фреза идёт прямо вниз на месте. Нужны кромки с резанием по центру и разрешение изготовителя.'
}
const topicNames=['Заготовка и рез','Станок','Фреза','Глубина и шаг Z']
const groups=Object.fromEntries(Object.entries(materials).map(([key,v])=>[key,v[0]]))
export function initMill(update,draw){
 let s=defaults(),page=0,c
 const form=$('millInputs'),limit=$('sharedLimit')
 const pick=(k,t,opts,q=false)=>`<div><div class="ask"><label for="m-${k}">${t}</label>${q?help(k,t):''}</div><div class="field"><select id="m-${k}" data-k="${k}">${opt(opts,s[k])}</select><svg><use href="#down"/></svg></div></div>`
 const input=(k,t,u='мм',q='',ph='—')=>`<div><div class="ask"><label for="m-${k}">${t}</label>${q?help(q,t):''}</div><div class="field"><input id="m-${k}" data-k="${k}" inputmode="${k==='z'?'numeric':'decimal'}" value="${esc(s[k])}" autocomplete="off" placeholder="${ph}">${u?`<span>${u}</span>`:''}</div></div>`
 const pair=(a,b)=>`<div class="pair">${a}${b}</div>`
 const chips=(k,items,t)=>`<div class="chipRow" role="group" aria-label="${t}">${Object.entries(items).map(([v,n])=>`<button data-choice="${k}" value="${v}" aria-pressed="${s[k]===v}">${n}</button>`).join('')}</div>`
 const check=(k,t)=>`<label class="check"><input type="checkbox" data-k="${k}" ${s[k]?'checked':''}><span>${t}</span></label>`
 const hint=t=>`<p class="subline">${t}</p>`
 const warn=t=>`<div class="warning">${t}</div>`
 const optional=(title,body,active=false,id='')=>`<details class="optional" ${active?'open':''} ${id?'id="'+id+'"':''}><summary>${title}</summary><div class="stack">${body}</div></details>`
 function picture(){
  return `<div class="visual pickCard"><button class="photoButton" data-open="atlas" aria-label="Открыть виды фрез"><img class="toolView ${s.kind}" src="${photo(s.kind)}" alt="Пример формы фрезы"></button>
   <div><h3>${toolTitle(s)}</h3><strong class="toolStock">${substrate(s)}</strong><p id="whyTool">${esc(advice(s))}</p>
   <div class="zlinks">${textLink('atlas','Виды фрез')}${page===0?textLink('flutes','Число зубьев'):''}</div></div>
   ${grooveGuide(s.kind)}<div class="suggestions" id="suggestions"></div></div>`
 }
 function section(){
  const wood=s.group==='wood',comp=s.group==='carbon',burr=s.kind==='burr',own=s.mode==='own',vc=!rpmOnly(s)&&s.units==='vc'
  const direct=!special(s)&&(wood||['plastic','nonferrous'].includes(s.group))
  const operationPick=pick('task','Операция',jobList(s),true)
  const choices=priorities(s)
  if(page===0)return pair(pick('group','Материал',groups),pick('mat','Вид заготовки',materials[s.group][1],true))+thumbnail(s.mat)+
   (direct?pair(operationPick,pick('path','Глубина реза',{through:'Насквозь',blind:'Не насквозь'})):operationPick)+
   (direct&&Object.keys(choices).length>1?pick('edge','Что важнее',choices):'')+
   (comp?warn(s.mat==='cfrp'?dust:'Не сдувайте пыль. Уточните состав связующего. Обязателен отвод вредной пыли в зоне реза.'):s.group==='steel'&&s.machine!=='rigid'?warn('Для стали нужен станок с допуском на её обработку.'):'')+picture()+'<div id="setupAlert"></div>'
  if(page===1)return pick('machine','Конструкция станка',machines,true)+hint(machineHints[s.machine])+`<div id="millLimit"></div>`+
   optional('Ограничения осей и шпинделя',pair(input('min','Мин. обороты','об/мин'),input('feedMax','Макс. подача','мм/мин'))+hint('По желанию. Укажите максимальную рабочую подачу осей.'),s.min||s.feedMax)+
   pick('cool','Охлаждение и стружка',coolants)+hint(lessons[s.cool])+
   '<details class="sourceNote"><summary>Когда выбирать обдув, СОЖ или туман</summary><p>Воздух выносит стружку и помогает не перерезать её. Он не образует смазочной плёнки. При налипании алюминия проверьте полировку канавки и допустимую смазку.</p><p>При MQL штатная система дозирует масло в воздушной струе. Это способ смазки кромки, охлаждение слабее, чем при обильной подаче жидкости. Нужна защита от аэрозоля. Не распыляйте масло вручную.</p><p>Жидкую СОЖ подают по условиям изготовителя. Прерывистое охлаждение горячей кромки может вызвать трещины. Не переносите мокрый режим на сухую обработку стали.</p><p>При сухом резе без обдува особенно важен свободный выход стружки. Для дерева и волокнистых композитов нужен местный отсос соответствующей пыли. Для полимеров проверьте совместимость жидкости с листом.</p></details>'+
   (comp?check('extraction','Допускается сухой рез этой фрезой. Проверены жёсткость станка, раскладка волокон, защита электрики и местный отсос для этой пыли.'):'')+textLink('quality','Что влияет на точность')+'<div id="setupAlert"></div>'
  if(page===2){
   const kinds=Object.fromEntries(toolsFor(s).map(v=>[v,toolTitle(s,v)]))
   const options=presets(s)
   const lookup=options.length?'<details class="seriesPick"><summary>Выбрать фрезу из справочника</summary><div class="field"><select aria-label="Исполнение из справочника" id="chooseSeries"><option value="">Выберите свою фрезу</option>'+options.map((x,i)=>'<option value="'+i+'">'+x.label+'</option>').join('')+'</select><svg><use href="#down"/></svg></div></details>':''
   return (special(s)?operationPick:pick('kind','Тип фрезы',kinds))+picture()+lookup+
   (burr?pick('rasp','Исполнение насечки',{ten:'10 кромок',...(fiber(s)?{core:'CoreHog CFRP-002 · вниз'}:{}),test:'Прижимная насечка',plain:'Обычная · перекрёстная',other:'Другая насечка · свой режим'}):'')+
   (burr?input('d','Диаметр D','мм','d'):pair(input('d',s.kind==='v'?'Диаметр конуса':'Диаметр D','мм',s.kind==='v'?'':'d'),input('z',s.kind==='face'?'Работающих пластин':s.kind==='tct'?'Кромок на уровне':'Число зубьев','','z')))+
   (s.kind==='v'?pair(input('included','Полный угол','°'),input('tip','Ширина кончика'))+hint('У острой фрезы кончик 0 мм. У усечённой измерьте плоский торец. Формула только для прямых кромок.'):'')+
   `<div class="zinline"><p class="subline" id="zNote" aria-live="polite"></p>${burr?'':'<button data-open="flutes" class="textLink" aria-haspopup="dialog">Сравнить Z ›</button>'}</div>`+
   pick('coat','Покрытие вашей фрезы',coats)+'<p id="coatText" class="subline"></p>'+
   input('toolMax',s.kind==='face'?'Предел оборотов корпуса с пластинами':'Макс. обороты фрезы и патрона','об/мин')+
   optional('Длина заточки и вылет',pair(input('length','Длина заточки','мм','length'),input('reach','Вылет','мм','reach'))+'<p id="lenText" class="subline"></p>',s.length||s.reach)+
   (['compression','tct'].includes(s.kind)?input('up','Длина нижнего участка')+hint('От кончика фрезы до места, где кромки меняют наклон. Для чистого верха этот участок должен пройти ниже верхнего покрытия уже на первом проходе.'):'')+
   (directOnly(s)?hint('Для этой операции нужны данные вашей фрезы.'):chips('mode',{auto:'Подбор',own:'Свой режим'},'Основа расчёта'))+
   (own?(rpmOnly(s)?'':pick('units','Что указано в паспорте',{vc:'Скорость резания и подача на зуб',rpm:'Обороты и минутная подача'}))+
   pair(input('rated',vc?'Скорость Vc':'Обороты',vc?'м/мин':'об/мин',vc?'vc':'rpm'),input('charge',vc?'На зуб':'Подача XY',vc?'мм/зуб':'мм/мин',vc?'charge':'vf'))+
   pair(input('ap','Предел по Z','мм','ap'),s.cut==='side'?input('ae',s.kind==='ball'?'Шаг между строками':'Ширина реза','мм',s.kind==='ball'?'':'ae'):hint(s.kind==='v'?'Ширина по углу и глубине.':'Паз на всю ширину фрезы.'))+hint('Возьмите значения для одного материала, вылета и типа реза. При изменении инструмента проверьте данные заново.'):
   `<div id="seriesBox"></div><div id="toolRef"></div>`)
  }
  const needsStep=c?.profile?.ap===null||needsLimit(s)
  const ownStep=input('step',needsStep?'Проверенный шаг на станке':'Максимальный шаг Z','мм','ap',needsStep?'Укажите шаг':'Авто')
  const entering=s.entry!=='none'&&s.entry!=='open'
  const entryFields=pick('entry','Как начать рез',entries)+hint(entryHints[s.entry])+
   (!entering?'':(s.entry==='ramp'?input('angle','Угол спуска от поверхности','°'):'')+
    input('ramp',s.entry==='axial'?'Подача вниз':'Подача при спуске','мм/мин','',s.entry==='ramp'&&c?.profile?.ratio?'Авто':'По данным фрезы')+
    '<p class="subline" id="entryRef"></p>'+check('allowed','Для моей фрезы разрешены этот вход и его параметры.'))
  return input('depth','Общая глубина реза','мм','ap','Для расчёта проходов')+
   hint(s.kind==='v'?'От поверхности до дна V-канавки.':s.path==='through'?'При раскрое прибавьте к толщине листа выход в подложку.':'Укажите расстояние от верха заготовки до дна.')+
   (s.path==='through'&&['compression','tct'].includes(s.kind)?input('through','Выход кончика ниже листа')+hint('Эта величина уже входит в общую глубину.'):'')+
   '<div id="zcap" class="zcap" hidden></div><div class="stepPreview" id="stepPreview" aria-live="polite"></div>'+
   optional('Задать шаг вручную',ownStep+'<p class="subline" id="stepHint"></p>',s.step||needsStep,'manualStep')+
   optional('Врезание · по желанию',entryFields,s.entry!=='none','entrySettings')+
   '<div id="preflight"></div>'
 }
 function mountLimit(drilling){
  const dest=drilling?$('drillLimit'):$('millLimit')
  if(dest)dest.append(limit)
  else if(!drilling)$('drillLimit').append(limit)
  $('drillLimit').hidden=!drilling
 }
 function paint(scroll=false){
  const subs=[label(s)+' · '+ops[s.task||s.cut],machines[s.machine]+' · '+coolants[s.cool],toolTitle(s)+' · Ø'+s.d+(s.kind==='burr'?'':' · Z'+s.z),needsLimit(s)?'Уточните шаг на станке':s.depth?(s.depth+' мм · '+(s.step?'свой шаг':'авто')):(s.step?'Свой шаг '+s.step+' мм':'Автоматический шаг')]
  form.innerHTML=topicNames.map((t,i)=>`<section class="stepBox ${i===page?'current':''}"><button class="stepTitle" aria-expanded="${i===page}" data-page="${i}"><span class="number">${i+1}</span><span>${t}${i===page?'':`<small>${esc(subs[i])}</small>`}</span><svg><use href="#down"/></svg></button>${i===page?`<div class="stack">${section()}<div class="nextRow">${i?`<button data-page="${i-1}">Назад</button>`:''}<button class="next" data-page="${i+1}">${i===3?'К расчёту':'Далее · '+topicNames[i+1]} →</button></div></div>`:''}</section>`).join('')
  mountLimit(false)
  if(scroll)form.querySelector('.current').scrollIntoView({block:'start'})
 }
 function change(key,value){
  if(s[key]===value)return
  const oldKind=s.kind
  s[key]=value
  if(key==='kind'&&['room','chips'].includes(s.edge)&&toolsFor(s)[0]!==value)s.edge='none'
  if(key==='kind'||key==='rasp'||key==='coat')s.extraction=false
  if(key!=='entry')s.seriesOK=false
  if(key==='task'){setTask(s,value);key='cut'}
  if(key==='group'){
   s.mat=Object.keys(materials[value][1])[0]
   s.edge='none'
   s.cool=({nonferrous:'air',wood:'vac',plastic:'air',steel:'wet',carbon:'vac'})[value]
  }
  if(['group','mat'].includes(key)){
   s.extraction=false;setTask(s,'slot')
   if(s.group==='wood')s.edge=['hpl','ldsp'].includes(s.mat)?'both':'none'
  }
  if(key==='path'){
   if(value==='blind'&&(s.group!=='wood'||['bottom','both'].includes(s.edge)))s.edge='none'
   s.depth=''
  }
  if(['group','mat','edge','path','cut'].includes(key))s.kind=toolsFor(s)[0]
  if(['group','mat','edge','path','kind','cut'].includes(key)){
   s.z=autoZ(s);s.rasp=s.mat==='fr4'?'test':s.mat==='phenolic'?'plain':'ten';s.up=s.through=''
   if(oldKind!==s.kind||key==='group'||key==='mat'||key==='cut'){
    s.coat='unknown';s.length=s.reach=s.toolMax=''
   }
   s.mode='auto'
   if(key==='group'){s.length='';s.reach='';s.depth='';s.toolMax=''}
  }
  if(key==='machine'&&s.group==='carbon'||key==='cool')s.extraction=false
  if(key==='rasp'){s.coat='unknown';if(value==='other')s.mode='own'}
  if(['machine','group','mat','edge','path','cut','kind','units','rasp','cool','coat'].includes(key)){
   s.charge=s.rated=s.ap=s.ae=s.step=''
  }
  if(['group','mat','kind','path','cut','edge'].includes(key))s.entry='none'
  if(key==='mode')s.step=s.rated=s.charge=s.ap=s.ae=''
  if(directOnly(s)||key==='coat'&&coatCatalog[value]?.manual)s.mode='own'
  s.allowed=false;s.angle=s.ramp=''
  paint()
  update()
 }
 form.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.page!==undefined){
   const i=+b.dataset.page
   if(i===4){(matchMedia('(max-width:860px)').matches?$('millOutput'):$('results')).scrollIntoView({block:'start'});return}
   page=i;paint(true);update()
  }else if(b.dataset.choice)change(b.dataset.choice,b.value)
 })
 form.addEventListener('input',e=>{
  const el=e.target,k=el.dataset.k
  if(el.id==='maxRpm'){s.allowed=false;s.ramp=''}
  if(el.id==='chooseSeries'&&el.value!==''){
   const {label,...fields}=presets(s)[Number(el.value)]
   Object.assign(s,fields,{mode:'auto',seriesOK:false,allowed:false,entry:'none',step:'',length:'',reach:'',toolMax:'',rated:'',charge:'',ap:'',ae:'',ramp:'',angle:''})
   paint();update();return
  }
  if(!k)return
  if(el.tagName==='SELECT'){change(k,el.value);return}
  s[k]=el.type==='checkbox'?el.checked:el.value
  if(['step','depth','through','ramp','angle','up','charge','rated','ap','ae'].includes(k)){
   s.allowed=false
   const checkbox=form.querySelector('[data-k=allowed]')
   if(checkbox)checkbox.checked=false
  }
  if(k==='seriesOK'&&s.seriesOK&&(confirmation(s)?.finish||c.ref?.coat)){
   s.coat=confirmation(s)?.finish||c.ref.coat
   $('m-coat').value=s.coat
  }
  if(['d','z','reach','length','toolMax','min','feedMax','tip','included'].includes(k)){
   s.allowed=false;s.ramp=''
  }
  if(['d','z','reach','length','tip','included'].includes(k)){
   s.seriesOK=false
   if(k==='d'){s.up=s.through='';if($('m-up'))$('m-up').value=''}
   s.step=''
   for(const v of ['rated','charge','ae','ap']){
    s[v]=''
    if($('m-'+v))$('m-'+v).value=''
   }
  }
  update()
 })
 function formula(){
  if(c.issues.length)return c.issues.map(warn).join('')
  const {d,n,z,fz,perRev,target,actual,vf,passes,dz,ae,depth,profile:p}=c
  return `<div class="calcMode"><b>${p.source}</b><span>${p.notice}</span></div>`+
   block('Исходные обороты',unit(fmt(target,1),'об/мин'),p.vc?'n = '+fraction('1000 × V<sub>c</sub>','π × D'):'n по данным инструмента',p.vc?fraction('1000 × '+fmt(p.vc),'π × '+fmt(d)):'Пара из одной строки · '+fmt(p.n)+' об/мин и '+fmt(p.f)+' мм/мин')+
   (c.groove?block('Ширина V-канавки',unit(fmt(ae,5),'мм'),'b = t + 2 × h × tg(α / 2)',`${fmt(c.groove.tip)} + 2 × ${fmt(depth)} × tg(${fmt(c.groove.a)}° / 2) ≈ ${fmt(ae,5)} мм`):'')+
   block('С учётом ограничений',unit(fmt(n),'об/мин'),'V<sub>c</sub> = '+fraction(c.groove?'π × b × n':'π × D × n','1000'),`π × ${fmt(c.groove?ae:d)}  × ${fmt(n)} / 1000 ≈ ${fmt(actual,2)} м/мин`)+
   block(fz?'Подача на зуб':'Подача за оборот',unit(fmt(fz||perRev,6),fz?'мм/зуб':'мм/об'),p.f?fraction('Vf из источника',fz?'n из источника × z':'n из источника'):'Значение из профиля',p.f?fraction(fmt(p.f),fmt(p.n)+(fz?' × '+z:'')):p.notice)+
   block('Подача по траектории',unit(fmt(vf,2),'мм/мин'),fz?'V<sub>f</sub> = n × z × f<sub>z</sub>':'V<sub>f</sub> = n × f<sub>n</sub>',`${fmt(n)} × ${fz?z+' × ':''}${fmt(fz||perRev,6)} ≈ ${fmt(vf,2)}`)+
   (c.effective?block('Эффективный диаметр сферы',unit(fmt(c.effective,5),'мм'),'Dэфф = 2 × √(h × (D − h))','На плоскости h = min(ap, D/2). При наклоне проверьте контакт в CAM.'):'')+
   block('Слой по Z',unit(dz?fmt(dz,5):'—','мм'),passes?fraction('Полная глубина','Число проходов'):'Шаг по профилю или вводу',`${passes?fmt(depth)+' / '+passes+' ≈ '+fmt(dz,5)+' мм. ':''}Ширина ${fmt(ae)} мм. ${c.ceiling?'Предел шага '+fmt(c.ceiling)+' мм.':''}`)+
   (c.run?block('Длина рампы в плане',unit(fmt(c.run,2),'мм'),'L = a<sub>p</sub> / tg α',`${fmt(c.dz)} / tg ${fmt(c.angle)}°`):'')+
   hint('Обороты задаются целым числом. При ограничении подачи снижаются и обороты, чтобы сохранить подачу за оборот. Слишком низкую частоту калькулятор блокирует, если вы указали минимум.')
 }
 function render(maxRpm){
  c=calc(s,maxRpm)
  if($('seriesBox')){
   const row=confirmation(s)||(c.ref?.label?c.ref:null)
   const box=$('seriesBox')
   const message=row?'Сверил серию и условия. '+row.label+(row.coat?' · '+coats[row.coat]:'')+(c.ref?.id==='core'?' · таблица без разбивки по покрытиям':''):''
   if(box.dataset.name!==message){
    box.dataset.name=message
    box.innerHTML=message?check('seriesOK',message):''
   }
   if(box.firstChild)box.querySelector('input').checked=!!s.seriesOK
  }
  if($('zNote'))set('zNote',toothTip(s))
  if($('suggestions')){
   const chips=recommendations(s)
   if($('suggestions').dataset.state!==chips){$('suggestions').innerHTML=chips;$('suggestions').dataset.state=chips}
  }
  if($('whyTool'))set('whyTool',advice(s))
  const coat=coating(s)
  if($('coatText'))set('coatText',coat.warning&&!coat.text.includes(coat.warning)?coat.text+' '+coat.warning:coat.text)

  const {invalid,issues,notes,profile:p,d,n,vf,side,z,ae,dz,fz,perRev,passes,entryF,vertical,run}=c
  const pending=issues.length>0
  const summary=document.getElementById('setupAlert')
  if(summary)summary.innerHTML=pending?(page===0&&(special(s)||fiber(s))?hint(s.mode==='own'?'На шаге 3 внесите режим вашей фрезы.':'Уточните исполнение фрезы на шаге 3.'):warn(issues[0])):''
  const tool=toolTitle(s)+' · Ø'+fmt(d)+(s.kind==='burr'?'':' · Z'+z)
  set('heading','Подбор режима фрезерования')
  set('rpm',pending?'—':fmt(n,0));set('vf',pending?'—':fmt(vf,2))
  set('limits',invalid?'Нужны параметры':pending?'Не для запуска':c.manual?'Ручной расчёт':c.ref?.estimate?'Оценка по группе':'Ориентир для пробы')
  set('resultMeta',label(s)+' · '+ops[s.task||s.cut]+(invalid?'':' · Ø'+fmt(d)+(s.kind==='burr'?'':' · Z'+z)))
  document.querySelector('.summary').classList.toggle('wide',!invalid&&(vf>9999||n>99999||fmt(vf,2).length>6))
  $('copy').disabled=pending
  set('width',pending?'—':fmt(ae,5));set('depth',pending||!dz?'—':fmt(dz,5))
  set('depthTitle',!pending&&passes?'Шаг Z · '+passes+' прох.':'Шаг по Z')
  set('widthTitle',s.kind==='v'?'Ширина канавки':s.kind==='ball'?'Шаг строк':'Ширина реза')
  $('widthMeasure').textContent=s.kind==='v'?'b':s.kind==='ball'?'s':'Ae'
  $('aeHelp').hidden=['v','ball'].includes(s.kind)
  draw(side,s.kind,c.groove)
  const info=issues.map(warn).join('')
  $('compactResults').classList.toggle('blocked',pending)
  const limit=!pending&&c.limited?`Обороты ${fmt(c.target,0)} → ${fmt(n)} об/мин. Ограничение — ${c.limiting}. Сохранена подача ${fz?'на зуб':'за оборот'}.`:''
  if($('lenText'))set('lenText',c.long?'Длинный инструмент или вылет больше 4D. Проверьте жёсткость.':'Заточка и вылет нужны для проверки глубины. Укажите их, если известны.')
  if($('toolRef'))$('toolRef').innerHTML=invalid?(!s.seriesOK&&confirmation(s)&&issues[0].startsWith('На шаге 3')?'':info):hint(p.source+'. '+p.notice)+info
  if($('entryRef'))set('entryRef',entryF&&!pending?`Вход ${fmt(entryF,2)} мм/мин${s.ramp?' по вашим данным':' · по таблице фрезы'}.`:s.ramp?'Проверьте параметры входа и подтверждение.':'Для входа сверьте подачу с данными фрезы.')
  if($('preflight')){
   $('preflight').innerHTML=info
   const maxOnly=p?.upperOnly&&s.machine==='light'&&dz>=p.ap-1e-9
   const requireStep=p?.ap===null&&!s.step||maxOnly||needsLimit(s)
   const cap=$('zcap')
   const row=p?.verifiedStep?p:confirmation(s)
   cap.hidden=!(row?.verifiedStep||fiber(s)&&s.mode==='auto')
   if(!cap.hidden){
    const reference=row?.catalogZ?'В каталоге для этой фрезы '+fmt(row.catalogZ,6)+' мм по Z. ':''
    const width=s.kind==='v'?'Ширина зависит от глубины и угла.':side?'При боковом проходе глубина зависит и от ширины съёма.':'Полный паз означает ширину '+(d>0?fmt(d,6)+' мм':'в один диаметр')+'.'
    cap.innerHTML='<strong>'+width+'</strong> '+reference+'Задайте допустимую глубину за проход для своей установки.'+
     '<details><summary>Почему шаг не равен диаметру?</summary><p>При том же диаметре длинный вылет и слабое крепление усиливают прогиб и вибрации.'+(fiber(s)?' У листа могут расслоиться края.':'')+' Класс станка и максимум оборотов не определяют допустимый слой.</p><p>Возьмите шаг для той же фрезы, материала, ширины реза и крепления. Общая глубина разделится на равные проходы в пределах этого шага.</p></details>'
   }
   set('stepHint',row?.verifiedStep?'Число проходов и фактический шаг рассчитываются автоматически.':p?.ap===null?'В таблице этой фрезы нет шага. Укажите допустимую глубину одного прохода по данным изготовителя.':maxOnly?'Для вашего портала укажите проверенный шаг меньше '+fmt(p.ap,5)+' мм.':'Оставьте поле пустым для равных проходов с автоматическим шагом.')
   $('m-step').placeholder=requireStep?'Укажите шаг':'Авто'
   if(requireStep)$('manualStep').open=true
   const title=$('manualStep').querySelector('summary')
   title.textContent=requireStep?'Уточнить шаг Z':s.step?'Свой предел по Z · '+s.step+' мм':'Задать шаг вручную'
   const noun=n=>n%10===1&&n%100!==11?'проход':n%10>=2&&n%10<=4&&!(n%100>=12&&n%100<=14)?'прохода':'проходов'
   const msg=pending?(issues[0]?.startsWith('Шаг выше')?'Уменьшите шаг':'Уточните параметры'):!dz||requireStep?'Нужен шаг для вашей фрезы':(passes?passes+' '+noun(passes)+' по ':'До ')+fmt(dz,6)+' мм'
   $('stepPreview').innerHTML='<span>Шаг по Z · '+(requireStep?'уточнение':s.step?'свой предел':'авто')+'</span><strong>'+msg+'</strong>'
  }
  $('steps').innerHTML=formula()
  const lines=[]
  if(c.groove&&!pending)lines.push(['Угол и кончик',fmt(c.groove.a)+'° · '+fmt(c.groove.tip)+' мм'])
  if(!pending){
   if(c.ref?.label)lines.push(['Карта',c.ref.label.split(' · ').slice(0,2).join(' · ')])
   if(c.effective)lines.push(['Dэфф · плоское дно',fmt(c.effective,5)+' мм'],['Скорость по Dэфф',fmt(c.localSpeed,3)+' м/мин'])
   lines.push([c.groove?'Скорость на краю паза':s.kind==='ball'?'Скорость по Ø фрезы':'Скорость резания',fmt(c.actual,2)+' м/мин'],[fz?'На зуб':'За оборот',fmt(fz||perRev,6)+(fz?' мм/зуб':' мм/об')])
   if(p?.catalogZ)lines.push(['Глубина в каталоге',fmt(p.catalogZ,6)+' мм'])
   if(passes)lines.push(['Глубина',fmt(c.depth)+' мм за '+passes+' прох.'])
   if(s.entry!=='none')lines.push(['Вход',s.entry==='open'?'Сбоку / в отверстие':entries[s.entry]])
   if(entryF)lines.push(['Подача входа',fmt(entryF,2)+' мм/мин'])
   if(run)lines.push(['Длина рампы в плане',fmt(run,2)+' мм'])
   if(vertical)lines.push(['Компонента по Z',fmt(vertical,2)+' мм/мин'])
  }
  $('millDetails').innerHTML=info+lines.map(([a,b])=>`<div class="resultLine"><span>${a}${a==='На зуб'?help('charge','Подача на зуб'):a==='Скорость резания'?help('vc','Скорость резания'):''}</span><b>${b}</b></div>`).join('')+
   (limit?`<div class="limitLine">${limit}</div>`:'')+
   (!invalid&&!pending&&notes.length?hint(notes[0]):'')+
   (invalid?'':`<details class="sourceNote"><summary>${p.source}</summary><p>${p.notice}</p>${notes.slice(pending?0:1).map(v=>`<p>${v}</p>`).join('')}${origin(s,c)}${compare(s,c)}</details>`)
  $('millDetails').insertAdjacentHTML('beforeend',referencePanel(c.ref?.id))
  const report=pending?'':[label(s)+' · '+ops[s.task||s.cut],machines[s.machine]+' · '+coolants[s.cool],tool+' · '+coats[s.coat],`S ${n} об/мин · F ${fmt(vf,3)} мм/мин`,`Шаг Z ${fmt(dz,6)} мм · ${s.kind==='ball'?'шаг строк':'ширина'} ${fmt(ae,6)} мм`,...lines.map(l=>l.join(' · ')),p.source,p.notice,...notes,...(c.ref?.id?[sources[c.ref.id][2]]:[]),'Проверьте на пробной заготовке.'].join('\n')
  return {inputs:pending?{...c,invalid:true,limited:false}:c,report}
 }
 function chooseTool(shape){
  const task=Object.keys(jobList(s)).find(key=>special({task:key})===shape)
  const current=toolsFor(s).find(k=>shapeKey(k)===shape)
  const fallback=toolsFor({...s,task:'slot',cut:'slot'}).find(k=>shapeKey(k)===shape)
  if(!task&&!current&&!fallback)return null
  const next=current?s.task:task||'slot'
  return {title:'Выбрать · '+ops[next],apply(){
   page=2
   if(s.task!==next)change('task',next)
   const kind=toolsFor(s).find(k=>shapeKey(k)===shape)
   if(kind&&s.kind!==kind)change('kind',kind)
   paint(true);update()
  }}
 }
 const openResource=initResources(()=>s,key=>change('coat',key),chooseTool)
 const open=(id,finish)=>id==='samples'?showSamples(s.mat):openResource(id,finish)
 paint()
 return {resetEntry(){s.allowed=false;s.ramp='';if(page===3)paint()},open,mountLimit,render,settings:()=>({...s}),reset(){s=defaults();page=0;paint()}}
}
