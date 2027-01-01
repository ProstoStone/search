import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepare, queryLanguage, search } from '../engine.mjs';

const actual = Object.fromEntries(['ru','en'].map(lang=>{
  const data = JSON.parse(readFileSync(new URL('../data/'+lang+'.json',import.meta.url)));
  return [lang,{data,index:prepare(data)}];
}));
const trials = [
  ['кроме меня никого нет','faq',/солипсизм/i],
  ['идеал','faq',/идеализм/i],
  ['сон','faq',/сон|сном/i],
  ['что такое концепция','faq',/концепция/i],
  ['время не существует','faq',/вневременно/i],
  ['смысл жизни','sections',/смысл жизни/i],
  ['квалиа','sections',/квалиа/i],
  ['мозг','sections',/мозг/i],
  ['k58','faq',/K01–K58/i],
  ['нейтральный монизм','sections',/нейтральный монизм/i],
  ['nothing exists but my mind','faq',/solipsism/i],
  ['dreaming','sections',/dream/i],
  ['free will','sections',/free will/i],
  ['what is a concept','faq',/concept.*label/i],
  ['does the mind create the world','faq',/idealism/i],
];
for (const [q,kind,title] of trials) test(q,()=>{
  const results=search(actual[queryLanguage(q)].index,q)[kind];
  assert.match(results[0]?.title??'',title);
});
test('index coverage and safe source targets',()=>{
  for(const [lang,{data}] of Object.entries(actual)){
    assert.equal(data.faq.length,107);
    assert.equal(data.faq.filter(x=>x[3]).length,data.faq.length);
    assert.ok(data.sections.length>=240);
    const files=new Set(data.sections.map(x=>x[2].split('#')[0]));
    assert.equal(files.size,9);
    for(const url of [...data.sections.map(x=>x[2]), ...data.faq.map(x=>x[1])]){
      assert.match(url,lang==='ru'
        ? /^(?:model|monophenomenalism|working_map)-[123]\.html#/
        : /^(?:model|monophenomenalism|working_map)_en-[123]\.html#/);
    }
  }
});
test('out-of-corpus and empty text',()=>{
  for(const q of ['', 'a?','zxqvbl 456']) {
    assert.deepEqual(search(actual.en.index,q),{faq:[],sections:[]});
  }
});

const regression = JSON.parse(readFileSync(new URL('./query-cases.json',import.meta.url)));
for (const [q,kind,pattern] of regression) test("phrasing: "+q,()=>{
  const results=search(actual[queryLanguage(q)].index,q)[kind];
  const wanted=new RegExp(pattern,'i');
  assert.ok(results.slice(0,3).some(entry=>wanted.test(entry.title)), results.map(x=>x.title).join(" / "));
});
test('all canonical questions give their own answer first',()=>{
  for(const [lang,{data,index}] of Object.entries(actual)){
    for(const [title,url] of data.faq){
      const first=search(index,title).faq[0];
      assert.equal(first?.url,url,title+' / '+lang);
      assert.ok(first.note);
    }
  }
});
for(const q of ['можно ли вернуть товар','как приготовить борщ','как настроить сканер','я сегодня на работе','search for cheap flights','my phone needs a new battery','can i do this with a drill','не могу подключить карту к банку']){
  test('unrelated: '+q,()=>assert.deepEqual(search(actual[queryLanguage(q)].index,q),{faq:[],sections:[]}));
}

const everyday = [
  ['Кто я?','Что означает «я» в модели?'],
  ['Кто я вообще','Что означает «я» в модели?'],
  ['А кто я?!','Что означает «я» в модели?'],
  ['кто я на самом деле','Что означает «я» в модели?'],
  ['я это мои мысли','Что означает «я» в модели?'],
  ['зачем я живу','Как модель рассматривает смысл жизни?'],
  ['что будет когда я умру','Что позиция утверждает и чего не утверждает о смерти?'],
  ['я сам выбираю','Как модель разбирает выбор и свободу воли?'],
  ['а вдруг я сплю','Что показывает пример со сном?'],
  ['что такое сознание','Что такое сознание?'],
  ['что такое любовь','Как модель описывает любовь?'],
  ['who am I','What does the “I” mean in the model?'],
  ['who am I really?','What does the “I” mean in the model?'],
  ['why am I alive','How does the model approach the meaning of life?'],
  ['what happens when I die','What does the position claim, and not claim, about death?'],
  ['what if I am dreaming','What does the dreaming example show?'],
  ['do I make my own choices','How does the model approach choice and free will?'],
  ['what is consciousness','What is consciousness?'],
];
for(const [q,title] of everyday){
  test('everyday question: '+q,()=>{
    const first=search(actual[queryLanguage(q)].index,q).faq[0];
    assert.equal(first?.title,title);
    assert.ok(first.note);
    if(title.includes('«я»')||title.includes('“I”')){
      const source = new URL(first.url, 'https://prostostone.github.io/Monophenomenalism/');
      assert.equal(source.pathname, '/Monophenomenalism/' + (queryLanguage(q) === 'ru' ? 'model-2.html' : 'model_en-2.html'));
      assert.match(decodeURIComponent(source.hash), /^(?:#consequence-2-2-1$|#:~:text=2\.2\.1(?:\s|$))/u);
    }
  });
}
test('stop words alone do not get an uncurated answer',()=>{
  assert.deepEqual(search(actual.ru.index,'кто его'),{faq:[],sections:[]});
  assert.deepEqual(search(actual.en.index,'who are they'),{faq:[],sections:[]});
});

for(const [q,source] of [
  ['если истина концепция значит всё правда','model-3.html#consequence-6-1'],
  ['если нет истины значит все мнения одинаково верны','model-3.html#consequence-6-1'],
  ['if truth is a concept is everything true','model_en-3.html#consequence-6-1'],
  ['are all opinions equally true if truth is a concept','model_en-3.html#consequence-6-1'],
  ['если заблуждаться некому значит никто не ошибается','model-3.html#consequence-6-3'],
  ['если нет субъекта можно ли ошибаться','model-3.html#consequence-6-3'],
  ['if there is no one to be mistaken can anyone be wrong','model_en-3.html#consequence-6-3'],
  ['can you be wrong without a separate subject','model_en-3.html#consequence-6-3'],
]){
  test('model truth and error: '+q,()=>{
    const first=search(actual[queryLanguage(q)].index,q).faq[0];
    assert.equal(first?.url,source);
    assert.ok(first.note);
  });
}

for(const [q,source] of [
  ['есть ли объективная мера прогресса','model-3.html#consequence-7-2'],
  ['как понять что стало лучше','model-3.html#consequence-7-2'],
  ['технологии всегда означают прогресс','model-3.html#consequence-7-2'],
  ['is there an objective measure of progress','model_en-3.html#consequence-7-2'],
  ['what counts as progress','model_en-3.html#consequence-7-2'],
  ['does technology always mean progress','model_en-3.html#consequence-7-2'],
]){
  test('model progress: '+q,()=>{
    const first=search(actual[queryLanguage(q)].index,q).faq[0];
    assert.equal(first?.url,source);
    assert.ok(first.note);
  });
}

for(const [q,source] of [
  ['можно ли не соглашаться с монофеноменализмом','working_map-3.html#iii-10'],
  ['должен ли я принять монофеноменализм чтобы его критиковать','working_map-3.html#iii-10'],
  ['can i disagree with monophenomenalism','working_map_en-3.html#iii-10'],
  ['do i have to accept monophenomenalism to criticize it','working_map_en-3.html#iii-10'],
]){
  test('disagreement and criticism: '+q,()=>{
    const first=search(actual[queryLanguage(q)].index,q).faq[0];
    assert.equal(first?.url,source);
    assert.ok(first.note);
  });
}

for(const [q,source] of [
  ['цвет это свойство явления','model-2.html#consequence-1-1-9'],
  ['у явления нет свойств значит цвета не существует','model-2.html#consequence-1-1-9'],
  ['is color a property of the phenomenon','model_en-2.html#consequence-1-1-9'],
  ['if the phenomenon has no properties does that mean colours do not exist','model_en-2.html#consequence-1-1-9'],
]){
  test('color and experienced properties: '+q,()=>{
    const first=search(actual[queryLanguage(q)].index,q).faq[0];
    assert.equal(first?.url,source);
    assert.ok(first.note);
  });
}

for(const [q,source,phrase] of [
  ['почему есть нечто а не ничто','model-1.html','Модель не пытается ответить'],
  ['откуда взялось явление','model-1.html','Модель не пытается ответить'],
  ['why is there something rather than nothing','model_en-1.html','The model does not attempt to answer'],
  ['where did the phenomenon come from','model_en-1.html','The model does not attempt to answer'],
]){
  test('why anything exists: '+q,()=>{
    const first=search(actual[queryLanguage(q)].index,q).faq[0];
    assert.ok(decodeURIComponent(first?.url??'').startsWith(source+'#:~:text='+phrase));
    assert.ok(first.note);
  });
}

for(const q of ['может ли быть несколько явлений','можно ли доказать что явление одно','can several phenomena exist','can you prove the phenomenon is one']){
  test('unity does not rule out alternatives: '+q,()=>{
    const l=queryLanguage(q); const first=search(actual[l].index,q).faq[0];
    assert.equal(first?.url, (l==='ru'?'monophenomenalism-3':'monophenomenalism_en-3')+'.html#section-6-6');
    assert.match(first.note,/альтернативы|alternatives/);
  });
}

for(const q of ['может ли быть случайность','случайность это концепция','is there such a thing as chance','is randomness a concept']){
  test('chance and necessity in the model: '+q,()=>{
    const l=queryLanguage(q); const first=search(actual[l].index,q).faq[0];
    assert.equal(first?.url,(l==='ru'?'model-2':'model_en-2')+'.html#consequence-1-2-5');
    assert.match(first.note,/необходим|necessit/);
  });
}

for(const q of ['модель отрицает прошлое','как говорить о мире до появления людей','does the model deny the past','how does the model talk about the world before humans','откуда мы знаем что мир существовал до нас','существовал ли мир до появления человека','how do we know the world existed before us','did the world exist before humans']){
  test('the world’s past in the model: '+q,()=>{
    const l=queryLanguage(q); const first=search(actual[l].index,q).faq[0];
    assert.equal(first?.url,(l==='ru'?'model-3':'model_en-3')+'.html#consequence-7-9');
    assert.match(first.note,/события|events/);
  });
}

for(const q of ['если причина концепция значит причин нет','что значит причина не создает следствие','if causation is a concept are causes unreal','does a cause create its effect in the model','причина объясняет событие или производит его','does a cause explain an event or produce it']){
  test('cause and effect in the model: '+q,()=>{
    const l=queryLanguage(q); const first=search(actual[l].index,q).faq[0];
    assert.equal(first?.url,(l==='ru'?'model-2':'model_en-2')+'.html#consequence-1-2-1');
    assert.match(first.note,/объяснения|explanations/);
  });
}

for(const q of ['Почему я не переживаю чужую боль?','Почему я не чувствую чужую боль как свою?','Why can I not feel someone else’s pain?','Why don’t I feel another person’s pain as my own?']){
  test('another person’s pain points to the other minds source: '+q,()=>{
    const l=queryLanguage(q); const first=search(actual[l].index,q).faq[0];
    assert.match(first?.url??'',l==='ru'?/^model-2\.html(?:#consequence-2-2-2|#:~:text=2\.2\.2)/:/^model_en-2\.html(?:#consequence-2-2-2|#:~:text=2\.2\.2)/);
    assert.match(first.note,/не объясняет|not erase/);
  });
}

for(const q of ['Явление меняется или нет?','Если явление неизменно, откуда изменения?','Does the phenomenon change?','If the phenomenon is unchanging, how can anything change?']){
  test('change within experience and the phenomenon itself: '+q,()=>{
    const l=queryLanguage(q); const first=search(actual[l].index,q).faq[0];
    assert.match(first?.url??'',l==='ru'?/^working_map-2\.html#:~:text=3\.14\./:/^working_map_en-2\.html#ii-3-14$/);
    assert.match(first.note,/изменения в опыте|change within experience/);
  });
}

for(const q of ['Что такое граница между мной и миром?','Где заканчиваюсь я и начинается мир?','What is the boundary between me and the world?','Where do I end and the world begin?']){
  test('the boundary of the self leads to the model’s account of the I: '+q,()=>{
    const l=queryLanguage(q); const first=search(actual[l].index,q).faq[0];
    assert.equal(first?.url,(l==='ru'?'model-2':'model_en-2')+'.html#consequence-2-2-1');
    assert.match(first.note,/внутреннего и внешнего|inner and outer/);
  });
}

for(const q of ['Если некому лгать, значит, лжи нет?','Существует ли ложь в модели явления?','If there is no one who lies, does that mean there are no lies?','Does the Model of the Phenomenon deny lying?']){
  test('falsehood and the absence of a separate subject: '+q,()=>{
    const l=queryLanguage(q); const first=search(actual[l].index,q).faq[0];
    assert.equal(first?.url,(l==='ru'?'model-3':'model_en-3')+'.html#consequence-6-2');
    assert.match(first.note,/отдельного субъекта|separate subject/);
  });
}

for (const q of ['Почему вещь остаётся той же, хотя меняется?', 'Как одна и та же вещь может меняться?', 'Why is a thing still the same if it changes?', 'How can something change and still be the same thing?']) {
  test('identity and change within experience: '+q,()=>{
    const l=queryLanguage(q); const first=search(actual[l].index,q).faq[0];
    assert.equal(first?.url,(l==='ru'?'model-2':'model_en-2')+'.html#consequence-1-1-8');
    assert.match(first.note,/чашк|cup/);
  });
}

for (const q of ['Если наблюдение всегда в опыте, как наука может быть объективной?', 'Почему разные люди могут проверить один и тот же результат?', 'If observation is always within experience, how can science be objective?', 'How can different people verify the same result?']) {
  test('scientific objectivity within experience: '+q,()=>{
    const l=queryLanguage(q); const first=search(actual[l].index,q).faq[0];
    assert.equal(first?.url,(l==='ru'?'model-3':'model_en-3')+'.html#consequence-6-10');
    assert.match(first.note,/согласованность|consistency/);
  });
}

for (const q of ['Могут ли числа существовать независимо?', 'Как модель объясняет счёт?', 'Can numbers exist independently?', 'How does the model explain counting?']) {
  test('number as a distinction: '+q,()=>{
    const l=queryLanguage(q); const first=search(actual[l].index,q).faq[0];
    assert.equal(first?.url,(l==='ru'?'model-3':'model_en-3')+'.html#consequence-6-9');
    assert.match(first.note,/тождест|identity/);
  });
}

for (const q of ["почему несовпадение цели и результата считается ошибкой","что делает ошибку ошибкой","бывает ли ошибка без нормы","what makes a mistake a mistake","why is missing a goal an error","can there be an error without a standard"]) {
  test('error as a mismatch against a standard: '+q,()=>{
    const l=queryLanguage(q); const first=search(actual[l].index,q).faq[0];
    assert.equal(first?.url,(l==='ru'?'model-3':'model_en-3')+'.html#consequence-6-4');
    assert.match(first.note,/отклонение|deviation/);
  });
}

for (const q of ["почему порядок кажется красивым","красота это свойство вещи","что такое красота по модели явления","why does order feel beautiful","is beauty a property of the object","what makes something beautiful"]) {
  test('beauty as experienced order: '+q,()=>{
    const l=queryLanguage(q); const first=search(actual[l].index,q).faq[0];
    assert.equal(first?.url,(l==='ru'?'model-3':'model_en-3')+'.html#consequence-5-8');
    assert.match(first.note,/порядок|order/);
  });
}

for (const [q,url] of [
  ['что такое совесть по модели явления','model-3.html#consequence-5-5'],
  ['откуда берется чувство совести','model-3.html#consequence-5-5'],
  ['what is conscience in the model of the phenomenon','model_en-3.html#consequence-5-5'],
  ['what does it mean to act against your conscience','model_en-3.html#consequence-5-5'],
]) test('conscience: '+q,()=>{
  const first=search(actual[queryLanguage(q)].index,q).faq[0];
  assert.equal(first?.url,url);
  assert.ok(first.note);
});

for (const [q,url] of [
  ['что такое понимание в модели явления','model-3.html#consequence-6-12'],
  ['что значит понять объяснение','model-3.html#consequence-6-12'],
  ['what does it mean to understand something in the model of the phenomenon','model_en-3.html#consequence-6-12'],
  ['what is understanding in the model of the phenomenon','model_en-3.html#consequence-6-12'],
]) test('understanding: '+q,()=>{
  const first=search(actual[queryLanguage(q)].index,q).faq[0];
  assert.equal(first?.url,url);
  assert.ok(first.note);
});

for (const [q,url] of [
  ['что такое теория в модели явления','model-3.html#consequence-6-11'],
  ['из чего состоит теория','model-3.html#consequence-6-11'],
  ['what is a theory in the model of the phenomenon','model_en-3.html#consequence-6-11'],
  ['what is a theory made of','model_en-3.html#consequence-6-11'],
]) test('theory as a concept: '+q,()=>{
  const first=search(actual[queryLanguage(q)].index,q).faq[0];
  assert.equal(first?.url,url);
  assert.ok(first.note);
});

for (const [q,url] of [
  ['откуда берется творчество','model-3.html#consequence-7-10'],
  ['чем творчество отличается от создания','model-3.html#consequence-7-10'],
  ['what is creativity in the model of the phenomenon','model_en-3.html#consequence-7-10'],
  ['how is creativity different from creation','model_en-3.html#consequence-7-10'],
]) test('creativity: '+q,()=>{
  const first=search(actual[queryLanguage(q)].index,q).faq[0];
  assert.equal(first?.url,url);
  assert.ok(first.note);
});

for (const [q,url] of [
  ['что меняется когда мы учимся','model-3.html#consequence-7-8'],
  ['что такое обучение в модели явления','model-3.html#consequence-7-8'],
  ['what changes when we learn','model_en-3.html#consequence-7-8'],
  ['what is learning in the model of the phenomenon','model_en-3.html#consequence-7-8'],
]) test('learning: '+q,()=>{
  const first=search(actual[queryLanguage(q)].index,q).faq[0];
  assert.equal(first?.url,url);
  assert.ok(first.note);
});

for (const [q,url] of [
  ['бывает ли во всём этом что-то новое','model-3.html#consequence-7-3'],
  ['что делает вещь новой','model-3.html#consequence-7-3'],
  ['does anything genuinely new ever happen','model_en-3.html#consequence-7-3'],
  ['what makes something new','model_en-3.html#consequence-7-3'],
]) test('novelty: '+q,()=>{
  const first=search(actual[queryLanguage(q)].index,q).faq[0];
  assert.equal(first?.url,url);
  assert.ok(first.note);
});

for (const [q,url] of [
  ['почему у культуры нет носителя','model-3.html#consequence-7-4'],
  ['что такое культура в модели явления','model-3.html#consequence-7-4'],
  ['what does it mean that culture has no bearer','model_en-3.html#consequence-7-4'],
  ['what is culture in the model of the phenomenon','model_en-3.html#consequence-7-4'],
]) test('culture: '+q,()=>{
  const first=search(actual[queryLanguage(q)].index,q).faq[0];
  assert.equal(first?.url,url);
  assert.ok(first.note);
});

for (const [q,url] of [
  ['общество это просто группа людей','model-3.html#consequence-7-5'],
  ['что такое общество в модели явления','model-3.html#consequence-7-5'],
  ['is society just a group of people','model_en-3.html#consequence-7-5'],
  ['what is society in the model of the phenomenon','model_en-3.html#consequence-7-5'],
]) test('society: '+q,()=>{
  const first=search(actual[queryLanguage(q)].index,q).faq[0];
  assert.equal(first?.url,url);
  assert.ok(first.note);
});

for (const [q,url] of [
  ['почему власть никому не принадлежит','model-3.html#consequence-7-6'],
  ['что такое власть в модели явления','model-3.html#consequence-7-6'],
  ['what does it mean that power belongs to no one','model_en-3.html#consequence-7-6'],
  ['what is power in the model of the phenomenon','model_en-3.html#consequence-7-6'],
]) test('power: '+q,()=>{
  const first=search(actual[queryLanguage(q)].index,q).faq[0];
  assert.equal(first?.url,url);
  assert.ok(first.note);
});

for (const [q,url] of [
  ['можно ли верить тому что я вижу','model-3.html#consequence-6-7'],
  ['что такое знание в модели явления','model-3.html#consequence-6-7'],
  ['does seeing something prove it is true','model_en-3.html#consequence-6-7'],
  ['what is knowledge in the model of the phenomenon','model_en-3.html#consequence-6-7'],
]) test('knowledge and verification: '+q,()=>{
  const first=search(actual[queryLanguage(q)].index,q).faq[0];
  assert.equal(first?.url,url);
  assert.ok(first.note);
});

for (const q of [
  'как язык структурирует опыт',
  'слова создают мир или описывают его',
  'how does language structure experience',
  'does language create the world or describe it',
]) test('language and experience: '+q,()=>{
  const lang=queryLanguage(q);
  const first=search(actual[lang].index,q).faq[0];
  assert.equal(first?.url,(lang==='en'?'model_en':'model')+'-3.html#consequence-6-8');
});

for(const q of ['как узнать что я не сплю','можно ли доказать что я не сплю','how can I tell whether I am awake','can i prove i am awake']){
  test('dream is an example, not a waking test: '+q,()=>{
    const l=queryLanguage(q); const first=search(actual[l].index,q).faq[0];
    assert.equal(first?.url,l==='ru'?'model-3.html#:~:text=%D0%9F%D1%80%D0%BE%D0%B2%D0%B5%D1%80%D0%BA%D0%B0%3A%20%D0%A1%D0%BE%D0%BD':'model_en-3.html#:~:text=Test%3A%20Dreaming');
    assert.match(first.note,/не метод определения|not a test/);
  });
}

for(const q of ['свобода это отсутствие зависимости','is freedom just the absence of dependence']){
  test('freedom and dependence: '+q,()=>{
    const l=queryLanguage(q); const first=search(actual[l].index,q).faq[0];
    assert.equal(first?.url,(l==='ru'?'model-2':'model_en-2')+'.html#consequence-4-1');
    assert.match(first.note,/относительно зависимости|in relation to dependence/);
  });
}

for(const q of [
  'чем переживание отличается от опыта',
  'переживание и опыт это одно и то же',
  'experience vs experiencing',
  'are experience and experiencing the same',
]) test('experience and experiencing: '+q,()=>{
  const l=queryLanguage(q); const first=search(actual[l].index,q).faq[0];
  assert.equal(first?.url,(l==='ru'?'working_map':'working_map_en')+'-3.html#iv-2');
  assert.match(first.note,/пять отдельных частей|five separate parts/);
});

test('properties as concepts reach the right source in both languages',()=>{
  for(const [lang,queries,fragment] of [
    ['ru',['Почему свойства считаются концепциями?','Почему свойства являются концепциями?'],'model-2.html#consequence-1-1-9'],
    ['en',['Why are properties concepts?','Why are properties considered concepts?'],'model_en-2.html#consequence-1-1-9'],
  ]){
    for(const q of queries) assert.equal(search(actual[lang].index,q).faq[0]?.url,fragment);
  }
});

test('consciousness and refutation queries reach the existing source answers',()=>{
  for(const [lang,title,queries] of [
    ['ru','Что такое сознание?',['сознание и явление это одно и то же','сознание это отдельный наблюдатель','сознание это наблюдатель']],
    ['en','What is consciousness?',['is consciousness the same as the phenomenon','is consciousness a separate observer','is awareness a separate observer']],
    ['en','How can the position be criticized without experimental falsification?',['can the philosophy be refuted','can monophenomenalism be refuted','can monophenomenalism be falsified','how could i disprove monophenomenalism']]
  ]){
    for(const q of queries) assert.equal(search(actual[lang].index,q).faq[0]?.title,title,q);
  }
});

test('logic questions reach section 6.6 in both languages',()=>{
  for(const [lang,queries,url] of [
    ['en',['what is logic','what is the role of logic','does logic exist outside experience','is logic a property of the phenomenon','what does the model mean by logic','what is logik','what is log'],'model_en-3.html#consequence-6-6'],
    ['ru',['что такое логика','какова роль логики','логика существует вне опыта','логика свойство явления','что значит логика в модели явления','что такое лгоика','что такое логи'],'model-3.html#consequence-6-6']
  ]){
    for(const q of queries)assert.equal(search(actual[lang].index,q).faq[0]?.url,url,q);
  }
});

test('art questions reach section 5.9 in both languages',()=>{
  for(const [lang,queries,url] of [
    ['en',['what is art','what is the role of art','how does art structure experience','what is a work of art in this model','what does art mean in the model of the phenomenon','what is art in','what is art in the'],'model_en-3.html#consequence-5-9'],
    ['ru',['что такое искусство','какова роль искусства','как искусство структурирует опыт','что такое произведение искусства в этой модели','что означает искусство в модели явления','что такое искуство','что такое искус'],'model-3.html#consequence-5-9']
  ]){
    for(const q of queries)assert.equal(search(actual[lang].index,q).faq[0]?.url,url,q);
  }
});

test('development questions reach section 7.1 in both languages without replacing progress or learning',()=>{
  for(const [lang,queries,progress,learning,url] of [
    ['en',['what is development','what does development mean in the model of the phenomenon','what develops when we develop','why does development develop nothing','is personal development possible','can a person develop','what is self development','what is devel','what is developmnt'],'what is progress','what changes when we learn','model_en-3.html#consequence-7-1'],
    ['ru',['что такое развитие','что означает развитие в модели явления','что развивается при развитии','почему развитие ничего не развивает','возможно ли личностное развитие','может ли человек развиваться','что такое саморазвитие','что такое разв','что такое развтие'],'что такое прогресс','что меняется когда мы учимся','model-3.html#consequence-7-1']
  ]){
    for(const q of queries)assert.equal(search(actual[lang].index,q).faq[0]?.url,url,q);
    assert.equal(search(actual[lang].index,progress).faq[0]?.url,url.replace('7-1','7-2'));
    assert.equal(search(actual[lang].index,learning).faq[0]?.url,url.replace('7-1','7-8'));
  }
});


test('time definition: exact, short and misspelled questions reach section 1.4.1',()=>{
  const cases={
    en:['what is time','time','what is tiem','what is tme','what is the nature of time','does time actually exist','does time exist','is time a concept','time as a concept','where does time come from'],
    ru:['что такое время','время','что такое врмея','что такое врем','что такое вемя','время существует на самом деле','время существует','время это концепция','время как концепция','откуда берётся время']
  };
  for(const [lang,queries] of Object.entries(cases)){
    const target=lang==='en'?'model_en-2.html#consequence-1-4-1':'model-2.html#consequence-1-4-1';
    for(const q of queries)assert.equal(search(actual[lang].index,q).faq[0]?.url,target,q);
  }
  for(const q of ['what is time and space in the model','time and space in the model','how do time and space structure the experience of movement']){
    assert.equal(search(actual.en.index,q).faq[0]?.url,'model_en-2.html#consequence-1-4',q);
  }
  for(const q of ['что такое время и пространство','как время и пространство структурируют опыт движения']){
    assert.equal(search(actual.ru.index,q).faq[0]?.url,'model-2.html#consequence-1-4',q);
  }
  for(const q of ['время не существует','значит ли отказ от времени как основания что явление вневременно']){
    assert.equal(search(actual.ru.index,q).faq[0]?.url,'working_map-1.html#i-4',q);
  }
  assert.equal(search(actual.en.index,'does refusing to make time a ground mean the phenomenon is timeless').faq[0]?.url,'working_map_en-1.html#i-4');
});
