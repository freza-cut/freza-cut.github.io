# Проверка покрытий

Запуск из корня репозитория — `node --test tests/finish-rules-test.mjs tests/geometry-test.mjs`. В справочнике 50 обозначений, в том числе общие составы и фирменные серии. Пункт «Без покрытия» учитывается отдельно.

У каждой записи в `docs/v21/coat-data.mjs` есть первоисточник. В `docs/v21/finish-rules.mjs` отбор учитывает заготовку, геометрию и операцию. Там, где это важно, проверяются диаметр, угол, число зубьев, вид насечки и охлаждение. Сначала показаны предпочтительные варианты, затем подходящие по группе и условные. Для условных указано, что уточнить у изготовителя. Сочетание марки и геометрии само по себе не определяет численные режимы.

## Область применимости

- 48 обозначений участвуют в рекомендациях для фрезерования, включая условные варианты. Для микрофрез без конкретного ряда диаметров принят порог 1 мм. Для MUGEN MICRO — 0,1 мм. Уточнение про закалку, конкретную марку и долю кремния обязательно при переносе данных на заготовку.
- [BALINIT OPTURA](https://www.oerlikon.com/ecoma/files/HQ189EN_CUTTING-TOOLS_Overview.pdf?download=1#page=5) предназначено для сверления и развёртывания стали и чугуна.
- [BALDIA COMPACT](https://www.oerlikon.com/ecoma/files/HQ290EN_BALDIA_COMPACT_and_COMPACT_DC.pdf?download=true#page=2) предназначено для графита, керамики и спечённых твёрдых сплавов. Эти заготовки в калькуляторе отсутствуют. Углепластик относится к волокнистым композитам.
- У части серий есть только данные по группе материалов. Подбор показывает их как кандидатов. Условия конкретной серии важнее общего состава. Расчёт по группе не подтверждает возможность работы на закалённой стали. Произвольной прибавки к скорости или подаче за счёт покрытия нет.
- Тест перебирает доступные операции и фрезы на контрольных размерах. Для каждой рекомендации проверяются отображение, отсутствие дубликатов и численный расчёт с ограничением оборотов. Проверка интерфейса и арифметики не заменяет испытание инструмента.

## Дополнительные карты для уточнения геометрии и применения

- [MPX по закалённой нержавеющей стали](https://www.ns-tool.com/en/products/product_information/mpx/xrbh230/)
- [Сферические DUROREY](https://osg.co.jp/en/products/endmill/spec/ae-bd-h.html)
- [Концевые DUROREY](https://osg.co.jp/en/products/endmill/spec/ae-ml-h.html)
- [BALINIT LATUMA](https://www.oerlikon.com/ecoma/files/HQ126EN_BALINIT-LATUMA.pdf?download=true#page=2)
- [DLC-IGUSS](https://osg.co.jp/en/products/endmill/spec/ae-vts-n.html)
- [Двухзубая профильная X.CEED](https://shop.datron.com/product/steel-machining-double-flute-end-mill/0078010K/)
- [Сферическая серия с противоречивой маркировкой](https://shop.datron.com/product/coated-double-flute-ballnose-end-mill/0068402/)
- [Однозубая по пластику](https://www.amanatool.com/pub/media/productattachments/Spektra-Plastic-O-Flute-Speed-Chart-v18.pdf)
- [Спиральная по дереву](https://www.amanatool.com/pub/media/productattachments/Solid-Carbide-Spektra-Spiral-Plunge-2-3-Flute-v29.pdf)
- [Однозубая ZrN по алюминию](https://www.amanatool.com/pub/media/productattachments/ZrN-Aluminum-O-Flute-Speed-Chart-v17.pdf)
- [Сферическая ZrN](https://www.amanatool.com/pub/media/productattachments/ZrN-3D-Profiling-Feed-Chip-Load-Chart-v9.pdf)
- [Компрессионная серия](https://www.amanatool.com/pub/media/productattachments/Solid-Carbide-Spektra-Compression-Spirals-v27.pdf)
- [Насечка с DLC, данные поставщика](https://cncbit.ru/product/2114/)
- [Насечка для волокнистых композитов](https://www.amanatool.com/pub/media/productattachments/Spektra-Carbon-Graphite-Panel-Cutting-Speed-Chart-v14.pdf)
- [Угловые гравёры](https://www.amanatool.com/pub/media/productattachments/Spektra-15-30-45-Degree-Engraving-Speed-Chart-v3.pdf)
