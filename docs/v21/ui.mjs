import {machineGuide} from './machines.mjs'
import {names as ops,jobList,setTask,special,presets} from './jobs.mjs'
import {fiber} from './composites.mjs'
import {thumbnail,showSamples} from './samples.mjs'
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
const opt=(items,key)=>Object.entries(items).map(([v,name])=>`<option value="${v}" ${key===v?'selected':''}>${name}</option>`).join('')
const forms=new Intl.PluralRules('ru')
const counts={face:{one:'пластина',few:'пластины',many:'пластин'},tct:{one:'кромка',few:'кромки',many:'кромок'},mill:{one:'зуб',few:'зуба',many:'зубьев'}}
function edgeCount(kind,z){
 const n=Number(z)
 if(kind==='burr'||!Number.isInteger(n)||n<1||n>100)return ''
 return n+' '+(counts[kind]||counts.mill)[forms.select(n)]+(kind==='tct'?' на уровне':'')
}
const toolCount=(kind,z)=>{const name=edgeCount(kind,z);return name?' · '+name:''}
const readableTitle=t=>t.replace(/\bZ([1-9]\d?)\b/g,(_,z)=>edgeCount('mill',z))
const lessons={
 air:'Воздух удаляет стружку без смазки. Используйте обдув только в защищённой зоне. Не раздувайте пыль.',
 mql:'Минимальная подача масла уменьшает налипание. Масляный туман требует штатной системы, ограждения и удаления аэрозоля.',
 wet:'Подавайте совместимую жидкость по инструкции станка и фрезы. Проверьте непрерывность струи и удаление тумана.',
 dry:'Только при разрешённом сухом резе и организованном отводе стружки. Следите за нагревом.',
 vac:'Отводите пыль у фрезы. Вытяжка должна подходить для этой пыли.'
}
const entryHints={
 none:'Рассчитана только рабочая подача. Подачу при погружении задайте в CAM.',
 open:'Сначала опустите фрезу вне детали или в готовом отверстии. Затем подведите к кромке.',
 ramp:'Фреза движется вперёд и вниз. Задайте угол от поверхности и оставьте место для спуска.',
 helix:'Фреза опускается по спирали. Задайте диаметр и спуск за виток в CAM.',
 axial:'Фреза должна резать центром и допускать вертикальное погружение. Задайте подачу вниз отдельно.'
}
const zeros={bed:'На столе · низ листа',top:'На верхней стороне листа',pad:'На подложке · низ листа',topPad:'На листе · есть подложка'}
const signed=x=>x>0?'+'+fmt(x,6):fmt(x,6)
const topicNames=['Заготовка и рез','Станок','Фреза','Глубина и шаг Z']
const groups=Object.fromEntries(Object.entries(materials).map(([key,v])=>[key,v[0]]))
export function initMill(update,draw){
 let s=defaults(),page=0,c
 const form=$('millInputs'),limit=$('sharedLimit')
 const pick=(k,t,opts,q=false)=>`<div><div class="ask"><label for="m-${k}">${t}</label>${q?help(k,t):''}</div><div class="field"><select id="m-${k}" data-k="${k}">${opt(opts,s[k])}</select><svg><use href="#down"/></svg></div></div>`
 const input=(k,t,u='мм',q='',ph='—')=>`<div><div class="ask"><label for="m-${k}">${t}</label>${q?help(q,t):''}</div><div class="field"><input id="m-${k}" data-k="${k}" inputmode="${k==='z'?'numeric':'decimal'}" value="${esc(s[k])}" autocomplete="off" placeholder="${ph}">${u?`<span>${u}</span>`:''}</div></div>`
 const pair=(a,b)=>`<div class="pair">${a}${b}</div>`
 const chips=(k,items,t)=>`<div class="chipRow" role="group" aria-label="${t}">${Object.entries(items).map(([v,n])=>`<button data-choice="${k}" value="${v}" aria-pressed="${s[k]===v}">${n}</button>`).join('')}</div>`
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
  if(page===1)return pick('machine','Конструкция станка',machines,true)+machineGuide(s)+`<div id="millLimit"></div>`+
   optional(s.kind==='face'?'Ограничения станка и фрезы':'Дополнительные ограничения',
    input('toolMax',s.kind==='face'?'Макс. обороты корпуса фрезы':'Макс. обороты фрезы или патрона','об/мин','','По маркировке')+
    hint(s.kind==='face'?'Введите число с корпуса фрезы. Если у патрона допустимые обороты ниже, укажите их.':'Заполните, только если фреза или патрон допускают меньше оборотов, чем шпиндель. Укажите меньший предел.')+
    pair(input('min','Мин. обороты шпинделя','об/мин'),input('feedMax','Макс. подача осей','мм/мин')),s.kind==='face'||s.toolMax||s.min||s.feedMax)+
   pick('cool','Охлаждение и отвод стружки',coolants)+hint(lessons[s.cool])+
   '<details class="sourceNote"><summary>Как выбрать охлаждение</summary><p>Обдув удаляет стружку без смазки. Если алюминий налипает, проверьте полировку канавки и подберите разрешённую смазку.</p><p>Масляный туман (MQL) смазывает кромку, но охлаждает слабее струи жидкости. Нужны штатная система и защита от аэрозоля. Не распыляйте масло вручную.</p><p>Подавайте СОЖ по инструкции. Перебои могут вызвать трещины на горячей кромке. Для сухого реза стали нужен отдельный режим.</p><p>При сухом резе обеспечьте выход стружки. Для дерева и волокнистых композитов нужна вытяжка для этой пыли. Для пластиков проверьте совместимость с жидкостью.</p></details>'+
   (comp?warn('Защитите станок и включите вытяжку для этой пыли. Проверьте, разрешён ли сухой рез для вашей фрезы.'):'')+textLink('quality','Что влияет на точность')+'<div id="setupAlert"></div>'
  if(page===2){
   const kinds=Object.fromEntries(toolsFor(s).map(v=>[v,toolTitle(s,v)]))
   const options=presets(s)
   const lookup=options.length?`<details class="seriesPick" ${s.catalog?'open':''}><summary>Выбрать фрезу из каталога</summary><div class="field"><select aria-label="Фреза из каталога" id="chooseSeries"><option value="">По форме фрезы и материалу</option>${options.map((x,i)=>'<option value="'+i+'" '+(s.catalog===x.label?'selected':'')+'>'+readableTitle(x.label)+'</option>').join('')}</select><svg><use href="#down"/></svg></div></details>`:''
   return (special(s)?operationPick:pick('kind','Тип фрезы',kinds))+picture()+lookup+
   (burr?pick('rasp','Тип насечки',{ten:'10 кромок',...(fiber(s)?{core:'Насечка вниз · CFRP-002'}:{}),test:'Прижимная насечка',plain:'Обычная · перекрёстная',other:'Другая насечка'}):'')+
   (burr?input('d','Диаметр D','мм','d'):pair(input('d',s.kind==='v'?'Диаметр конуса':'Диаметр D','мм',s.kind==='v'?'':'d'),input('z',s.kind==='face'?'Работающих пластин':s.kind==='tct'?'Кромок на уровне':'Число зубьев','','z')))+
   (s.kind==='v'?pair(input('included','Полный угол','°'),input('tip','Ширина кончика'))+hint('Для острого кончика введите 0. Для плоского — ширину торца в мм. Формула подходит для прямых кромок.'):'')+
   `<div class="zinline"><p class="subline" id="zNote" aria-live="polite"></p>${burr?'':'<button data-open="flutes" class="textLink" aria-haspopup="dialog">Как выбрать число зубьев ›</button>'}</div>`+
   pick('coat','Покрытие вашей фрезы',coats)+'<p id="coatText" class="subline"></p>'+
   optional('Длина заточки и вылет',pair(input('length','Длина заточки','мм','length'),input('reach','Вылет','мм','reach'))+'<p id="lenText" class="subline"></p>',s.length||s.reach)+
   (['compression','tct'].includes(s.kind)?input('up','Длина нижнего участка')+hint('От кончика фрезы до места, где кромки меняют наклон. Для чистого верха этот участок должен пройти ниже верхнего покрытия уже на первом проходе.'):'')+
   chips('mode',{auto:'Подбор',own:'Свой режим'},'Основа расчёта')+
   (own?(rpmOnly(s)?'':pick('units','Что указано в паспорте',{vc:'Скорость резания и подача на зуб',rpm:'Обороты и минутная подача'}))+
   pair(input('rated',vc?'Скорость резания':'Обороты',vc?'м/мин':'об/мин',vc?'vc':'rpm'),input('charge',vc?'Подача на зуб':'Подача XY',vc?'мм/зуб':'мм/мин',vc?'charge':'vf'))+
   pair(input('ap','Макс. шаг по Z','мм','ap'),s.cut==='side'?input('ae',s.kind==='ball'?'Шаг дорожек':'Ширина реза','мм',s.kind==='ball'?'':'ae'):hint(s.kind==='v'?'Ширина зависит от угла и глубины.':'Паз на всю ширину фрезы.'))+hint('Возьмите данные для вашей фрезы, материала, вылета и вида реза.'):
   `<div id="toolRef"></div>`)
  }
  const entering=s.entry!=='none'&&s.entry!=='open'
  const entryFields=hint('Выберите, как фреза войдёт в заготовку. Если врезание уже настроено в CAM, оставьте «Без расчёта входа».')+
   pick('entry','Как начать рез',entries)+hint(entryHints[s.entry])+
   (!entering?'':(s.entry==='ramp'?input('angle','Угол от поверхности','°'):'')+
    input('ramp',s.entry==='axial'?'Подача вниз':'Подача вдоль спуска','мм/мин','',s.entry==='ramp'&&c?.profile?.ratio?'Авто':'По данным фрезы')+
    '<p class="subline" id="entryRef"></p>')
  const through=s.path==='through',pad=['pad','topPad'].includes(s.zero)
  return input('depth',through?'Толщина листа':'Глубина от поверхности','мм','ap','Для расчёта проходов')+
   (through?pick('zero','Где ноль Z',zeros)+
    (pad?pair(input('through','Выход в подложку','мм','','0'),input('pad','Толщина подложки','мм','','При выходе'))+
    hint('Если лист неровный, укажите, на сколько миллиметров фреза войдёт в сменную подложку. Калькулятор сам прибавит их к толщине листа.'):
    hint(s.zero==='bed'?'Рез закончится на Z0, у поверхности стола. Ниже фреза заденет стол.':'От нуля на верхней стороне фреза опустится на толщину листа.'))+
    '<div id="zPosition" class="zPosition"></div>':hint(s.kind==='v'?'Глубина от верха заготовки до дна V-паза.':'Укажите расстояние от поверхности до дна.'))+
   '<div class="stepPreview" id="stepPreview" aria-live="polite"></div><p id="zExplain" class="subline"></p>'+
   optional('Уменьшить шаг по Z',input('step','Предел за проход','мм','ap','Авто')+hint('Проходы равные. Для глубины 6 мм и шага до 4 мм получится два прохода по 3 мм.'),s.step,'manualStep')+
   optional('Врезание в материал',entryFields,s.entry!=='none','entrySettings')+
   '<div id="preflight"></div>'
 }
 function mountLimit(drilling){
  const dest=drilling?$('drillLimit'):$('millLimit')
  if(dest)dest.append(limit)
  else if(!drilling)$('drillLimit').append(limit)
  $('drillLimit').hidden=!drilling
 }
 function paint(scroll=false){
  const subs=[label(s)+' · '+ops[s.task||s.cut],machines[s.machine]+' · '+coolants[s.cool],toolTitle(s)+' · Ø'+s.d+toolCount(s.kind,s.z),s.depth?(s.depth+' мм · '+(s.step?'свой шаг':'авто')):(s.step?'Свой шаг '+s.step+' мм':'Автоматический шаг')]
  form.innerHTML=topicNames.map((t,i)=>`<section class="stepBox ${i===page?'current':''}"><button class="stepTitle" aria-expanded="${i===page}" data-page="${i}"><span class="number">${i+1}</span><span>${t}${i===page?'':`<small>${esc(subs[i])}</small>`}</span><svg><use href="#down"/></svg></button>${i===page?`<div class="stack">${section()}<div class="nextRow">${i?`<button data-page="${i-1}">Назад</button>`:''}<button class="next" data-page="${i+1}">${i===3?'К расчёту':'Далее · '+topicNames[i+1]} →</button></div></div>`:''}</section>`).join('')
  mountLimit(false)
  if(scroll&&page!==1&&$('maxRpm').getAttribute('aria-invalid')!=='true')limit.open=false
  if(scroll)form.querySelector('.current').scrollIntoView({block:'start'})
 }
 function change(key,value){
  if(s[key]===value)return
  const oldKind=s.kind
  s[key]=value
  if(key==='kind'&&['room','chips'].includes(s.edge)&&toolsFor(s)[0]!==value)s.edge='none'
  if(!['entry','zero'].includes(key))s.catalog=false
  if(key==='zero'){s.through=s.pad='';paint();update();return}
  if(key==='task'){setTask(s,value);s.depth='';s.edge='none';key='cut'}
  if(key==='group'){
   s.mat=Object.keys(materials[value][1])[0]
   s.edge='none'
   s.cool=({nonferrous:'air',wood:'vac',plastic:'air',steel:'wet',carbon:'vac'})[value]
  }
  if(['group','mat'].includes(key)){
   setTask(s,'slot')
   if(s.group==='wood')s.edge=['hpl','ldsp'].includes(s.mat)?'both':'none'
  }
  if(key==='path'){
   if(value==='blind'&&!Object.hasOwn(priorities(s),s.edge))s.edge='none'
   s.depth=''
  }
  if(['group','mat','edge','path','cut'].includes(key))s.kind=toolsFor(s)[0]
  if(['group','mat','edge','path','kind','cut'].includes(key)){
   s.z=autoZ(s);s.rasp=s.mat==='fr4'?'test':s.mat==='phenolic'?'plain':'ten';s.up=s.through=s.pad=''
   if(oldKind!==s.kind||key==='group'||key==='mat'||key==='cut'){
    s.coat='unknown';s.length=s.reach=s.toolMax=''
   }
   if((s.kind==='face')!==(oldKind==='face'))s.d=''
   s.mode='auto'
   if(key==='group'||key==='mat')s.depth=''
  }
  if(key==='rasp'){s.coat='unknown';s.mode='auto'}
  if(['machine','group','mat','edge','path','cut','kind','units','rasp','cool','coat'].includes(key)){
   s.charge=s.rated=s.ap=s.ae=s.step=''
  }
  if(['group','mat','kind','path','cut','edge'].includes(key))s.entry='none'
  if(key==='mode')s.step=s.rated=s.charge=s.ap=s.ae=''
  s.angle=s.ramp=''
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
  if(el.id==='maxRpm'){s.ramp=''}
  if(el.id==='chooseSeries'){
   if(el.value===''){s.catalog=false;s.step='';paint();update();return}
   const {label,...fields}=presets(s)[Number(el.value)]
   Object.assign(s,fields,{mode:'auto',catalog:label,entry:'none',step:'',length:'',reach:'',toolMax:'',rated:'',charge:'',ap:'',ae:'',ramp:'',angle:''})
   paint();update();return
  }
  if(!k)return
  if(el.tagName==='SELECT'){change(k,el.value);return}
  s[k]=el.value
  if(['d','z','reach','length','toolMax','min','feedMax','tip','included'].includes(k)){
   s.ramp=''
  }
  if(['d','z','reach','length','tip','included'].includes(k)){
   if(['d','z','tip','included'].includes(k)){
    s.catalog=false
    if($('chooseSeries'))$('chooseSeries').value=''
   }
   if(k==='d'){s.up='';if($('m-up'))$('m-up').value=''}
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
  return `<div class="calcMode"><b>${readableTitle(p.source)}</b><span>${p.notice}</span></div>`+
   block('Исходные обороты',unit(fmt(target,1),'об/мин'),p.vc?'n = '+fraction('1000 × V<sub>c</sub>','π × D'):c.manual?'Указанные обороты':c.ref?.estimate?'Подбор по материалу и фрезе':'Обороты из таблицы',p.vc?fraction('1000 × '+fmt(p.vc),'π × '+fmt(d)):p.f?'Исходные значения — '+fmt(p.n)+' об/мин и '+fmt(p.f)+' мм/мин':p.speedNote||'Примерные обороты — '+fmt(p.n,0)+' об/мин')+
   (c.groove?block('Ширина V-канавки',unit(fmt(ae,5),'мм'),'b = t + 2 × h × tg(α / 2)',`${fmt(c.groove.tip)} + 2 × ${fmt(depth)} × tg(${fmt(c.groove.a)}° / 2) ≈ ${fmt(ae,5)} мм`):'')+
   block(c.limited?'С учётом ограничений':'Рабочие обороты',unit(fmt(n),'об/мин'),'V<sub>c</sub> = '+fraction(c.groove?'π × b × n':'π × D × n','1000'),`π × ${fmt(c.groove?ae:d)}  × ${fmt(n)} / 1000 ≈ ${fmt(actual,2)} м/мин`)+
   block(fz?'Подача на зуб':'Подача за оборот',unit(fmt(fz||perRev,6),fz?'мм/зуб':'мм/об'),p.f?fraction('Исходная подача',fz?'Исходные обороты × z':'Исходные обороты'):c.manual?'Введённая подача':'Подача для выбранного режима',p.f?fraction(fmt(p.f),fmt(p.n)+(fz?' × '+z:'')):fmt(fz||perRev,6)+(fz?' мм/зуб':' мм/об'))+
   block('Подача по траектории',unit(fmt(vf,2),'мм/мин'),fz?'V<sub>f</sub> = n × z × f<sub>z</sub>':'V<sub>f</sub> = n × f<sub>n</sub>',`${fmt(n)} × ${fz?z+' × ':''}${fmt(fz||perRev,6)} ≈ ${fmt(vf,2)}`)+
   (c.effective?block('Эффективный диаметр сферы',unit(fmt(c.effective,5),'мм'),'Dэфф = 2 × √(h × (D − h))','На плоскости h = min(ap, D/2). При наклоне проверьте контакт в CAM.'):'')+
   block('Шаг по Z',unit(dz?fmt(dz,5):'—','мм'),passes?fraction('Полная глубина','Число проходов'):'Глубина одного прохода',`${passes?fmt(depth)+' / '+passes+' ≈ '+fmt(dz,5)+' мм. ':''}Ширина ${fmt(ae)} мм. ${c.ceiling?'Предел шага '+fmt(c.ceiling)+' мм.':''}`)+
   (c.run?block('Длина спуска по горизонтали',unit(fmt(c.run,2),'мм'),'L = a<sub>p</sub> / tg α',`${fmt(c.dz)} / tg ${fmt(c.angle)}°`):'')+
   hint('Обороты округлены до целого числа. Если оси не успевают, обороты и подача снижаются вместе. Ниже заданного минимума расчёт останавливается.')
 }
 function render(maxRpm){
  c=calc(s,maxRpm)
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
  if(summary)summary.innerHTML=pending?warn(issues[0]):''
  const tool=toolTitle(s)+' · Ø'+fmt(d)+toolCount(s.kind,z)
  set('heading','Подбор режима фрезерования')
  set('rpm',pending?'—':fmt(n,0));set('vf',pending?'—':fmt(vf,2))
  set('limits',invalid?'Нужны параметры':pending?'Не для запуска':c.manual?'Ручной расчёт':p.outside?'Оценка вне таблицы':c.ref?.estimate?'Примерный режим':'По каталогу')
  set('resultMeta',label(s)+' · '+ops[s.task||s.cut]+(invalid?'':' · Ø'+fmt(d)+toolCount(s.kind,z)))
  document.querySelector('.summary').classList.toggle('wide',!invalid&&(vf>9999||n>99999||fmt(vf,2).length>6))
  $('copy').disabled=pending
  set('width',pending?'—':fmt(ae,5));set('depth',pending||!dz?'—':fmt(dz,5))
  set('depthTitle',!pending&&passes?'Шаг Z · '+passes+' прох.':'Шаг по Z')
  set('widthTitle',s.kind==='v'?'Ширина канавки':s.kind==='ball'?'Шаг дорожек':'Ширина реза')
  $('widthMeasure').textContent=s.kind==='v'?'b':s.kind==='ball'?'s':'Ae'
  $('aeHelp').hidden=['v','ball'].includes(s.kind)
  draw(side,s.kind,c.groove)
  const info=issues.map(warn).join('')
  $('compactResults').classList.toggle('blocked',pending)
  const limit=!pending&&c.limited?`Сохранена подача ${fz?'на зуб':'за оборот'}.`:''
  if($('lenText'))set('lenText',c.long?'Заточка или вылет длиннее четырёх диаметров. Проверьте жёсткость.':'Укажите оба размера, чтобы проверить глубину реза.')
  if($('toolRef'))$('toolRef').innerHTML=invalid?info:hint(p.type==='estimate'?p.notice:readableTitle(p.source)+'. '+p.notice)+info
  if($('entryRef'))set('entryRef',entryF&&!pending?`Вход ${fmt(entryF,2)} мм/мин${s.ramp?' по вашим данным':' · по таблице фрезы'}.`:s.ramp?'Проверьте параметры входа и допустимый угол.':'Подачу врезания возьмите из паспорта фрезы.')
  if($('preflight')){
   $('preflight').innerHTML=info
   const plan=c.plan
   if($('zPosition'))set('zPosition',plan?.travel?'Верх листа Z'+signed(plan.start)+'  →  конец реза Z'+signed(plan.end)+' мм':'')
   const cap=s.step?'Вы задали':c.ceiling&&p.machineZ===c.ceiling?'Для такого станка':'Для этой фрезы'
   set('zExplain',c.ceiling?cap+' до '+fmt(c.ceiling,5)+' мм за проход.'+
    (passes>1?' Делим поровну. '+fmt(c.depth,6)+' ÷ '+passes+' ≈ '+fmt(dz,6)+' мм.':passes===1?' Вся глубина укладывается в один проход.':''):'')
   $('manualStep').querySelector('summary').textContent=s.step?'Свой предел по Z · '+s.step+' мм':'Уменьшить шаг по Z'
   const noun=n=>n%10===1&&n%100!==11?'проход':n%10>=2&&n%10<=4&&!(n%100>=12&&n%100<=14)?'прохода':'проходов'
   const msg=pending?(issues[0]?.startsWith('Шаг выше')?'Уменьшите шаг':'Уточните параметры'):!dz?'Нужен шаг для вашей фрезы':(passes?passes+' '+noun(passes)+' по ':'До ')+fmt(dz,6)+' мм'
   $('stepPreview').innerHTML='<span>Шаг по Z · '+(s.step?'свой предел':'авто')+'</span><strong>'+msg+'</strong>'
  }
  const basis=$('rpmReason')
  if(basis){
   const line=c.limited?'Обороты снижены с '+fmt(c.target,0)+' до '+fmt(n,0)+' об/мин. Ограничение — '+c.limiting+'.':''
   const reason=p?.speedNote||(c.manual?'По вашим данным.':p?.series?'По таблице для спиральной фрезы.':'')
   basis.textContent=pending?'':[line,reason].filter(Boolean).join(' ')
  }
  $('steps').innerHTML=formula()
  const lines=[]
  if(c.groove&&!pending)lines.push(['Угол и кончик',fmt(c.groove.a)+'° · '+fmt(c.groove.tip)+' мм'])
  if(!pending){
   if(c.plan?.travel&&s.path==='through')lines.push(['Конечная координата Z',signed(c.plan.end)+' мм'])
   if(c.effective)lines.push(['Рабочий диаметр на плоскости',fmt(c.effective,5)+' мм'],['Скорость в зоне контакта',fmt(c.localSpeed,3)+' м/мин'])
   lines.push([c.groove?'Скорость на краю паза':s.kind==='ball'?'Скорость по Ø фрезы':'Скорость резания',fmt(c.actual,2)+' м/мин'],[fz?'Подача на зуб':'Подача за оборот',fmt(fz||perRev,6)+(fz?' мм/зуб':' мм/об')])
   if(p?.catalogZ)lines.push(['Глубина в каталоге',fmt(p.catalogZ,6)+' мм'])
   if(passes)lines.push(['Глубина',fmt(c.depth)+' мм за '+passes+' прох.'])
   if(s.entry!=='none')lines.push(['Вход',s.entry==='open'?'Сбоку / в отверстие':entries[s.entry]])
   if(entryF)lines.push(['Подача при врезании',fmt(entryF,2)+' мм/мин'])
   if(run)lines.push(['Длина спуска по горизонтали',fmt(run,2)+' мм'])
   if(vertical)lines.push(['Подача по Z',fmt(vertical,2)+' мм/мин'])
  }
  $('millDetails').innerHTML=info+lines.map(([a,b])=>`<div class="resultLine"><span>${a}${a==='Подача на зуб'?help('charge','Подача на зуб'):a==='Скорость резания'?help('vc','Скорость резания'):''}</span><b>${b}</b></div>`).join('')+
   (limit?`<div class="limitLine">${limit}</div>`:'')+
   (!invalid&&!pending&&notes.length?hint(notes[0]):'')+
   (invalid?'':`<details class="sourceNote"><summary>Как выбран режим</summary><p><b>${readableTitle(p.source)}</b></p><p>${p.notice}</p>${notes.slice(pending?0:1).map(v=>`<p>${v}</p>`).join('')}${origin(s,c)}${compare(s,c)}</details>`)
  const report=pending?'':[label(s)+' · '+ops[s.task||s.cut],machines[s.machine]+' · '+coolants[s.cool],tool+' · '+coats[s.coat],`S ${n} об/мин · F ${fmt(vf,3)} мм/мин`,`Шаг Z ${fmt(dz,6)} мм · ${s.kind==='ball'?'шаг дорожек':'ширина'} ${fmt(ae,6)} мм`,...lines.map(l=>l.join(' · ')),c.manual?'Свой режим':p.outside?'Оценка вне таблицы':c.ref?.estimate?'Примерный режим для пробы':'По каталогу фрезы',readableTitle(p.source),...new Set([p.speedNote,p.notice,...notes].filter(Boolean)),'Проверьте на пробной заготовке.'].join('\n')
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
 return {resetEntry(){s.ramp='';if(page===3)paint()},open,mountLimit,render,settings:()=>({...s}),reset(){s=defaults();page=0;paint()}}
}
