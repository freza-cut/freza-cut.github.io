// Only for family estimates in milling. Exact series and user data take priority.
// Units: mm, rpm, mm/min. See tests/sheet-speed.md for scope and conversions.
import {readLength} from './calc.mjs'
import {vSize} from './jobs.mjs'

// OSG AE-TS-N, short Z3 carbide, air. Diameter and paired n/F for
// PP, POM/PVC/MC-PA/ABS, acrylic, in that order. Never infer from colour.
const slot=[
 [1,25500,1910,19100,1150,25500,1150],
 [1.5,17000,1530,12700,950,17000,770],
 [2,12700,1330,9500,860,12700,760],
 [2.5,10200,1220,7600,800,10200,610],
 [3,8500,1150,6400,770,8500,510],
 [4,6400,1090,4800,750,6400,480],
 [5,5100,1070,3800,740,5100,460],
 [6,4200,1010,3200,740,4200,440],
 [8,3200,960,2600,740,3200,390],
 [10,2900,870,2200,630,2900,390],
 [12,2400,790,2000,630,2400,360]
]
const flank=[
 [1,31800,2390,25500,1530,31800,1430],
 [1.5,21200,1910,17000,1280,21200,950],
 [2,15900,1670,12700,1140,15900,950],
 [2.5,12700,1520,10200,1070,12700,760],
 [3,10600,1430,8500,1020,10600,640],
 [4,8000,1370,6400,1000,8000,600],
 [5,6400,1340,5100,990,6400,580],
 [6,5300,1270,4200,950,5300,560],
 [8,4000,1200,3400,870,4000,480],
 [10,3500,1050,2900,830,3500,470],
 [12,2900,960,2500,790,2900,440]
]
const resinCol={pp:1,pom:3,pvc:3,pa:3,abs:3,acrylic:5,extruded:5}

// VHF Active Pro: use the lower ends of the n and XY ranges, XY in mm/s.
const wood1=[[3,25000,25],[4,25000,35],[6,20000,55],[8,18000,60]]
const wood2=[[3,25000,25],[4,25000,30],[6,19000,40],[8,15000,45]]
const poly1=[[3,25000,35],[4,25000,40],[6,20000,55],[8,15000,60]]
const poly2=[[3,20000,30],[4,20000,50],[6,20000,60]]

// Ø6 Z2 partial engagement only. Vc, fz, n and XY lower bounds.
const contour={
 soft:[300,.08,16000,2500],hard:[250,.05,13000,1500],dense:[250,.05,13000,1500],
 ply:[250,.06,13000,2000],mdf:[250,.06,13000,2000],
 acrylic:[200,.03,10500,500],extruded:[200,.03,10500,500],
 pa:[200,.05,10500,1500],pom:[200,.05,10500,1500]
}
const upcut=[
 // D, slot n, F, ap, contour n, F. ESATEC, thermoplastics.
 [1,24000,170,.1,24000,170],[1.5,24000,240,.15,24000,240],
 [2,24000,290,.4,24000,290],[3,22000,330,.6,20000,300],
 [4,18000,430,.8,14000,340],[5,14000,490,1,18000,630],
 [6,12000,660,1.2,14000,770]
]
const oCuts=[.79375,1,1.1,1.2,1.4,1.5,1.6,1.8,1.5875,3.175,4.7625,6.35]
const ipm=x=>x*25.4

