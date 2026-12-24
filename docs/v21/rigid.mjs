// NS TOOL · Endmill Catalog Vol. 21 (English), standard conditions only.
// Keep the catalogue rpm and table feed together. Neither is rounded from Vc.

// MSE230 · D-034. D (mm), then n (rpm), F side, F slot (mm/min)
// for S50C, followed by the same triplet for SCM / SKD / SUS.
const steel2 = [
  [0.1, 50000, null, 25, 50000, null, 15],
  [0.2, 50000, null, 40, 50000, null, 25],
  [0.3, 50000, 100, 50, 50000, 90, 35],
  [0.4, 50000, 150, 75, 47700, 130, 50],
  [0.5, 41400, 170, 85, 38200, 130, 50],
  [0.8, 25900, 210, 100, 23900, 150, 55],
  [1, 20700, 210, 100, 19100, 150, 55],
  [1.5, 13800, 210, 100, 12700, 150, 55],
  [2, 10300, 210, 100, 9500, 170, 60],
  [2.5, 8300, 250, 120, 7600, 180, 65],
  [3, 6900, 280, 140, 6400, 190, 70],
  [3.5, 5900, 300, 150, 5500, 190, 70],
  [4, 5200, 310, 160, 4800, 190, 70],
  [5, 4100, 330, 160, 3800, 230, 75],
  [6, 3400, 340, 170, 3200, 260, 85],
  [7, 3000, 330, 170, 2700, 240, 80],
  [8, 2600, 310, 160, 2400, 240, 80],
  [9, 2300, 300, 150, 2100, 230, 80],
  [10, 2100, 290, 150, 1900, 230, 75],
  [11, 1900, 290, 140, 1700, 220, 75],
  [12, 1700, 270, 140, 1600, 220, 75]
]

// MSE430 · D-052–053. Standard side milling only.
// D, n S50C, F S50C, n SCM / SKD / SUS, F SCM / SKD / SUS.
const steel4 = [
  [1, 20700, 330, 19100, 210],
  [2, 10300, 330, 9600, 270],
  [3, 6900, 440, 6400, 320],
  [4, 5200, 500, 4800, 380],
  [5, 4100, 520, 3800, 380],
  [6, 3400, 540, 3200, 380],
  [7, 3000, 530, 2700, 380],
  [8, 2700, 520, 2400, 380],
  [9, 2300, 480, 2100, 380],
  [10, 2100, 470, 1900, 380],
  [12, 1700, 440, 1600, 380],
  [14, 1500, 430, 1400, 360],
  [15, 1400, 430, 1300, 350],
  [16, 1300, 420, 1200, 330],
  [18, 1150, 400, 1100, 330],
  [20, 1050, 400, 1000, 330]
]

// AL3D-2 · D-118–119. A2017, A5052, A7075 only.
// D, n side, F side, n slot, F slot.
const aluminium2 = [
  [1, 20000, 400, 20000, 300],
  [1.5, 20000, 500, 20000, 400],
  [2, 20000, 600, 20000, 400],
  [2.5, 20000, 700, 20000, 500],
  [3, 20000, 900, 20000, 600],
  [4, 20000, 1000, 19000, 750],
  [5, 20000, 1200, 15500, 750],
  [6, 17500, 1400, 12500, 750],
  [7, 15000, 1500, 11000, 800],
  [8, 13000, 1600, 9600, 800],
  [9, 11700, 1600, 8500, 800],
  [10, 10500, 1700, 7600, 850],
  [11, 9600, 1700, 6900, 850],
  [12, 8800, 1700, 6400, 900]
]

const grade = new Map([
  ['steel', 'Углеродистая сталь S50C'],
  ['alloy', 'Легированные стали SCM и SKD до закалки'],
  ['inox', 'Нержавеющие стали группы SUS']
])

// Look up exact catalogue diameters only. ap and ae are returned in mm.
export function rigid(mat, d, z, side) {
  if (typeof side !== 'boolean') return null
  if (mat === 'alu' && z === 2) {
    const row = aluminium2.find(([diameter]) => diameter === d)
    if (!row) return null
    return {
      n: row[side ? 1 : 3],
      f: row[side ? 2 : 4],
      ae: side ? d * 0.2 : d,
      ap: side ? d * 1.5 : d,
      vcMin: 0,
      source: 'AL3D-2 · с. D-118–119',
      notice: 'Сплавы A2017, A5052 и A7075. Фреза без покрытия. Длина режущей части равна трём диаметрам. Нужны жёсткий станок и точный патрон. Рекомендуется водосмешиваемая СОЖ.'
    }
  }
  if (!grade.has(mat)) return null
  const notice = grade.get(mat) + '. Фреза с покрытием MG и спиралью 30°. Для жёсткой установки с СОЖ.'
  const carbon = mat === 'steel'
  if (z === 2) {
    const row = steel2.find(([diameter]) => diameter === d)
    if (!row) return null
    const offset = carbon ? 1 : 4
    const f = row[offset + (side ? 1 : 2)]
    if (f === null) return null
    const width = d < 1 ? 0.05 : d <= 2.5 ? 0.07 : d <= 6 ? 0.10 : 0.15
    const slotDepth = d < 0.5 ? 0.05 : d < 1.5 ? 0.10 : d < 4 ? 0.35 : 0.50
    return {
      n: row[offset], f,
      ae: side ? d * width : d,
      ap: d * (side ? 1.5 : slotDepth),
      // The catalogue itself uses 50,000 rpm for Ø0.1–0.3 even though
      // Vc is below the general range. Keep the explicit row and scale F with n.
      vcMin: d<=.3 ? 0 : 50,
      source: 'MSE230 · с. D-034',
      notice
    }
  }
  if (z === 4 && side) {
    const row = steel4.find(([diameter]) => diameter === d)
    if (!row) return null
    return {
      n: row[carbon ? 1 : 3],
      f: row[carbon ? 2 : 4],
      ae: d * (d <= 2 ? 0.05 : d <= 6 ? 0.10 : 0.15),
      ap: d * 1.5,
      vcMin: carbon ? 60 : 50,
      source: 'MSE430 · с. D-052–053',
      notice
    }
  }
  return null
}
