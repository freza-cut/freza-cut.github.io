// Section through an edge. Both drawings use the same sheet and the same tool.
// Tip height and joint height change together. The dashed leader marks the joint.
export const compresses=k=>k==='compression'||k==='tct'
export function pairDrawing(k){
 const straight=k==='tct'
 function cut(x,tip,title){
  const seam=tip-33
  const teeth=straight
    ? `<path fill="#425265" d="M-13 ${seam-43} L10 ${seam-29} V${seam-4} L-13 ${seam-18}Z M-13 ${seam+18}L10 ${seam+3}V${tip-13}L-13 ${tip}Z"/>`
    : `<g stroke="#47586b" stroke-width="8" fill="none">${Array.from({length:5},(_,i)=>`<path d="M-14 ${seam-17-i*19} q5 9 28 17"/>`).join('')}<path d="M-14 ${seam+17} q5 -9 28 -17 M-14 ${seam+36} q5 -9 28 -17"/></g>`
  const arrow=(y,sign)=>`<g stroke="#bc420b" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(-33 ${y})scale(1 ${sign})"><path d="M0 -13 V10 M-5 5L0 10L5 5"/></g>`
  return `<g transform="translate(${x} 0)">
   <text x="0" y="18" text-anchor="middle" fill="#273545" font-size="13" font-weight="600">${title}</text>
   <rect x="-72" y="65" width="144" height="70" fill="#e6d5be" rx="2"/>
   <path stroke="#a68460" stroke-width="5" d="M-72 67.5H72 M-72 132.5H72"/>
   <path fill="none" stroke="#ceb693" d="M-72 84H72M-72 100H72M-72 116H72"/>
   <rect x="-16" y="28" height="${tip-28}" width="32" rx="1" fill="url(#ccSteel)" />
   <clipPath id="cc${x}"><rect x="-14" y="36" width="28" height="${tip-36}"/></clipPath>
   <g clip-path="url(#cc${x})">${teeth}</g>
   <path stroke="#fff" stroke-width="4" d="M-16 ${seam}h33"/>
   <path stroke="#ce490a" stroke-width="2" d="M-16 ${seam}h41"/>
   <circle fill="#ce490a" cx="15" cy="${seam}" r="3.5"/>
   <text fill="#873006" font-size="12.5" font-weight="600" x="29" y="${seam+4}">Стык</text>
   ${arrow(65,1)}${tip>135?arrow(135,-1):''}
  </g>`
 }
 return `<svg class="fz-atlas-svg" viewBox="0 0 332 166" role="img" aria-label="Первый проход. Стык уже под верхним покрытием, кончик внутри листа. Сквозной рез. Кончик выходит снизу, стык остаётся между покрытиями.">
 <defs><linearGradient id="ccSteel"><stop stop-color="#8994a0"/><stop offset=".49" stop-color="#eef2f6"/><stop offset="1" stop-color="#7f8b97"/></linearGradient></defs>
 <path d="M166 8V154" stroke="#dadfe5"/>${cut(82,113,'Первый проход')}${cut(250,144,'Сквозной рез')}</svg>`
}
export function directions(k){
 return `<div class="caption compUse">
 <strong>${k==='tct'?'Два отдельных ножа на разной высоте':'Два встречных участка спирали'}</strong>
 <p>Верхний участок давит вниз, нижний тянет вверх. Можно резать за несколько проходов. Погружать всю фрезу не нужно.</p>
 <ol><li><b>Первый проход.</b> К началу реза по контуру стык должен быть под верхним покрытием. Иначе кончик потянет его вверх и может сколоть.</li>
 <li><b>Сквозной рез.</b> Кончик выходит снизу, стык остаётся между покрытиями. Если стык уйдёт под лист, возможны сколы снизу.</li></ol>
 </div>
 <details class="compLimit"><summary>Где начать и как выбрать глубину</summary>
 <p>Наберите глубину за краем листа или на участке, который потом отрежете. Наклонный вход допустим, если он разрешён для этой фрезы.</p>
 <p>Первый проход должен быть глубже, чем длина нижнего участка плюс толщина верхнего покрытия. Если такой шаг превышает допустимый, выберите фрезу с более коротким нижним участком. Удаляйте стружку из паза.</p>
 ${k==='tct'?'<p>У модели 1+1 ножи перекрываются по высоте. Обе облицовки должны быть вне этой зоны. Для расчёта берите рабочее число зубьев из документации.</p>':''}</details>`
}
