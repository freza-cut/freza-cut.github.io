// Milling, solid thermoplastics and aluminium / PE sandwich panels.
// Units after conversion: cutting diameter in mm, rpm, XY feed in mm/min.
// See tests/plastic-speed.md for source tables, applicability and assumptions.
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
 [12,2400,790,2000,630,2400,360],
 [16,2000,720,1600,550,2000,360],
 [20,1600,620,1300,490,1600,340],
 [25,1300,590,1000,440,1300,310]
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
// SEP-EL, short Z3 DLC-IGUSS, natural thermoplastic. Ø0.5 is Z2.
const naturalSlot=[[1,19100,2290],[2,9500,1430],[3,6400,1150],[4,5600,1340],[6,3700,1110]]
const naturalSide=[[1,31800,3820],[2,20700,3730],[3,14900,3580],[4,11900,3570],[6,8000,2880]]
const resinCol={pp:1,pom:3,pvc:3,pa:3,abs:3,acrylic:5,extruded:5}

// OSG AE-VTS-N, DLC-IGUSS. Identical flank rows through Ø12.
const iguss=[
 [1,28600,2150,22300,1340,28600,1290],
 [1.5,19100,1720,14900,1120,19100,860],
 [2,14300,1500,11100,1000,14300,860],
 [2.5,11500,1380,8900,930,11500,690],
 [3,9500,1280,7400,890,9500,570],
 [4,7200,1230,5600,870,7200,540],
 [5,5700,1200,4500,880,5700,510],
 [6,4800,1150,3700,830,4800,500],
 [8,3600,1080,3000,830,3600,430],
 [10,3200,960,2500,710,3200,430],
 [12,2700,890,2100,660,2700,410]
]
const flankSH=[...flank,[16,2400,860,2000,690,2400,430],
 [20,1900,740,1600,600,1900,400],[25,1500,680,1300,570,1500,360]]

// Keep each curve in a single material/tool/operation family. Linear
// interpolation of period and feed/revolution bounds both n and F by
// their neighbours, even if one rises while the other falls.
function sample(rows,d,i=1){
 const hi=rows.findIndex(r=>r[0]>=d)
 if(hi<0||hi===0||rows[hi][0]===d){
  const r=rows.at(hi),ref=r[0]
  return {n:r[i]*Math.min(1,ref/d),rev:r[i+1]/r[i]*Math.min(1,d/ref),
   lo:ref,hi:ref,outside:ref!==d}
 }
 const a=rows[hi-1],b=rows[hi],t=(d-a[0])/(b[0]-a[0])
 return {n:1/((1-t)/a[i]+t/b[i]),rev:(1-t)*a[i+1]/a[i]+t*b[i+1]/b[i],
  lo:a[0],hi:b[0],outside:false}
}
const mm=x=>String(+x.toFixed(4)).replace('.',',')
const rpm=(vc,d)=>vc*1000/(Math.PI*d)
const ipm=rows=>rows.map(([d,f])=>[d,18000,25.4*f])
const mmps=rows=>rows.map(([d,n,f])=>[d,n,60*f])
const polished1=mmps([[3,25000,35],[4,25000,40],[6,20000,55],[8,15000,60]])
const polished2=mmps([[3,20000,30],[4,20000,50],[6,20000,60]])
const panel=mmps([[3,25000,35],[4,25000,50],[6,23000,65]])
// ESATEC upcut, uncoated and small DLC. Slot depth is handled separately.
const acrylicSlot=[[1,24000,170],[1.5,24000,240],[2,24000,290],[3,22000,330],
 [4,18000,430],[5,14000,490],[6,12000,660]]
const acrylicSide=[[.5,24000,120],[1,24000,170],[1.5,24000,240],[2,24000,290],
 [3,20000,300],[4,14000,340],[5,18000,630],[6,14000,770]]
const peSide=[[.4,24000,100],[.6,24000,140],[.8,24000,190],[1,24000,240],
 [1.2,24000,340],[1.6,19900,500],[2,15900,560],[2.4,13300,530],[3,10600,480],[3.175,10000,500]]
