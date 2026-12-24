import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');

for(const lang of ['ru','en'])test('server HTML catalog: '+lang,()=>{
  const html=read('questions-'+lang+'.html');
  const faq=JSON.parse(read('data/'+lang+'.json')).faq;
  assert.ok(html.includes('<html lang="'+lang+'">'));
  assert.doesNotMatch(html,/<script\b|<[^>]*\s(?:hidden|aria-hidden=)/i);
  assert.equal((html.match(/<article id="q\d+"/g)??[]).length,faq.length);
  assert.equal((html.match(/href="https:\/\/prostostone\.github\.io\/Monophenomenalism\/(?:model|working_map|monophenomenalism)[^"]+\.html#/g)??[]).length,faq.length);
  for(const stem of ['model','working_map','monophenomenalism'])assert.ok(html.includes(stem+'_'+lang+'.txt'));
  for(const path of ['/yavlenie/','/second-reading/','/Justresearch/'])assert.ok(html.includes('https://prostostone.github.io'+path));
  assert.match(html,lang==='ru'?/не цитаты автора/:/not quotations from the author/);
  assert.match(html,lang==='ru'?/Независимое исследование ИИ/:/Independent AI research/);
});
test('text alternatives and directory are discoverable from static search HTML',()=>{
  const home=read('index.html');
  for(const lang of ['ru','en']){
    assert.ok(home.includes('href="questions-'+lang+'.html"'));
    for(const file of ['llms.txt','sitemap.xml'])assert.ok(read(file).includes('/search/questions-'+lang+'.html'));
  }
  assert.ok(home.includes('href="llms.txt"'));
});
