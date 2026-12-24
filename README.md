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
