// Only for family estimates in milling. Exact series and user data take priority.
// Units: mm, rpm, mm/min. See tests/sheet-speed.md for scope and conversions.
import {readLength} from './calc.mjs'
import {vSize} from './jobs.mjs'
import {plasticSpeed} from './plastic-speed.mjs'

// VHF Active Pro: use the lower ends of the n and XY ranges, XY in mm/s.
const wood1=[[3,25000,25],[4,25000,35],[6,20000,55],[8,18000,60]]
const wood2=[[3,25000,25],[4,25000,30],[6,19000,40],[8,15000,45]]

// Ø6 Z2 partial engagement only. Vc, fz, n and XY lower bounds.
const contour={
 soft:[300,.08,16000,2500],hard:[250,.05,13000,1500],dense:[250,.05,13000,1500],
 ply:[250,.06,13000,2000],mdf:[250,.06,13000,2000],
}
const ipm=x=>x*25.4

export function sheetSpeed(s,d,z,side,p){
 const {kind:k,mat:m,coat,group:g,machine}=s
 const wood=g==='wood',poly=g==='plastic'
 if(!p||p.type!=='estimate'||(!wood&&!poly)||s.mode==='own')return p
 const firm=machine==='heavy'||machine==='rigid'
 const plain=coat==='bare'||coat==='unknown'
 if(poly)return plasticSpeed(s,d,z,side,p)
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
  if(z===1&&coat==='naco'&&match&&width&&width*Math.PI*18<=450)
   return pair(18000,ipm(50),'guide-v','Однозубый гравёр с nACo. Угол и ширина кончика совпадают с таблицей.')
  return tag('Скорость резания проверена по ширине готовой канавки.')
 }
 if(k==='face')return tag('Чистовое выравнивание. Обороты зависят от диаметра корпуса.')
 if(k==='rough')return tag('Для чернового реза скорость снижена на 25 %.')
 if(k==='ball'){
  if(m==='soft'&&machine==='light'&&plain&&z===2&&[3.175,6.35].includes(d))
   return pair(d===3.175?14000:13000,ipm(d===3.175?60:70),'sph-light','Двухзубая сферическая фреза по мягкой древесине. Режим для настольного портала.')
  if(z===2&&['zrn','bare'].includes(coat)&&[1,1.5875,6,6.35].includes(d)&&m!=='ply'){
   const f=[30,55,250][d===1?0:d===1.5875?1:2]
   return pair(18000,ipm(f),'sph-zrn','Двухзубая сферическая фреза без покрытия или с ZrN. Для рельефа взята минимальная подача из таблицы.')
  }
  return tag('К центру сферического торца скорость резания снижается. Проверьте диаметр контакта.')
 }
 if(side&&z===2&&contour[m]&&d>=3&&d<=8&&['up','straight','plastic'].includes(k)){
  const [vc,fz,minN,minF]=contour[m]
  const ref=Math.max(minN,vc*1000/(Math.PI*6))
  const n=ref*Math.min(1,6/d),chip=Math.max(fz,minF/(2*ref))*Math.min(1,d/6)
  return pair(n,n*z*chip,'bzt-sheet','Боковой рез двухзубой фрезой. За основу взят начальный режим портала для Ø6 мм.')
 }
 if(!side&&firm&&plain){
  const table=k==='up'?(z===1?wood1:z===2?wood2:null):null
  const row=table?.find(r=>r[0]===d)
  if(row)return pair(row[1],row[2]*60,'vhf-wood','Паз на всю ширину фрезы по дереву. Нужна жёсткая установка.')
 }
 return tag('Режим для дерева и плит. Проверьте кромку на обрезке.')
}
