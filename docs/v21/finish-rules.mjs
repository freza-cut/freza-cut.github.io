// Candidate coatings, not interchangeable tool data. A finish never scales Vc or fz.
// Applicability sources and exceptions are listed in tests/finishes.md and coat-data.mjs.
// Inputs are the active tool and operation from toolsFor(s) and jobList(s).
const num=v=>Number(String(v??'').replace(',','.'))
const steelEnd=['steel','radius','ball','rough']
const microNote='Проверьте, разрешает ли производитель эту микрофрезу для вашей марки материала.'
const familyNote='Проверьте, подходит ли заточка вашей фрезы.'
const hardNote='Для закалённой стали подбирайте режим по фактической твёрдости.'
const laminateNote='Проверьте, подходит ли фреза для облицовки и клея плиты.'
const polymerNote='Нужна острая кромка. Проверьте, подходит ли фреза для этого пластика.'
const wxlSize=[.1,.2,.3,.4,.5,.6,.8,1,1.2,1.4,1.5,1.6,1.8,2,2.5,3,3.5,4,5,6,7,8,9,10,12,14,16,18,20]
const wxsSize=[3.175,4.7625,6.35,7.9375,9.525,12.7]
const xceedSize=[1,1.3,1.5,1.6,1.8,3]

function select(s){
 const {group:g,mat:m,kind:k,cut,rasp,task}=s
 const d=num(s.d), z=num(s.z), angle=num(s.included),side=cut==='side'
 const slot=cut==='slot',ball=k==='ball',radius=k==='radius',insert=k==='face'
 const micro=d>0&&d<=1, stainless=m==='inox', alloy=m==='alloy'
 const profile=side||task==='relief'||task==='corner'
 const picks=new Map()
 function add(level,names,note){
  for(const code of names.split(' '))if(!picks.has(code))picks.set(code,Object.freeze({key:code,level,note}))
 }
 const first=(names,note='')=>add('preferred',names,note)
 const option=(names,note=familyNote)=>add('candidate',names,note)
 const check=(names,note)=>add('conditional',names,note)
 if(g==='steel'){
  const solid=steelEnd.includes(k)
  if(k==='steel'&&s.machine==='rigid'&&(z===2||z===4&&side))first('mg','Сверьте число зубьев и вылет с каталогом.')
  if(insert){
   first('alcrn durana','Для сменных пластин по стали.')
   option('latuma','Пластины для стали, особенно для чистовой обработки нержавейки.')
   if(!stainless)check('tisinos','Для закалённых сталей 56–72 HRC.')
  }else{
   first('altin tialn')
   option('alcrn tin')
   if(s.cool==='wet')check('ticn','Для умеренной скорости с охлаждающей жидкостью.')
   if(solid){
    if(!stainless||s.cool==='wet')option('naco','Для углеродистой стали. Для нержавейки нужна подходящая твердосплавная фреза.')
    option('firex nanofirex')
    if(alloy||stainless)option('tialsin signum nanoa')
    if(stainless)option('sirius')
    else if(alloy)check('raptor','Для низколегированной стали. Сверьте марку.')
    else option('raptor')
    if(alloy||stainless)option('latuma','Для легированной и инструментальной стали. Для нержавейки сверьте серию.')
    if(stainless)option('durana tisinos','Проверьте, подходит ли фреза для вашей марки нержавейки.')
    else{
     check('durana','Для цельных фрез по закалённой стали или стали прочностью свыше 1000 Н/мм².')
     check('tisinos',micro?microNote:'Подходит для закалённой стали 56–72 HRC.')
    }
    if(micro){
     check('alcronos',microNote)
     if(stainless)check('altinos',microNote)
    }
    if(k==='steel'&&z===4)option('tisin duarise','У фрезы с четырьмя зубьями для паза и бокового реза разные режимы.')
    if(k==='steel'&&side&&z===2&&xceedSize.includes(d)&&!stainless)check('xceed','Двухзубая фреза с короткой заточкой для обработки профиля.')
    if(k!=='rough'){
     option('mg','Сверьте твёрдость стали и рабочую длину фрезы.')
     check('mgpremium','Для закалённых сталей, обычно 45–65 HRC.')
     check('mgplus','Только для закалённых сталей 45–70 HRC.')
     check('altisin','Для термообработанной стали 45–70 HRC.')
     check('tinano','Нужна жёсткая установка без вибраций.')
     check('tihard',stainless?'Проверьте марку и состояние нержавейки.':hardNote)
     check('altinnano',alloy?'Для инструментальной стали. Биение фрезы должно быть минимальным.':hardNote)
     if(ball&&[2,4].includes(z)||radius&&profile||k==='steel'&&side)check('durorey',hardNote)
     if(ball&&z===2&&wxlSize.includes(d))option('wxl','Двухзубая сферическая фреза. Сверьте радиус и длину заточки.')
     if(radius&&side&&z===5&&wxsSize.includes(d))check('wxs','Для фрезы с пятью зубьями и скруглённым углом. Нужна траектория для высокой подачи.')
     if(stainless&&ball&&z===2)check('mpx','Только для закалённой нержавеющей стали SUS420J2.')
     if(d>0&&d<=.1&&!radius)check('mgmicro','Только для микрофрез Ø до 0,1 мм включительно.')
    }
   }
  }
  check('bare','Проверьте заточку по стали и режим для фрезы без покрытия.')
 }else if(g==='nonferrous'){
  const wrought=['d16','alu','wrought'].includes(m),cast=m==='cast',al=wrought||cast
  const end=['alu','nonferrous','radius','u','ball'].includes(k)
  if(k==='down')first('zrn','Однозубая фреза со спиралью вниз. Проверьте выход стружки.')
  else if(k==='o'&&slot&&[3.175,4.7625,6.35].includes(d))first('zrn')
  else if(k==='straight')first('bare','Для латуни и бронзы выбрана прямая двухзубая фреза.')
  else if(cast)first('zrn','Для абразивного алюминиевого литья.')
  else if(m==='copper')first('bare dlc crn','Для меди нужна острая кромка с гладкой канавкой.')
  else first('bare dlc','Проверьте заточку по сплаву и свободный выход стружки.')
  if(!insert){
   option('bare dlc zrn')
   if(wrought)option('tib2 zenit','Для вязкого алюминиевого сплава и твердосплавной кромки.')
   option('amorphous','Тонкое углеродное покрытие для цветных металлов.')
   if(cast){
    check('cvd','Уточните, подходит ли фреза для абразивных сплавов с кремнием.')
    check('nacro','Для алюминиевого литья с долей кремния свыше 12 %.')
   }
   if(end){
    if(m==='copper'){
     option('crn','Для медной заготовки, в том числе электродов.')
     check('mg','Только для специальной серии по меди.')
     if(k==='nonferrous'&&side&&z===2&&xceedSize.includes(d))option('xceed','Двухзубая фреза для обработки профиля по меди.')
    }
    if(z===3&&al&&['alu','radius'].includes(k))check('dlcsh','Для трёхзубой фрезы по алюминию. Для литья уточните допустимую долю кремния.')
    if(['alu','radius','nonferrous'].includes(k)&&z===3&&d>=(radius?3:1)&&d<=12)
     check('dlciguss','Для трёхзубой фрезы по алюминию и медным сплавам.')
    if(m==='copper'&&radius&&side&&d>=.2&&d<=6&&z===(d<1?2:3))
     option('dlciguss','Для чистовой обработки медных электродов.')
    if(ball&&z===2&&wxlSize.includes(d)&&['alu','wrought','cast'].includes(m))
     check('wxl','Для двухзубой сферической фрезы. Сверьте сплав с каталогом (6061, 7075 или литьё).')
    if(['alu','nonferrous'].includes(k)&&z===4)check('duarise','Только для универсальной фрезы, рассчитанной на ваш сплав.')
   }
  }else option('bare','Для пластин с заточкой под алюминиевый сплав.')
  option('tac','Покрытие на основе углерода для цветных сплавов.')
  if(cast)check('baldcomp','Только при содержании кремния свыше 12 %.')
 }else if(g==='wood'){
  const panel=['ply','mdf','ldsp','hpl','osb'].includes(m)
  const angled=k==='v'&&[15,30,45].includes(angle)
  if(k==='straight'&&['hpl','ldsp'].includes(m))first('tac','Проверьте, подходят ли покрытие и заточка для ламината.')
  if(['up','down','compression'].includes(k)&&[2,3].includes(z)&&m!=='osb')first('naco','Серия по дереву и плитам. Учитывайте направление спирали.')
  if(angled&&!panel)first('naco','Для гравёров 15°, 30° и 45°.')
  first('bare','Следите за чистотой и остротой кромки.')
  if(ball&&z===2&&!['ply','osb','hpl','ldsp'].includes(m))option('zrn','Двухзубая сферическая фреза по дереву и МДФ.')
  if(k==='rough'&&m!=='osb')check('naco','Для черновой фрезы с насечками по дереву и плитам.')
  if(k==='straight'&&!panel)option('tac')
  if(panel){
   check('tac',laminateNote)
   if(!insert)check('nacro',laminateNote)
  }else{
   option('tac')
   if(!insert)option('nacro','Для острой режущей кромки по древесине.')
  }
 }else if(g==='plastic'){
  const pmma=['acrylic','extruded'].includes(m)
  if(m==='acp'){
   first('bare','Фреза должна резать и алюминий, и полиэтилен.')
   check('dlc zrn','Проверьте в каталоге, подходит ли фреза для панелей из алюминия и полиэтилена.')
  }else{
   if(k==='o'&&z===1&&slot&&[6.35,3.175].includes(d)||k==='down'&&z===1)first('naco','Однозубая фреза для пластика.')
   first('bare','Острая полированная кромка помогает избежать оплавления.')
   if(k==='o'&&z===1){
    if(pmma||m==='pvc')option('dlc','Фрезы по термопластам с гладкой канавкой.')
    else check('dlc',polymerNote)
    check('naco',polymerNote)
   }
   if(k==='v'&&z===1&&[15,30,45,120].includes(angle))check('naco','Для гравёра по пластику с выбранным углом.')
   if(ball&&[2,3,4].includes(z))check('zrn',polymerNote)
   if(k==='plastic'&&[2,3].includes(z))check('naco','Только для фрезы с полированными O-канавками по пластику.')
   if(k==='plastic'&&z===3){
    if(pmma||['pp','pom','pa','pvc','abs'].includes(m))option('dlcsh','Для трёхзубой фрезы. При резке капролона сверьте его марку.')
    if(d>=1&&d<=12)check('dlciguss',polymerNote)
   }
  }
 }else if(g==='carbon'){
  const burr=k==='burr',fiber=['cfrp','gfrp'].includes(m)
  if(m==='phenolic'){
   first('bare','Тканевая основа требует острой кромки.')
   if(burr)check('dlc','Проверьте, рассчитана ли насечка на тканевый текстолит.')
  }else{
   if(burr&&m==='fr4')first('bare')
   first('cvd','Кристаллический алмаз против абразивного износа.')
   if(burr){
    option('dlc','Сверьте насечку с типом волокон и связующего.')
    if(fiber&&rasp==='ten')option('naco','Специальная десятикромочная насечка для волокнистых композитов.')
    if(['fr4','gfrp'].includes(m)&&[4,6].includes(d)&&!['core','ten'].includes(rasp))option('xceed','Мелкозубая фреза Ø4 или 6 мм для стекловолокна.')
   }
   option('bare','Нужна фреза для композитов. Чаще проверяйте износ.')
   option('amorphous','Проверьте, подходит ли форма фрезы для абразивного композита.')
   option('cvd4 cvd9','Толщину слоя выбирайте по остроте и стойкости к абразивному износу.')
   option('baldvar','Цельная фреза для угле- или стеклопластика.')
   if(micro)check('baldcomp',microNote)
  }
 }
 return picks
}