// Amana. Distinguish the single O spiral, the coated series and the
// two-flute downcut. IPM is already the total feed, not feed per edge.
const spiral=ipm([[1.5875,35],[2,35],[2.38125,55],[3,70],[3.175,70],
 [3.96875,110],[4,110],[4.7625,110],[5,110],[5.55625,110],[6,145],[6.35,145],
 [7.14375,145],[7.9375,160],[8,160],[8.334375,180],[8.73125,180],[9,200],[9.525,200],
 [10,200],[12,270],[12.7,270]])
const coatedDown=ipm([[1.5875,35],[3.175,70],[4.7625,110],[6.35,145]])
const coatedUp=ipm([[.79375,35],[1,35],[1.1,35],[1.2,35],[1.4,35],[1.5,35],
 [1.5875,35],[1.6,35],[1.8,35],[3.175,70],[4.7625,110],[6.35,145],[9.525,200],[12.7,270]])
const downTwo=ipm([[3.175,70],[6.35,145]])
const upOne=ipm([[3.175,50],[4.7625,60],[6.35,70],[9.525,80]])
const upTwo=ipm([[3.175,110],[4.7625,120],[6.35,130],[12.7,220]])
const coatedMulti={2:ipm([[3.175,110],[6.35,130]]),3:ipm([[6.35,180]])}
const four=ipm([[1.5,30],[1.5875,25],[3.175,25],[6.35,25]])
const ball={
 2:ipm([[1,20],[1.5875,35],[6,140],[6.35,140]]),
 3:ipm([[.79375,27],[1,27],[1.5875,27],[3.175,50],[3.2,50],[4.7625,80],
  [6,135],[9.525,215],[12.7,320]]),
 4:four
}
const flat={
 3:ipm([[.79375,10],[1,10],[1.5875,20],[3.175,55],[4.7625,81],[6.35,81],[9.525,180],[12.7,215]]),
 4:four
}
// Onsrud straight O tools 61-000P and 56-600. Thousandths of an inch
// per tooth. Their chip-load table supplies no spindle speed.
const straight=(z,values)=>[3.175,4.7625,6.35,9.525,12.7].map((d,i)=>
 [d,18000,18000*z*values[i]*.0254])
// 56-000P is a two-edge straight cutter. Transfer its chip load,
// not total feed, to the one-edge V flute as an explicit analogy.
const straightV=straight(1,[2,4,4,6,8])
const soft={1:straight(1,[4,6,8,14,18]),2:straight(2,[4,6,8,10,12])}
const hard={1:straight(1,[3,5,7,13,17]),2:straight(2,[3,5,7,9,11])}
export const isSoft=m=>['pc','abs','pe','pp','extruded','pom'].includes(m)

// Base estimate for geometries without an applicable pair of n and F.
// STEPCRAFT fz is per tooth. Bound speed by the comparable router curve.
export function plasticBase(s,d,z,vc,fz){
 const {mat:m}=s
 const basis=m==='acp'?'acp':m==='pc'?'pc':['pe','pa'].includes(m)?'pe':'polymer'
 const r=sample(m==='acp'?panel:z===1?polished1:polished2,d)
 return {n:Math.min(r.n,rpm(vc,d)),fz:m==='acp'?r.rev:fz,basis,
  notice:m==='acp'?'Проверьте кромки обоих слоёв алюминия.':
   'Проверьте, что стружка свободно выходит и не налипает на фрезу.'}
}

function engraving(s,d,z,p){
 const a=readLength(s.included),tip=readLength(s.tip)
 const {width}=vSize(s,d,readLength(s.depth))
 const coated=s.coat==='naco'&&(a===15&&tip===.127||a===30&&tip>=.127&&tip<=.762||
  a===45&&tip===1.0668||a===120&&tip===.381)
 const bare=s.coat==='bare'&&([30,60].includes(a)&&tip>=.127&&tip<=2.286||
  a===45&&tip>=.635&&tip<=1.0668)
 if(z===1&&width&&(coated||bare)){
  const feed=a===120?40:a===60?70:50
  const n=Math.min(18000,rpm(550,width))
  return {...p,n,fz:25.4*feed/18000,speedRef:'guide-v',outside:p.outside||n<3000,
   speedNote:'Гравёр '+a+'°. Обороты проверены по ширине канавки.'}
 }
 return {...p,speedRef:'v-trial',speedNote:'Оценка по ширине канавки и размеру кончика.'}
}

