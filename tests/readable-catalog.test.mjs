import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');

for(const lang of ['ru','en'])test('server HTML catalog: '+lang,()=>{
  const html=read('questions-'+lang+'.html');
  const faq=JSON.parse(read('data/'+lang+'.json')).faq;
  assert.ok(html.includes('<html lang="'+lang+'">'));
  const schema=html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s);
  assert.ok(schema,'CollectionPage metadata missing');
  const data=JSON.parse(schema[1]);
  assert.equal(data['@type'],'CollectionPage');
  assert.equal(data.url,'https://prostostone.github.io/search/questions-'+lang+'.html');
  assert.equal(data.inLanguage,lang);
  assert.equal(data.citation.length,3);
  assert.ok(data.citation.every(ref=>ref.url.endsWith('_'+lang+'.txt')));
  assert.ok(!data.author,'navigation notes are not authored quotations');
  assert.equal(data.about.name,lang==='ru'?'Монофеноменализм':'Monophenomenalism');
  assert.match(html,lang==='ru'?/<title>Монофеноменализм: вопросы и источники/:/<title>Monophenomenalism: questions and sources/);
  assert.match(html,lang==='ru'?/<meta name="description" content="Вопросы о монофеноменализме/:/<meta name="description" content="Questions about monophenomenalism/);
  assert.doesNotMatch(html.replace(schema[0],''),/<script\b|<[^>]*\s(?:hidden|aria-hidden=)/i);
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

test('standalone search keeps only the search surface, with no ecosystem footer',()=>{
  const home=read('index.html');
  assert.doesNotMatch(home,/<footer|ecosystem-footer|search-footer-/);
  assert.match(home,/<input id="query" type="search"/);
  assert.match(home,/<div id="results" class="results" hidden>/);
  assert.match(home,/portal-return\.js\?v=search-return-20261231/);
  assert.match(home,/<\/main>\s*<\/body>/);
});
test('text catalogs retain the crawlable ecosystem footer in each language',()=>{
  const common=['/Monophenomenalism/index.html','/search/','/Monophenomenalism/texts.html','/Monophenomenalism/preprints.html','/Monophenomenalism/zenodo.html','/Monophenomenalism/philarchive.html','https://orcid.org/0009-0003-2894-7386','https://philpeople.org/profiles/roman-dudnikov','/ai_guide_ru.txt','/ai_guide_en.txt','/llms.txt','/projects/catalog.json'];
  for(const lang of ['ru','en']){
    const catalog=read('questions-'+lang+'.html');
    const catalogFooter=catalog.match(new RegExp('<footer class="ecosystem-footer [^"]+" lang="'+lang+'">.*?</footer>','s'))?.[0];
    assert.ok(catalogFooter);
    for(const path of [...common, lang==='ru'?'/':'/en/',lang==='ru'?'/map/':'/map/en.html','/workspace/#lang='+lang+'&amp;section=start']){
      assert.equal(catalogFooter.split('href="'+path+'"').length-1,1,path);
    }
    assert.equal((catalogFooter.match(/class="es-footer-group"/g)??[]).length,3);
    assert.equal((catalogFooter.match(/target="_blank" rel="noopener noreferrer"/g)??[]).length,2);
    const catalogTools=catalog.match(new RegExp('<div class="ecosystem-footer-tools[^"]*" lang="'+lang+'">.*?</div>(?=<footer)','s'))?.[0];
    assert.ok(catalogTools);
    for(const path of ['/search/questions-ru.html','/search/questions-en.html','/search/llms.txt']){
      assert.ok(catalogTools.includes('href="'+path+'"'));
      assert.ok(!catalogFooter.includes('href="'+path+'"'));
    }
    assert.match(catalogTools,/<a class="es-footer-to-top" href="#top">/);
    assert.ok(!catalogFooter.includes('href="#top"'));
    assert.equal((catalogFooter.match(/<a href=/g)??[]).length,15);
    assert.ok(catalog.includes('id="top"'));
    assert.equal((catalog.match(/assets\/ecosystem-footer\.css\?v=2/g)??[]).length,1);
  }
});

test('three exact FAQ questions link to their matching language topic guides',()=>{
  const routes={10:'five-theses',37:'consciousness-and-other-minds',74:'truth-and-knowledge'};
  for(const lang of ['ru','en']){
    const html=read('questions-'+lang+'.html');
    const faq=JSON.parse(read('data/'+lang+'.json')).faq;
    const articleMatches=[...html.matchAll(/<article id="q(\d+)">(.*?)<\/article>/gs)];
    assert.equal((html.match(/class="topic-guide"/g)??[]).length,3);
    for(const [id,slug] of Object.entries(routes)){
      const article=articleMatches.find(m=>Number(m[1])===Number(id));
      assert.ok(article);
      assert.ok(article[2].includes('<h3>'+faq[Number(id)-1][0]+'</h3>'));
      const target='https://prostostone.github.io/map/text/'+(lang==='en'?'en/':'')+'topics/'+slug+'/';
      assert.equal(article[2].split('href="'+target+'"').length-1,1);
    }
  }
});
