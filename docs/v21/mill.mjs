import {validateChoice,review} from './audit.mjs'
import {special,jobList,taskProfile,vSize} from './jobs.mjs'
import {fiber,fiberProfile} from './composites.mjs'
import {rigid} from './rigid.mjs'
import {spiralRow} from './spirals.mjs'
import {readLength} from './calc.mjs'
const materials={
 nonferrous:['Цветные металлы',{d16:'Алюминий Д16 / 2024',alu:'Алюминий 2017, 5052, 7075',wrought:'Деформируемый алюминий · 6061 и др.',cast:'Литой алюминий · Si > 6 %',brass:'Латунь',copper:'Медь',bronze:'Бронза'}],
 wood:['Дерево и плиты',{ply:'Фанера',soft:'Сосна, ель, липа',hard:'Дуб, бук, берёза',dense:'Ясень, клён, граб',mdf:'МДФ',ldsp:'ЛДСП',hpl:'ДСП с HPL',osb:'OSB'}],
 plastic:['Пластики',{pc:'Поликарбонат · PC',acrylic:'Акрил литой · ПММА',extruded:'Акрил экструзионный',pvc:'Винипласт · жёсткий ПВХ',pom:'Полиацеталь · POM',pa:'Полиамид · капролон',pe:'Полиэтилен · ПНД',pp:'Полипропилен · PP',abs:'АБС-пластик',acp:'Алюминиевый композит с ПЭ'}],
 carbon:['Композиты',{cfrp:'Карбон · углепластик CFRP',gfrp:'Стеклопластик · GFRP',fr4:'Стеклотекстолит · FR4 / G10',phenolic:'Текстолит на тканевой основе'}],
 steel:['Стали',{steel:'Углеродистая · S50C',alloy:'Легированная · SCM / SKD',inox:'Нержавеющая · SUS'}]
}
const machines={light:'Лёгкий портал',medium:'Усиленный портал',heavy:'Промышленный портал',rigid:'Жёсткий обрабатывающий центр'}
const edges={none:'Вывести стружку',thin:'Меньше поднимать лист',top:'Чистый верх',bottom:'Чистый низ',both:'Обе кромки',room:'Вместительная канавка · U',chips:'Короткая стружка · V'}
const coolants={air:'Обдув воздухом',mql:'Масляный туман · MQL',wet:'Жидкая СОЖ',dry:'Всухую · без обдува',vac:'Сухой рез с вытяжкой'}
const entries={none:'Без расчёта входа',open:'С края или из отверстия',ramp:'Вниз по наклонной прямой',helix:'По кругу с углублением',axial:'Вертикально вниз'}
const defaults=()=>({task:'slot',group:'nonferrous',mat:'d16',machine:'light',path:'through',edge:'none',kind:'alu',d:'3',z:'2',cut:'slot',cool:'air',entry:'none',mode:'auto',units:'vc',depth:'',length:'',reach:'',min:'',feedMax:'',toolMax:'',up:'',angle:'',ramp:'',step:'',rated:'',charge:'',ap:'',ae:'',through:'',allowed:false,extraction:false,coat:'unknown',rasp:'ten',seriesOK:false,tip:'0',included:'90'})
const label=s=>materials[s.group][1][s.mat]
const fmt=(x,p=4)=>Number(x).toLocaleString('ru-RU',{maximumFractionDigits:x>0&&x<10**(-p)?10:p}).replace(/\u00a0/g,'\u202f')
// The selector, atlas, priorities and validation share one eligibility list.
function compatible(s){
 const {group:g,mat:m}=s
 if(!Object.hasOwn(materials[g]?.[1]||{},m)||!Object.hasOwn(jobList(s),s.task||'slot'))return []
 if(special(s))return [special(s)]
 if(g==='steel')return ['steel','rough','radius']
 if(g==='carbon'){
  if(m==='phenolic')return ['burr','straight']
  if(m==='fr4')return ['burr','down','straight']
  const rasp=s.cut==='slot'&&[3,3.175,4.7625,6,6.35,9.525,12.7].includes(readLength(s.d||''))
  return rasp?['burr','down','compression','straight']:['down','burr','compression','straight']
 }
 if(g==='wood'){
  const list=['up','down','compression','straight']
  if(['ply','mdf','ldsp','hpl'].includes(m))list.push('tct')
  if(!['osb','hpl'].includes(m))list.push('rough')
  if(['hard','dense','mdf','ldsp','ply'].includes(m))list.push('vf')
  return list
 }
 if(g==='plastic'){
  if(m==='acp')return ['o']
  const list=['o','plastic','down','straight']
  if(['acrylic','extruded','pvc'].includes(m))list.push('vf')
  return list
 }
 if(m==='copper')return ['nonferrous','u']
 if(['brass','bronze'].includes(m))return ['nonferrous','straight']
 if(m==='cast')return ['alu','rough']
 return ['alu','o','u','down','rough']
}
export function priorities(s){
 const list=compatible(s),options={none:edges.none}
 if(list.includes('down')&&s.group!=='carbon'&&(s.path!=='blind'||s.group==='wood'||['pc','acrylic','extruded'].includes(s.mat)))options.thin=edges.thin
 if(s.group==='wood'&&!special(s)){
  options.top=edges.top
  if(s.path!=='blind')Object.assign(options,{bottom:edges.bottom,both:edges.both})
 }
 if(list.includes('u'))options.room=edges.room
 if(list.includes('vf'))options.chips=edges.chips
 return options
}
function toolsFor(s){
 const list=compatible(s)
 const first=({room:'u',chips:'vf',both:s.path!=='blind'?'compression':'',thin:s.path==='blind'&&s.group!=='wood'?'straight':'down',top:'down'})[s.edge]
 return list.includes(first)?[first,...list.filter(k=>k!==first)]:list
}
function autoZ(s){
 if(s.kind==='face')return '4'
 return (s.kind==='down'&&['plastic','nonferrous'].includes(s.group)||['o','u','vf','burr','tct'].includes(s.kind))?'1':s.kind==='rough'&&s.group==='wood'?'4':s.kind==='straight'&&['hpl','ldsp','osb'].includes(s.mat)?'3':s.kind==='steel'&&s.cut==='side'?'4':'2'
}
const diam=[1,2,3,4,5,6,8,10,12]
const portal={
 soft:[500,25,30,35,60,70,90,100,110,160],
 hard:[450,20,25,30,55,65,85,95,95,155],
 mdf:[450,50,70,100,150,200,300,400,500,600],
 pliable:[600,25,30,35,45,65,90,100,200,300],
 solid:[550,15,20,25,50,60,80,89,100,150],
 wrought:[500,10,20,25,50,50,50,64,80,100],
 cast:[200,10,10,10,15,15,25,30,38,50],
 other:[365,15,20,25,25,30,50,56,65,80]
}
function between(xs,ys,d){
 const i=xs.indexOf(d)
 if(i>=0)return {value:ys[i],approx:false}
 const j=xs.findIndex(x=>x>d)
 if(j<1)return null
 return {value:ys[j-1]+(ys[j]-ys[j-1])*(d-xs[j-1])/(xs[j]-xs[j-1]),approx:true}
}
function auto(s,d,z,side){
 const {group:g,mat:m,machine}=s
 const k=g==='nonferrous'&&s.kind==='o'?'alu':s.kind
 const pc=g==='plastic',metal=g==='nonferrous',wood=g==='wood'
 const pos=['light','medium','heavy'].indexOf(machine)
 const cnc=pos<0
 if(k==='u'||metal&&k==='straight')return {error:'Для этой геометрии нужны данные изготовителя. Выберите «Свой режим».'}
 if(['vf','v','ball','face','radius'].includes(k))return taskProfile(s)
 if(g==='steel'||(cnc&&m==='alu'&&k==='alu'&&z===2)){
  if(!cnc)return {error:'Для стали нужен станок с допуском к такой обработке. Справочные режимы есть для жёсткого центра с СОЖ.'}
  const ref=(k==='steel'||k==='alu')&&rigid(m,d,z,side)
  if(!ref)return {error:g==='steel'?'Нет режима для этого сочетания. В справочнике для паза есть Z2, для бокового реза Z2 и Z4. Если фреза другая, выберите «Свой режим».':'Для этого диаметра нет режима данной серии. Выберите «Свой режим» и внесите данные вашей фрезы.'}
  return {...ref,oil:['wet'],type:'rigid'}
 }
 if(g==='carbon'){
  if(fiber(s))return fiberProfile(s)
  return {error:'Для FR4, G10 и тканевого текстолита используйте собственный режим по паспорту.'}
 }
 if(wood&&k==='tct')return {error:'Для прямой компрессионной выберите «Свой режим». Глубину прохода обычной прямой фрезы сюда переносить нельзя.'}
 if(pc&&m==='acp')return {error:'Для композитной панели нужен свой режим.'}
 if(pc&&k==='straight')return {error:'Для прямой фрезы по пластику нужны её паспортные параметры. Спираль выводит стружку иначе.'}
 if(k==='burr'||k==='rough'||(metal&&k==='alu'&&['brass','copper','bronze'].includes(m)))return {error:'Для этой геометрии и заготовки введите режим изготовителя. Нельзя считать мелкие насечки как отдельные зубья.'}
 const machineZ=(metal?[.05,.2,.3]:[.5,.75,1])[cnc?0:pos]*d
 const base={ae:side?.25*d:d,ap:side?d:machineZ,machineZ:side?null:machineZ,oil:metal?['air','mql','wet']:wood?['vac']:['air','vac'],type:'portal'}
 const forSlot=(ref)=>{
  const ap=side?ref.ap:Math.min(ref.ap,machineZ)
  return {...base,...ref,ap,source:ref.source+(ap<ref.ap?' + предел портала':'')}
 }
 const aluminum=metal&&['d16','alu','wrought'].includes(m)
 const zrn=aluminum&&s.coat==='zrn'&&[3.175,4.7625,6.35].includes(d)
 const naco=pc&&m!=='acp'&&s.coat==='naco'&&[3.175,6.35].includes(d)
 const down=k==='down'
 if((metal||pc)&&(down||s.kind==='o'&&z===1&&!side&&(zrn||naco))){
  if(!side&&(!down||s.path!=='blind')&&z===1&&(zrn||naco)){
   const ipm=metal?(d===3.175?35:55):(d===3.175?70:145)
   return forSlot({n:18000,f:ipm*25.4,ap:d,oil:metal?['mql','wet']:['air','vac'],source:'O-фреза '+(down?'вниз':'вверх')+' · Z1',notice:'Нижняя граница подачи для спиральной O-фрезы указанной серии. Проверьте допуск к заготовке.'+(down?' Нужен выход стружки снизу.':'')})
  }
  if(side)return {error:'Для бокового прохода спиралью вниз укажите режим своей фрезы. Данные для полного паза сюда не переносятся.'}
  if(s.path==='blind')return {error:'В глухом пазу нет выхода стружки снизу. Выберите отвод вверх или укажите режим своей фрезы.'}
  return {error:'Для спирали вниз нужен отдельный режим. '+(aluminum?'Есть данные для O-фрез Z1 с ZrN в пазу Ø3,175, 4,7625 и 6,35 мм.':pc&&m!=='acp'?'Есть данные по пазу для O-фрез Z1 с nACo Ø3,175 и 6,35 мм.':'')+' Введите параметры вашей фрезы на шаге 3.'}
 }
 if(pc&&k==='o'&&side&&z===1&&['pe','pa'].includes(m)){
  return {error:'Для этой серии по ПЭ и полиамиду нет ширины и глубины прохода. '+(d===3?'Ориентир для Ø3 без покрытия с хвостовиком 3,175 мм — 10 600 об/мин и 480 мм/мин. ':'')+'Задайте полный режим для бокового реза.'}
 }
 if(metal&&['copper','brass','d16','alu','wrought'].includes(m)&&['alu','nonferrous'].includes(k)){
  if(side&&z===1&&s.coat==='dlc'&&s.kind!=='o'){
   const i=[1,1.5,2,3.175,4,6,8,10].indexOf(d)
   if(i>=0)return {n:[24000,24000,24000,24000,19900,13300,9900,8000][i],f:[240,360,480,760,800,800,790,800][i],ap:1.2*d,ae:.2*d,vcMin:150,upperOnly:true,oil:['air','mql'],source:'Один зуб · DLC',notice:'Боковой проход, однозубая серия ET-ES004 с DLC. Глубина и ширина даны как верхние границы. На слабой установке уменьшите шаг.'}
  }
  // Uncoated Z3, contour only. Keep each catalog rpm/feed pair together.
  if(side&&z===3&&s.coat==='bare'){
   const i=[1,2,3,4,5,6,8,10,12].indexOf(d)
   if(i>=0)return {n:[24000,23900,15900,11900,9500,8000,6000,4800,4000][i],f:[470,930,930,930,930,940,940,940,940][i],ap:1.5*d,ae:.2*d,vcMin:60,upperOnly:true,oil:['air','mql'],source:'Три зуба · без покрытия',notice:'Боковой проход по алюминию, латуни или меди. Шаг и ширина — верхние границы для жёсткой установки.'}
  }
  if(side&&z===2&&s.coat==='bare'){
   const i=[1,1.5,2,3,4,5,6,8,10,12].indexOf(d)
   if(i>=0)return {n:[24000,24000,23900,15900,11900,9500,8000,6000,4800,4000][i],f:i===0?430:i===1?650:860,ap:1.5*d,ae:.2*d,vcMin:60,upperOnly:true,oil:['air','mql'],source:'Два зуба · без покрытия',notice:'Восходящая спираль, профиль по алюминию и сплавам меди. Ширина и шаг указаны как верхние границы. Сверьте мощность и вылет.'}
  }
  if(['brass','copper'].includes(m)&&z===1&&['bare','unknown'].includes(s.coat)){
   const i=[1,1.5,2,3,4,5,6].indexOf(d)
   if(i>=0)return forSlot({n:1000*(side?[24,24,24,23,20,16,13]:[24,24,23,20,16,13,11])[i],f:(side?[120,170,240,280,400,480,650]:[120,170,230,240,320,390,550])[i],ap:side?d:[.1,.15,.4,.6,.8,1,1.2][i],ae:side?.2*d:d,source:'Один зуб · медь и латунь',notice:'Фреза без покрытия с отводом вверх. Использована нижняя пара из диапазона, шаг в пазу ограничен по порталу.',oil:['air','mql']})
  }
 }
 if((metal&&['alu','d16','wrought'].includes(m)&&k==='alu'||pc&&k==='o'&&['pvc','acrylic','extruded'].includes(m))&&z===1){
  const i=[1,1.5,2,3,4,5,6].indexOf(d)
  if(i>=0&&(['unknown','bare'].includes(s.coat)||s.coat==='dlc'&&d<=3)){
   const n=(side?[24,24,24,20,14,18,14]:[24,24,24,22,18,14,12])[i]*1000
   const f=(pc?(side?[170,240,290,300,340,630,770]:[170,240,290,330,430,490,660]):(side?[120,170,240,240,280,540,700]:[120,170,240,260,360,420,600]))[i]
   return forSlot({n,f,ap:side?d:[.1,.15,.4,.6,.8,1,1.2][i],ae:side?.2*d:d,source:'Один зуб · нижняя пара',notice:(s.coat==='dlc'&&d<=3?'Спираль вверх DLC, хвостовик 3,175 мм. ':'Спираль вверх без покрытия. ')+(pc?'Термопласт.':'Сплав с Si < 8 %.')+' Проверьте размер хвостовика и отвод стружки.',oil:pc?['air','wet']:['air','mql']})
  }
 }
 if(wood&&!side){
  const series=spiralRow(s,d,z)
  if(series)return forSlot({...series,series:true})
 }
 if(wood&&k==='straight')return taskProfile(s)
 if(wood&&k==='down'&&s.path==='blind'&&!side)return {error:'Для спирали вниз в глухом пазу нужен свой режим с проверенным отводом стружки.'}
 if(wood&&k==='compression')return {error:'Для этой компрессионной фрезы нет подходящей строки. Уточните покрытие и диаметр или задайте свой режим.'}
 if(wood&&m==='osb')return {error:'Для OSB введите свой режим.'}
 if(['ldsp','hpl','osb','acp'].includes(m))return {error:'У выбранного сочетания нет общего режима. Укажите данные именно этой фрезы на шаге 3.'}
 if(z>(metal?3:2))return {error:'В справочнике нет режима для Z'+z+' при этих условиях. Если фреза подходит, введите её данные в «Свой режим».'}
 const row=portal[metal?(['wrought','alu','d16'].includes(m)?'wrought':m==='cast'?'cast':'other'):pc?(['pp','pe'].includes(m)?'pliable':'solid'):m==='soft'||m==='mdf'?m:'hard']
 const data=between(diam,row.slice(1),d)
 if(!data)return {error:'Диаметр вне профиля Ø1–12 мм. Нужна строка из паспорта.'}
 const groupName=metal?(m==='cast'?'литьё с Si > 6 %':row===portal.other?'латунь, медь и бронза':'деформируемый алюминий'):pc?(row===portal.pliable?'мягкий пластик':'жёсткий пластик'):m==='mdf'?'МДФ':m==='soft'?'мягкая древесина':'твёрдая древесина'
 return {...base,vc:row[0],fz:data.value/1000,approx:data.approx,source:'Группа · '+groupName,notice:'Средние данные для группы. Сверьте геометрию и марку материала с паспортом.'+(m==='ply'?' Для фанеры это аналогия с твёрдой древесиной.':'')}
}

