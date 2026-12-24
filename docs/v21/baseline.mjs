// Family estimates, NOT manufacturer rows. See tests/baselines.md for references,
// assumptions and scope. All lengths in mm, feeds in mm/min, vc in m/min.
// The caller enforces the machine, spindle, holder and feed limits together.
import {readLength} from './calc.mjs'
import {rigid} from './rigid.mjs'
import {vSize} from './jobs.mjs'
import {seriesFor} from './composites.mjs'

// STEPCRAFT D / M / Q with no extra allowance on a machining centre.
// The composite and sandwich limits are our trial policy, not table values.
const steps={
 wood:[.5,.75,1,1],plastic:[.5,.75,1,1],acp:[.25,.5,.75,.75],
 nonferrous:[.05,.2,.3,.3],carbon:[.125,.25,.5,.5]
}
export function slotCap(s,d){
 if(s.group==='steel'){
  const ratio=d<.5?.05:d<1.5?.10:d<4?.35:.5
  return d*ratio
 }
 const i=['light','medium','heavy','rigid'].indexOf(s.machine)
 const row=steps[s.mat==='acp'?'acp':s.group]
 return d*row[Math.max(0,i)]
}
const diam=[1,2,3,4,5,6,8,10,12]
// Nominal vc followed by fz in micrometres, for diameters above.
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
// Clamp at last tabulated chip load. Scale down below smallest reference,
// never use a larger tool's chip load unchanged on a micro cutter.
function interpolate(d,xs,ys){
 const i=xs.findIndex(x=>x>=d)
 if(i<0)return ys.at(-1)
 if(i===0)return ys[0]*d/xs[0]
 const t=(d-xs[i-1])/(xs[i]-xs[i-1])
 return ys[i-1]*(1-t)+ys[i]*t
}
const rpm=(vc,d)=>vc*1000/(Math.PI*d)
const fromRow=(ref,d,n,f,z)=>({n:Math.min(n,n*ref/d),fz:f/n/z*Math.min(1,d/ref)})
const lower=(d,xs)=>xs.filter(x=>x<=d).at(-1)||xs[0]
function byGroup(s,d,z,side){
 const {mat:m,group:g,kind:k}=s
 if(g==='steel'){
  // NS TOOL MSE230 / MSE430, same material and operation. Preserve chip
  // load from the smaller diameter, not its feed at the new spindle speed.
  const teeth=side&&z>=4&&d>=1?4:2
  const ref=lower(d,teeth===4?[1,2,3,4,5,6,7,8,9,10,12,14,15,16,18,20]:
   [.3,.4,.5,.8,1,1.5,2,2.5,3,3.5,4,5,6,7,8,9,10,11,12])
  const r=rigid(m,ref,teeth,side)
  return {...fromRow(ref,d,r.n,r.f,teeth),basis:'steel',ae:side?d*r.ae/ref:d,
   notice:'Твёрдый сплав по стали до закалки. Проверьте жёсткость и подачу СОЖ.'}
 }
 if(g==='carbon')return laminate(s,d,z,side)
 const group=g==='nonferrous'?(m==='cast'?'cast':['alu','wrought','d16'].includes(m)?'wrought':'other'):
  g==='plastic'?(['pc','pe','pp','pa'].includes(m)?'pliable':'solid'):
  m==='mdf'||m==='soft'?m:'hard'
 const [vc,...microns]=portal[group]
 const fz=interpolate(d,diam,microns)/1000
 if(g==='wood'){
  const panel=['osb','ldsp','hpl'].includes(m)
  const chip=d<3.175?fz:interpolate(d,[3.175,4,6,8,10,12],
   m==='mdf'?[.056,.099,.152,.152,.274,.244]:[.028,.048,.079,.079,.142,.145])
  return {n:Math.min(18000,rpm(vc,d)),fz:chip,basis:d<3.175?'router':'wood',
   notice:panel?'За основу взяты древесные плиты. Проверьте сколы покрытия на обрезке.':
    k==='tct'?'Для ножей 1+1 считайте рабочие кромки на одной высоте.':'Острая твердосплавная кромка. Проверьте выход стружки.'}
 }
 if(g==='plastic'){
  if(m==='acp'){
   const ref=lower(d,[3,4,6]),i=[3,4,6].indexOf(ref)
   return {...fromRow(ref,d,[25000,25000,23000][i],[35,50,65][i]*60,1),basis:'acp',
    notice:'Панель с полиэтиленовым сердечником. Проверьте обе алюминиевые обкладки.'}
  }
  if(['pe','pa'].includes(m)&&k==='o'&&d>=.4&&d<=3.175){
   const ds=[.4,.6,.8,1,1.2,1.6,2,2.4,3,3.175]
   const ref=lower(d,ds),i=ds.indexOf(ref)
   return {...fromRow(ref,d,[24000,24000,24000,24000,24000,19900,15900,13300,10600,10000][i],
    [100,140,190,240,340,500,560,530,480,500][i],1),basis:'pe',
    notice:'Для острой однозубой фрезы. Проверьте, что стружка не наматывается.'}
  }
  const single=k==='o'||k==='down'&&z===1
  const poly=m==='pc'&&k==='o'&&d>=6
  return {n:Math.min(single?18000:20000,rpm(vc,d)),fz:poly?.004*25.4:fz,
   basis:poly?'pc':'polymer',notice:poly?'Для поликарбоната и O-канавки вверх. Стружка должна свободно выходить.':
    'Снимайте стружку без повторного резания. При оплавлении проверьте обдув и остроту.'}
 }
 const contour=side&&m!=='cast'&&m!=='bronze'
 const feed=contour?Math.min(fz,Math.min(d,12)*(z>=3?.0065:.009)):fz
 return {vc:contour?150:vc,fz:feed,basis:contour?'contour':'router',
  ae:side?.2*d:d,notice:'Твёрдый сплав. Проверьте отвод стружки и отсутствие налипания.'}
}
function laminate(s,d,z,side){
 const burr=s.kind==='burr', board=s.mat==='fr4', fabric=s.mat==='phenolic'
 if(board){
  const ds=[.5,.8,1,1.5,2,2.4,3]
  const ref=lower(d,ds),i=ds.indexOf(ref)
  const row=fromRow(ref,d,[24000,24000,24000,24000,24000,23900,20000][i],
   [220,400,500,810,1170,1500,1600][i],2)
  const {n,fz}=row
  // GCT gives total feed at 1/8". Use rev feed throughout for burrs.
  const unit=d>=3.175?fromRow(3.175,d,22000,1200,1):{n,fz:2*fz}
  return {...(burr?{n:unit.n,f:unit.n*unit.fz}:row),basis:'fr4',
   notice:'Ориентир для плат FR4. На толстом G10 проверьте нагрев и расслоение.'}
 }
 if(fabric&&!burr)return {n:Math.min(18000,18000*6.35/d),fz:.003*25.4*Math.min(1,d/6.35),
  basis:'phenolic',notice:'Ориентир для фенольного ламината. Проверьте срез ткани.'}
 const ref=lower(d,burr?[3,3.175,4.7625,6.35,9.525,12.7]:[4,5,6,8,10,12])
 // Pick a fixed comparison family, independent of the requested coating.
 // No transfer of a coated series' productivity bonus to another burr.
 const r=seriesFor({group:'carbon',mat:fabric?'gfrp':s.mat,mode:'auto',d:String(ref),
  coat:burr?'bare':'cvd',kind:burr?'burr':'down',cut:side&&!burr?'side':'slot',z:'2',rasp:'ten'})
 const {n,fz}=fromRow(ref,d,r.n,r.f,burr?1:2)
 return {...(burr?{n,f:n*fz}:{n,fz}),basis:burr?'burr':'fiber',
  notice:fabric?'Для насечки взят ориентир по стеклопластику. Проверьте вырыв ткани.':
   burr?'Подача на оборот по насечке для паза. Число насечек не умножает подачу.':
    'Ориентир по двухзубой фрезе для волокон. Проверьте расслоение на пробе.'}
}
function engraving(s,d){
 const steel=s.group==='steel',hard=steel&&s.mat!=='steel'
 const chip=steel?(hard?.0005:.0015):s.group==='plastic'?.003:.002
 const tip=readLength(s.tip||'0')||0
 // Use the largest contact circle, not the shank. The caller reports
 // any angle, tip or depth error returned by the same geometry function.
 const {width}=vSize(s,d,readLength(s.depth))
 const vc={steel:60,nonferrous:150,plastic:550,wood:450}[s.group]
 const n=width?Math.min(10000,rpm(vc,width)):10000
 return {n,fz:25.4*chip*(tip<.127?.5:1),ap:Math.min(d*.1,(steel?.001:.005)*25.4),
  basis:'engrave',notice:'Неглубокая гравировка. Скорость резания рассчитана по ширине канавки.'}
}
function surfacing(s,d,z){
 const ap=Math.min(.3,.1*d),ae=.25*d
 const notice='Для чистового прохода. Проверьте предел оборотов корпуса и тип пластин.'
 if(d<12)return {...byGroup(s,d,z,true),ap,ae,notice:'Малый диаметр. Оценка по концевой фрезе с плоским торцом.'}
 if(s.group==='wood'){
  const ipm={ply:80,hard:70,dense:70,soft:170,mdf:140}[s.mat]||70
  return {n:Math.min(12000,12000*38.1/d),fz:ipm*25.4/18000/2,basis:'plane',ap,ae,notice}
 }
 const steel=s.group==='steel',small=d<=20
 const vc=steel?(small?(s.mat==='steel'?50:45):100):(small?200:300)
 const fz=steel?(small?.05:s.mat==='steel'?.12:.2):(small?.2:.3)
 return {vc,fz,ap,ae,basis:small?'insert':'face',notice}
}
const oils={steel:['wet'],carbon:['vac'],wood:['vac'],plastic:['air','vac'],nonferrous:['air','mql','wet']}
const names={steel:'сталь',acp:'сэндвич с ПЭ',pe:'ПЭ и полиамид',pc:'поликарбонат',polymer:'пластик',
 wood:'древесина и плиты',router:'материал',contour:'цветные металлы',fr4:'стеклотекстолит',
 phenolic:'текстолит',fiber:'волокнистый композит',burr:'насечка',engrave:'гравировка',
 plane:'выравнивание',insert:'сменные пластины',face:'торцевая фреза'}
