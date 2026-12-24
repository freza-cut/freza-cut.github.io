// Shape, task, cutting action, constraint, workpieces, cutting material.
// Numbers used for feed calculations stay in the material-specific model.
const carbide='Цельный твёрдый сплав'
const descriptions={
 up:['Спираль вверх','Глубокий паз или чистая нижняя кромка',
  'Стружка поднимается по канавке к шпинделю. Снизу волокна режутся внутрь листа.',
  'Тонкую деталь может приподнять. На верхнем шпоне возможны сколы.',
  'Массив, фанера, древесные плиты. Для сплавов и пластика в списке есть отдельные спиральные фрезы.',carbide],
 down:['Спираль вниз','Чистый верх или тонкий лист',
  'Верхняя кромка режется к опоре. Фреза помогает прижать лист и направляет стружку вниз.',
  'В глухом пазу стружка скапливается. Прижимы всё равно нужны.',
  'Шпон, фанера, ЛДСП. Для пластика, алюминия и карбона есть специальные серии.',carbide],
 compression:['Спиральная компрессионная','Сквозной раскрой без сколов с обеих сторон',
  'Два участка спирали закручены навстречу друг другу. Возле торца рез направлен вверх, ближе к хвостовику — вниз.',
  'К началу реза по контуру стык спиралей должен быть под верхним покрытием.',
  'Дерево и плиты, включая ЛДСП и HPL. Для угле- и стеклопластика нужны специальные серии.',carbide],
 straight:['Прямая','Неглубокие пазы и обработка кромки',
  'Прямой нож меньше тянет заготовку вверх или вниз. Из глубокого паза стружка выходит хуже.',
  'Два прямых параллельных ножа сами по себе не дают компрессии.',
  'Дерево и плиты. Для пластика, композитов, латуни и бронзы нужна заточка под материал.','Цельный твёрдый сплав или твердосплавные напайки (TCT)'],
 tct:['Прямая компрессионная · 1+1','Чистые кромки с обеих сторон',
  'На прямом корпусе два отдельных ножа на разной высоте. Один режет вверх, второй вниз.',
  'Обозначение 1+1 описывает два участка. Для подачи берите число рабочих зубьев из данных фрезы.',
  'Фанера, МДФ, ЛДСП и ДСП с HPL.','Твердосплавные напайки (TCT)'],
 o:['Однозубая с O-канавкой','Когда стружке нужно много места',
  'Одна острая кромка делает один рез за оборот. Широкая гладкая канавка помогает вывести стружку до повторного резания.',
  'O обозначает форму канавки. У показанной фрезы стружка идёт вверх. Для алюминия нужна соответствующая заточка.',
  'Акрил, поликарбонат, ПВХ, ПЭ. Есть отдельные серии для алюминия.','Обычно цельный твёрдый сплав. Для мягких пластиков бывает и быстрорежущая сталь (HSS)'],
 u:['Спиральная с U-канавкой','Вместительная канавка для отвода стружки',
  'Канавка открытая, с округлым дном. Гладкая поверхность помогает стружке выходить без налипания.',
  'Проверяйте число зубьев и материал по артикулу. Для Z1, Z2 и Z3 нужны свои данные. На фото пример Z3.',
  'Деформируемые алюминиевые сплавы и медь при допуске изготовителя.','Твёрдый сплав, полированная канавка или DLC'],
 vf:['Однозубая с V-канавкой','Прямая кромка для короткой стружки',
  'Прямой зуб не поднимает стружку по спирали. На фото Onsrud 61-280. У карты 48-005 другой артикул и размер.',
  'При полном проходе получается паз с плоским дном. Для надписей с переменной шириной выберите коническую V-фрезу.',
  'Твёрдая древесина, МДФ, фанера, ЛДСП. Для жёстких пластиков нужна своя серия.','Твёрдый сплав или твердосплавная напайка'],
 alu:['Спиральная с широкой канавкой','Пазы и обработка стенок',
  'Просторные гладкие канавки дают место крупной стружке. Острая кромка помогает срезать вязкий материал без налипания.',
  'На фото два зуба. Для разных сплавов и пластиков различаются заточка и подача.',
  'Алюминий, медь, латунь, бронза. Отдельные исполнения для термопластов.','Цельный твёрдый сплав, часто с полированными канавками'],
 steel:['Концевая с плоским торцом','Плоское дно и прямые стенки',
  'Торец формирует дно, боковые кромки — стенку. На фото фреза с четырьмя зубьями.',
  'Плоский торец не гарантирует, что фрезу можно погружать вертикально.',
  'Углеродистая, легированная и нержавеющая сталь. Для каждой марки нужна подходящая серия.','Твёрдый сплав или быстрорежущая сталь (HSS). Режимы у них разные'],
 rough:['Черновая с насечками','Быстро снять основной объём',
  'Насечки дробят широкую стружку. На стенке остаются следы, поэтому под чистовой проход оставляют небольшой припуск.',
  'Считайте основные зубья, без мелких насечек.',
  'Сталь, алюминий, массив, ЛДСП. Для каждой группы своя заточка.','Твёрдый сплав. Для металлов также HSS, как на фото'],
 burr:['Рашпильная · «кукуруза»','Раскрой волокнистых листов',
  'Перекрёстные канавки образуют много коротких кромок. Они дробят волокна и дают мелкую пыль.',
  'Нужна вытяжка для этой пыли. Выступы на насечке не считают как зубья.',
  'Карбон, стеклопластик, стеклотекстолит, текстолит.','Цельный твёрдый сплав. Для абразивных листов бывает с алмазным покрытием'],
 ball:['Сферическая','Рельефы и округлые поверхности',
  'Торец имеет форму полусферы. Чем меньше расстояние между соседними дорожками, тем ниже гребешки.',
  'У самого центра торца скорость резания почти нулевая.',
  'Массив, МДФ, пластик, алюминий и стали. Нужна серия под материал.',carbide],
 radius:['С радиусом на углу','Плавный переход от дна к стенке',
  'Скруглён только край торца. Дно остаётся плоским, а в углу получается радиус.',
  'Для острого угла между дном и стенкой выбирайте другой профиль.',
  'Сталь и алюминиевые сплавы. Заточка зависит от заготовки.',carbide],
 v:['Коническая V-фреза','Гравировка, фаски и V-образные пазы',
  'Чем глубже входит конус, тем шире линия. На неровной плите ширина надписи меняется.',
  'Здесь V описывает конус. У прямой фрезы с V-канавкой торец плоский.',
  'Массив, МДФ, акрил. По металлу применяют гравёры для соответствующего сплава.','Твёрдый сплав или твердосплавные напайки'],
 face:['Торцевая со сменными пластинами','Выравнивание плоскости',
  'Широкий торец за проход перекрывает большую полосу. При наклоне оси шпинделя между полосами остаются ступеньки.',
  'У большого диаметра особенно важен предел оборотов корпуса фрезы.',
  'На фото вариант для МДФ и дерева. Для стали и алюминия нужны соответствующие корпус и пластины.','Сменные твердосплавные пластины']
}
export const atlas=Object.fromEntries(Object.entries(descriptions).map(([id,[name,use,why,avoid,stock,base]])=>[id,{name,use,why,avoid,stock,base}]))
export const shapeKey=id=>['plastic','nonferrous'].includes(id)?'alu':id
export const photo=id=>'v21/cuts/'+shapeKey(id)+(id==='burr'?'.png':'.jpg')

