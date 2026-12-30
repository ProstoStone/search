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

test('standalone and text catalogs share the crawlable ecosystem footer in each language',()=>{
  const home=read('index.html');
  const common=['/Monophenomenalism/index.html','/search/','/Monophenomenalism/texts.html','/Monophenomenalism/preprints.html','/Monophenomenalism/zenodo.html','/Monophenomenalism/philarchive.html','https://orcid.org/0009-0003-2894-7386','https://philpeople.org/profiles/roman-dudnikov','/ai_guide_ru.txt','/ai_guide_en.txt','/llms.txt','/projects/catalog.json'];
  const getFooter=(html,lang)=>html.match(new RegExp('<footer class="ecosystem-footer [^"]+" lang="'+lang+'">.*?</footer>','s'))?.[0];
  for(const lang of ['ru','en']){
    const catalog=read('questions-'+lang+'.html'), standaloneFooter=getFooter(home,lang), catalogFooter=getFooter(catalog,lang);
    assert.ok(standaloneFooter&&catalogFooter);
    assert.equal(standaloneFooter.replace('search-footer search-footer-'+lang,'search-catalog-footer'),catalogFooter);
    for(const path of [...common, lang==='ru'?'/':'/en/',lang==='ru'?'/map/':'/map/en.html','/workspace/#lang='+lang+'&amp;section=start']){
      assert.equal(standaloneFooter.split('href="'+path+'"').length-1,1,path);
    }
    assert.equal((standaloneFooter.match(/class="es-footer-group"/g)??[]).length,3);
    assert.equal((standaloneFooter.match(/target="_blank" rel="noopener noreferrer"/g)??[]).length,2);
    const getTools=html=>html.match(new RegExp('<div class="ecosystem-footer-tools[^"]*" lang="'+lang+'">.*?</div>(?=<footer)','s'))?.[0];
    const standaloneTools=getTools(home), catalogTools=getTools(catalog);
    assert.ok(standaloneTools&&catalogTools);
    assert.equal(standaloneTools.replace(' search-footer-tools search-footer-'+lang,''),catalogTools);
    for(const path of ['/search/questions-ru.html','/search/questions-en.html','/search/llms.txt']){
      assert.ok(standaloneTools.includes('href="'+path+'"'));
      assert.ok(!standaloneFooter.includes('href="'+path+'"'));
    }
    assert.match(standaloneTools,/<a class="es-footer-to-top" href="#top">/);
    assert.ok(!standaloneFooter.includes('href="#top"'));
    assert.equal((standaloneFooter.match(/<a href=/g)??[]).length,15);
    assert.ok(home.includes('id="top"')&&catalog.includes('id="top"'));
    assert.equal((catalog.match(/assets\/ecosystem-footer\.css\?v=2/g)??[]).length,1);
  }
  assert.equal((home.match(/assets\/ecosystem-footer\.css\?v=2/g)??[]).length,1);
  assert.match(home,/html\[lang="ru"\] \.search-footer-en, html\[lang="en"\] \.search-footer-ru/);
  assert.match(home,/<\/main>\s*<!-- Generated ecosystem footer: begin -->/);
});