const caution='Перепроверьте минимальные обороты, предел подачи и допуск инструмента.'
const dust='Пыль углепластика проводит ток. Нужны защищённая электрика, местный отсос для этой пыли и средства защиты по инструкции. Не сдувайте пыль и не подметайте её насухо.'
function calc(s,maxRpm){
 const reason=validateChoice(s,{materials,machine:machines,edge:edges,cool:coolants,entry:entries},toolsFor)
 if(reason)return {invalid:true,issues:[reason],notes:[]}
 return review(s,candidate(s,maxRpm))
}
function candidate(s,maxRpm){
 const issues=[],notes=[],side=s.cut==='side',manual=s.mode==='own',isBurr=s.kind==='burr',board=s.group==='wood',comp=s.group==='carbon'
 const parsed=Object.fromEntries('d z min feedMax toolMax length reach up depth rated charge ap ae step angle ramp through'.split(' ').map(k=>[k,readLength(s[k]||'')]))
 const {d,min,feedMax,toolMax,length,reach,up,depth,rated,charge,ae,ap,step,angle,ramp,through}=parsed
 const z=isBurr?1:parsed.z
 const error=(message,profile)=>({invalid:true,issues:[message],notes,d,z,side,profile})
 if(!(d>=.001&&d<=1000)||(!isBurr&&!(Number.isInteger(z)&&z>=1&&z<=100)))return error('Диаметр должен быть от 0,001 до 1000 мм. Укажите целое число рабочих зубьев от 1 до 100.')
 if(s.kind==='vf'&&z!==1)return error('У выбранной прямой фрезы с V-канавкой один зуб.')
 if(s.kind==='u'&&z>3)return error('Для U-канавки здесь предусмотрено от 1 до 3 зубьев. Проверьте маркировку.')
 if(s.kind==='straight'&&s.group==='nonferrous'&&z!==2)return error('Для латуни и бронзы здесь предусмотрена прямая двухзубая фреза.')
 if(s.kind==='o'&&z!==1)return error('У выбранной O-фрезы один зуб. Если зубьев больше, выберите соответствующую геометрию.')
 if(!Number.isSafeInteger(maxRpm)||maxRpm<=0)return error('Укажите максимальные обороты шпинделя.')
 for(const key of ['min','feedMax','toolMax','length','reach','depth','step',...(['compression','tct'].includes(s.kind)?['up','through']:[])]){
  const x=parsed[key]
  if(x!==null&&!(x>0&&x<=1e7))return error('Проверьте формат. Введите положительное число или очистите необязательное поле.')
 }
 if([min,toolMax].some(v=>v!==null&&!Number.isSafeInteger(v))||manual&&(s.units==='rpm'||['burr','v','ball'].includes(s.kind))&&!Number.isSafeInteger(rated))return error('Обороты задаются целым числом.')
 if([length,reach,step,depth,up,through,...(manual?[ap,charge,...(side?[ae]:[])]:[])].some(x=>x!==null&&x<.000001))return error('Проверьте единицы. Минимальное значение для расчёта 0,000001.')
 if(min>maxRpm||toolMax&&toolMax<min)return error('Минимальные обороты станка выше заданного предела.')
 if(length&&reach&&length>reach)return error('Заточка длиннее вылета. Проверьте размеры и зажим хвостовика.')
 if(depth&&(length&&depth>length||reach&&depth>=reach))return error('Глубина превышает рабочую длину или патрон коснётся детали. Проверьте вылет и заточку.')
 const v=s.kind==='v',ball=s.kind==='ball'
 if(special(s)&&special(s)!==s.kind)return error('Выбранная фреза не соответствует операции на шаге 1.')
 if(v&&side||['face','ball'].includes(s.kind)&&!side)return error('Уточните задачу и форму фрезы.')
 if(s.kind==='face'&&!toolMax)return error('На шаге 3 укажите допустимые обороты торцевой фрезы со сменными пластинами.')
 const long=length>4*d||reach>4*d
 let profile
 if(manual){
  if(!(rated>0&&charge>0&&ap>0&&(!side||ae>0&&ae<d))||Math.max(rated,charge,ap,side?ae:0)>1e7)
   return error('Внесите данные одной строки паспорта на шаге 3. Для бокового реза ширина должна быть меньше диаметра.')
  profile={...(s.units==='vc'&&!isBurr&&!v&&!ball?{vc:rated,fz:charge}:{n:rated,f:charge}),ap,ae:side?ae:d,source:'Данные пользователя',notice:'Сверьте материал, вылет, глубину, охлаждение и подачу врезания с указанными изготовителем.'}
 }else profile=auto(s,d,z,side)
 if(profile.error)return error(profile.error,profile)
 const groove=v?vSize(s,d,depth):null
 if(groove?.error)return error(groove.error,profile)
 if(v&&!(groove.width>=.000001))return error('Проверьте ширину V-канавки.')
 if(v){
  if(profile.height&&depth>profile.height+1e-9)return error('Глубина больше высоты режущего конуса '+fmt(profile.height)+' мм.',profile)
  profile={...profile,ae:groove.width}
 }
 if(profile.catalogZ&&step&&step>profile.catalogZ)return error('Шаг выше глубины в этой строке каталога ('+fmt(profile.catalogZ,6)+' мм). Для другой глубины нужен отдельный режим.',profile)
 if(profile.verifiedStep&&s.coat==='naco'&&!feedMax)issues.push('На шаге 2 укажите предел подачи осей. Для этой серии подача заметно выше.')
 if(profile.ap&&step&&step>profile.ap)return error(`Указанный шаг больше ${fmt(profile.ap)} мм для этого профиля. Уменьшите его на шаге 4.`,profile)
 const target=profile.n||profile.vc*1000/Math.PI/d
 const perRev=profile.f?profile.f/target:profile.fz*z
 const limit=Math.min(maxRpm,toolMax||Infinity,feedMax?feedMax/perRev:Infinity)
 const n=Math.min(Math.round(target),Math.floor(limit+Number.EPSILON*limit*2)),limited=n<Math.round(target)
 if(n<1||n<min||!Number.isSafeInteger(n)||!Number.isSafeInteger(Math.round(target))||!Number.isFinite(perRev)||perRev<1e-9||!(perRev>0&&perRev<1e5))return error('Обороты недостижимы с указанными пределами. Проверьте минимум шпинделя и допустимую подачу. Увеличивать обороты автоматически нельзя.',profile)
 const actual=n*Math.PI*(v?groove.width:d)/1000,vf=perRev*n
 const limiting=limited?[
  maxRpm===n?'шпиндель':null,toolMax&&Math.floor(toolMax)===n?'фреза или патрон':null,
  feedMax&&Math.floor(feedMax/perRev+1e-9)===n?'подача осей':null
 ].filter(Boolean).join(', '):''
 if(vf<.01||vf>1e7||!Number.isFinite(vf))return error('Проверьте подачу и единицы измерения.')
 if(profile.vcMin&&actual<profile.vcMin)issues.push('Скорость ниже диапазона каталога. Нужен другой инструмент или паспортный режим.')
 if(profile.approx)notes.push('Промежуточный диаметр. Подача оценена по соседним значениям.')
 if(long){
  notes.push('Заточка или вылет больше 4D. Риск прогиба выше. Единого процента коррекции нет.')
  if(!manual)issues.push('Для длинного инструмента укажите паспортные данные с учётом вылета.')
 }
 if(!manual&&s.group==='nonferrous'&&s.cool==='air')notes.push('Обдув убирает стружку. Для вязкого металла проверьте, разрешён ли рез без смазки.')
 if((!length||!reach)&&depth)notes.push('Перед запуском убедитесь, что заточки хватит на всю глубину и патрон пройдёт над заготовкой.')
 if(profile.oil&&!profile.oil.includes(s.cool))issues.push('Профиль рассчитан на другой отвод стружки. Выберите «'+profile.oil.map(x=>coolants[x]).join('» или «')+'» либо используйте паспорт для ваших условий.')
 if(ball)notes.unshift('У сферы скорость по наружному диаметру номинальная. К центру торца она падает до нуля.')
 if(board&&s.cool!=='vac')issues.push('При обработке древесины нужна местная вытяжка для древесной пыли.')
 if(comp&&(!s.extraction||s.cool!=='vac'))issues.push('Подтвердите на шаге 2 защиту станка и отвод пыли. Обдув не подходит.')
 if(s.group==='steel'&&s.machine!=='rigid')issues.push('Не подтверждена пригодность портала для стали.')
 if(s.group==='plastic'&&['mql','wet'].includes(s.cool))notes.push('Жидкость должна быть совместима с полимером. Иначе возможны трещины.')
 if(!manual&&!comp&&s.machine==='rigid'&&profile.type!=='rigid')notes.push('Нет отдельной строки для центра. Указан ориентир для портала без повышения нагрузки.')
 if(!manual&&['alu','o','down'].includes(s.kind)&&profile.source.startsWith('O-фреза')&&limited)notes.unshift('Исходные значения даны при 18 000 об/мин. Снижение оборотов с сохранением подачи на зуб требует сверки с допуском по скорости резания.')
 if(s.kind==='down'&&board)notes.unshift(s.path==='blind'?'В глухом пазу возможны уплотнение стружки и нагрев.':'Прижим спиралью не заменяет крепление. Стружке нужен выход снизу.')
 if(board&&s.edge!=='none'&&s.kind!==toolsFor(s)[0])notes.push('Для выбранной стороны есть другая предпочтительная геометрия. Проверьте кромку на обрезке.')
 let ceiling=step||profile.ap
 if(!manual&&!side&&board&&ceiling&&!v&&!profile.verifiedStep){
  const cap=depth>d?depth/(Math.floor(2*depth/d+1e-9)+1):.5*d
  if(ceiling>cap+1e-9){
   notes.push('Для пробы в дереве выбран шаг до 0,5D, в глубоком пазу ещё меньше. Это осторожный ориентир.')
   ceiling=cap
  }
 }
 if(profile.verifiedStep&&ceiling)notes.unshift('Проходы рассчитаны по вашему пределу Z для этой фрезы и установки.')
 if(!ceiling)issues.push(profile.verifiedStep?'На шаге 4 укажите проверенный шаг Z для вашей фрезы и станка.':'На шаге 4 укажите допустимый шаг Z по данным для вашей фрезы.')
 if(!manual&&fiber(s)&&limited)issues.push('Ограничение станка изменило режим фрезы. Для этих оборотов укажите подтверждённые данные в «Свой режим».')
 const passes=depth&&ceiling?Math.max(1,Math.ceil((depth/ceiling)*(1-Number.EPSILON))):null
 if(passes!==null&&!(passes>=1&&passes<=100000))return error('Проверьте общую глубину и шаг по Z.')
 const dz=passes?depth/passes:ceiling
 if(profile.upperOnly&&s.machine==='light'&&dz>=profile.ap-1e-9)issues.push('Известна только предельная глубина для жёсткой установки. На шаге 4 задайте меньший шаг для своего портала.')
 if(dz&&length&&dz>length||reach&&dz>=reach)return error('Шаг больше рабочей длины или вылета. Уменьшите шаг по Z.')
 if(['compression','tct'].includes(s.kind)){
  const cross=s.path!=='blind'
  if(!up||!depth)issues.push('Укажите длину нижнего участка на шаге 3 и полную глубину на шаге 4.')
  else if(length&&up>=length)issues.push('Стык должен быть внутри режущей части. Проверьте длину нижнего участка.')
  else if((!cross||s.edge!=='bottom')&&dz&&dz<=up+1e-9)issues.push(`Первый проход ${fmt(dz,5)} мм, нижний участок ${fmt(up,5)} мм. Стык не опустится ниже поверхности. Возможны сколы сверху. Выберите фрезу с более коротким нижним участком.`)
  else if(cross&&through===null)issues.push('На шаге 4 укажите, насколько кончик выйдет ниже листа.')
  else if(cross&&(through>=up-1e-9||through>=depth))issues.push(`Кончик выходит на ${fmt(through)} мм. Стык окажется на уровне низа или ниже. Для чистого низа стык должен остаться выше нижнего покрытия.`)
  else if(dz&&dz>up)notes.unshift(`На первом проходе стык на ${fmt(dz-up,5)} мм ниже верха.`+(cross?` В конце он на ${fmt(up-through,5)} мм выше низа. Сравните с толщиной покрытий. Стык должен быть между ними.`:' Это расстояние должно быть больше толщины верхнего покрытия.'))
  else if(cross)notes.unshift('При таком первом проходе кончик тянет верхний слой вверх. Сверху возможны сколы.')
 }
 let entryF=null,run=null,vertical=null

 if(s.entry!=='none'&&s.entry!=='open'){
  if(s.entry==='axial'&&(comp||board||s.mat==='pc'||isBurr))issues.push('Для этого материала или насечки выберите другой вход.')
  if(!s.allowed)issues.push('Подтвердите, что изготовитель разрешает выбранный способ входа.')
  if(ramp!==null&&!(ramp>0&&ramp<=1e6))issues.push('Проверьте подачу входа.')
  else if(ramp)entryF=ramp
  else if(s.entry==='ramp'&&profile.ratio)entryF=vf*profile.ratio
  else issues.push('Для этого входа нужна отдельная подача по данным фрезы. Если нужна только подача реза, выберите «Без расчёта входа».')
  if(s.entry==='helix')notes.push('Шаг за виток и диаметр окружности задайте в CAM по данным фрезы. Шаг реза по Z к витку не относится.')
  if(s.entry==='ramp'){
   if(!(angle>0&&angle<90))issues.push('Укажите разрешённый для этой фрезы угол спуска от поверхности заготовки.')
   else{
    if(dz)run=dz/Math.tan(angle*Math.PI/180)
    if(entryF)vertical=entryF*Math.sin(angle*Math.PI/180)
   }
  }
  if(feedMax&&entryF>feedMax)issues.push('Подача входа превышает предел подачи станка.')
 }
 return {d,z,side,groove,profile,issues,notes,actual,target,n,vf,fz:isBurr?null:perRev/z,limited,dz,ae:profile.ae,passes,depth,entryF,run,vertical,perRev,angle,manual,ceiling,long,limiting}
}
export {calc,defaults,toolsFor,materials,machines,autoZ,edges,entries,coolants,fmt,dust,label,caution}