// The front half of a cylinder is shown in section next to the workpiece.
const labels = {
  up: ['Режущая', 'кромка', 'Чистый низ', 'Вверх'],
  down: ['Режущая', 'кромка', 'Чистый верх', 'Вниз'],
  compression: ['Смена', 'спирали', 'Два слоя', 'К центру'],
  tct: ['Стык','ножей','Два слоя','К центру'],
  straight: ['Прямая', 'кромка', 'Древесина', 'В сторону'],
  rough: ['Стружколом', '', 'Древесина', 'Короткая'],
  burr: ['Перекрёстная', 'насечка', 'Композит', 'Мелкая'],
  u: ['U-канавка', '', 'Алюминий', 'Вверх'],
  vf: ['Прямой', 'зуб', 'МДФ', 'В сторону'],
  o: ['Одна', 'канавка', 'Пластик', 'Вверх'],
  alu: ['Широкая', 'канавка', 'Алюминий', 'Вверх'],
  steel: ['Частые', 'кромки', 'Сталь', 'Вверх'],
  ball: ['Сферический', 'торец', 'Рельеф', 'Вверх'],
  v: ['Конус', '', 'Гравировка', 'В сторону'],
  face: ['Сменная', 'пластина', 'Плоскость', 'В сторону'],
  radius: ['Радиус', 'угла', 'Карман', 'Вверх'],
  nonferrous: ['Полировка', 'канавки', 'Цветмет', 'Вверх'],
  plastic: ['Острая', 'кромка', 'Пластик', 'Вверх']
}
const ink = '#292e35', orange = '#f26322'
let serial = 0
const path = (d, fill, attrs='') => `<path d="${d}" fill="${fill}" ${attrs}/>`
const line = (d, color, w=1, attrs='') => path(d, 'none', `stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${attrs}`)
const word = (x,y,t,weight=600,color=ink,size=12) => t ? `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="middle" fill="${color}">${t}</text>` : ''
const gradient = (id,stops,vertical=false) =>
  `<linearGradient id="${id}" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${stops.map(([offset,color])=>`<stop offset="${offset}%" stop-color="#${color}"/>`).join('')}</linearGradient>`

