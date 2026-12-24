// Speed selection for estimates only. The calculator applies spindle, holder and
// axis limits afterwards. Rows and transfer conditions in tests/hard-speed.md.
import {seriesFor} from './composites.mjs'

// MSB230 E-020, standard finishing, not the E-021 high-speed table.
// D = 2R in mm. Each steel group has its own rpm and table feed (mm/min).
const sphere=[
 [.1,50000,200,50000,150],[.2,50000,400,50000,340],[.4,50000,630,50000,600],
 [.6,50000,930,50000,940],[.8,50000,1200,48000,1200],[1,48000,1430,38000,1200],
 [1.2,40000,1430,32000,1200],[1.6,30000,1270,24000,1000],[2,24000,1160,19000,800],
 [3,16000,930,13000,600],[4,12000,930,10000,570],[5,9600,930,8000,560],
 [6,8000,930,6400,540],[8,6000,900,4800,540],[10,4800,900,3800,540],
 [12,4000,900,3200,540],[14,3400,900,2750,540],[16,3000,900,2400,540],
 [18,2650,900,2100,520],[20,2400,900,1900,520]
]
// MSRS230 and MSRS430. D, S50C n/Fside/Fslot, SCM/SKD/SUS n/Fside/Fslot.
const corner2=[
 [1,25500,200,100,19200,130,50],[1.5,17100,340,120,12800,180,60],
 [2,12800,400,150,9600,210,70],[2.5,10200,400,150,7700,210,70],
 [3,8500,450,160,6400,250,80],[4,6400,450,160,4800,250,80],
 [5,5100,600,200,3800,300,90],[6,4300,600,220,3200,300,100]
]
const corner4=[
 [1,25500,300,19100,220],[1.5,17100,510,12700,370],
 [2,12800,600,9500,430],[2.5,10200,600,7600,430],
 [3,8500,670,6400,500],[4,6400,760,4800,570],
 [5,5100,760,3800,570],[6,4300,780,3200,580],
 [8,3200,780,2400,580],[10,2600,780,1900,580],[12,2100,780,1600,580]
]
// Variable pitch TiAlN Z4. Inch diameters converted to mm, lower SFM for
// stock removal, thousandths of an inch/tooth for shoulder milling.
const inch4=[1.5875,3.175,4.7625,6.35,7.9375,9.525,12.7,15.875,19.05,25.4]
const hspm={
 steel:[460,.5,.9,1.3,1.8,2.3,2.7,3.4,3.9,4.4,4.9],
 alloy:[390,.3,.7,1.1,1.5,2,2.3,2.9,3.4,3.9,4.5],
 inox:[300,.3,.7,1.1,1.5,2,2.3,2.9,3.4,3.9,4.5]
}
const pick=(rows,d)=>rows.find(r=>r[0]===d)
const note=(p,speedRef,speedNote)=>({...p,speedRef,speedNote})
function velocity(p,vc,fz,speedRef,speedNote){
 const {n,...base}=p
 return note({...base,vc,fz,outside:false},speedRef,speedNote)
}
function metal(s,d,z,side,p){
 const {kind:k,mat:m,coat}=s
 // Do not increase speed based on the finish alone. Only use the matching
 // series as a reference where material, geometry and diameter also agree.
 const carbon=m==='steel'
 if(k==='ball'&&side&&z===2&&coat==='mg'){
  const row=pick(sphere,d)
  if(row){
   const i=carbon?1:3,n=row[i]
   return note({...p,n,oil:['air','mql','wet'],fz:row[i+1]/n/z,ap:Math.min(p.ap,d<=.6?.08*d:.1*d),outside:false},
    'MSB230','Чистовой рез двухзубой сферической фрезой с MG. Сверьте охлаждение. Рекомендованы масляный туман или обдув.')
  }
 }
 if(k==='radius'&&coat==='mg'&&(z===2||z===4&&side)){
  const row=pick(z===2?corner2:corner4,d)
  if(row){
   const i=carbon?1:z===2?4:3,n=row[i]
   const f=row[i+(side?1:2)]*(s.task==='corner'?.5:1)
   return note({...p,n,fz:f/n/z,ae:side?Math.min(p.ae,.1*d):d,
    ap:Math.min(p.ap,side?1.5*d:.3*d),outside:false},z===2?'MSRS230':'MSRS430',
    s.task==='corner'?'Радиусная фреза с MG. В углу подача снижена на 50 %.':'Радиусная фреза с MG. Режим выбран по диаметру и числу зубьев.')
  }
 }
 if(k==='steel'&&z===4&&coat==='tialn'&&inch4.includes(d)){
  const row=hspm[m],fz=row[1+inch4.indexOf(d)]*.0254*(side?1:.8)
  return velocity(p,row[0]*.3048,fz,'HSPM4','Четыре зуба, переменный шаг и многослойное покрытие TiAlN. '+(carbon?'Сталь до 25 HRC.':m==='alloy'?'Сталь до 35 HRC.':'Аустенитная сталь 130–200 HB.'))
 }
 if(k==='rough'&&coat==='tialn'&&z===4&&(d===6||d===10)&&m!=='inox'){
  const fz=d===6?(side?.05:.04):(side?.08:.06)
  return velocity({...p,ae:side?Math.min(.1*d,p.ae):d},85,fz,'203038',
    'Черновая фреза с четырьмя зубьями и TiAlN. Проверьте, что прочность стали не выше 900 Н/мм².')
 }
 if(k==='face')return note(p,'HMIEM/HRPP','Режим выбран по диаметру корпуса и типу пластин. Сверьте марку пластины.')
 if(k==='v')return note(p,'2L','Учтены ширина канавки и форма кончика. Поправки на покрытие нет.')
 if(k==='rough')return note(p,'MSE-rough','Черновой режим выбран по группе стали. Сверьте форму стружколома.')
 if(k==='ball'||k==='radius')return note(p,'MSE-form','Расчёт по аналогии с концевой фрезой. Участок контакта меняется по ходу реза.')
 return note(p,'MSE',side?'Боковой рез. Учтены группа стали и число зубьев.':'Режим для паза выбран по группе стали. Поправки на покрытие нет.')
}

