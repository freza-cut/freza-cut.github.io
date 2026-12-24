// Bibliography for repository checks. No external links in the calculator.
export const sources={
 "speeds":["Расчёт оборотов по группам","Условия выбора и ссылки на первоисточники","https://github.com/freza-cut/freza-cut.github.io/blob/main/tests/speeds.md"],
 "baseline": [
  "Расчётные ориентиры",
  "Источники и допущения по каждому семейству вместо универсальной карты",
  "https://github.com/freza-cut/freza-cut.github.io/blob/main/tests/baselines.md"
 ],
 "mill": [
  "Sandvik · фрезерование",
  "Формулы n, Vc, Vf и эффективное число зубьев.",
  "https://cdn.sandvik.coromant.com/files/sitecollectiondocuments/services/metal-cutting-e-learning/formulas-and-definitions/formulas-and-deinitions-for-milling-metric-enu.pdf#page=1"
 ],
 "drill": [
  "Sandvik · сверление",
  "fn в мм/об. Не умножайте на число кромок.",
  "https://cdn.sandvik.coromant.com/files/sitecollectiondocuments/services/metal-cutting-e-learning/formulas-and-definitions/formulas-and-deinitions-for-drilling-metric-enu.pdf#page=1"
 ],
 "step": [
  "STEPCRAFT · группы",
  "Средние Vc и fz. Паз по аналогии с D/M/Q, боковой рез до 0,25D при ap = D. Подбор класса и интерполяция — оценка.",
  "https://www.stepcraft-systems.com/en/services/milling-parameters"
 ],
 "esa": [
  "ESATEC · Nut / Kontur",
  "Сверьте спираль вверх, материал, хвостовик и покрытие. Нижняя пара диапазона или табличные n и F. Предельные ap и ae не гарантируют жёсткость.",
  "https://esatec-tools.de/schnittdaten"
 ],
 "ns": [
  "NS TOOL · Vol. 21",
  "MSE230 D-034, MSE430 D-052–053 только сбоку, AL3D-2 D-118–119 только A2017/5052/7075.",
  "https://www.ns-tool.com/en/download/pdf/CATALOG_Vol21_2408_1_EN.pdf?pi_content=61719230a01fc207036d97e1365e77873482361b947b3b592aa3038af70610c9"
 ],
 "straight": [
  "Amana · прямые TCT",
  "18 000 об/мин. По артикулу, диаметру, Z и материалу. Глубина таблицы D. Для МДФ исключены противоречивые строки 45100, 45102 и 45104.",
  "https://www.amanatool.com/pub/media/productattachments/Carbide-Tipped-Straight-Plunge-Speed-Chart_v6.pdf"
 ],
 "shopbot": [
  "ShopBot · Onsrud 48-005",
  "Стр. 9–11. Прямая с V-канавкой, Ø6,35 мм, Z1. Твёрдая древесина и МДФ на стр. 10, ЛДСП на стр. 11. Стартовые обороты ShopBot и нижняя граница подачи на зуб для глубины 1D. Ширину паза подтвердите отдельно.",
  "https://shopbottools.com/wp-content/uploads/2024/01/FeedsandSpeeds.pdf#page=10"
 ],
 "insert": [
  "Amana · V со сменной пластиной",
  "RC-1141 и RC-1148-M. Одна кромка, подача по наклонной отдельно.",
  "https://www.amanatool.com/pub/media/productattachments/Insert-V-Groove-Speed-Chart-v16.pdf"
 ],
 "idc": [
  "IDC · настольный портал",
  "Вторичная копия, ориентир для мягкого дерева, только указанные V и сферы (стр. 26–27). Сверьте со своей карточкой.",
  "https://community.carbide3d.com/uploads/short-url/fwPIYiWQNjUx8eEwsA7qmYiLMxv.pdf#page=27"
 ],
 "metric": [
  "Amana Spektra · метрические",
  "Страница 2. Метры в минуту умножены на 1000. Сверьте колонку направления и Z.",
  "https://www.amanatool.com/pub/media/productattachments/Solid-Carbide-Spektra-Spiral-Plunge-2-3-Flute-v27.pdf#page=2"
 ],
 "inch": [
  "Amana Spektra · дюймовые",
  "Подача и рампа в IPM, множитель 25,4. Только указанные направления и Z.",
  "https://www.amanatool.com/pub/media/productattachments/Solid-Carbide-Spektra-Spiral-Plunge-2-3-Flute-v29.pdf"
 ],
 "comp": [
  "Amana · компрессионные",
  "Z2 и Z3, отдельные столбцы Ramp Down. Сверьте переход спиралей.",
  "https://www.amanatool.com/pub/media/productattachments/Solid-Carbide-Spektra-Compression-Spirals-v27.pdf"
 ],
 "zrn": [
  "Amana · O ZrN",
  "Алюминий, Z1. Нижняя граница IPM, глубина D.",
  "https://www.amanatool.com/pub/media/productattachments/ZrN-Aluminum-O-Flute-Speed-Chart-v17.pdf"
 ],
 "poly": [
  "Amana · O Spektra",
  "Пластик, Z1. Сверьте полимер и артикул. Глубина D.",
  "https://www.amanatool.com/pub/media/productattachments/Spektra-Plastic-O-Flute-Speed-Chart-v18.pdf"
 ],
 "bare": [
  "Amana · 10 кромок",
  "Без покрытия, только полный паз CFRP или GFRP. Взяты IPM и RPM одной ячейки.",
  "https://www.amanatool.com/pub/media/productattachments/Carbon-Graphite-Panel-Cutting-Speed-Chart-v8.pdf"
 ],
 "nano": [
  "Amana · 10 кромок nACo",
  "Только отмеченные артикулы K, полный паз. Проверяйте доступную подачу.",
  "https://www.amanatool.com/pub/media/productattachments/Spektra-Carbon-Graphite-Panel-Cutting-Speed-Chart-v14.pdf"
 ],
 "kor": [
  "KORLOY · CCR2000",
  "Стр. 8 и 10. Черновой боковой проход 0,35D. Для паза GFRP шаг не указан. Производитель рекомендует мокрый рез.",
  "https://korloy.com/en/ebook/2018%20Technews_Composite%20Router%20Endmill%28EM%29/assets/contents/download.pdf#page=8"
 ],
 "core": [
  "CoreHog · CFRP-002",
  "Только Burr Style Downcut по сплошному ламинату. Боковой рез 0,5D или паз D. Покрытие таблица не задаёт.",
  "https://harveyperformance.widen.net/content/m69swyxe9j/pdf/CoreHog_SF_CFRP-002.pdf?u=jxyqrz"
 ],
 "hss": [
  "Europa · HSS",
  "Копия каталога, с. 114. Групповой ориентир для перечисленных HSS, 820601, 0000, 0001, 820801, 820901, 821001 и 0162. Проверьте группу и твёрдость.",
  "https://www.casa.co.nz/Equipment/Tools/Cutters/Clarkson-Cat-EuropaStandard_154p.pdf#page=114"
 ],
 "gold": [
  "Goldex 811505",
  "Копия карты Worm Pattern. Только для этого исполнения, до Ø13,5.",
  "https://www.engineeringsupplies.co.uk/user/pdfs/811505%20cutting%20data.pdf"
 ],
 "extra": [
  "Справочник A262",
  "Копия таблицы по VDI для D2107, D1107, D2105, DL105, D1105, D1125, D2104, D1121 и DL109. Нижняя граница fn, между точками оценка. Не продолжение паспортной серии.",
  "https://www.piekarz.pl/pdf/48925/#page=5"
 ],
 "osg": [
  "OSG · композиты",
  "D-STAD, D-DAD и другие специальные серии. Их числа не применяются к обычным свёрлам.",
  "https://www.osg.co.jp/media_dl/flier/file/n_97.pdf"
 ],
 "datron": [
  "DATRON · справочник",
  "Подбирайте по артикулу и направлению спирали. Используйте «Свой режим».",
  "https://www.datron.de/fileadmin/dokumente/broschueren/tools/german/DATRON_Schnittdatenhandbuch_Prosp_DE_EN.pdf#page=70"
 ],
 "izar": [
  "IZAR · 1012",
  "Для меди и латуни. Отдельное исполнение для ручного ввода, вне таблицы HSS.",
  "https://www.izartool.com/images/stories/virtuemart/product/1012_ind.pdf"
 ],
 "dust": [
  "OSHA · композиты",
  "Местный отсос, защита от пыли и оценка рисков по составу.",
  "https://www.osha.gov/otm/section-3-health-hazards/chapter-1"
 ],
 "entry": [
  "Sandvik · врезание",
  "Предел угла и подачу определяет изготовитель.",
  "https://www.sandvik.coromant.com/en-us/knowledge/milling/milling-holes-cavities-pockets/ramping"
 ],
 "plast": [
  "Ensinger · полимеры",
  "Совместимость жидкостей, тепло и деформация.",
  "https://www.ensingerplastics.com/-/media/ensinger/files/document-teaser-files/brochures/shapes/xxold-machining-guidelines-semi-finished-plastics-en.pdf#page=13"
 ],
 "wood": [
  "HSE · древесная пыль",
  "Требования к удалению пыли.",
  "https://www.hse.gov.uk/woodworking/wooddust.htm"
 ]
}
