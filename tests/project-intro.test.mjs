import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {matchProjectIntro,projectIntro} from '../project-intro.mjs';

for (const [lang,entry] of Object.entries(projectIntro)) {
  test('project overview: '+lang,()=>{
    for (const q of [entry.title,...entry.variants]) {
      assert.equal(matchProjectIntro(q.toUpperCase()+'?!',lang),entry,q);
    }
    const catalog=readFileSync(new URL('../questions-'+lang+'.html',import.meta.url),'utf8');
    assert.ok(catalog.includes('id="about-project"'));
    assert.ok(catalog.includes(entry.description));
    assert.ok(catalog.includes(lang==='en'?'https://prostostone.github.io/en/':entry.url));
  });
}
for (const [q,l] of [
  ['а чё это такое, блин?!','ru'],['што ето','ru'],['ну это чо','ru'],['что это нахуй такое','ru'],
  ['Wait, what’s this?','en'],['So, what’s this about?','en'],['whats this?!','en'],["what’s this search tool?",'en'],
]){
  test(q,()=>assert.equal(matchProjectIntro(q,l),projectIntro[l]));
}
for (const [q,l] of [
  ['что','ru'],['что такое','ru'],['что такое явление','ru'],['что это такое свобода воли','ru'],
  ['что это такое монофеноменализм','ru'],['что это за проект «Второе чтение»','ru'],['где починить сканер','ru'],
  ['what','en'],['what is','en'],['what is monophenomenalism','en'],['what does this mean for free will','en'],
  ['what is this site saying about Buddhism','en'],['what is this project Second Reading','en'],
]){
  test('leave specific or unfinished query unchanged: '+q,()=>assert.equal(matchProjectIntro(q,l),null));
}
