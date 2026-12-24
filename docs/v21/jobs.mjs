import {readLength} from './calc.mjs'
import {seriesFor} from './composites.mjs'
export const names={
 slot:'Паз / раскрой',side:'Боковой рез',groove:'Неглубокий прямой паз',
 trim:'Подрезка кромки листа',engrave:'Гравировка · V-канавка',relief:'Рельеф · 3D',
 plane:'Выравнивание плоскости',corner:'Радиус между дном и стенкой',bulk:'Черновая выборка',laminate:'Раскрой · прямые ножи 1+1'
}
const taskKind={groove:'straight',trim:'straight',engrave:'v',relief:'ball',plane:'face',corner:'radius',bulk:'rough',laminate:'tct'}
export function jobList({group:g,mat:m}){
 const keys=['slot','side']
 if(g==='wood'){
  keys.push('groove')
  if(!['ldsp','hpl','osb'].includes(m))keys.push('engrave','relief','plane')
  if(!['hpl','osb'].includes(m))keys.push('bulk')
  if(!['soft','hard','dense','osb'].includes(m))keys.push('laminate')
 }
 if(g==='plastic'&&m!=='acp'){
  if(['pc','acrylic','extruded'].includes(m))keys.push('trim','groove')
  if(['acrylic','extruded','pc'].includes(m))keys.push('engrave')
  keys.push('relief')
 }
 if(g==='steel'||g==='nonferrous')keys.push('engrave')
 if(g==='steel'||['d16','alu','wrought','cast'].includes(m))keys.push('relief','plane','corner','bulk')
 return Object.fromEntries(keys.map(k=>[k,names[k]]))
}
export const special=s=>taskKind[s.task]||''
export function setTask(s,key){
 s.task=key
 s.cut=['side','trim','relief','plane','corner'].includes(key)?'side':'slot'
 s.path=['slot','side','laminate','trim'].includes(key)?'through':'blind'
 s.edge=key==='laminate'?'both':'none'
 s.depth='';s.included='90';s.tip='0'
}
// ShopBot 13642 is a straight, carbide-tipped cutter. Its V is the chip
// flute, not a conical engraving tip. The chart gives no radial engagement.
const shopbotMaterials={mdf:'МДФ',hard:'твёрдая древесина',dense:'твёрдая древесина',ldsp:'ЛДСП'}
const shopbotSlot=s=>s.group==='wood'&&s.task==='slot'&&s.cut==='slot'&&Object.hasOwn(shopbotMaterials,s.mat)
export function directOnly(s){
 if(s.kind==='u')return true
 if(s.kind==='vf')return !shopbotSlot(s)||!['unknown','bare'].includes(s.coat)
 return ['face','radius','tct','rough'].includes(s.kind)||['fr4','phenolic','osb','acp'].includes(s.mat)||s.group==='carbon'&&['compression','straight'].includes(s.kind)||s.kind==='straight'&&(s.cut==='side'||['ldsp','hpl'].includes(s.mat))||s.kind==='straight'&&s.group!=='wood'||
  s.kind==='v'&&s.group!=='wood'||s.kind==='ball'&&(s.mat!=='soft'||s.machine!=='light')
}
const straight=[
 [1.3,2,'45260',60],[3.175,1,'45100',30],[4.7625,1,'45102',30],[6.35,1,'45104',30],
 [3.175,2,'45199',110],[4.7625,2,'45239',60],[6.35,2,'45204',60]
]
// Published feeds belong to the tool row. No conversion by flute count.
export function woodRow(s){
 if(s.group!=='wood'||s.mode==='own'||!['unknown','bare'].includes(s.coat))return null
 const d=readLength(s.d||''),z=readLength(s.z||''),a=readLength(s.included||''), t=readLength(s.tip||'')
 const m=s.mat,panel=m==='mdf',soft=m==='soft',slot=s.cut==='slot'
 if(s.kind==='vf'){
  if(!shopbotSlot(s)||d!==6.35||z!==1||s.coat!=='bare')return null
  const ldsp=m==='ldsp'
  // Lower limit of .005–.007 or .006–.008 inches per tooth, Z1.
  const n=18000,fz=(ldsp?.006:.005)*25.4
  return {
   label:'Onsrud 48-005 · прямая с напайкой, Ø6,35 мм, Z1, без покрытия. Материал — '+shopbotMaterials[m]+'. Проверил допустимость паза на всю ширину 6,35 мм для этой установки.',
   source:'ShopBot 13642 · Onsrud 48-005',oil:['vac'],n,f:n*fz,ae:d,
   ap:null,verifiedStep:true,catalogZ:d,
   notice:'ShopBot, стр. '+(ldsp?'11':'10')+'. Стартовые 18 000 об/мин и нижняя граница '+(ldsp?'0,1524–0,2032':'0,127–0,1778')+' мм/зуб. Таблица дана для глубины 1D, ширина реза и вход не указаны. Задайте проверенный шаг по Z.'
  }
 }
 if(!['soft','hard','dense','mdf','ply'].includes(m))return null
 const base={oil:['vac']}
 if(s.kind==='straight'&&slot){
  const row=straight.find(([size,teeth])=>d===size&&z===teeth)
  if(!row||panel&&z===1)return null
  return {...base,label:row[2]+' · прямая с напайками',source:'Прямая TCT · '+row[2],n:18000,f:row[3]*(panel?2:1)*25.4,ae:d,ap:null,verifiedStep:true,catalogZ:d,notice:'Паз на ширину фрезы. В таблице этой серии глубина равна диаметру. Укажите рабочий шаг для своей установки.'}
 }
 if(s.kind==='v'&&slot&&t===0){
  if(soft&&s.machine==='light'&&z===2&&d===6.35&&[60,90].includes(a)){
   const acute=a===60
   return {...base,label:'острая V-фреза '+a+'° · Z2, Ø6,35 мм, хвостовик 6,35 мм',source:'V-паз · массив мягких пород',n:acute?22000:17000,f:acute?1524:1143,ap:acute?1.27:2.5,height:acute?5.486:3.175,notice:'Ориентир для настольного портала. Ширина зависит от полной глубины. Подача указана вдоль канавки.'}
  }
  if(z===1&&(d===27&&a===60||d===25.4&&a===90)){
   const label=a===60?'RC-1148-M':'RC-1141'
   return {...base,label:label+' · сменная пластина',source:'V-паз · '+label,n:18000,f:panel?2286:1016,ratio:.5,height:a===60?23:12.7,ap:null,verifiedStep:true,notice:'В таблице есть подача вдоль канавки и по наклонной. Глубину прохода подтвердите отдельно.'}
  }
 }
 if(s.kind==='ball'&&!slot&&soft&&s.machine==='light'&&z===2&&[3.175,6.35].includes(d)){
  const small=d===3.175
  return {...base,label:'сферическая Z2, хвостовик '+(small?'3,175':'6,35')+' мм',source:'Рельеф · мягкая древесина',n:small?14000:13000,f:small?1524:1778,ap:small?1.27:3,ae:d*(small?.05:.20),notice:'Настольный портал. Поперечный шаг между строками '+(small?'5 %':'20 %')+' диаметра. Для чистовой поверхности шаг зависит от допустимой высоты гребешка.'}
 }
 return null
}
export const confirmation=s=>seriesFor(s)||woodRow(s)
export function taskProfile(s){
 const row=woodRow(s)
 if(row){
  if(!s.seriesOK)return {error:'На шаге 3 сверьте фрезу с описанием или выберите «Свой режим».'}
  if(s.kind==='vf'&&readLength(s.depth||'')>22.225)return {error:'Глубина превышает рабочую длину Onsrud 48-005 (22,225 мм). Уменьшите глубину или выберите другую фрезу.'}
  return row
 }
 if(s.kind==='vf'&&shopbotSlot(s))return {error:'Подбор только для Onsrud 48-005, Ø6,35 мм, Z1 без покрытия. На шаге 3 выберите её из справочника или введите свой режим.'}
 if(s.kind==='straight'&&s.mat==='mdf'&&readLength(s.z)===1)return {error:'В таблице Amana для прямых Z1 по МДФ данные расходятся. На шаге 3 выберите «Свой режим» и укажите проверенные значения.'}
 const explain={u:'Для U-канавки нужны данные конкретной серии.',vf:'Для этой V-канавки и материала нет проверенной строки.',straight:'У прямых ножей другой отвод стружки.',v:'Нужны данные именно для этого угла, диаметра и материала.',ball:'Для сферы важны глубина и шаг между дорожками.',face:'Уточните предел оборотов корпуса и пластин.',radius:'Нужны данные фрезы с этим радиусом.'}
 return {error:(explain[s.kind]||'Нет подходящей строки.')+' Выберите «Свой режим» на шаге 3.'}
}
export function vSize(s,d,h){
 const a=readLength(s.included||''),tip=readLength(s.tip||'')
 if(!(a>0&&a<180&&tip!==null&&tip>=0&&tip<d))return {error:'На шаге 3 задайте полный угол от 0 до 180° без крайних значений и ширину кончика от 0 до диаметра фрезы.'}
 if(!h)return {error:'Для ширины V-канавки укажите её полную глубину на шаге 4.'}
 const width=tip+2*h*Math.tan(a*Math.PI/360)
 if(width>d+1e-9)return {error:'Ширина канавки превышает диаметр конуса. Уменьшите глубину или выберите более крупную фрезу.'}
 return {width:Math.min(d,width),a,tip}
}
// Fixed rows are opt-in. Changing the selected row clears the prior setup.
export function presets(s){
 const list=[]
 const add=(d,z,label,extra={})=>list.push({d:String(d).replace('.',','),z:String(z),label,coat:'unknown',...extra})
 if(directOnly(s))return []
 if(s.kind==='vf')add(6.35,1,'Onsrud 48-005 · Ø6,35 · Z1 · V-канавка',{coat:'bare'})
 if(s.kind==='burr'&&['cfrp','gfrp'].includes(s.mat))for(const d of [3.175,6.35,9.525,12.7,19.05])add(d,1,'CoreHog CFRP-002 · Ø'+String(d).replace('.',','),{rasp:'core'})
 if(s.kind==='v'&&s.group==='wood'){
  if(s.mat==='soft'&&s.machine==='light'){
   for(const a of [60,90])add(6.35,2,a+'° · Ø6,35 · Z2 · острый',{included:String(a),tip:'0'})
  }
  add(25.4,1,'RC-1141 · 90° · Ø25,4 · Z1',{included:'90',tip:'0'})
  add(27,1,'RC-1148-M · 60° · Ø27 · Z1',{included:'60',tip:'0'})
 }
 if(s.kind==='ball'&&s.mat==='soft'&&s.machine==='light')for(const d of [3.175,6.35])add(d,2,'Ø'+String(d).replace('.',',')+' · Z2')
 if(s.kind==='straight'&&s.group==='wood'&&s.cut==='slot'){
  for(const [d,z,id] of straight)if(woodRow({...s,d:String(d),z:String(z),coat:'unknown',mode:'auto'}))add(d,z,id+' · Ø'+String(d).replace('.',',')+' · Z'+z)
 }
 if(s.kind==='burr'&&s.cut==='slot'&&['cfrp','gfrp'].includes(s.mat)){
  for(const coat of ['bare','naco'])for(const d of [3,3.175,4.7625,6,6.35,9.525,12.7]){
   const row=seriesFor({...s,mode:'auto',d:String(d),rasp:'ten',coat})
   if(row)add(d,1,row.label+' · Ø'+String(d).replace('.',','),{coat,rasp:'ten'})
  }
 }
 if(s.kind==='down'&&['cfrp','gfrp'].includes(s.mat))for(const d of [4,5,6,8,10,12])add(d,2,'CCR2000 · Ø'+d+' · Z2 · CVD',{coat:'cvd'})
 return list
}
