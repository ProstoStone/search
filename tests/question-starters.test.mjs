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

test('casual openers offer real questions without hijacking longer queries',()=>{
  for(const [lang,prefixes] of Object.entries({
    ru:['чё кого','ЧО, КОГО?!','привет','привет, как дела?','как дела','как жить'],
    en:['Hi!','What’s up?','hello, how are you?','how should I live'],
  })){
    for(const prefix of prefixes){
      const choices=questionStarters(prefix,lang);
      assert.equal(choices.length,3,prefix);
      for(const choice of choices){
        assert.ok(search(indexes[lang],choice).faq[0]?.note||findProjectRoutes(bundledCatalog,choice,lang).length,choice);
      }
    }
  }
  assert.equal(questionStarters('кто','ru')[0],'Кто я?');
  assert.equal(questionStarters('who','en')[0],'Who am I?');
  for(const [q,lang] of [['как жить со свободой воли','ru'],['привет мир','ru'],['how should I live without certainty','en']]){
    assert.deepEqual(questionStarters(q,lang),[]);
  }
});
