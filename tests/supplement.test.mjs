import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lookupSupplement,supplementURL} from '../supplement.mjs';
import {readerQuery,readerStarters} from '../reader-query.mjs';
import {supportIntent,supportLink,supportCopy} from '../support.mjs';
import {prepare,search} from '../engine.mjs';

const read=(lang,prefix='')=>JSON.parse(readFileSync(new URL('../data/'+prefix+lang+'.json',import.meta.url)));
const indexes={ru:read('ru','supplement-'),en:read('en','supplement-')};

test('separate projects, all public numbered issues and bilingual articles',()=>{
  const counts=Object.fromEntries(Object.entries(indexes).map(([lang,{docs}])=>[lang,
    Object.fromEntries([...new Set(docs.map(x=>x[0]))].map(kind=>[kind,docs.filter(x=>x[0]===kind).length]))]));
  assert.deepEqual(counts,{ru:{article:20,'second-reading':51,Justresearch:52},en:{article:20,'second-reading':51}});
  for(const {docs} of Object.values(indexes)){
    assert.equal(new Set(docs.map(x=>x[2])).size,docs.length);
    assert.ok(docs.every(x=>supplementURL(x[2])));
  }
  for(const url of ['//example.com/a','javascript:alert(1)','/yavlenie/../evil/','/yavlenie/a/?unsafe=1'])assert.equal(supplementURL(url),null);
});

const examples=[
 ['ru','Кто я вообще?','article','/ya-ne-nuzhno-ustranyat/'],
 ['ru','в чём, блин, смысл жизни','article','/nihilism-without-verdict/'],
 ['ru','боль ненастоящая?','article','/bol-ne-vydumka/'],
 ['ru','почему я всегда косячу','article','/mistakes/'],
 ['ru','другие люди вообще существуют','article','/ya-mir-drugie/'],
 ['ru','история астрономии','second-reading','/second-reading/'],
 ['ru','У тебя же было два часа','Justresearch','/Justresearch/01.html'],
 ['ru','Второе чтение выпуск 50','second-reading','/second-reading/50.html'],
 ['ru','Обычное дело запись 42','Justresearch','/Justresearch/42.html'],
 ['en','Who the hell am I?','article','/ya-ne-nuzhno-ustranyat/'],
 ['en','Does oneness mean sameness?','article','/odno-ne-znachit-odinakovo/'],
 ['en','When Did the Star Acquire a Past?','second-reading','/second-reading/en/01.html'],
 ['en','Second Reading issue 50','second-reading','/second-reading/en/50.html'],
];
for(const [lang,q,kind,url] of examples)test(q,()=>{
  const {slugs}=readerQuery(q,lang);
  const best=lookupSupplement(indexes[lang],q,slugs).find(entry=>entry.kind===kind);
  assert.ok(best?.url.includes(url),JSON.stringify(best));
});

test('casual openers and primary phrasing',()=>{
  for(const [lang,q] of [['ru','Удиви меня'],['ru','Не знаю что спросить'],['ru','Нихрена не понял'],['en','Surprise me']]){
    const wording=readerStarters(q,lang);
    assert.equal(wording.length,3);
    const primary=prepare(read(lang));
    assert.ok(wording.every(choice=>search(primary,readerQuery(choice,lang).query).faq.length));
  }
  assert.equal(readerQuery('Кто я нахуй?', 'ru').query,'кто я');
  assert.equal(readerQuery('что за хрень этот монофеноменализм', 'ru').query,'что такое монофеноменализм');
  assert.equal(readerQuery('Где K21?', 'ru').query,'Где K21?');
});
test('unrelated search does not show reading recommendations',()=>{
  for(const [lang,q] of [['ru','как приготовить борщ'],['ru','как подключить принтер'],['en','how to refinance a loan']]){
    assert.deepEqual(lookupSupplement(indexes[lang],q),[]);
  }
});

for(const [lang,kind,queries] of [
 ['ru','urgent',['я не хочу больше жить','я не хочу, блин, жить','хочу покончить с собой','мысли о самоубийстве','я не вижу смысла жить','жить больше не хочу','меня сейчас бьют']],
 ['ru','support',['помогите пожалуйста','мне нужна помощь','мне пиздец','у меня депрессия','никому не нужна','не с кем поговорить']],
 ['ru',null,['как жить','помоги понять свободу','в чем смысл жизни','а если высшего смысла нет','что после смерти','я не хочу жить в Москве','страх смерти']],
 ['en','urgent',["I don't want to live anymore","I am going to hurt myself","I am suicidal"]],
 ['en','support',['Help me','I feel lonely','I have depression','I need someone to talk to']],
 ['en',null,['what is death','help me understand concepts','what is the point of life',"I don't want to live in the city"]],
]){
  for(const query of queries)test('support: '+query,()=>assert.equal(supportIntent(query,lang),kind));
}
test('support links to a publicly available directory, not project text',()=>{
  assert.equal(supportLink,'https://findahelpline.com/');
  for(const p of Object.values(supportCopy))assert.ok(p.urgent[1]&&p.support[1]&&p.link);
});
