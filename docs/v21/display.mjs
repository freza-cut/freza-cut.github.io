const $=id=>document.getElementById(id)
const fmt=(n,p=9)=>n.toLocaleString('ru-RU',{maximumFractionDigits:p,useGrouping:true}).replace(/\u00a0/g,'\u202f')
const unit=(value,u)=>`<strong>${value} <small>${u}</small></strong>`
const fraction=(a,b)=>`<span class="frac"><span>${a}</span><span>${b}</span></span>`
const block=(label,result,expr,sub)=>`<section class="equation"><div><h3>${label}</h3>${result}</div><div class="expression">${expr}</div><div class="substitution">${sub}</div></section>`
const times=' × '
export function limitBlock(c){
 const factor=c.drilling?'π':'3,14'
 return block('Предел шпинделя',unit(fmt(c.n),'об/мин'),
  'n = min('+fmt(c.target,3)+' ; '+fmt(c.maxRpm)+')',
  'Скорость резания при этом режиме<br>'+fraction(factor+' × '+fmt(c.d)+' × '+fmt(c.n),'1000')+' ≈ '+fmt(c.actual,3)+' м/мин')
}
export {block,unit,fraction}
