import {readLength} from './calc.mjs'

// These illustrate equal tooth spacing and fixed table feed. They never set job parameters.
const profiles=[
 ['Один зуб','Один зуб оставляет больше места для стружки. Подходит при ограниченной подаче станка.','Широкая канавка вмещает крупную стружку. Подача на зуб равна подаче за оборот.'],
 ['Два зуба','Два зуба подходят для паза на всю ширину фрезы, если стружка свободно выходит.','Для стружки меньше места, чем у однозубой фрезы. При тех же оборотах и подаче на зуб скорость подачи вдвое выше.'],
 ['Три зуба','Три зуба удобны для быстрого прохода вдоль стенки, если стружка выходит вбок.','При тех же оборотах и подаче на зуб скорость подачи в 1,5 раза выше, чем у двухзубой фрезы. Канавки обычно уже. Следите за отводом стружки.'],
 ['Четыре зуба','Четыре зуба выбирают, когда важна жёсткость фрезы, например при обработке стенки.','Сердцевина обычно толще, чем у двухзубой фрезы. Фреза меньше гнётся. В глубоком пазу следите за отводом стружки.'],
 ['Пять зубьев и больше','Пять зубьев и больше подходят для узкого бокового прохода, например при доводке стенки.','Чем больше зубьев, тем выше подача при тех же оборотах и подаче на зуб. При резе на всю ширину фрезы канавки могут забиться.']
]
const names=['Z1','Z2','Z3','Z4','Z5+']
export function count(s){
 const n=readLength(String(s.z??''))
 return Number.isInteger(n)&&n>0&&n<=100?n:0
}
export function toothTip(s,preview){
 const n=preview??count(s)
 if(s.kind==='v')return 'Считайте режущие кромки. Угол конуса и число зубьев указываются отдельно.'
 if(s.kind==='face')return 'Укажите число пластин, которые участвуют в резании за оборот.'
 if(s.kind==='ball')return 'Берите число зубьев с фрезы. Не определяйте подачу по диаметру хвостовика.'
 if(s.kind==='burr')return 'У «кукурузы» мелкие выступы не считают. Используйте подачу для этой насечки.'
 if(!n)return 'Укажите число зубьев с маркировки фрезы.'
 if(s.kind==='vf')return 'У фрезы одна прямая кромка. Укажите 1 зуб.'
 if(s.kind==='u')return 'Найдите число зубьев (Z) на упаковке. Буква U обозначает форму канавки.'
 if(s.kind==='o'&&n!==1)return 'У выбранной O-фрезы один зуб. Если кромок больше, уточните тип фрезы.'
 if(s.kind==='compression'||s.kind==='tct')return 'Сверьте число зубьев (Z) на упаковке. Не складывайте зубья верхней и нижней частей.'
 if(s.kind==='rough')return 'Считайте основные кромки. Насечки на них дробят стружку и не добавляют зубьев.'
 return profiles[Math.min(n,5)-1][1]
}

// Simplified transverse sections. Only the bright cutting edges count as teeth.
function section(z){
 const angle=360/z
 const r=22,root=[0,6,7.2,9,10.8,12][z]
 const arc=Math.min(236,angle*.6)*Math.PI/180
 const x=(r*Math.sin(arc)).toFixed(3),y=(-r*Math.cos(arc)).toFixed(3)
 const endX=(root*Math.sin(arc*.58)).toFixed(3),endY=(-root*Math.cos(arc*.58)).toFixed(3)
 const groove=z===1?'M0 -22 L-2 2 Q8 13 21 6 L27 -26 Z':
 `M0 -22 Q0 -${root} ${endX} ${endY} Q${x*.65} ${y*.55} ${x} ${y} L${x*1.4} ${y*1.4} A31 31 0 0 0 0 -31 Z`
 const edge=z===1?'M0 -22L-1 0':`M0 -22 Q0 -${root} ${endX} ${endY}`
 return `<svg aria-hidden="true" viewBox="-26 -26 52 52"><circle r="22" fill="#616b76"/><circle r="18" fill="#89939b"/>${Array.from({length:z},(_,i)=>`<g transform="rotate(${i*angle})"><path d="${groove}" fill="var(--tile)"/><path d="${edge}" stroke="#ea581c" stroke-width="2.9" fill="none"/></g>`).join('')}</svg>`
}
export function showFlutes(root,s){
 const active=s.kind==='burr'?0:count(s)
 const pick=Math.min(5,active)||2
 root.innerHTML=`
 <p class="zintro"><b>Z1</b> — один зуб, <b>Z2</b> — два зуба. При одинаковых оборотах и подаче в мм/мин подача на зуб у двухзубой фрезы вдвое меньше.</p>
 <div class="zbar" role="group" aria-label="Сравнить число зубьев">${names.map((name,i)=>`<button type="button" aria-label="${name}" aria-pressed="${i+1===pick}" data-count="${i+1}">${section(i+1)}<b>${name}</b></button>`).join('')}</div>
 <div class="zlegend"><i></i>Режущие кромки · вид с торца</div>
 <div class="zcopy" aria-live="polite"></div>
 <details><summary>Как считать зубья</summary><p>Ищите Z на упаковке или считайте кромки на одной высоте по окружности. У компрессионной фрезы не складывайте зубья двух участков. Насечки не считайте.</p></details>
 <details><summary>Как меняется подача</summary><p>Подача на зуб — путь фрезы между резами соседних зубьев. Разделите подачу в мм/мин на обороты в минуту и на число зубьев.</p><p>При тех же оборотах и подаче на зуб для двух зубьев нужно вдвое больше мм/мин, чем для одного. Сверьте подачу с каталогом фрезы.</p></details>
 <details><summary>Когда фреза не подходит</summary><p>Если канавки забиваются или станку не хватает подачи, проверьте выбор фрезы. Для паза на всю ширину убедитесь, что производитель разрешает такой рез.</p></details>`
 const buttons=[...root.querySelectorAll('button[data-count]')]
 function draw(next){
  const [heading,when,why]=profiles[next-1]
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===next)))
  const fraction=['весь путь','½ пути','⅓ пути','¼ пути','⅕ пути'][next-1]
  root.querySelector('.zcopy').innerHTML=`
   <div class="ztravel"><div><span>Путь за один оборот</span><strong>Z${next} · ${fraction} на зуб</strong></div>
   <div aria-hidden="true">${'<i></i>'.repeat(next)}</div></div>
   <h3>${heading}</h3><p>${when}</p><p class="zreason">${why}</p>`
 }
 buttons.forEach((b,i)=>b.onclick=()=>draw(i+1))
 draw(pick)
}
