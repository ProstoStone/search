import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { questionStarters } from '../question-starters.mjs';
import { prepare, search } from '../engine.mjs';
import { bundledCatalog, findProjectRoutes } from '../projects.mjs';

const indexes=Object.fromEntries(['ru','en'].map(lang=>[
  lang,prepare(JSON.parse(readFileSync(new URL('../data/'+lang+'.json',import.meta.url))))
]));
for (const [lang, prefixes] of Object.entries({
  ru:'как где в чем что почему зачем можно есть кто нужно если с какие когда о',
  en:'how where in what why can does is do who which if when are',
})) {
  for (const prefix of prefixes.split(' ')) test(lang+': '+prefix,()=>{
    const choices=questionStarters(prefix,lang);
    assert.ok(choices.length>=2&&choices.length<=3);
    assert.equal(new Set(choices).size,choices.length);
    assert.ok(choices.every(q=>q.toLowerCase().replace(/ё/g,'е').startsWith(prefix)));
    for(const choice of choices){
      const answer=search(indexes[lang],choice);
      assert.ok(answer.faq.length||findProjectRoutes(bundledCatalog,choice,lang).length,choice);
    }
  });
}
test('incomplete multiword openers, spacing and punctuation',()=>{
  assert.deepEqual(questionStarters(' В   чём? ','ru'),questionStarters('в','ru'));
  assert.deepEqual(questionStarters('гд','ru'),questionStarters('где','ru'));
  assert.deepEqual(questionStarters('можно ли','ru'),questionStarters('можно','ru'));
  assert.deepEqual(questionStarters('what is','en'),questionStarters('what','en'));
});
test('empty and substantive queries are left to ordinary search',()=>{
  for(const [text,lang] of [['','ru'],['мозг','ru'],['время','ru'],['как работает выбор','ru'],['сон','ru'],['what is time','en'],['freedom','en'],['где полные тексты','ru']]){
    assert.deepEqual(questionStarters(text,lang),[],text);
  }
});
