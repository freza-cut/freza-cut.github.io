const subjects = [
  {
    name: 'Станок', issue: 'Люфт каретки', stable: 'Без люфта',
    effect: 'Люфт — свободный ход каретки. Когда сила резания меняет направление, каретка может сместиться в зазоре, а на стенке останется рябь.',
    comparison: 'Без люфта каретка точнее ведёт фрезу по заданному контуру. На стенке меньше ряби.'
  },
  {
    name: 'Приспособление', issue: 'Зазор под прижимом', stable: 'Плотный прижим',
    effect: 'Если между прижимом и заготовкой есть зазор, фреза может сдвинуть лист. На месте сдвига остаётся ступенька.',
    comparison: 'Плотный прижим удерживает лист на месте. Соседние проходы фрезы совпадают по контуру.'
  },
  {
    name: 'Инструмент', issue: 'Длинный вылет', stable: 'Короткий вылет',
    effect: 'Чем дальше фреза выступает из патрона, тем сильнее та же сила отгибает её кончик. Поэтому стенка может выйти с наклоном.',
    comparison: 'При коротком вылете та же сила слабее изгибает фрезу. Стенка получается ровнее по всей глубине.'
  },
  {
    name: 'Деталь', issue: 'Нет опоры', stable: 'Опора под резом',
    effect: 'Тонкий лист прогибается между опорами. Из-за этого глубина паза меняется, даже если фреза идёт на одной высоте.',
    comparison: 'Опора под местом реза уменьшает прогиб листа. Глубина паза меньше меняется по длине.'
  }
]