function definitions(prefix, shape) {
  return `<defs>
    ${gradient(prefix+'bar',[[0,'656d77'],[7,'a8afb6'],[24,'e5e9eb'],[35,'ffffff'],[48,'d6dbdf'],[75,'929aa4'],[89,'757d85'],[99,'abb2b8']])}
    ${gradient(prefix+'groove',[[0,'1f252d'],[24,'404954'],[62,'161a20'],[92,'68737f'],[100,'2f363f']])}
    ${gradient(prefix+'edge',[[0,'9da6ad'],[15,'f2f6f9'],[45,'99a5b0'],[74,'68727c'],[97,'e0e4e7']])}
    ${gradient(prefix+'metal',[[0,'e8ebed'],[100,'c8cfd4']],true)}
    ${gradient(prefix+'facet',[[0,'313840'],[76,'8a949b'],[100,'e8edf2']],true)}
    <pattern id="${prefix}burr" width="12" height="16" patternUnits="userSpaceOnUse">
      <path d="M0 8 6 0 12 8 6 16Z" fill="url(#${prefix}facet)" stroke="#222931" stroke-width=".8"/>
      <path d="M0 8 6 0 6 16Z" fill="#e7e9ea" opacity=".44"/>
    </pattern>
    <pattern id="${prefix}hatch" width="7" height="7" patternUnits="userSpaceOnUse">
      <path d="M0 7 7 0" stroke="#84909a" stroke-width=".7"/>
    </pattern>
    <clipPath id="${prefix}shape">${path(shape,'white')}</clipPath>
    <clipPath id="${prefix}top"><rect x="130" y="32" width="60" height="74"/></clipPath>
    <clipPath id="${prefix}bottom"><rect x="130" y="106" width="60" height="43"/></clipPath>
  </defs>`
}

function helical(prefix, pitch, width, height, cuts=false) {
  const curve=y=>`M135 ${y} C139 ${y-height*.32} 181 ${y-height*.68} 185 ${y-height}`
  const band=(y,w)=>curve(y)+`v${w} C181 ${y-height*.68+w} 139 ${y-height*.32+w} 135 ${y+w}Z`
  let result=''
  for(let y=77-pitch; y<210+height; y+=pitch) {
    result+=path(band(y,width),`url(#${prefix}edge)`)
      +path(band(y+width*.58,width*.42),`url(#${prefix}bar)`)
      +line(curve(y+width*.58),'#ffffff',1.3)
      +line(curve(y+width),'#1f262f',1.1)
      +line(curve(y),'#c5ccd4',.85)
    if(cuts) result+=line(curve(y+width*.69),'#252c33',width*.42,'stroke-dasharray=".4 9"')
  }
  return result
}