const spiralDown=spiral.filter(([d])=>[1.5875,3,3.175,3.96875,4.7625,6,6.35,9.525].includes(d))
const surfaceLimit=1200*.3048 // 1200 surface feet/min in the single O chart
const bztN=rpm(200,6)
const edgeAcrylic=[[6,bztN,2*bztN*.03]]
const edgePOM=[[6,bztN,1500]]

export function plasticSpeed(s,d,z,side,p){
 const {mat:m,kind:k,machine,coat}=s
 const pmma=m==='acrylic'||m==='extruded'
 const firm=machine==='heavy'||machine==='rigid'
 const plain=coat==='bare'||coat==='unknown'
 const op=side?'Боковой рез. ':s.path==='through'?'Раскрой. ':'Паз. '
 // Any transfer from a similar tool is marked as an estimate, even when
 // the entered diameter is tabulated. User cards never take this path.
 function chart(rows,speedRef,note,{col=1,vc,ap=p.ap,ae=p.ae,oil=p.oil}={}){
  const {n,rev,lo,hi,outside}=sample(rows,d,col)
  const target=vc?Math.min(n,rpm(vc,d)):n
  const how=outside?' Оценка по Ø'+mm(lo)+' мм.':lo!==hi?
   ' Расчёт по Ø'+mm(lo)+' и '+mm(hi)+' мм.':''
  const limit=target<n?' Обороты снижены по скорости резания.':''
  return {...p,n:target,fz:rev/z,speedRef,speedNote:note+how+limit,outside,
   ap:Math.min(ap,p.ap),ae:Math.min(ae,p.ae),oil}
 }
 if(k==='v')return engraving(s,d,z,p)
 if(m==='acp')return chart(panel,'vhf-acp',op+'Однозубая фреза для алюминиевых панелей с ПЭ.')
 if(k==='ball'&&ball[z]&&(plain||coat==='zrn'))
  return chart(ball[z],'sph-zrn','Чистовой рельеф. Сферическая фреза на '+z+' зуба.')

 if(k==='plastic'&&z===3&&['dlcsh','dlciguss'].includes(coat)){
  const sh=coat==='dlcsh',col=resinCol[m]
  // On a portal keep the matched resin/edge data as an analogy. Never
  // switch to a fast, unrelated router just because the machine changed.
  const direct=machine==='rigid'&&s.cool==='air'
  const adjust=direct?'':' Оценка по жёсткому центру.'
  if(col){
   const rows=side?(sh?flankSH:flank):(sh?slot:iguss)
   const ap=sh&&!side&&d>12?.5*d:p.ap
   const id=sh?'osg-t3':'osg-iguss'
   return chart(rows,direct?id:id+'-trial',op+'Три зуба, '+(sh?'DLC SH':'DLC-IGUSS')+
    ', короткая фреза и обдув.'+adjust,{col,ap,oil:['air']})
  }
  if(!sh&&['pc','pe'].includes(m))
   return chart(side?naturalSide:naturalSlot,'osg-natural',
    op+'Оценка по ненаполненному термопласту. Нужен обдув.'+adjust,
    {ae:side?.2*d:d,oil:['air']})
 }

 if(k==='o'&&z===1&&(pmma||m==='pvc')&&(plain||coat==='dlc')&&['air','wet'].includes(s.cool)){
  // 0.1D at 1 and 1.5 mm, 0.2D from 2 mm. Interpolate actual ap
  // between these sizes. Above 6 mm hold the last chart depth.
  const ap=d<=1.5?.1*d:d<2?.15+(d-1.5)*.5:Math.min(.2*d,1.2)
  const dlc=coat==='dlc'
  const note=dlc&&d>3?'Оценка по фрезе без покрытия.':dlc?'Один зуб, DLC.':'Один зуб, стружка вверх.'
  const q=chart(side?acrylicSide:acrylicSlot,'esa-o',op+note,
   {ap:side?d:ap,ae:side?.2*d:d,oil:['air','wet']})
  if(dlc&&(d<1||d>3))q.outside=true
  return q
 }
 if(k==='o'&&side&&plain&&['pe','pa'].includes(m)&&['air','wet'].includes(s.cool))
  return chart(peSide,'esa-pe','Боковой рез по ПЭ или полиамиду. Проверьте отвод стружки.',
   {oil:['air','wet']})

 if(k==='plastic'&&coat==='naco'&&coatedMulti[z])
  return chart(coatedMulti[z],'o-multi',op+'Оценка для полированных O-канавок с nACo.')
 if((k==='o'||k==='down')&&z===1&&coat==='naco')
  return chart(k==='down'?coatedDown:coatedUp,'o-resin',
   op+'O-фреза с nACo, стружка '+(k==='down'?'вниз.':'вверх.'),{vc:surfaceLimit})

 if(z===2&&side&&(k==='plastic'||k==='straight')&&(pmma||m==='pa'||m==='pom')){
  return chart(pmma?edgeAcrylic:edgePOM,'bzt-sheet','Боковой рез двумя зубьями.',
   {ap:pmma?d*4/6:d})
 }
 if(!side&&firm&&plain&&(k==='o'||k==='plastic')&&(z===1||z===2))
  return chart(z===1?polished1:polished2,'vhf-poly',z===1?'Жёсткая установка, один зуб и полированная канавка.':'Жёсткая установка, два зуба и полированные канавки.')

 if((k==='o'||k==='down')&&z===1){
  const q=chart(k==='o'?spiral:spiralDown,'o-spiral',op+
   (k==='o'?'Один зуб, O-канавка вверх.':'Один зуб, O-канавка вниз.'),{vc:surfaceLimit})
  if(k==='o'&&q.n===18000&&!q.outside)
   q.speedNote+=' В таблице 18 000 об/мин, подача зависит от диаметра.'
  if(coat==='dlc')q.speedNote+=' Для DLC взят режим без покрытия.'
  return q
 }
 if(k==='down'&&z===2)
  return chart(downTwo,'o-down-two',op+'Два зуба, стружка вниз. Проверьте выход стружки.')
 if(k==='vf'){
  const q=chart(straightV,'vf-trial',op+'Прямая V-канавка. Подача на один зуб оценена по двухзубой фрезе.',{vc:surfaceLimit})
  if(pmma){
   // ACRYLITE CNC ranges, lower speed ends for small and large tools.
   const n=18000-2000*Math.min(1,Math.max(0,(d-4.7625)/(6.35-4.7625)))
   q.n=Math.min(q.n,n)
  }
  return q
 }
 if(k==='straight'&&z<=2)
  return chart((isSoft(m)?soft:hard)[z],'straight-o',op+'Оценка для прямой O-канавки по пластику.',{vc:surfaceLimit})
 if(k==='plastic'&&z<=2){
  const q=chart(z===1?upOne:upTwo,'o-regular',op+(z===1?'Однозубая фреза для пластика.':'Двухзубая фреза для пластика.'))
  // LEXAN trimming guidance is for a two-edged carbide cutter only.
  if(m==='pc'&&z===2&&side){
   q.n=Math.min(q.n,rpm(250,d))
   q.speedNote+=' Для подрезки поликарбоната учтены 250 м/мин.'
  }
  return q
 }
 if(k==='plastic'&&flat[z]){
  const note=['dlcsh','dlciguss'].includes(coat)?
   'Для этой установки или марки пластика взята оценка без покрытия.':'Фреза с плоским торцом.'
  return chart(flat[z],'flat-poly',op+note)
 }
 const shape=k==='ball'?'Сферическая фреза. ':op
 return {...p,speedRef:'polymer-trial',speedNote:shape+'Оценка по группе пластика. Проверьте на обрезке.'}
}