export function baseline(s,d,z,side){
 const {group:g,kind:k}=s
 if(g==='steel'&&s.machine!=='rigid')return {error:'Для стали выберите жёсткий обрабатывающий центр с СОЖ.'}
 const limit=side?null:slotCap(s,d)
 const row=k==='v'?engraving(s,d):k==='face'?surfacing(s,d,z):byGroup(s,d,z,side)
 const result={type:'estimate',oil:oils[g],ap:side?d:limit,ae:side?.25*d:d,
  machineZ:limit,source:'Оценка · '+names[row.basis],...row}
 if(side&&g==='carbon')result.ap=Math.min(result.ap,.5*d)
 if(!side){
  result.ap=Math.min(result.ap,limit)
  if(g==='wood'&&z===1)result.ap=Math.min(result.ap,.75*d)
 }
 if(k==='ball'){
  result.ap=Math.min(result.ap,.1*d)
  result.ae=.05*d
  result.notice='Чистовая обработка. Проверьте высоту гребешка в CAM.'
 }
 if(k==='rough'){
  if(result.vc)result.vc*=.75
  else result.n*=.75
 }
 // Range markers flag extrapolation without changing any machine limit.
 const [lo,hi]=k==='face'?[12,100]:k==='v'?[.5,30]:g==='steel'?[.3,side&&z>=4?20:12]:
  s.mat==='fr4'?[.5,3.175]:s.mat==='acp'?[3,6]:g==='carbon'?[3,12.7]:
  row.basis==='pe'?[.4,3.175]:[1,12.7]
 result.outside=d<lo||d>hi||k==='v'&&result.n<3000
 if(k==='down'&&['plastic','nonferrous'].includes(g))result.notice+=' Нужен выход стружки вниз.'
 return result
}
