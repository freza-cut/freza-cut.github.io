export function readLength(input){
 const s=String(input??'').trim().replace(',','.')
 if(!s) return null
 return /^(?:[0-9]+[.]?[0-9]*|[.][0-9]+)$/.test(s)?Number(s):NaN
}
export function parseMaxRpm(text){
 const value=String(text??'').trim()
 if(!/^(?:\d+|\d{1,3}(?:[ \u202f\u00a0]\d{3})+)$/.test(value))return NaN
 const n=Number(value.replace(/\s/g,''))
 return Number.isSafeInteger(n)&&n>0?n:NaN
}
export function spindle(target,maxRpm){
 if(maxRpm!==null&&(!Number.isSafeInteger(maxRpm)||maxRpm<=0))return {badLimit:true}
 const n=maxRpm===null?target:Math.min(target,maxRpm)
 return {n,target,maxRpm,limited:n<target}
}
