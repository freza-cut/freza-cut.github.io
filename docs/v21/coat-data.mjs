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
 bare:row('Без покрытия','Без слоя','Острые фрезы по алюминию, латуни и пластикам','Режет сама заточенная кромка. Для вязкой заготовки важны гладкие канавки и свободный выход стружки.',['ESATEC','https://esatec-tools.de/schnittdaten']),
 dlc:row('DLC','DLC','Алюминий и другие цветные металлы','Алмазоподобный углерод уменьшает трение и налипание металла. Марку покрытия и допуск по сплаву сверяют по артикулу.',ns),
 tac:row('ta-C','ta-C','Алюминий, медные сплавы и дерево','Это твёрдая разновидность DLC без водорода. Тонкий слой помогает сохранить острую кромку. Пример — BALINIT MAYURA.',balzers),
 zrn:row('ZrN','ZrN','Цветные металлы','Нитрид циркония облегчает скольжение стружки и замедляет износ. Для однозубых фрез по алюминию сверяйте направление спирали.',harvey),
 tib2:row('TiB₂','TiB₂','Алюминиевые сплавы, склонные к налипанию','На дибориде титана реже образуется нарост. Для абразивного литья с большим содержанием кремния проверьте стойкость фрезы.',harvey),
 altin:row('AlTiN','AlTiN','Инструментальные и нержавеющие стали','Нитрид алюминия и титана сохраняет твёрдость при нагреве. Конкретная серия Harvey C3 не рекомендована для алюминиевых сплавов.',harvey),
 tialn:row('TiAlN','TiAlN','Стали и жаропрочные сплавы','Нитрид титана и алюминия защищает режущую кромку при нагреве. Доля алюминия и структура слоя зависят от серии.',guhring),
 tialsin:row('TiAlSiN','TiAlSiN','Закалённые стали и никелевые сплавы','Покрытие с кремнием для работы при нагреве и сильном износе. Пример — многослойное Gühring Signum.',guhring),
 tin:row('TiN','TiN','Фрезы общего назначения по стали','Нитрид титана снижает износ при умеренном нагреве. Золотистый цвет сам по себе не подтверждает состав.',harvey),
 ticn:row('TiCN','TiCN','Фрезерование с охлаждением','Карбонитрид титана устойчив к износу. Gühring рекомендует для фрезерования умеренную скорость резания и подачу СОЖ.',guhring),
 crn:row('CrN','CrN','Медь и медные электроды','Нитрид хрома уменьшает налипание меди на кромку. Пример — серия CRN Mitsubishi Materials.',['Mitsubishi Materials','https://mmte-mediastore.net/download/B003%20CRN/B003E%20CRN%20ENGLISH.pdf#page=2']),
 cvd:row('Алмазное · CVD','CVD','Композиты и графит','Кристаллический алмаз выращен на твёрдом сплаве. Более тонкий слой сохраняет остроту, более толстый дольше сопротивляется износу. PCD — материал режущей части.',harvey),
 amorphous:guide('Amorphous Diamond · C4','C4','Harvey Tool · медь, латунь, кремнистый алюминий','Тонкая аморфная углеродная плёнка меньше скругляет острую кромку, чем кристаллическое алмазное покрытие. Для стали не подходит.',harvey),
 cvd4:guide('CVD Diamond · 4 мкм','4 мкм','Harvey Tool · композиты и графит','Тонкий кристаллический алмазный слой против абразивного износа. Проверьте радиус кромки и толщину слоя на микрофрезах.',harvey),
 cvd9:guide('CVD Diamond · 9 мкм','9 мкм','Harvey Tool · композиты и графит','Более толстый алмазный слой рассчитан на сильный абразивный износ. Для чистовой обработки проверьте остроту кромки.',harvey),
 alcrn:guide('AlCrN','AlCrN','Стали и нержавеющие стали','Нитрид алюминия и хрома помогает кромке сохранять стойкость при нагреве. Пример — BALINIT ALCRONA EVO.',balzers),
 tisin:guide('TiSiN','TiSiN','Стали и нержавеющие стали','Нитрид титана и кремния применяют на фрезах GARANT Master UNI. Для паза и бокового прохода у этой серии разные подачи.',['Hoffmann Group · GARANT','https://cdn.hoffmann-group.com/dsh/en-GB/dsh_en-gb_2986370.pdf']),
 altisin:guide('AlTiSiN','AlTiSiN','Термообработанные стали','Стойкий к износу слой с алюминием, титаном и кремнием. На фрезах KORLOY H Endmill его применяют для твёрдых заготовок.',['KORLOY','https://www.korloy.com/en/prdinfo/view.do?id_product=137']),
 durana:guide('AlTiN/TiSiXN','DR / TF','Закалённые и нержавеющие стали','Oerlikon указывает такую структуру для BALINIT DURANA и TISAFLEX. Для обработки твёрдых сталей проверьте серию DURANA, для нержавеющих — TISAFLEX.',balzers),

 // Trade names stay separate from chemical formulas and from one another.
 latuma:guide('BALINIT LATUMA','LM','Oerlikon · обработка стали','Слой на основе AlTiN для фрез и сменных пластин. Для твёрдой стали важны её твёрдость и режим обработки.',['Oerlikon Balzers','https://www.oerlikon.com/ecoma/files/HQ126EN_BALINIT-LATUMA.pdf?download=true#page=2']),
 optura:guide('BALINIT OPTURA','OT','Oerlikon · сверление и развёртывание стали и чугуна','Жаростойкое покрытие на основе TiAlN. В таблице производителя для фрезерования стали указаны другие серии.',balzers),
 alcronos:guide('BALIQ ALCRONOS','ALC','Oerlikon · инструментальные стали','Для микрофрез по стали. Слой AlCrN помогает сохранять кромку при нагреве. Контролируйте биение.',balzers),
 altinos:guide('BALIQ ALTINOS','ALT','Oerlikon · нержавеющие стали','Слой на основе AlTiN для микрофрез по нержавейке. На вязких марках следите за отводом стружки.',balzers),
 tisinos:guide('BALIQ TISINOS PRO','TSP','Oerlikon · закалённые и нержавеющие стали','Слой на основе AlTiSiN для повышенных температур. Для закалённой заготовки проверьте её фактическую твёрдость.',balzers),
 baldcomp:guide('BALDIA COMPOSITE','CS','Oerlikon · волокнистые композиты и алюминий с высоким Si','По кремнистому алюминию применяется при Si свыше 12 %. По композитам производитель выделяет микрофрезы.',balzers),
 baldvar:guide('BALDIA VARIA','CV','Oerlikon · многослойные композиты и графит','Алмазный слой для абразивных материалов. Для многослойной детали проверьте пригодность фрезы для каждого слоя.',balzers),
 baldct:guide('BALDIA COMPACT','CT','Oerlikon · графит и керамика','Алмазный слой для твёрдых абразивных материалов. Для волокнистых композитов предусмотрены другие серии.',balzers),
 naco:row('nACo','nACo','PLATIT · нанокомпозитное покрытие','Применяется на фрезах по стали и отдельных сериях для дерева, пластиков и композитов. Для каждого материала нужна своя заточка.',['PLATIT','https://www.platit.com/media/filer/2023/2023_naco.pdf']),
 nacro:guide('nACRo · AlCrSiN','nACRo','PLATIT · дерево и кремнистый алюминий','Верхний слой AlCrSiN защищает от износа, под ним расположены AlCrN и CrN. Для литья проверьте долю кремния.',['PLATIT','https://www.platit.com/media/filer/2026/2026_nacro.pdf']),
 mg:row('MG · MUGEN','MG','NS TOOL · сталь и медь','Серия на основе TiAlN. Для расчёта по стали сверяйте обозначение фрезы MSE230 или MSE430. Другие серии MUGEN имеют свои режимы.',ns),
 mgpremium:guide('MUGEN Premium','Premium','NS TOOL · закалённая сталь','Покрытие с повышенной стойкостью к окислению. Перед выбором проверьте твёрдость детали и серию фрезы.',ns),
 mgplus:guide('MUGEN Premium Plus','Plus','NS TOOL · сталь 45–70 HRC','Слои защищают от окисления и износа, а также сдерживают распространение трещин. Предельная твёрдость зависит от модели фрезы.',ns),
 mgmicro:guide('MUGEN Micro','Micro','NS TOOL · микрофрезы','Слой на основе TiAlN разработан для инструмента диаметром до 0,1 мм. Используйте карту именно своей микрофрезы.',ns),
 mpx:guide('MPX','MPX','NS TOOL · закалённая SUS420J2','Покрытие разработано под конкретную марку нержавеющей стали. Для другой марки уточните допуск производителя.',ns),
 tinano:guide('Ti Nano','C10','Harvey Tool · нержавеющие и закалённые стали','Нанокомпозитное покрытие на основе титана для высоких температур. Особенно важны жёсткое крепление и отсутствие вибраций.',harvey),
 tihard:guide('Ti Hard Nano','C12','Harvey Tool · закалённые стали','Плотное титановое покрытие сопротивляется окислению и износу. В каталоге Harvey Tool это исполнение C12.',harvey),
 altinnano:guide('AlTiN Nano','C6','Harvey Tool · инструментальные и закалённые стали','В AlTiN добавлен кремний для повышения теплостойкости. Производитель рекомендует минимизировать биение и вибрации.',harvey),
 xceed:guide('X.CEED','X.CEED','DATRON · FR4, стеклопластик, сталь и медь','Для стекловолокна есть мелкозубые фрезы, для обработки профиля по стали или меди — короткие двухзубые. Режимы этих серий различаются.',['DATRON','https://shop.datron.com/product/coated-micro-toothed-end-mill/0068164/']),
 duarise:guide('DUARISE','DUARISE','OSG · концевые фрезы AE-VMS','Снижает трение и сопротивляется окислению при нагреве. Сверяйте подачу для конкретной операции.',osg('https://osg.co.jp/en/products/endmill/spec/ae-vms.html')),
 durorey:guide('DUROREY','DUROREY','OSG · закалённые стали','Жаростойкий слой с карбидом кремния и чередующиеся тонкие слои помогают кромке работать по твёрдой стали.',osg('https://faq.osg.co.jp/faq/show/18025?category_id=639&site_domain=en')),
 wxl:guide('WXL','WXL','OSG · сферические фрезы WXL-EBD','Фирменное покрытие серии EXOCARB. Для фрезы с двумя зубьями найдите строку по радиусу сферы и твёрдости детали.',osg('https://osgtool.com/content/literature/8002024CA/List%203710%20-%20EXOCARB%20WXL-EBD.pdf')),
 wxs:guide('WXS','WXS','OSG · радиусные фрезы WXS-CRE','В серии EXOCARB встречается на пятизубых фрезах для высокой подачи. Уточните радиус угла и допустимую глубину прохода.',osg('https://osgtool.com/content/literature/8002024CA/List%204472%20-%20EXOCARB%20WXS-CRE.pdf')),
 dlciguss:guide('DLC-IGUSS','IGUSS','OSG · медь, алюминий и полимеры','Малое трение помогает снимать вязкую стружку. Для алюминия и меди есть разные серии с плоским торцом или радиусом.',osg('https://osg.co.jp/en/products/endmill/spec/ae-cpr-n.html')),
 dlcsh:guide('DLC-SUPER HARD','DLC SH','OSG · алюминий и некоторые полимеры','Тонкий слой сохраняет остроту и снижает налипание. Для полимеров ищите отдельную таблицу серии AE-TS-N или AE-TL-N.',osg('https://faq.osg.co.jp/faq/show/18027?site_domain=en')),
 firex:guide('FIREX','FIREX','Gühring · быстрорежущие и твердосплавные фрезы','Чередование TiN и TiAlN повышает стойкость при ударах и нагреве. У варианта nano-FIREX слои тоньше.',guhring),
 nanofirex:guide('nano-FIREX','nFIREX','Gühring · переменные нагрузки','Большее число тонких слоёв TiN и TiAlN при той же общей толщине помогает кромке выдерживать удары и износ.',guhring),
 raptor:guide('Raptor','Raptor','Gühring · углеродистые и низколегированные стали','Многослойная основа из TiN и TiAlN закрыта слоем на основе ZrN. Назначение проверяйте по всей маркировке фрезы.',guhring),
 signum:guide('Signum · nano-Si','Signum','Gühring · закалённые стали и никелевые сплавы','Фирменное многослойное исполнение TiAlSiN для сопротивления абразивному износу. Сверьте твёрдость заготовки.',guhring),
 sirius:guide('Sirius','Sirius','Gühring · нержавеющие стали','У этого исполнения поверх многослойной основы nano-A нанесён ZrN. Для фрезерования применяйте карту своей серии по нержавеющей стали.',guhring),
 zenit:guide('Zenit','Zenit','Gühring · титан и алюминий','Покрытие на основе ZrN для твёрдого сплава уменьшает налипание алюминия. Производитель исключает быстрорежущую сталь в качестве основы.',guhring),
 nanoa:guide('nano-A','nano-A','Gühring · легированные и нержавеющие стали','Чередующиеся микрослои AlTiN и TiAlN повышают износостойкость при обработке твёрдых сталей.',guhring)
}
