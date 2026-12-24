import {machines} from './mill.mjs'

const examples = {
  light: ['STEPCRAFT D.600 · 20 кг',
    'Настольная рама, тонкие боковины. У D.600 портал движется на роликах по стальным валам.'],
  medium: ['STEPCRAFT M.1000 · 42 кг',
    'Более массивная балка. У M.1000 каретки ходят по профильным рельсам с опорой по всей длине.'],
  heavy: ['BIGZEE PRO ATC · STEPCRAFT Q.408',
    'Напольный станок для целых листов. У PRO ATC сварная рама и зубчатые рейки по X и Y. У Q.408 рельсы 20 мм.'],
  rigid: ['Haas VF‑2',
    'Вертикальный центр для металла. Шпиндель на массивной колонне, деталь жёстко закреплена на подвижном столе.']
}

// Axonometric sketches. X across the front, Y towards the back, Z up.
const steel=['#abbac6','#75899a','#e2ebf1'], dark=['#405368','#293b4e','#677d91']
const orange=['#f07536','#bc4e1b','#ffac6f'], white=['#e6eef4','#9fadb9','#fafcfd']
const xy=(x,y,z)=>[9+x+.55*y,145-.4*y-z].map(n=>Math.round(10*n)/10).join(' ')
const box=(x,y,z,w,d,h,[front,right,top])=>{
  const a=xy(x,y,z+h),b=xy(x+w,y,z+h),c=xy(x+w,y+d,z+h)
  return `<path fill="${front}" d="M${a}h${w}v${h}h-${w}Z"/>
    <path fill="${right}" d="M${b}L${c}v${h}L${xy(x+w,y,z)}Z"/>
    <path fill="${top}" d="M${a}L${xy(x,y+d,z+h)}h${w}L${b}Z"/>`
}
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
function portal(key){
  const heavy=key==='heavy', light=key==='light'
  const z=heavy?44:light?13:18, w=heavy?121:136, d=heavy?165:137
  const post=heavy?13:light?4:10, height=heavy?32:46, beam=z+height
  const t=heavy?21:light?15:23, y=heavy?76:66
  const feet=repeat(heavy?3:2,i=>{
    const at=i*(d-16)/(heavy?2:1)
    return box(2,at,0,13,14,z-7,dark)+box(w-15,at,0,13,14,z-7,dark)
  })
  const table=box(0,0,z-9,w,d,9,heavy?dark:steel)+
    repeat(10,i=>`<path d="M${xy(14+i*(w-28)/9,0,z)}l${.55*d} -${.4*d}" stroke="${heavy?'#aebbc4':'#708799'}" stroke-width="${heavy?1:2.1}"/>`)+
    (heavy?repeat(14,i=>`<path d="M${xy(12,7+11*i,z)}h${w-24}" stroke="#aebbc4"/>`):'')
  const carriage=box(1,y,z,post,t,height+t,orange)+box(post+1,y+2,beam,w-2*post-2,t-3,t,steel)+
    repeat(2,i=>box(post+1,y,beam+3+i*(t-8),w-2*post-2,2,2,dark))+
    box(w-post-1,y,z,post,t,height+t,orange)+box(w,y+3,beam+3,11,t-6,t-6,dark)
  const drive=light?
    repeat(2,i=>`<circle cx="${w+14+.55*(y+5+10*i)}" cy="${145-.4*(y+5+10*i)-z+1}" r="4.5" fill="#364959" stroke="#cfd8e0" stroke-width="1.8"/>`):
    box(w-2,y-4,z-5,7,t+8,9,dark)
  const spindle=box(47,y-9,z+14,28,10,beam+t-z-4,dark)+box(52,y-7,beam+t+10,17,7,9,dark)+
    box(51,y-22,z+19,20,14,height+t-15,white)+box(51,y-22,z+23,20,14,5,orange)+
    box(56,y-18,z+10,10,9,9,dark)+box(60,y-15,z+3,2,3,7,steel)
  const stand=heavy?
    box(2,1,5,w-6,d-4,27,steel)+box(6,0,9,w-12,1,18,dark)+box(0,0,31,w,d,6,orange)+
    repeat(3,i=>box(w-4,i*(d-15)/2,4,6,14,28,dark))+
    repeat(5,i=>box(13+i*19,-2,14,9,3,5,steel)):''
  return feet+stand+table+box(0,0,z,8,d,3,dark)+box(w-8,0,z,8,d,3,dark)+carriage+drive+spindle
}
function center(){
  return box(9,2,1,148,82,17,dark)+box(0,0,14,157,86,86,white)+box(43,24,100,73,48,14,white)+
    box(0,-1,89,158,3,7,orange)+box(7,-2,23,116,2,60,dark)+
    repeat(2,i=>box(10+i*56,-3,25,54,2,56,['#446276','#324c5d','#688d9d']))+
    box(47,-5,59,37,2,21,steel)+box(59,-5,50,13,2,9,white)+box(64,-5,44,3,2,6,dark)+
    box(20,-5,27,90,2,7,steel)+box(37,-5,34,55,2,6,dark)+box(49,-5,37,32,2,5,white)+
    box(64,-7,21,3,3,64,white)+repeat(2,i=>box(59+10*i,-8,41,3,2,19,steel))+
    box(139,-12,65,6,14,22,dark)+box(129,-17,35,35,8,46,dark)+
    box(133,-18,61,27,1,16,['#8ec6cd','#538992','#cce4e7'])+
    repeat(4,i=>box(133,-18,56-i*4,18,1,2,white))+box(154,-19,44,6,1,6,orange)+
    box(140,11,100,4,5,13,dark)+box(139,10,113,6,7,7,orange)
}
function example(key,selected){
  const [model,description]=examples[key]
  const sketch=key==='rigid'?center():portal(key)
  return `<div class="machineExample">
    <svg viewBox="0 0 240 154" role="img" aria-label="${machines[key]} · схема" stroke="#263647" stroke-linejoin="round" stroke-width=".65">
      <ellipse cx="116" cy="118" rx="108" ry="26" fill="#dce3e9" stroke="none"/>${sketch}
    </svg>
    <div>${selected?'':`<strong>${machines[key]}</strong>`}<b>${model}</b><p>${description}</p></div>
  </div>`
}
export function machineGuide(s){
  const current=Object.hasOwn(examples,s.machine)?s.machine:'light'
  return `<section class="machineGuide" aria-label="Примеры конструкций станков">
    ${example(current,true)}
    <details>
      <summary>Как отличить станки</summary>
      <p>Сравните раму, балку и направляющие. По весу, мощности или контроллеру жёсткость не определить. При сомнениях выбирайте менее жёсткий вариант.</p>
      ${Object.keys(examples).filter(k=>k!==current).map(k=>example(k,false)).join('')}
    </details>
  </section>`
}
