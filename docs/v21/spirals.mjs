// Only the listed diameters, in mm. Feed and ramp columns are paired.
// Solid-Carbide-Spektra-Spiral-Plunge-2-3-Flute v27 p.2, v29 p.1.
// [D, Z, direction, wood/ply feed, ramp, MDF/laminate feed, ramp]
const metric = [
  [1.5, 2, 'down', 1800, 900, 2700, 1300],
  [3,   2, 'both', 3700, 1800, 4600, 2300],
  [5,   2, 'down', 4600, 2300, 5500, 2700],
  [6,   2, 'both', 4600, 2300, 5500, 2700],
  [12,  2, 'down', 5100, 2500, 8900, 4500],
  [6,   3, 'down', 6900, 2300, 8300, 2800]
] // mm/min
const inch = [
  [0.79375, 2, 'down', 35, 17.5, 70, 35],
  [1.5875,  2, 'both', 70, 35, 105, 52.5],
  [2.38125, 2, 'down', 80, 40, 160, 80],
  [3.175,   2, 'both', 145, 72.5, 180, 90],
  [4.7625,  2, 'both', 180, 90, 215, 107.5],
  [6.35,    2, 'both', 180, 90, 215, 107.5],
  [9.525,   2, 'both', 230, 115, 390, 195],
  [12.7,    2, 'both', 200, 100, 350, 175],
  [0.5842,  3, 'up',   55, 27.5, 110, 55],
  [3.175,   3, 'both', 215, 72, 270, 90],
  [6.35,    3, 'both', 270, 90, 325, 109],
  [9.525,   3, 'down', 345, 115, 580, 195],
  [12.7,    3, 'both', 300, 100, 500, 167],
  [19.05,   3, 'down', 330, 110, 360, 120]
] // IPM

// Solid-Carbide-Spektra-Compression-Spirals v26 p.1, Z2.
// The source explicitly groups the metric and imperial tool diameters.
const compression = [
  [[3, 3.175],         40, 80],
  [[4.7625],           80, 160],
  [[6, 6.35, 7.9375, 8], 110, 220],
  [[9.525, 10],       200, 400],
  [[12, 12.7],        280, 400]
] // IPM, ramp is exactly half in every Z2 row

// Compression chart v26, Z3. D in mm, paired feed/ramp in IPM for wood/ply and MDF/laminate.
// These are the actual rounded ramp columns. Do not divide the Z2 feed by a new Z.
const compression3=[
  [[3.175],80,27,160,54],
  [[6,6.35,8],170,57,330,110],
  [[9.525],300,100,400,133],
  [[12,12.7],350,117,450,150]
]
const mmPerMinute = ipm => ipm * 254 / 10

export function spiralRow(s,d,z) {
  if (s.group && s.group !== 'wood') return null
  const panel = ['mdf','ldsp','hpl'].includes(s.mat)
  if (!panel && !['ply','soft','hard','dense'].includes(s.mat)) return null
  if (!['unknown','naco'].includes(s.coat ?? 'unknown')) return null
  const material = panel ? 'МДФ и ламинат' : s.mat === 'ply' ? 'фанера' : 'древесина'
  if (s.kind === 'compression' && z === 3 && s.coat==='naco') {
    const row=compression3.find(([sizes])=>sizes.includes(d))
    if(!row)return null
    const i=panel?3:1
    return {n:18000,f:mmPerMinute(row[i]),ap:d,ratio:row[i+1]/row[i],
      source:'Компрессионная Z3 · '+material,
      notice:'Только для цельнотвердосплавной серии Z3 с nACo. Сверьте параметры вашей фрезы и высоту перехода.'}
  }
  if (s.kind === 'compression' && z === 2) {
    const row = compression.find(([sizes]) => sizes.includes(d))
    if (!row) return null
    return {n:18000, f:mmPerMinute(row[panel ? 2 : 1]), ap:d, ratio:0.5,
      source:'Компрессионная Z2 · ' + material,
      notice:'Сверьте покрытие nACo и высоту перехода между спиралями у своей цельнотвердосплавной фрезы.'}
  }
  if (!['up','down'].includes(s.kind)) return null
  const matches = ([size,teeth,dir]) => d === size && z === teeth && (dir === 'both' || dir === s.kind)
  const metricRow = metric.find(matches)
  const row = metricRow || inch.find(matches)
  if (!row) return null
  const i = panel ? 5 : 3
  const f = metricRow ? row[i] : mmPerMinute(row[i])
  const dir = s.kind === 'up' ? 'вверх' : 'вниз'
  return {n:18000, f, ap:d, ratio:row[i+1] / row[i],
    source:'Спираль ' + dir + ' Z' + z + ' · ' + material,
    notice:d < 2.4
      ? 'Для тонкой твердосплавной серии с nACo проверьте биение из-за риска поломки.'
      : 'Перед пробой сверьте режим с паспортом своей фрезы — расчёт дан для цельнотвердосплавной серии с nACo.'}
}