export function sheetSpeed(s,d,z,side,p){
 const {kind:k,mat:m,coat,group:g,machine}=s
 const wood=g==='wood',poly=g==='plastic'
 if(!p||p.type!=='estimate'||(!wood&&!poly)||s.mode==='own')return p
 const firm=machine==='heavy'||machine==='rigid'
 const plain=coat==='bare'||coat==='unknown'
 const pmma=m==='acrylic'||m==='extruded'
 const tag=(speedNote,speedRef)=>({...p,speedNote,...(speedRef?{speedRef}:{})})
 function pair(n,f,id,note){
  const q=tag(note,id)
  delete q.vc
  delete q.f
  return {...q,n,fz:f/(n*z)}
 }
 if(k==='v'){
  const a=readLength(s.included),tip=readLength(s.tip)
  const width=vSize(s,d,readLength(s.depth)).width
  const match=a===15&&tip===.127||a===30&&tip>=.127&&tip<=.762||a===45&&tip===1.0668
  if(z===1&&coat==='naco'&&match&&width&&width*Math.PI*18<=(wood?450:550))
   return pair(18000,ipm(50),'guide-v','Однозубый гравёр с nACo. Угол и ширина кончика совпадают с таблицей.')
  return tag('Скорость резания проверена по ширине готовой канавки.')
 }
 if(k==='face')return tag('Чистовое выравнивание. Обороты зависят от диаметра корпуса.')
 if(k==='rough')return tag('Для чернового реза скорость снижена на 25 %.')
 if(k==='ball'){
  if(wood&&m==='soft'&&machine==='light'&&plain&&z===2&&[3.175,6.35].includes(d))
   return pair(d===3.175?14000:13000,ipm(d===3.175?60:70),'sph-light','Двухзубая сферическая фреза по мягкой древесине. Режим для настольного портала.')
  if(z===2&&['zrn','bare'].includes(coat)&&[1,1.5875,6,6.35].includes(d)&&(!wood||m!=='ply')){
   const f=(wood?[30,55,250]:[20,35,140])[d===1?0:d===1.5875?1:2]
   return pair(18000,ipm(f),'sph-zrn','Двухзубая сферическая фреза без покрытия или с ZrN. Для рельефа взята минимальная подача из таблицы.')
  }
  return tag('К центру сферического торца скорость резания снижается. Проверьте диаметр контакта.')
 }
 if(poly&&m==='acp')return tag('Однозубая фреза. Панель из двух слоёв алюминия с полиэтиленом между ними.','vhf-acp')
 if(poly&&k==='plastic'&&z===3&&coat==='dlcsh'&&resinCol[m]){
  const row=(side?flank:slot).find(r=>r[0]===d),i=resinCol[m]
  if(row&&machine==='rigid'&&s.cool==='air')
   return pair(row[i],row[i+1],'osg-t3','Короткая трёхзубая фреза с DLC SH и обдувом. '+(side?'Боковой рез.':'Паз на всю ширину фрезы.')+' Проверьте минимальные обороты шпинделя.')
  return tag('Режим оценён по типу пластика. Для таблицы DLC SH нужны жёсткий центр, обдув и указанный в ней диаметр.')
 }
 if(poly&&k==='o'&&z===1){
  if(coat==='naco'&&!side&&oCuts.includes(d)){
   const f=d<3?35:d===3.175?70:d===4.7625?110:145
   return pair(18000,ipm(f),'o-resin','Спиральная O-фреза с nACo. Для паза взята минимальная подача из таблицы.')
  }
  if((pmma||m==='pvc')&&(plain||coat==='dlc'&&d<=3)&&['air','wet'].includes(s.cool)){
   const row=upcut.find(r=>r[0]===d)
   if(row){
    const q=pair(row[side?4:1],row[side?5:2],'esa-o',(side?'Боковой рез. ':'Паз на всю ширину фрезы. ')+'Однозубая фреза с отводом стружки вверх по акрилу или ПВХ.')
    if(side)q.ae=Math.min(q.ae,.2*d)
    else q.ap=Math.min(q.ap,row[3])
    q.oil=['air','wet']
    return q
   }
  }
  if(p.basis==='pe')return tag(side?'Контур однозубой фрезой по полиэтилену или полиамиду.':'Для паза взяты данные контурного реза однозубой фрезой по полиэтилену или полиамиду.','esa-o')
  if(m==='pc')return tag('O-фреза по поликарбонату. Проверьте, свободно ли стружка выходит вверх.')
 }
 if(side&&z===2&&contour[m]&&d>=3&&d<=8&&['up','straight','plastic'].includes(k)){
  const [vc,fz,minN,minF]=contour[m]
  const ref=Math.max(minN,vc*1000/(Math.PI*6))
  const n=ref*Math.min(1,6/d),chip=Math.max(fz,minF/(2*ref))*Math.min(1,d/6)
  const q=pair(n,n*z*chip,'bzt-sheet','Боковой рез двухзубой фрезой. За основу взят начальный режим портала для Ø6 мм.')
  if(pmma)q.ap=Math.min(q.ap,4*d/6)
  return q
 }
 if(!side&&firm&&plain){
  const table=wood&&k==='up'?(z===1?wood1:z===2?wood2:null):
   poly&&k==='plastic'&&z===2?poly2:poly&&k==='o'&&z===1?poly1:null
  const row=table?.find(r=>r[0]===d)
  if(row)return pair(row[1],row[2]*60,wood?'vhf-wood':'vhf-poly',wood?
   'Паз на всю ширину фрезы по дереву. Нужна жёсткая установка.':
   'Паз на всю ширину фрезы с полированной канавкой. Нужна жёсткая установка.')
 }
 return tag(wood?'Режим для дерева и плит. Проверьте кромку на обрезке.':
  'Режим для термопластов. Проверьте нагрев и форму стружки.')
}