function flutes(id,prefix) {
  const face=id==='face', v=id==='v'
  const finish=`url(#${prefix}bar)`, groove=`url(#${prefix}groove)`, edge=`url(#${prefix}edge)`
  const within=(zone,body)=>`<g clip-path="url(#${prefix}${zone})">${body}</g>`
  const reverse=body=>`<g transform="translate(320 0) scale(-1 1)">${body}</g>`
  let blade=''
  if (face) {
    blade=path('M127 43H193L212 64H108Z',finish)
      +path('M95 64H225V100H95Z',groove)
      +path('M95 64H225V69H95ZM95 93H225V97H95Z',finish)
      +[96,146,196].map(x=>`<g transform="translate(${x},74)">${path('M0 0H26L29 33H4Z',edge)}${path('M3 12H24L26 34H5Z','#aab3bd','stroke="#333b43"')}${line('M5 33H26','#fff',1.5)}<circle cx="14" cy="23" r="4" fill="#3e4751" stroke="#e2e8eb"/></g>`).join('')
    return blade
  }
  if (v) {
    blade=path('M118 56H179L160 140Z',finish)+path('M179 56H202L160 140Z',groove)
      +line('M179 59 160 140','#fff',1.5)+line('M118 59H202',ink)
  } else if(id==='tct') {
    blade=path('M136 50H184V140H136Z',edge)
    for(const x of [132,154,176]){
      blade+=path(`M${x} 50l12 56 -8 34h-7l8-34 -12-56Z`,finish)
          +line(`M${x} 50l12 56 -8 34`,'#fff',1.5)
    }
    blade+=line('M136 106H184','#434953',1)
  } else if(id==='vf') {
    blade=path('M136 51H160V139H136Z',edge)
      +path('M160 51H170V139H160Z',finish)+line('M160 52V139','#fff',2)
  } else if(id==='straight') {
    blade=path('M136 51H146V139H136ZM163 51H182V139H163Z',edge)
      +path('M146 51H152V139H146ZM162 51H167V139H162Z',finish)+line('M162 53V139','#fff',1.6)
      +line('M152 51V139',ink,1.5)
  } else if(id==='burr') {
    blade=path('M135 44H185V142H135Z',`url(#${prefix}burr)`)
      +path('M135 44H185V142H135Z',finish,'opacity=".21"')
  } else if(id==='compression') {
    const helix=helical(prefix,46,21,47)
    blade=within('top',`<g transform="translate(0 212) scale(1 -1)">${helix}</g>`)+within('bottom',helix)
      +line('M136 106H184','#333945',1)
  } else {
    const [pitch,width,rise]=({
      u:[57,24,64],o:[99,29,57],alu:[62,21,62],plastic:[64,21,64],nonferrous:[58,28,58],
      steel:[42,24,84],rough:[44,16,66],ball:[58,28,58],radius:[48,22,72]
    })[id]||[55,24,55]
    blade=helical(prefix,pitch,width,rise,id==='rough')
    if(id==='down') blade=reverse(blade)
    if(id==='ball') blade+=path('M134 108Q140 137 160 139Q173 125 185 117V144H134Z',edge)
      +line('M135 109Q140 136 160 139Q173 125 185 117','#f4f5f6',1.5)
  }
  return within('shape',path('M110 40H210V142H110Z',groove)+blade)
}

function section(id,prefix,caption) {
  const sheet=['up','down','compression','straight'].includes(id)
  const wood=sheet||['face','v','rough','ball'].includes(id)
  const plastic=['plastic','o'].includes(id)
  const y=id==='face'?109:id==='compression'?77:83
  const outline=({
    ball:'M10 115 Q49 92 79 113T130 130 Q137 127 136 115 A24 24 0 0 0 160 139 V150H10Z',
    v:'M10 83H131.5L160 140V150H10Z',
    face:'M10 109H229V89H309V150H10Z',
    radius:'M10 83H136V130Q136 139 145 139H196V150H10Z'
  })[id]|| (sheet ? `M10 ${y}H136V132H10Z` : 'M10 83H136V139H196V150H10Z')
  let panel=path(outline,wood?'#f1ece5':plastic?'#eef1f3':`url(#${prefix}metal)`,'stroke="#a7aaac" stroke-width=".9"')
  if (sheet) {
    const highlightTop=id==='down'||id==='compression'
    const highlightBase=id==='up'||id==='compression'
    panel+=path(`M10 ${y}H136v7H10Z`,highlightTop?'#414950':'#c1b7ac')
      +path('M10 125H136V132H10Z',highlightBase?'#414950':'#c1b7ac')
      +line(`M10 ${y+12}H136M10 121H136`,'#d3c9bc',.9)
  } else if(id==='burr') {
    panel+=line('M11 88H135 M11 96H135 M11 124H135 M11 132H135 M11 140H136','#979fa6',1)
  } else if(!wood&&!plastic) {
    panel+=path('M11 84H135V96H11ZM11 128H135V138H11Z',`url(#${prefix}hatch)`,'opacity=".58"')
  } else if(plastic) {
    panel+=line('M11 89H135 M11 132H135','#fff',2)
  } else if(id!=='ball') {
    const h=id==='face'?115:90
    panel+=line(`M12 ${h}q27 3 59 0t58 1M12 141q23 -3 59 0t58 1`,'#d3c8b9',1)
  }
  return panel+word(70,id==='face'||id==='ball'?135:id==='compression'?110:113,caption)
}

