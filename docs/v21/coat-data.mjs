// The label on a tool can be a chemistry, a family or a manufacturer's trade name.
// A source here documents the coating, never a speed/feed conversion.
const harvey=['Harvey Tool','https://www.harveytool.com/resources/tool-coatings']
const ns=['NS TOOL','https://us.ns-tool.com/en/products/product_information/nstool_original_coating/']
const balzers=['Oerlikon Balzers · с. 4–5','https://www.oerlikon.com/ecoma/files/HQ189EN_CUTTING-TOOLS_Overview.pdf?download=1#page=4']
const guhring=['Gühring','https://guhring.com/Coatings']
const osg=url=>['OSG',url]
const row=(name,code,examples,purpose,[source,url],badge=false)=>({name,code,examples,purpose,source,url,badge})
const guide=(...args)=>row(...args,true)
export const coatCatalog={
 bare:row('Без покрытия','Без слоя','Острые фрезы по алюминию, латуни и пластикам','Для вязких материалов нужны гладкие канавки, чтобы стружка свободно выходила.',['ESATEC','https://esatec-tools.de/schnittdaten']),
 dlc:row('DLC','DLC','Алюминий и другие цветные металлы','Алмазоподобный углерод снижает трение и налипание. Проверьте по артикулу, подходит ли фреза для вашего сплава.',ns),
 tac:row('ta-C','ta-C','Алюминий, медные сплавы и дерево','Твёрдый вариант DLC без водорода. Тонкий слой сохраняет остроту кромки. Пример — BALINIT MAYURA.',balzers),
 zrn:row('ZrN','ZrN','Цветные металлы','Нитрид циркония помогает стружке скользить и замедляет износ. У однозубой фрезы по алюминию сверьте направление спирали.',harvey),
 tib2:row('TiB₂','TiB₂','Алюминиевые сплавы, склонные к налипанию','К дибориду титана меньше липнет алюминий. Для абразивного литья с высоким содержанием кремния проверьте стойкость фрезы.',harvey),
 altin:row('AlTiN','AlTiN','Инструментальные и нержавеющие стали','Нитрид алюминия и титана остаётся твёрдым при нагреве. Серию Harvey C3 не рекомендуют для сплавов алюминия.',harvey),
 tialn:row('TiAlN','TiAlN','Стали и жаропрочные сплавы','Нитрид титана и алюминия защищает кромку при нагреве. Состав и структура зависят от серии.',guhring),
 tialsin:row('TiAlSiN','TiAlSiN','Закалённые стали и никелевые сплавы','Покрытие с кремнием для работы при нагреве и сильном износе. Пример — многослойное Gühring Signum.',guhring),
 tin:row('TiN','TiN','Фрезы общего назначения по стали','Нитрид титана снижает износ при умеренном нагреве. Золотистый цвет сам по себе не подтверждает состав.',harvey),
 ticn:row('TiCN','TiCN','Фрезерование с охлаждением','Карбонитрид титана защищает от износа. Gühring рекомендует умеренную скорость резания и охлаждающую жидкость.',guhring),
 crn:row('CrN','CrN','Медь и медные электроды','Нитрид хрома уменьшает налипание меди на кромку. Пример — серия CRN Mitsubishi Materials.',['Mitsubishi Materials','https://mmte-mediastore.net/download/B003%20CRN/B003E%20CRN%20ENGLISH.pdf#page=2']),
 cvd:row('Алмазное · CVD','CVD','Композиты и графит','Слой алмаза на твёрдом сплаве. Тонкий слой лучше сохраняет остроту, толстый дольше служит. PCD обозначает сам материал режущей части.',harvey),
 amorphous:guide('Amorphous Diamond · C4','C4','Harvey Tool · медь, латунь, кремнистый алюминий','Аморфная углеродная плёнка скругляет кромку меньше, чем кристаллический алмаз. Для стали не подходит.',harvey),
 cvd4:guide('CVD Diamond · 4 мкм','4 мкм','Harvey Tool · композиты и графит','Тонкий слой алмаза защищает от абразивного износа. На микрофрезах проверяйте радиус кромки и толщину слоя.',harvey),
 cvd9:guide('CVD Diamond · 9 мкм','9 мкм','Harvey Tool · композиты и графит','Толстый слой алмаза для сильного абразивного износа. Перед чистовым резом проверьте остроту кромки.',harvey),
 alcrn:guide('AlCrN','AlCrN','Стали, в том числе нержавеющие','Нитрид алюминия и хрома защищает кромку при нагреве. Пример — BALINIT ALCRONA EVO.',balzers),
 tisin:guide('TiSiN','TiSiN','Стали, в том числе нержавеющие','Нитрид титана и кремния есть на фрезах GARANT Master UNI. Для паза и бокового реза у них разные подачи.',['Hoffmann Group · GARANT','https://cdn.hoffmann-group.com/dsh/en-GB/dsh_en-gb_2986370.pdf']),
 altisin:guide('AlTiSiN','AlTiSiN','Термообработанные стали','Слой с алюминием, титаном и кремнием защищает от износа. Пример — KORLOY H Endmill для твёрдых деталей.',['KORLOY','https://www.korloy.com/en/prdinfo/view.do?id_product=137']),
 durana:guide('AlTiN/TiSiXN','DR / TF','Закалённые и нержавеющие стали','Такое покрытие есть у двух серий Oerlikon. Для твёрдой стали проверьте BALINIT DURANA, для нержавейки — TISAFLEX.',balzers),

 // Trade names stay separate from chemical formulas and from one another.
 latuma:guide('BALINIT LATUMA','LM','Oerlikon · обработка стали','Слой на основе AlTiN для фрез и сменных пластин. Подбирайте режим по твёрдости стали.',['Oerlikon Balzers','https://www.oerlikon.com/ecoma/files/HQ126EN_BALINIT-LATUMA.pdf?download=true#page=2']),
 optura:guide('BALINIT OPTURA','OT','Oerlikon · сверление и развёртывание стали и чугуна','Жаростойкий слой на основе TiAlN. Для фрезерования стали производитель указывает другие серии.',balzers),
 alcronos:guide('BALIQ ALCRONOS','ALC','Oerlikon · инструментальные стали','Для микрофрез по стали. Слой AlCrN помогает сохранять кромку при нагреве. Контролируйте биение.',balzers),
 altinos:guide('BALIQ ALTINOS','ALT','Oerlikon · нержавеющие стали','Слой на основе AlTiN для микрофрез по нержавейке. На вязких марках следите за отводом стружки.',balzers),
 tisinos:guide('BALIQ TISINOS PRO','TSP','Oerlikon · закалённые и нержавеющие стали','Слой на основе AlTiSiN выдерживает нагрев. У закалённой детали проверьте твёрдость.',balzers),
 baldcomp:guide('BALDIA COMPOSITE','CS','Oerlikon · волокнистые композиты и алюминий с высоким содержанием кремния','Для алюминия с долей кремния выше 12 %. Для композитов производитель отдельно указывает микрофрезы.',balzers),
 baldvar:guide('BALDIA VARIA','CV','Oerlikon · многослойные композиты и графит','Алмазный слой для абразивных материалов. Проверьте, подходит ли фреза для каждого слоя детали.',balzers),
 baldct:guide('BALDIA COMPACT','CT','Oerlikon · графит и керамика','Алмазное покрытие для твёрдых абразивных материалов. Для волокнистых композитов нужны другие серии.',balzers),
 naco:row('nACo','nACo','PLATIT · нанокомпозитное покрытие','Есть на фрезах по стали и некоторых фрезах по дереву, пластику и композитам. Для каждого материала нужна своя заточка.',['PLATIT','https://www.platit.com/media/filer/2023/2023_naco.pdf']),
 nacro:guide('nACRo · AlCrSiN','nACRo','PLATIT · дерево и кремнистый алюминий','Верхний слой AlCrSiN защищает от износа, под ним расположены AlCrN и CrN. Для литья проверьте долю кремния.',['PLATIT','https://www.platit.com/media/filer/2026/2026_nacro.pdf']),
 mg:row('MG · MUGEN','MG','NS TOOL · сталь и медь','Основа — TiAlN. Для стали сверьте модель фрезы (MSE230 или MSE430). У других серий MUGEN свои режимы.',ns),
 mgpremium:guide('MUGEN Premium','Premium','NS TOOL · закалённая сталь','Покрытие с повышенной стойкостью к окислению. Перед выбором проверьте твёрдость детали и серию фрезы.',ns),
 mgplus:guide('MUGEN Premium Plus','Plus','NS TOOL · сталь 45–70 HRC','Защищает от окисления и износа, замедляет рост трещин. Допустимая твёрдость зависит от модели фрезы.',ns),
 mgmicro:guide('MUGEN Micro','Micro','NS TOOL · микрофрезы','Покрытие на основе TiAlN для фрез диаметром до 0,1 мм. Берите режим из таблицы для своей микрофрезы.',ns),
 mpx:guide('MPX','MPX','NS TOOL · закалённая SUS420J2','Для закалённой нержавеющей стали SUS420J2. По другим маркам уточните рекомендации производителя.',ns),
 tinano:guide('Ti Nano','C10','Harvey Tool · нержавеющие и закалённые стали','Покрытие на основе титана выдерживает нагрев. Нужны жёсткое крепление и работа без вибраций.',harvey),
 tihard:guide('Ti Hard Nano','C12','Harvey Tool · закалённые стали','Плотное титановое покрытие сопротивляется окислению и износу. В каталоге Harvey Tool это исполнение C12.',harvey),
 altinnano:guide('AlTiN Nano','C6','Harvey Tool · инструментальные и закалённые стали','В AlTiN добавлен кремний для повышения теплостойкости. Производитель рекомендует минимизировать биение и вибрации.',harvey),
 xceed:guide('X.CEED','X.CEED','DATRON · FR4, стеклопластик, сталь и медь','Для стекловолокна используют мелкозубые фрезы, для контура по стали и меди — короткие двухзубые. У них разные режимы.',['DATRON','https://shop.datron.com/product/coated-micro-toothed-end-mill/0068164/']),
 duarise:guide('DUARISE','DUARISE','OSG · концевые фрезы AE-VMS','Снижает трение и сопротивляется окислению при нагреве. Сверяйте подачу для конкретной операции.',osg('https://osg.co.jp/en/products/endmill/spec/ae-vms.html')),
 durorey:guide('DUROREY','DUROREY','OSG · закалённые стали','Карбид кремния и чередующиеся тонкие слои защищают кромку при нагреве во время резки твёрдой стали.',osg('https://faq.osg.co.jp/faq/show/18025?category_id=639&site_domain=en')),
 wxl:guide('WXL','WXL','OSG · сферические фрезы WXL-EBD','Покрытие серии EXOCARB. Для двухзубой фрезы выбирайте режим по радиусу сферы и твёрдости детали.',osg('https://osgtool.com/content/literature/8002024CA/List%203710%20-%20EXOCARB%20WXL-EBD.pdf')),
 wxs:guide('WXS','WXS','OSG · радиусные фрезы WXS-CRE','Есть на пятизубых фрезах EXOCARB для высокой подачи. Проверьте радиус угла и допустимую глубину прохода.',osg('https://osgtool.com/content/literature/8002024CA/List%204472%20-%20EXOCARB%20WXS-CRE.pdf')),
 dlciguss:guide('DLC-IGUSS','IGUSS','OSG · медь, алюминий и полимеры','Снижает трение при отводе вязкой стружки. Для алюминия и меди есть серии с плоским торцом или скруглением.',osg('https://osg.co.jp/en/products/endmill/spec/ae-cpr-n.html')),
 dlcsh:guide('DLC-SUPER HARD','DLC SH','OSG · алюминий и некоторые полимеры','Тонкий слой сохраняет остроту и уменьшает налипание. Для полимеров смотрите таблицу AE-TS-N или AE-TL-N.',osg('https://faq.osg.co.jp/faq/show/18027?site_domain=en')),
 firex:guide('FIREX','FIREX','Gühring · быстрорежущие и твердосплавные фрезы','Чередование TiN и TiAlN повышает стойкость при ударах и нагреве. У варианта nano-FIREX слои тоньше.',guhring),
 nanofirex:guide('nano-FIREX','nFIREX','Gühring · переменные нагрузки','Тонких слоёв TiN и TiAlN больше при той же толщине покрытия. Кромка лучше выдерживает удары и износ.',guhring),
 raptor:guide('Raptor','Raptor','Gühring · углеродистые и низколегированные стали','Поверх TiN и TiAlN нанесён слой на основе ZrN. Сверяйте назначение по полной маркировке фрезы.',guhring),
 signum:guide('Signum · nano-Si','Signum','Gühring · закалённые стали и никелевые сплавы','Несколько слоёв TiAlSiN защищают от абразивного износа. Сверьте твёрдость детали.',guhring),
 sirius:guide('Sirius','Sirius','Gühring · нержавеющие стали','Поверх слоёв nano-A нанесён ZrN. Режим для нержавейки берите из таблицы своей серии.',guhring),
 zenit:guide('Zenit','Zenit','Gühring · титан и алюминий','Покрытие на основе ZrN уменьшает налипание алюминия. Для твёрдого сплава. Для быстрорежущей стали не подходит.',guhring),
 nanoa:guide('nano-A','nano-A','Gühring · легированные и нержавеющие стали','Чередующиеся микрослои AlTiN и TiAlN повышают износостойкость при обработке твёрдых сталей.',guhring)
}