// CCDR4000/6000 dual helix. D, reference tooth count, CFRP n/F, GFRP n/F.
const dualSlot=[[6,4,5310,531,3710,371],[8,4,3980,478,2790,335],[10,6,3180,763,2230,535],[12,6,2650,716,1860,502]]
const dualSide=[[6,4,7960,1114,3980,557],[8,4,5970,1075,2980,536],[10,6,4770,1717,2390,860],[12,6,3980,1672,1990,836]]
// Bare ten-flute cutter, profile milling. D, CFRP rpm/IPM, GFRP rpm/IPM.
const profile10=[[3,15200,32,12200,36],[3.175,15200,32,12200,36],
 [4.7625,10100,20,8100,25],[6.35,7600,23,6100,31],
 [9.525,5000,26,4000,29],[12.7,3800,30,3000,27]]
// FR4 diamond cross-cut router. GCT 60k external routing, rpm and mm/min.
const pcb=[[1.2,52000,500],[1.3,48000,500],[1.4,44000,600],[1.5,41000,600],
 [1.6,38000,700],[1.8,33000,800],
 [2,29000,1000],[2.4,24000,1000],[2.5,23000,1000],[3,19000,800],[3.175,18000,800]]
function composite(s,d,z,side,p){
 const {kind:k,mat:m,coat,rasp}=s
 const glass=m==='gfrp',diamond=['cvd','cvd4','cvd9','baldvar'].includes(coat)
 const stiff=s.machine==='heavy'||s.machine==='rigid'
 if(m==='phenolic')return note(p,'phenolic',k==='burr'?'Взяты данные для насечки по стеклопластику. Проверьте, не вырывает ли фреза нити.':'Режим для ламината на фенольной смоле. Сверьте основу и заточку.')
 if(m==='fr4'){
  const row=pick(pcb,d)
  if(row&&diamond&&k==='burr'&&rasp==='plain'&&stiff&&side){
   return note({...p,n:row[1],f:row[2]},'GCT60','Контур платы FR4. Сверьте обороты и тип алмазной насечки.')
  }
  return note(p,'FR4','Режим для печатных плат. На толстом листе сделайте пробный рез.')
 }
 if(k==='compression'){
  const row=pick(side?dualSide:dualSlot,d)
  if(row&&diamond&&z===row[1]){
   const i=glass?4:2,n=row[i]
   return note({...p,n,fz:row[i+1]/z/n},'CCDR','Алмазная компрессионная фреза. Сверьте число кромок. Уточните, разрешён ли сухой рез.')
  }
  return note(p,'CCR-analogy','Оценка по двухзубой фрезе для композитов. Проверьте высоту стыка спиралей.')
 }
 if(k==='burr'){
  if(rasp==='core'&&s.path!=='blind'){
   const row=seriesFor({...s,d:String(d),cut:side?'side':'slot'})
   if(row)return note({...p,n:row.n,f:row.f,outside:false},'CFRP-002',
    'Сплошной ламинат, насечка вниз. Сверьте форму фрезы и проверьте отвод пыли.')
  }
  if(rasp==='ten'&&['bare','naco','unknown'].includes(coat)){
   const row=pick(profile10,d)
   if(side&&row&&stiff&&coat!=='naco'){
    const i=glass?3:1
    return note({...p,n:row[i],f:row[i+1]*25.4},'10-profile','Боковой рез фрезой с насечкой. Подача без поправки на покрытие.')
   }
   if(coat==='naco'&&(d===6||d===6.35||d===3||d===3.175)){
    const n=side&&stiff?(d>=6?(glass?6100:7600):(glass?12200:15200)):
     d>=6?(glass?4500:6100):(glass?9100:12200)
    return note({...p,n,f:p.f/p.n*n},'10-coated','Обороты взяты для насечки с nACo. Пока модель не выбрана, подача за оборот остаётся базовой.')
   }
  }
  return note(p,'10-slot','Паз на всю ширину фрезы с насечкой. Подача указана за оборот.')
 }
 return note(p,'CCR',k==='down'&&diamond&&z===2?'Два зуба, спираль вниз, алмазное покрытие. Проверьте, разрешён ли сухой рез.':'Оценка по двухзубой фрезе для композитов. Проверьте заточку и убедитесь, что край не расслаивается.')
}

export function hardSpeed(s,d,z,side,p){
 if(!p||p.error||p.type!=='estimate'||s.mode==='own')return p
 if(s.group==='steel'&&s.machine==='rigid')return metal(s,d,z,side,p)
 if(s.group==='carbon')return composite(s,d,z,side,p)
 return p
}