// Arrowheads remain visible even when animation is disabled.
function arrow(x,y,degrees,length,particles=false) {
  const end=length-9
  const chips=particles ?
    path('M0 -2 4 1 1 4 -2 1ZM5 -7 8 -4 6 -2ZM-7 3 -3 4 -6 7Z',orange):
    line('M-5 -1Q-4 6 2 4T4 -3Q1 -6 -1 -3Q-2 0 1 0',orange,2.1)
  return `<g transform="translate(${x},${y}) rotate(${degrees})">
    ${line(`M0 0H${end+1}`,orange,2.6)}
    ${path(`M${end-1} -5L${length} 0L${end-1} 5Z`,orange)}
    <g transform="translate(${length*.28},-11)"><g class="fz-chip">${chips}</g></g>
    <g transform="translate(${length*.57},11) scale(.82)"><g class="fz-chip fz-chip-alt">${chips}</g></g>
  </g>`
}

function flow(id,direction) {
  let stream
  let x=263, y=57
  if (id==='compression'||id==='tct'){
    stream=arrow(202,52,79,48)+arrow(204,142,-82,32)
      +line('M185 106H222','#8d959e',1,'stroke-dasharray="2 4"')
    x=269; y=99
  } else if(id==='down') {
    stream=arrow(196,74,72,69)
    y=101; x=267
  } else if(id==='face') {
    stream=arrow(232,69,-9,64)
    x=268; y=23
  } else if(id==='straight'||id==='vf'||id==='v'||id==='burr'||id==='rough'){
    stream=arrow(195,92,-10,74,id==='burr'||id==='rough')
    y=37; x=239
  } else {
    stream=arrow(198,105,-73,74)
    x=268; y=60
  }
  return stream+word(x,y,'Стружка',500,ink)+word(x,y+16,direction.toLowerCase(),700,'#ac410f')
}

export function illustration(id,animated=true) {
  id=shapeKey(id)
  if (!Object.hasOwn(atlas,id)) return ''
  const prefix='fza'+(++serial)+'_'
  const [first,second,caption,direction]=labels[id]
  const shape=({
    ball:'M136 50H184V115A24 24 0 0 1 136 115Z',
    v:'M119 58H201L160 140Z',
    face:'M127 43H193L212 64H225V100H95V64H108Z',
    radius:'M136 50H184V130Q184 139 175 139H145Q136 139 136 130Z'
  })[id]||'M136 50H184V139H136Z'
  const [tx,ty]=({
    tct:[136,106],compression:[136,106], straight:[162,68], vf:[160,69], ball:[138,125], face:[109,96],
    v:[137,94],radius:[139,136],down:[150,73],burr:[144,64],rough:[152,61],
    alu:[163,68],o:[155,86],steel:[158,56],plastic:[150,73],nonferrous:[156,86]
  })[id]||[150,72]
  const leader=id==='face'?'M109 96H85V63L79 57':id==='v'?'M137 94H115L98 42H90':ty>93? `M${tx} ${ty}L${tx-14} ${ty}L${tx-14} 42H102` : `M${tx} ${ty}L112 42H101`
  const target=line(leader,'#fff',3.5)+line(leader,ink,1.1)+`<circle cx="${tx}" cy="${ty}" r="3" stroke="#fff" stroke-width="1.4" fill="${ink}"/>`
  const stem=path('M136 52V13L139 10H181L184 13V52Z',`url(#${prefix}bar)`,'stroke="#6e7680" stroke-width=".8"')
    +line('M137 13H183','#e4e7ea',1.1)
    +line('M136 44H184','#7c858e',.8)
    +line('M136 45H184','#e1e7ea',.9)
  const title=atlas[id].name+'. '+atlas[id].why
  const body=id==='v'?stem+path('M136 43H184L201 58H119Z',`url(#${prefix}bar)`):stem
  return `<svg xmlns="http://www.w3.org/2000/svg" class="fz-atlas-svg${animated?' fz-live':''}" width="320" height="160" viewBox="0 0 320 160" font-family="Inter, Arial, sans-serif" role="img" aria-label="${title}">
    ${definitions(prefix,shape)}
    <g stroke="none" stroke-width="1"><rect width="320" height="160" fill="#fff"/>
    ${section(id==='tct'?'compression':id,prefix,caption)}
    ${body}
    ${flutes(id,prefix)}
    ${id==='face'?'':line(shape,ink,.95)}
    ${word(52,second?38:46,first)}${word(52,54,second)}${target}
    ${flow(id==='tct'?'compression':id,direction)}</g>
  </svg>`
}
