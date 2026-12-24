import {spindle} from './calc.mjs'
// VDI groups. Diameter intervals are closed. Interpolate feeds only between adjacent points within a single source.
// Rows: nominal Vc, lower and upper Vc (m/min), fn in thousandths of mm/rev.
export const sizes=[[1,1.9],[2,2.9],[3,3.9],[4,4.9],[5,5.9],[6,6.9],[7,7.9],[8,9.9],[10,11.9],[12,13.5],[14,15.5],[16,17.5],[18,19.5],[20,20]]
export const stock={
 al:'Алюминий Д16 или 2024',alloys:'Алюминий, Si < 12 %',
 wrought:'Алюминий деформируемый (VDI 21–22)',foundry:'Алюминий литейный (VDI 23)',
 steel:'Нелегированная сталь < 25 HRC',
 low:'Низколегированная сталь 25–35 HRC',inox:'Нержавеющая сталь (VDI 12–13)',
 iron:'Серый чугун',poly:'Пластики и акрил (VDI 29.1)',nodular:'Высокопрочный чугун',malleable:'Ковкий чугун',ti:'Титан и его сплавы'
}
const common=[10,25,50,55,63,80,100,130,145,160,180,200,230,240]
const standard=[20,60,80,90,100,120,140,150,180,200]
const cast=[20,70,110,140,140,180,200,220,280,280]
export const drills={
 hss:{name:'HSS · быстрорежущее',rows:{
  alloys:[48,45,50,[20,38,63,70,76,120,160,180,200,225,250,275,300,325]],
  steel:[25,22,27,common],low:[22,20,25,[9,20,45,50,60,75,95,125,140,150,170,210,220,230]],
  inox:[18,15,20,common],iron:[18,15,20,common],poly:[23,22,25,common]
 }},
 cobalt:{name:'HSS-E · кобальтовое',rows:{
  alloys:[70,65,75,[20,60,100,110,120,140,160,180,230,230]],
  steel:[25,23,28,standard],low:[18,15,20,[20,60,80,100,100,120,140,150,180,200]],
  inox:[18,15,20,[20,60,80,100,100,120,140,150,180,200]],iron:[45,40,50,cast],
  nodular:[28,25,30,cast],malleable:[28,25,30,cast],ti:[18,15,20,standard]
 }},
 carbide:{name:'Твёрдосплавное'},
 other:{name:'Другой тип'}
}
export const lookup=(tool,mat)=>drills[tool]?.rows?.[mat==='al'?'alloys':mat]
// Supplementary drill chart, A262, HSS/HSS-E/HSSCo8, VDI groups.
// Each pair gives fn min/max in 0.001 mm/rev at the matching diameter.
export const points=[2,3,4,6,8,10,13,16,18,20,30]
const aluminum=[[30,60],[50,90],[70,110],[120,160],[120,180],[140,200],[160,220],[180,240],[200,280],[200,300],[280,380]]
const normal=[[20,40],[30,50],[40,60],[50,80],[100,130],[110,150],[110,170],[120,180],[140,200],[190,250],[220,280]]
const fine=[[10,20],[10,30],[20,40],[20,50],[30,60],[30,60],[40,100],[60,120],[80,140],[100,160],[120,180]]
const wrought=['21–22',55,aluminum]
const wider={
 al:wrought,wrought,foundry:['23',40,aluminum],
 steel:['3',20,normal],low:['8',20,fine],inox:['13',15,normal],
 iron:['16',25,fine],nodular:['17',30,normal],malleable:['19',25,normal],
 ti:['36',10,[[10,30],[20,40],[30,50],[40,70],[50,80],[50,90],[60,100],[50,110],[60,120],[90,130],[120,180]]]
}
// A262 distinguishes narrower material groups than the primary tables.
// Do not carry per-revolution feeds between different VDI groups.
const groups={
 steel:[['1',30,normal],['2',25,normal],wider.steel,['4',20,fine]],
 low:[['6',25,normal],['7',20,normal],wider.low],
 inox:[['12',20,normal],wider.inox],
 iron:[['15',30,normal],wider.iron],
 nodular:[wider.nodular],malleable:[wider.malleable],ti:[wider.ti]
}
export function referenceFor(tool,mat,d,vdi){
 const row=lookup(tool,mat)
 let extra=drills[tool]?.rows?wider[mat]:null
 if(!row&&!extra)return null
 const primaryMax=row?sizes[row[3].length-1][1]:0
 const min=row?sizes[0][0]:points[0],max=extra?points.at(-1):primaryMax
 const info={row,extra:groups[mat]?null:extra,primaryMax,min,max}
 if(!Number.isFinite(d)||d<min||d>max)return info
 // No cross-chart blending or extrapolation. Keep the original band values.
 const extended=d>primaryMax
 if(extended&&groups[mat]){
  const items=groups[mat]
  info.groups=items.map(([id])=>id)
  extra=items.find(([id])=>id===String(vdi))
  if(!extra)return {...info,extended,extra:null,needsGroup:true}
  info.extra=extra
 }
 const cells=extended?points.map(v=>[v,v]):sizes.slice(0,row[3].length)
 const index=cells.findIndex(([,hi])=>d<=hi)
 const hi=cells[index][0],interpolated=d<hi
 const lo=interpolated?cells[index-1][1]:hi
 const span=interpolated?[lo,hi]:cells[index]
 const value=(i,k)=>extended?extra[2][i][k]:row[3][i]
 const get=k=>{
  const b=value(index,k)
  const v=interpolated?value(index-1,k)+(b-value(index-1,k))*(d-lo)/(hi-lo):b
  return Math.round(v*1000)/1e6
 }
 return {...info,index,extended,interpolated,span,vc:extended?extra[1]:row[0],fn:get(0),upper:get(1)}
}
export const canCopyDrill=c=>!c.error&&!c.outsideRange&&c.n>0&&c.vf>0
export function drillCalc({tool,mat,d,vdi,vc,fn,manual=false,mode='vc',rated=null,rate=null,maxRpm=null,minRpm=null,maxFeedZ=null}){
 const ref=manual?null:referenceFor(tool,mat,d,vdi)
 const data={d,vc,fn,row:ref?.row??null,index:ref?.index??-1,ref,manual,mode,rated,rate}
 const fail=error=>({...data,error})
 const positive=v=>Number.isFinite(v)&&v>0
 if(!(positive(d)&&d>=.001&&d<=1000))return fail('Введите диаметр сверла от 0,001 до 1000 мм.')
 if(!manual){
  if(ref?.needsGroup)return fail('Выберите группу материала по VDI или введите данные из паспорта сверла.')
  if(!ref?.fn)return fail('Для этого сверла введите значения из паспорта.')
  data.fn=fn=ref.fn
  data.vc=vc=ref.vc
 }
 if(manual){
  if(!['vc','rpm','feed'].includes(mode))return fail('Выберите формат паспортных данных.')
  if(mode!=='vc'){
   if(!Number.isSafeInteger(rated)||rated<=0)return fail('Введите обороты из паспорта целым числом больше нуля.')
   data.vc=vc=Math.PI*d*rated/1000
  }
  if(mode==='feed'){
   if(!positive(rate))return fail('Введите подачу в мм/мин при указанных оборотах.')
   data.fn=fn=rate/rated
  }
 }
 if(!positive(vc)||!positive(fn)||fn<1e-9||fn>1e5||vc>1e7)return fail('Проверьте единицы измерения. Оба значения из паспорта должны быть больше нуля.')
 const ideal=manual&&mode!=='vc'?rated:1000*vc/(Math.PI*d)
 const speed=spindle(Math.round(ideal),maxRpm)
 if(speed.badLimit)return {...fail('Проверьте предел оборотов шпинделя.'),badLimit:true}
 if(minRpm!==null&&(!Number.isSafeInteger(minRpm)||minRpm<=0))return fail('Минимальные обороты должны быть целым числом больше нуля.')
 if(minRpm!==null&&maxRpm!==null&&minRpm>maxRpm)return fail('Минимальные обороты выше максимальных. Проверьте оба значения.')
 if(maxFeedZ!==null&&!positive(maxFeedZ))return fail('Введите предел подачи Z больше нуля или очистите поле.')
 // Keep the selected feed per revolution. Round the axis-based ceiling down to a whole rpm.
 const zMax=maxFeedZ===null?Infinity:Math.floor((maxFeedZ/fn)*(1+2*Number.EPSILON))
 const n=Math.min(speed.n,zMax), zLimited=n<speed.n
 if(n<1&&zLimited)return fail('При таком пределе подачи Z обороты ниже 1 об/мин.')
 if(minRpm!==null&&n<minRpm)return fail((zLimited?'При таком пределе подачи Z нужны ':'Для этого режима нужны ')+n+' об/мин. Это ниже минимума шпинделя. Выберите другой режим по паспорту.')
 const vf=n*fn, actual=Math.PI*d*n/1000
 if(!Number.isSafeInteger(Math.round(ideal))||Math.round(ideal)<1||![actual,vf].every(positive)||vf<.001||vf>1e7)return fail('Проверьте единицы измерения и значения параметров.')
 const outsideRange=!!(ref?.row&&!ref.extended&&(actual<ref.row[1]||actual>ref.row[2]))
 return {...data,...speed,n,limited:n<speed.target,zLimited,minRpm,maxFeedZ,vf,actual,ideal,outsideRange}
}

// Straight cone. All distances measured from stock top, positive down.
export function drillGeometry(d,{thickness=null,point=null,exit=null,flute=null,reach=null}={}){
 if([thickness,point,exit,flute,reach].every(x=>x===null))return {}
 if(!(d>=.001&&d<=1000&&thickness>=.001&&thickness<=100000&&point>0&&point<180&&
 (exit===null||Number.isFinite(exit)&&exit>=0&&exit<=10000)&&[flute,reach].every(x=>x===null||x>0&&x<=100000)))
 return {error:'Укажите толщину детали и угол при вершине больше 0° и меньше 180°. Проверьте длины и выход сверла.'}
 const tip=d/(2*Math.tan(point*Math.PI/360)),travel=thickness+tip+(exit||0)
 if(!Number.isFinite(travel)||travel>100000||tip<.000001)return {error:'Укажите угол в градусах и глубину в миллиметрах.'}
 if(flute&&flute<travel||reach&&reach<=travel||flute&&reach&&flute>reach)
 return {error:'Для сквозного отверстия не хватает рабочей длины или вылета. Проверьте оба размера, зажим и зазор под деталью.'}
 return {tip,travel}
}
