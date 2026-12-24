import {fiber,textile,seriesFor,whyFinish} from './composites.mjs'
import {coatCatalog} from './coat-data.mjs'
const field=name=>Object.fromEntries(Object.entries(coatCatalog).map(([key,item])=>[key,item[name]]))
export const coats={unknown:'Не знаю',...field('name'),other:'Другое'}
export const purpose={
  unknown:'Проверьте код на упаковке или найдите артикул в каталоге. Цвет ненадёжен.',
  ...field('purpose'),
  other:'Найдите полное обозначение фрезы и условия применения в каталоге производителя.'
}

// Only flag a mismatch if the reference identifies its tool finish.
// These comparisons do not change the cutting parameters.
export function reference(s) {
  if (s.mode==='own'||coatCatalog[s.coat]?.manual||['u','vf'].includes(s.kind)||s.kind==='straight'&&s.group==='nonferrous'||s.mat==='acp') return ''
  const {group:g,mat:m,kind:k}=s
  const d=Number(String(s.d).replace(',','.')), z=Number(s.z), slot=s.cut==='slot'
  if (s.machine==='rigid'&&g==='steel'&&k==='steel'&&(z===2||z===4&&!slot)) return 'mg'
  if (s.machine==='rigid'&&m==='alu'&&k==='alu'&&z===2) return 'bare'
  if (fiber(s))return seriesFor(s)?.finish||''
  if (g==='plastic'&&['down','o'].includes(k)&&slot&&z===1&&s.coat==='naco'&&m!=='acp'&&[3.175,6.35].includes(d))return 'naco'
  if (!slot&&g==='nonferrous'&&['alu','nonferrous'].includes(k)&&s.coat==='dlc'&&z===1&&['d16','alu','wrought','copper','brass'].includes(m)&&[1,1.5,2,3.175,4,6,8,10].includes(d))return 'dlc'
  if (['unknown','bare','dlc'].includes(s.coat)&&z===1&&[1,1.5,2,3,4,5,6].includes(d)&&
      (['o','alu'].includes(k)&&['alu','d16','wrought'].includes(m)||k==='o'&&['pvc','acrylic','extruded'].includes(m))) return d<=3&&s.coat==='dlc'?'dlc':'bare'
  return ''
}

export function coating(s={}) {
  const c=Object.hasOwn(coats,s.coat)?s.coat:'unknown'
  const g=s.group,m=s.mat
  const alu=['d16','alu','wrought','cast'].includes(m)
  const steelCoat=['altin','tialn','tialsin','naco','mg','tin','ticn'].includes(c)
  if(coatCatalog[c]?.manual){
    const hint='Для этого покрытия введите паспортные данные фрезы в разделе «Свой режим».'
    return {text:purpose[c]+(s.mode==='own'?'':' '+hint),warning:s.mode==='own'?'':hint}
  }
  const ref=reference(s)
  if(fiber(s)||textile(s)){
    const known=whyFinish(s,c)
    return {text:purpose[c]+(known?' '+known:''),warning:c==='other'?'Сверьте покрытие и режим по паспорту фрезы.':''}
  }
  let task='',warning=''
  if (alu) {
    task=m==='cast'?'Кремний в литье ускоряет износ. Сверьте долю Si и назначение фрезы.':
      ['dlc','tac','zrn','tib2','bare'].includes(c)?'Для алюминия важны острая кромка и свободный выход стружки.':
      'Для алюминия часто выбирают полированную фрезу без покрытия, ZrN или DLC.'
    if(['altin','tialn','tialsin','naco','mg'].includes(c)) warning='На алюминии возможен нарост на кромке. Проверьте, что эта серия предназначена для алюминия.'
    if(m==='cast'&&c==='tib2') warning='Для абразивного литья TiB₂ может быстро изнашиваться. Проверьте допуск по кремнию.'
  } else if(g==='nonferrous') {
    task=m==='copper'?'Для вязкой меди ищите острую кромку и гладкую канавку.':'Для латуни и бронзы сверяйте заточку по марке сплава.'
    if(c==='tib2'||steelCoat) warning='Назначение для выбранного сплава нужно подтвердить по артикулу фрезы.'
  } else if(g==='steel') {
    task=m==='inox'?'Для нержавейки проверьте допуск по марке и подвод СОЖ.':'Для стали сверяйте твёрдость и состояние после термообработки.'
    if(['dlc','tac','cvd'].includes(c)) warning='Для фрезерования стали углеродные и алмазные покрытия обычно не подходят. Выберите фрезу для стали.'
    else if(['tib2','zrn'].includes(c)) warning='Такое покрытие чаще применяют на цветных металлах. Для стали нужны данные именно этой фрезы.'
  } else if(g==='carbon') {
    task=['cfrp','gfrp','fr4'].includes(m)?'Волокна быстро изнашивают кромку. Проверьте специальную геометрию для композитов.':'Для текстолита уточните тип волокна и связующего.'
    if(c==='bare') task='На композите чаще проверяйте износ кромки и расслоение края.'
  } else if(g==='plastic') {
    task=m==='acp'?'Проверьте, что фреза подходит и для алюминия, и для полимерной сердцевины.':'Для пластика важны острая кромка и отвод стружки без оплавления.'
    if(steelCoat&&ref!=='naco') warning='Проверьте назначение фрезы для полимера. Жаростойкость покрытия не защищает пластик от перегрева.'
  } else if(g==='wood') {
    task=s.edge==='both'?'За обе облицовки отвечает форма спиралей. Проверьте глубину первого прохода.':
      'Для дерева и плит направление спирали влияет на сколы. Следите за остротой кромки.'
  }
  if(ref&&ref!==c) {
    const spec=ref==='bare'?'без покрытия':ref==='cvd'?'с нанокристаллическим алмазом':'с покрытием '+coats[ref]
    const note='Расчёт для фрезы '+spec+'.'
    if (c==='unknown') task=note+' Сверьте свой инструмент.'
    else warning=[warning,note+' Для другой фрезы введите её паспортные данные.'].filter(Boolean).join(' ')
  }
  if(c==='other'&&!warning) warning='Совместимость с материалом не подтверждена. Проверьте маркировку и данные фрезы.'
  return {text:[purpose[c],task].filter(Boolean).join(' '),warning}
}
