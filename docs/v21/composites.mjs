// Candidate finishes are not interchangeable cutting data.
import {readLength} from './calc.mjs'
export const fiber=s=>s.group==='carbon'&&['cfrp','gfrp'].includes(s.mat)
export const textile=s=>s.group==='carbon'&&s.mat==='phenolic'
export function compositeChoices(s){
 if(textile(s))return s.kind==='burr'?['bare','dlc']:['bare']
 if(!fiber(s))return null
 if(s.kind==='burr'&&s.rasp==='core')return ['bare','cvd','dlc']
 if(s.kind!=='burr')return ['cvd']
 return s.rasp==='ten'?['cvd','dlc','naco','bare']:['cvd','dlc','bare']
}
export function whyFinish(s,k){
 if(s.rasp==='core'&&s.kind==='burr')return 'В карте CoreHog покрытие не указано. Для точного артикула сверьте применимость CFRP-002.'
 if(!compositeChoices(s)?.includes(k))return ''
 if(textile(s))return k==='dlc'?'DLC встречается у «кукуруз» по текстолиту. Ищите допуск именно для ткани с фенольной смолой.':'Для хлопчатобумажного текстолита подойдёт острый твёрдый сплав. Сверьте состав основы.'
 return ({
  cvd:'Кристаллический алмаз защищает кромку от износа при резании '+(s.mat==='gfrp'?'стеклянных':'углеродных')+' волокон.',
  dlc:'Алмазоподобная плёнка снижает трение. Ищите насечку с допуском по '+(s.mat==='gfrp'?'стеклопластику.':'карбону.'),
  naco:'Есть у десятикромочных фрез по композитам. Даже при одинаковом диаметре подача может сильно отличаться от фрезы без покрытия.',
  bare:'Подходит специальная твердосплавная насечка. По мере износа кромки волокна начинают торчать, край может расслаиваться.'
 })[k]
}
// Slot IPM and RPM from the same cell. Do not derive IPM from rounded chip loads.
const uncoated=[
 [3,'48450',12200,18,9100,28],[3.175,'46260',12200,18,9100,28],
 [4.7625,'46262',8100,16,6100,18],[6.35,'46264 или 46265',6100,18,4500,23],
 [9.525,'46266',4000,21,3000,22],[12.7,'46267 или 46268',3000,24,2200,21]
]
const coated=[
 [3,'48450-K',12200,245,9100,275],[3.175,'46008-K или 46260-K',12200,245,9100,275],
 [6,'48452-K',6100,185,4500,225],[6.35,'46264-K',6100,185,4500,225]
]
export function seriesFor(s){
 if(!fiber(s)||s.mode==='own')return null
 const d=readLength(s.d||''), glass=s.mat==='gfrp', side=s.cut==='side'
 if(s.kind==='burr'&&s.rasp==='core'&&['unknown','bare','dlc','cvd'].includes(s.coat)){
  const i=[3.175,6.35,9.525,12.7,19.05].indexOf(d)
  if(i<0)return null
  const n=(side?[18000,18000,18000,18000,15000]:[18000,18000,17250,15000,12000])[i]
  return {label:'CoreHog CFRP-002 Burr Style Downcut · сплошной ламинат',finish:s.coat,n,f:(side?[70,90,120,150,150]:[20,30,80,100,100])[i]*25.4,ae:side?.5*d:d,catalogZ:d,source:'CoreHog CFRP-002 · '+(side?'боковой рез':'паз')}
 }
 if(s.kind==='burr'&&s.rasp==='ten'&&!side&&['unknown','bare','naco'].includes(s.coat)){
  const nano=s.coat==='naco', row=(nano?coated:uncoated).find(([diam])=>diam===d)
  if(!row)return null
  const label=row[1]+(nano?' с nACo':' без покрытия')
  return {label,finish:nano?'naco':'bare',n:row[glass?4:2],f:row[glass?5:3]*25.4,ae:d,catalogZ:d,source:'10 кромок · '+label}
 }
 if(s.kind!=='down'||!['unknown','cvd'].includes(s.coat)||Number(s.z)!==2)return null
 const i=[4,5,6,8,10,12].indexOf(d)
 if(i<0)return null
 const n=(side?(glass?[7960,6370,5310,3980,3180,2650]:[15920,12730,10610,7960,6370,5310]):(glass?[3980,3180,2650,1990,1590,1330]:[7960,6370,5310,3980,3180,2650]))[i]
 const f=(side?(glass?[510,640,640,670,760,860]:[1020,1270,1270,1340,1530,1720]):(glass?[170,210,210,230,260,290]:[340,430,430,450,510,580]))[i]
 return {label:'CCR2000, спираль −27°, алмазное покрытие',finish:'cvd',n,f,catalogZ:side?2*d:glass?null:d,ae:side?.35*d:d,source:'CCR2000 · '+(side?'боковой рез':'паз')}
}
export function fiberProfile(s){
 const row=seriesFor(s)
 if(!row)return {error:'Для этой фрезы и операции нет точной строки. На шаге 3 выберите «Свой режим» и внесите данные фрезы.'}
 if(!s.seriesOK||s.coat!==row.finish)return {error:'На шаге 3 подтвердите исполнение фрезы или выберите «Свой режим».'}
 return {...row,ap:null,oil:['vac'],verifiedStep:true,notice:(s.cut==='side'?'Боковой съём '+(s.rasp==='core'&&s.kind==='burr'?50:35)+' % диаметра. ':'Полный паз задаёт ширину реза. ')+(row.catalogZ?' В каталоге глубина '+Number(row.catalogZ).toLocaleString('ru-RU',{maximumFractionDigits:6})+' мм.':' Глубина в каталоге не указана.')+' Для расчёта нужен проверенный шаг вашего станка.'}
}
