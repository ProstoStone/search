import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lookupSupplement,supplementURL} from '../supplement.mjs';
import {readerQuery,readerStarters} from '../reader-query.mjs';
import {prepare,search} from '../engine.mjs';

const read=(lang,prefix='')=>JSON.parse(readFileSync(new URL('../data/'+prefix+lang+'.json',import.meta.url)));
const indexes={ru:read('ru','supplement-'),en:read('en','supplement-')};

test('separate projects, all public numbered issues and bilingual articles',()=>{
  const counts=Object.fromEntries(Object.entries(indexes).map(([lang,{docs}])=>[lang,
    Object.fromEntries([...new Set(docs.map(x=>x[0]))].map(kind=>[kind,docs.filter(x=>x[0]===kind).length]))]));
  for(const lang of ['ru','en']){
    assert.ok(counts[lang].article>=20);
    assert.ok(counts[lang]['second-reading']>=51);
    assert.ok(counts[lang].Justresearch>=52);
    for(let n=1;n<=50;n++){
      const path='/Justresearch/'+(lang==='en'?'en/':'')+String(n).padStart(2,'0')+'.html';
      assert.ok(indexes[lang].docs.some(doc=>doc[2]===path),path);
    }
  }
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
 ['en','You had two whole hours','Justresearch','/Justresearch/en/01.html'],
 ['en','Everyday Things entry 42','Justresearch','/Justresearch/en/42.html'],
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

test('recognized new project text is a neutral publication, not an AI result',()=>{
  const entry=lookupSupplement({docs:[['material','Distinctive new work','/new/en/reading.html','']],terms:{}},'Distinctive new work')[0];
  assert.equal(entry?.kind,'material');
  assert.equal(entry?.url,'https://prostostone.github.io/new/en/reading.html');
  assert.equal(supplementURL('/search/questions-en.html'),null);
});

test('color on different backgrounds routes to the illustrated supplement, not an unrelated FAQ',()=>{
  for(const [lang,q] of [
    ['ru','Почему один и тот же цвет выглядит по-разному?'],
    ['ru','Как фон влияет на восприятие цвета?'],
    ['en','Why does the same color look different?'],
    ['en','Why does the same colour look different on different backgrounds?'],
  ]){
    const interpreted=readerQuery(q,lang);
    const primary=search(prepare(read(lang)),interpreted.query);
    assert.equal(primary.faq.length+primary.sections.length,0);
    const best=lookupSupplement(indexes[lang],q,interpreted.slugs)[0];
    assert.equal(best.kind,'article');
    assert.equal(best.url,'https://prostostone.github.io/yavlenie/'+(lang==='en'?'en/':'')+'gradient/');
  }
});