// Cache one material/tool setup while the calculator iterates over finishes.
let previous,choices
function fitMap(s){
 const key=[s.group,s.mat,s.kind,s.cut,s.task,s.rasp,s.d,s.z,s.cool,s.machine,s.included].join('|')
 if(key!==previous){choices=select(s);previous=key}
 return choices
}
export function finishKeysFor(s){
 const choices=fitMap(s),result=[]
 for(const level of ['preferred','candidate','conditional']){
  for(const [key,fit] of choices)if(fit.level===level)result.push(key)
 }
 return result
}
export function finishFit(s,key=s.coat){
 if(!key||key==='unknown')return {key,level:'unknown',note:'Выберите покрытие по обозначению на фрезе или упаковке.'}
 const fit=fitMap(s).get(key)
 if(fit)return fit
 const note=({
  optura:'Для сверления и развёртывания. Для фрезерования стали выберите другое покрытие.',
  baldct:'Для графита, керамики и спечённого твёрдого сплава. Для угле- и стеклопластика нужна другая серия.',
  tib2:s.mat==='cast'?'Для абразивного литья проверьте долю кремния. Покрытие рассчитано на сплавы с меньшей абразивностью.':'',
  ticn:s.cool!=='wet'?'Для этой серии по стали нужна СОЖ при умеренной скорости.':'',
  mgmicro:'Только для микрофрез диаметром до 0,1 мм.',
  mpx:'Только для сферической фрезы по закалённой SUS420J2.'
 })[key]
 return {key,level:'unsupported',note:note||(key==='other'?'Сверьте маркировку с каталогом производителя.':'Для этой фрезы и материала покрытие не рекомендовано. Сверьте серию с каталогом.')}
}