let serial=0
function diagram(selected, fixed) {
  const uid='qsys'+(++serial)
  const tone='#f26322', dark='#2e353c', gray='#737d85', pale='#e4e8eb'
  const pick=(index,normal)=>selected===index?tone:normal
  const active=i=>selected===i&&!fixed
  const note=subjects[selected][fixed?'stable':'issue']
  const rect=(x,y,w,h,color,rx=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${color}"/>`
  const rule=(d,color=dark,w=1.3,extra='')=>`<path d="${d}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none" ${extra}/>`
  const dot=(x,y,r,color)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
  const label=(x,y,text,color=dark,size=11)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-weight="600" font-size="${size}">${text}</text>`
  const moving=active(0)?'qz-shake':''
  const toolTop=active(2)?81:113
  const support=active(3)?'':rect(110,158,170,19,'url(#'+uid+'hatch)')
  const plate="M86 144 Q195 144 304 144 L304 158 Q195 158 86 158 Z"
  const bent="M86 144 Q195 156 304 144 L304 158 Q195 170 86 158 Z"
  const clamp=(left)=>`<g transform="${left?active(1)?'translate(0 -9)':'translate(0 0)':'translate(390 0) scale(-1 1)'}">
    ${rect(61,136,13,left&&active(1)?50:41,gray)}${rect(64,120,7,left&&active(1)?66:57,dark)}
    ${rect(55,132,49,9,pick(1,gray),2)}
    ${rect(91,140,13,4,dark)}
    ${rect(59,124,17,8,dark,2)}
    ${rule('M61 125H74','#b8c1c7',1)}
  </g>`
  const tip=`<g class="${active(2)?'qz-bend':''}">
    ${rect(190,toolTop,10,150-toolTop,pick(2,'url(#'+uid+'shaft)'),0)}
    ${rect(189,126,12,25,pick(2,dark),.6)}
    ${[129,137,145].map(y=>rule('M190 '+(y+5)+'l10 -8',selected===2?'#8f370f':'#adb7bf',2.3)).join('')}
    ${rule('M190 151H200',dark,1.5)}
  </g>`
  const spindle=`<g class="${moving}">
    ${rect(29,14,332,35,'#a9b2b9',4)}
    ${rect(37,17,316,5,'#e1e5e7')}
    ${rect(37,26,316,11,gray)}
    ${rect(37,40,316,4,'#d3d9dd')}
    ${rect(160,6,70,59,pick(0,dark),3)}
    ${[166,224].map(x=>dot(x,14,2,pale)+dot(x,55,2,pale)).join('')}
    ${rect(171,9,48,toolTop-27,'url(#'+uid+'shaft)',3)}
    ${rect(170,10,50,12,dark,3)}
    ${rect(170,29,50,16,pick(0,gray),2)}
    ${rule('M172 32H218',pale,.9)}
    ${rect(177,toolTop-20,36,8,dark)}
    <path d="M177 ${toolTop-12}h36l-6 12h-24Z" fill="${gray}"/>
    ${rule(`M183 ${toolTop-10}h24`,pale,1)}
    ${tip}
  </g>`
  const guide=({
    0: 'M267 75H248L227 48',
    1: 'M121 92V111L101 '+(fixed?'142':'143'),
    2: 'M261 99H237L218 '+Math.round((toolTop+151)/2),
    3: 'M266 98H249L219 170'
  })[selected]
  const stem=selected===1
  const terminal=[[227,48],[101,fixed?142:139],[218,Math.round((toolTop+151)/2)],[219,170]][selected]
  const callout=rule(guide,'white',3.8)+rule(guide,dark,1.2)
    +dot(...terminal,3.8,'#fff')+dot(...terminal,2.4,tone)
    +label(stem?109:285,[69,86,91,91][selected],note,'#a73d0c',11)
  const bracket=selected===2?rule(`M211 ${toolTop}H223 M217 ${toolTop}V151 M211 151H223`,tone):''
  const wave=active(0)?
    rule('M55 96H144','#acb6bf',1,'stroke-dasharray="3 3"')+
    rule('M55 96q4 -3 8 0t8 0q4 -7 8 0t8 0q4 -14 8 0t8 0q4 -24 8 0t8 0q5 -32 10 0t10 0',tone,2,'class="qz-wave"')+
    label(99,70,'Колебания'): ''
  return `<svg xmlns="http://www.w3.org/2000/svg" class="qz-figure" viewBox="0 0 390 204" width="390" height="204" role="img" aria-label="${subjects[selected].name}. ${note}. Схема портального станка">
    <defs>
      <linearGradient id="${uid}shaft"><stop stop-color="#87919a"/><stop offset=".26" stop-color="#dfe4e7"/><stop offset=".38" stop-color="#f9fafb"/><stop offset=".89" stop-color="#a3adb5"/><stop offset="1" stop-color="#707b84"/></linearGradient>
      <pattern id="${uid}hatch" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#dfe3e6"/>${rule('M0 7L7 0','#acb5bc',1)}</pattern>
    </defs>
    <g fill="none" stroke="none" stroke-width="1" font-family="Inter,Arial,sans-serif">
      ${[12,344].map(x=>rect(x,11,34,167,pick(0,'#c1c8ce'),3)+rect(x+7,56,20,108,'#fbfcfd',3)+dot(x+17,171,3,gray)).join('')}
      ${rect(6,177,378,16,dark,3)}
      ${[16,351].map(x=>rect(x,193,23,5,gray)).join('')}
      ${rule('M11 181H379',gray)}
      ${support}
      ${[86,280].map(x=>rect(x,158,24,19,pick(1,gray))).join('')}
      ${rule('M86 158H304',gray)}
      <g class="${active(1)?'qz-slip':''}"><path d="${active(3)?bent:plate}" fill="${pick(3,'#ddcbb4')}" stroke="${selected===3?'#a83d11':'#ae987e'}" class="${active(3)?'qz-flex':''}"/></g>
      ${clamp(true)}${clamp(false)}
      ${spindle}${bracket}${callout}${wave}
    </g>
  </svg>`
}

export function initQuality(el) {
  const root=document.createElement('section')
  root.className='qz-system'
  root.innerHTML=`
    <p class="qz-intro"><b>СПИД</b> — станок, приспособление, инструмент и деталь. Под нагрузкой они могут смещаться. Тогда меняется положение фрезы относительно детали.</p>
    <div role="group" aria-label="Звено системы" class="qz-tabs">
      ${subjects.map(({name})=>`<button type="button"><b>${name[0]}</b>${name.slice(1)}</button>`).join('')}
    </div>
    <div class="qz-image"></div>
    <div class="qz-compare">
      <span>Смещения увеличены</span>
      <button type="button" aria-pressed="false"><span></span></button>
    </div>
    <div class="qz-result" aria-live="polite" aria-atomic="true"></div>`
  const buttons=[...root.querySelectorAll('.qz-tabs button')]
  const toggle=root.querySelector('.qz-compare button')
  const comparison=root.querySelector('.qz-compare button span')
  const area=root.querySelector('.qz-image')
  const result=root.querySelector('.qz-result')
  let selected=0, stable=false
  function draw() {
    toggle.setAttribute('aria-pressed',String(stable))
    area.innerHTML=diagram(selected,stable)
    const item=subjects[selected]
    comparison.textContent=item.stable
    result.innerHTML=`<p>${stable?item.comparison:item.effect}</p>`
  }
  function choose(i) {
    selected=i
    stable=false
    buttons.forEach((button,index)=>button.setAttribute('aria-pressed',String(index===i)))
    draw()
  }
  buttons.forEach((button,i)=>button.addEventListener('click',()=>choose(i)))
  toggle.addEventListener('click',()=>{stable=!stable;draw()})
  choose(0)
  el.replaceChildren(root)
}
