# Поиск по работам / Search the works

[Открыть поиск / Open search](https://prostostone.github.io/search/)

Статический двуязычный поиск по «Модели явления», «Монофеноменализму» и «Рабочей карте». Запрос обрабатывается в браузере. Результаты разделены на оглавление по вопросам и точные фрагменты опубликованных работ. Краткие справки в `data/notes.json` не являются авторскими цитатами; ссылки ведут к оригиналам. Авторские файлы не редактируются.

Static bilingual search across the three published works. Queries are processed in the browser. Results distinguish related questions and notes from verbatim source excerpts. No service credentials, query logging, or generated answers.

```sh
python3 tools/build_index.py       # rebuild from the published catalog and 18 reading pages
node --test tests/search.test.mjs
python3 -m http.server 8000        # preview at http://localhost:8000/
```

База коротких ответов: `data/notes.json` для каталога и `data/extra.json` для дополнительных вопросов, которые появляются только в поиске. У каждого вопроса есть проверенный переход к источнику и отдельный набор разговорных формулировок для каждого языка. Словарь близких словоформ и осторожная обработка опечаток работают локально.

Можно собрать индекс из локальной копии опубликованного HTML: `python3 tools/build_index.py --source /path/to/html`. Достаточно Python 3, Node.js для тестов и curl для обновления с сайта. GitHub Pages публикует корень ветки `main`.

В браузерах с поддержкой текстовых ссылок переходы открывают нужный фрагмент; иначе открывается соответствующая часть работы. Обычные якоря используются там, где они уже есть.

## Встраивание / Embedding API

Главная страница проекта и отдельная страница поиска используют один публичный вход: `mountConfiguredSearch(container, options)` из `https://prostostone.github.io/search/app.mjs`. Этот вход подключает текущую полную конфигурацию поиска, включая расширения, подсказки, индексы и обработку запросов. При развитии поиска обновляйте `app.mjs`, `mount.mjs`, движок и данные в этом репозитории; сохраняйте экспорт `mountConfiguredSearch`. Новые функции становятся доступны в обоих интерфейсах после публикации и обновления кэша. Портал отвечает только за оформление и открытие/закрытие панели.

The host provides a container containing `#search-form`, `#query`, `#query-label`, `#heading`, `#status` and `#results`. The shared mount owns all search results and URL `q` synchronization, and returns `input`, `results`, `clear()`, `refreshLanguage()`, and `restoreQuery()`. Optional `baseLanguage` (language string or function), `documentLanguage: false`, `onEscape()` and `onRestore()` allow the host to control language and overlay behavior. Keep the existing result classes (`result-section`, `result-list`, `source`, `excerpt`, `empty`) available for host styling. The host owns only presentation, not indexing or relevance.

**Единая надпись поля поиска:** русский и английский тексты `heading` и `query` задаются в `mount.mjs` (объект `ui`). Меняйте их только там, а не в `app.mjs` или в коде портала; оба интерфейса подключают один стабильный адрес без закрепления версии. HTML-подсказка служит лишь резервным текстом до загрузки модуля; рабочая надпись приходит из общего модуля.

**Подсказки начала вопроса:** общая актуальная конфигурация подсказок задаётся в `app.mjs` и передаётся общему поисковому модулю. Изменения списка вопросов автоматически применяются во всех встраиваниях; не требуется передавать функцию отдельно в оболочках. Классы `.starter-item` и `.starter-question` используются для оформления на стороне сайта.

### Дополнительные материалы

Единый поиск загружает отдельный индекс «Явления», «Второго чтения» и «Обычного дела». В выдаче статьи не выдаются за основные работы, а материалы исследований помечаются отдельно. Содержание первоисточников не меняется. Карта смыслов остаётся в разделе проектов. Переводы ищутся там, где они опубликованы. Дубликаты, страницы без включения в карту исследования и личные закладки не индексируются.

Обновление индекса из локальных копий публичных репозиториев `yavlenie`, `second-reading` и `Justresearch`, лежащих в одной папке:

```sh
set -o pipefail
python3 tools/collect_supplement.py /path/to/checkouts | node tools/build_supplement.mjs
node --test tests/*.test.mjs
```

Расширения доступны во всех интерфейсах, подключённых через `mountConfiguredSearch`; дизайн встраиваний остаётся независимым.

### Текстовый каталог / Readable question catalog

[Вопросы и источники](https://prostostone.github.io/search/questions-ru.html) · [Questions and sources](https://prostostone.github.io/search/questions-en.html) · [Machine source guide](https://prostostone.github.io/search/llms.txt).

Эти страницы читаются без JavaScript. Краткая справка помогает найти источник, но не заменяет сам текст. Статьи и независимые исследования размечены отдельно. После обновления любого индекса запустите `node tools/build_readable_catalog.mjs`, чтобы автоматически пересобрать обе страницы и карту сайта.

### Новые работы и проекты

См. [инструкцию для публикации](AGENTS.md). Сборка берёт опубликованные страницы
из общей карты сайта и дополнительных карт из `data/source-sitemaps.json`.
Новые статьи и выпуски на известных сайтах не требуют ручного переноса в поиск.
Для нового проекта достаточно подключить его карту; для навигации по названию
проекта можно также добавить запись в общий каталог. Карта сайта, канонические
адреса и язык определяют, какие страницы индексируются. Без опубликованного HTML
(например, при наличии только PDF) сборка не угадывает содержание.

```sh
bash tools/refresh-search.sh
```
