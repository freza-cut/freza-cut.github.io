// Non-ferrous AUTO estimates. Catalogue cards and personal settings stay paired
// in mill.mjs. Each branch selects ONE speed basis. See tests/speeds.md.
import {readLength} from './calc.mjs'
import {rigid} from './rigid.mjs'

const inch=25.4
const sfm=.3048
export const shortAlTool=(s,d)=>Math.max(readLength(s.length),readLength(s.reach))<=3*d
function linear(d,x,y){
 const i=x.findIndex(v=>d<=v)
 if(i<0)return y.at(-1)
 if(!i)return y[0]*d/x[0]
 return y[i-1]+(y[i]-y[i-1])*(d-x[i-1])/(x[i]-x[i-1])
}
// RedLine p.184. Minimum IPT values expressed in thousandths of an inch.
// In-catalogue slots use 80% of the starting surface speed, not 80% of fz.
const diam=[.125,.25,.375,.5,.625,.75,1].map(v=>v*inch)
const al=[1,1.2,1.5,2,5,9,11],si=[1,1,1.5,2,5,9,11],cu=[.7,1,1.5,2,2.5,4,7]
const columns={
 alloy:[500,650,al],cast:[500,600,si],copper:[400,520,cu],brass:[300,390,cu],bronze:[300,390,cu]
}
// NS TOOL AL3D-2 / AL3D-2DLC, Vol.2 p.9, AC8C: n/F side and n/F slot.
const casting=[
 [1,20000,400,20000,300],[1.5,20000,500,20000,400],[2,20000,600,20000,400],
 [2.5,20000,700,20000,500],[3,20000,900,17000,500],[4,20000,1000,13000,500],
 [5,16000,1000,10000,500],[6,13500,1000,8500,500],[7,11500,1100,7300,500],
 [8,9900,1200,6400,500],[9,8800,1200,5700,500],[10,8000,1300,5100,550],
 [11,7200,1300,4600,550],[12,6600,1300,4200,600]
]
// OSG HYP-ALM-2F C1100, HYP-ALM-RF Z3 A7075. Wet conditions.
const copper=[
 [1,23500,220],[1.2,21000,220],[1.5,15500,215],[2,11500,215],[2.5,9500,230],
 [3,7950,250],[4,5950,280],[5,4750,295],[6,3950,310],[7,3450,330],[8,2950,350],
 [10,2350,365],[12,1950,390]
]
const rough=[
 [6,14800,1100,8000,600],[8,10700,830,7700,650],[10,8900,930,6600,700],[12,6800,1020,5000,750]
]
function fromPair(p,z,n,f,speedRef,speedNote,extra={}){
 const {vc,...rest}=p
 return {...rest,n,fz:f/(n*z),speedRef,speedNote,...extra}
}
function positioned(s,d,z,side,p){
 if(s.machine!=='rigid'||s.cool!=='wet'||!shortAlTool(s,d))return
 const {kind:k,mat:m,coat}=s
 const make=(n,f,ref,note,ae)=>fromPair(p,z,n,f,ref,note,{ae:side?ae*d:d,outside:false})
 if(z===2&&k==='alu'&&['bare','unknown','dlc'].includes(coat)){
  const x=casting.find(r=>r[0]===d)
  if(!x)return
  const i=side?1:3
  const r=m==='cast'?{n:x[i],f:x[i+1]}:rigid('alu',d,2,side)
  if(r)return make(r.n,r.f,'ns-al', (m==='cast'?'Оценка по литейному сплаву AC8C.':m==='alu'?'Режим для сплавов 2017, 5052 и 7075.':'Оценка по сплавам 2017, 5052 и 7075.')+' Центр с СОЖ. Два зуба, длина заточки и вылет до трёх диаметров. С DLC и без него обороты одинаковы.',.2)
 }
 if(!['bare','unknown'].includes(coat))return
 if(k==='nonferrous'&&m==='copper'&&z===2){
  const x=copper.find(r=>r[0]===d)
  if(x)return make(x[1],x[2],'osg-cu','Для меди C1100. Два зуба, заточка и вылет до трёх диаметров. Нужны жёсткая установка и водосмешиваемая СОЖ.',.1)
 }
 if(k==='rough'&&m!=='cast'&&z===3){
  const x=rough.find(r=>r[0]===d),i=side?1:3
  if(x)return make(x[i],x[i+1],'osg-rf','Черновой рез по данным для сплава 7075. Три зуба, заточка и вылет до трёх диаметров. Нужны жёсткая установка и водосмешиваемая СОЖ.',.2)
 }
}
function single(s,d,side,p,family){
 const {kind:k,coat}=s
 if(!['alu','o','down','nonferrous','u'].includes(k))return
 const slot=!side
 if(family==='alloy'&&['down','o'].includes(k)&&slot&&coat==='zrn'&&['wet','mql'].includes(s.cool)){
  // Interpolate only between sizes that exist for the same flute direction.
  const up=k==='o',ds=up?[.79375,1.5875,2.38125,3.175,4.7625,6.35,7.9375,8,9.525]:[1.5,1.5875,3.175,4.7625,6.35]
  const feeds=up?[35,35,35,35,55,55,55,70,70]:[35,35,35,55,55]
  if(d>=ds[0]&&d<=ds.at(-1))return fromPair(p,1,18000,inch*linear(d,ds,feeds),'o-zrn',
   'Паз O-фрезой с ZrN. Нужна смазка.'+(ds.includes(d)?'':' Подача рассчитана по двум соседним диаметрам.'))
 }
 if(!['air','mql'].includes(s.cool)||k==='down'||family==='bronze'||d<1||d>6)return
 const xs=[1,1.5,2,3,4,5,6]
 const [speeds,feeds]=family==='cast'?(side?
  [[24,24,20,14,18,14,12],[120,170,200,170,360,420,600]]:
  [[24,24,22,18,14,12,10],[120,170,220,220,280,360,500]]):family==='alloy'?(side?
  [[24,24,24,20,14,18,14],[120,170,240,240,280,540,700]]:
  [[24,24,24,22,18,14,12],[120,170,240,260,360,420,600]]):(side?
  [[24,24,24,23,20,16,13],[120,170,240,280,400,480,650]]:
  [[24,24,23,20,16,13,11],[120,170,230,240,320,390,550]])
 const step=[.1,.15,.4,.6,.8,1,1.2]
 return fromPair(p,1,linear(d,xs,speeds)*1000,linear(d,xs,feeds),'esa-metal',
  'Однозубая фреза. Выбран начальный режим из таблицы производителя.'+(family==='cast'?' Для литья с содержанием кремния выше 8 %.':'')+
  (xs.includes(d)?'':' Обороты и подача рассчитаны по двум соседним диаметрам.'),{ap:side?p.ap:Math.min(p.ap,linear(d,xs,step))})
}
export function metalSpeed(s,d,z,side,p){
 const {kind:k,mat:m,coat}=s
 if(k==='v'||k==='face'&&d>=12)return {...p,speedRef:k==='v'?'engrave-metal':'face-metal',speedNote:p.notice}
 const family=['alu','d16','wrought'].includes(m)?'alloy':m
 const machine=positioned(s,d,z,side,p)
 if(machine)return machine
 if(k==='ball'&&family==='alloy'&&z===2&&['bare','zrn'].includes(coat)&&[1,1.5875,6,6.35].includes(d))
  return fromPair(p,z,18000,(d===1?20:d===1.5875?35:140)*inch,'sph-zrn','Двухзубая сферическая фреза по алюминию. К центру торца скорость резания снижается.')
 const one=z===1&&single(s,d,side,p,family)
 if(one)return one
 // No automatic increases for unspecified coatings or for unrelated geometries.
 const standard=['alu','nonferrous','radius'].includes(k)&&[2,3].includes(z)
 const zrn=standard&&coat==='zrn'
 const [uncoated,coated,chip]=columns[family]
 const slotFactor=side?1:.8
 if(standard){
  const vc=(zrn?coated:uncoated)*sfm*slotFactor
  const fz=linear(Math.min(d,12.7),diam,chip)*inch/1000
  const stock=family==='cast'?'Оценка по сплавам A380 и A390. ':''
  const relation=zrn?'с ZrN':coat==='bare'?'без покрытия':'без поправки на покрытие'
  return {...p,vc,fz,speedRef:'rl45',source:'Оценка · спираль 45°',speedNote:stock+'Расчёт для спирали 45° '+relation+'. '+(side?'Боковой проход.':'Паз на всю ширину фрезы. Скорость резания снижена на 20 %.')+(d<diam[0]?' Подача на зуб пересчитана по данным для Ø3,175 мм.':''),
   outside:d<diam[0]||d>12.7}
 }
 // Different and unspecified flute forms: use the general-purpose 2L chart.
 // Never apply the high-performance coating column to a dissimilar design.
 const [speed,loads]=family==='copper'?[137,[.025,.051,.051]]:
  family==='alloy'||family==='cast'?[182,[.013,.051,.1016]]:[61,[.025,.051,.076]]
 const vc=speed*slotFactor
 const fz=linear(d,[3,6,12],loads)
 return {...p,vc,fz,speedRef:'general-metal',source:'Оценка · группа сплава',outside:k==='face'||d<3||d>12,
  speedNote:(side?'Боковой проход. ':'Паз на всю ширину фрезы. Взято 80 % исходной скорости резания. ')+'Расчёт по группе сплава без поправки на покрытие.'}
}
