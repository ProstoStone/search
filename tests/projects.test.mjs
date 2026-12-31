import test from 'node:test';
import assert from 'node:assert/strict';
import { bundledCatalog, findProjectRoutes, normalizeProjectCatalog, projectURL } from '../projects.mjs';

for (const [q,l,url] of [
  ['Карта смыслов','ru','/map/'],
  ['медитация','ru','/map/'],
  ['сайт Явление','ru','/yavlenie/'],
  ['explanatory articles','en','/yavlenie/en/'],
  ['Второе чтение','ru','/second-reading/'],
  ['итоги второго чтения','ru','/second-reading/51.html'],
  ['second reading','en','/second-reading/en/'],
  ['Обычное дело','ru','/Justresearch/'],
  ['justresearch','en','/Justresearch/en/'],
  ['Everyday Things','en','/Justresearch/en/'],
  ['с чего начать','ru','/yavlenie/start/'],
  ['Monophenomenalism in plain language','en','/yavlenie/en/start/'],
  ['первоисточники','ru','/Monophenomenalism/texts.html'],
]){
  test(q,()=>assert.equal(new URL(findProjectRoutes(bundledCatalog,q,l)[0].url).pathname,url));
}
test('site Явление is a secondary result for an ambiguous keyword',()=>{
  assert.equal(findProjectRoutes(bundledCatalog,'явление','ru')[0].score,35);
  assert.deepEqual(findProjectRoutes(bundledCatalog,'что такое явление','ru'),[]);
});
test('all projects uses root and all four catalog destinations',()=>{
  const results=findProjectRoutes(bundledCatalog,'все проекты','ru');
  assert.equal(results[0].url,'https://prostostone.github.io/#ru');
  assert.equal(results.length,5);
});
for (const [query,lang] of [
  ['Исследовательская экосистема','ru'],
  ['Все проекты исследовательской экосистемы','ru'],
  ['Research ecosystem','en'],
  ['All Projects in the Research Ecosystem','en'],
  ['All projects of the research ecosystem','en'],
]){
  test('research ecosystem navigation: '+query,()=>{
    const expected=findProjectRoutes(bundledCatalog,lang==='ru'?'все проекты':'all projects',lang);
    assert.equal(expected[0].url,'https://prostostone.github.io/#'+lang);
    assert.deepEqual(findProjectRoutes(bundledCatalog,query,lang),expected);
  });
}
test('the published English edition works even with an older portfolio catalog',()=>{
  const catalog={projects:[{id:'ordinary-life',ru:'Обычное дело',urls:{ru:'/Justresearch/'}}]};
  assert.equal(findProjectRoutes(catalog,'Everyday Things','en')[0].url,'https://prostostone.github.io/Justresearch/en/');
});
test('safely accepts a new project from the official catalog',()=>{
  const catalog=normalizeProjectCatalog({schema_version:1,projects:[
    {id:'new',ru:'Новый проект',descRu:'Описание',urls:{ru:'/new-project/'}},
    {id:'outside',ru:'Другой сайт',urls:{ru:'https://example.com/'}},
  ]});
  assert.equal(catalog.projects.length,1);
  assert.equal(findProjectRoutes(catalog,'новый проект','ru')[0].url,'https://prostostone.github.io/new-project/');
  for (const bad of [null,'','https://evil.test','//evil.test/path','javascript:alert(1)','/search/'])
    assert.equal(projectURL(bad),null);
});
for (const q of ['сон','что такое истина','солипсизм','свобода воли','погода в океане завтра',''])
  test('no project inserted into '+q,()=>assert.deepEqual(findProjectRoutes(bundledCatalog,q,'ru'),[]));

test('direct criticism queries lead to the catalogue in the query language',()=>{
  const catalog=normalizeProjectCatalog({schema_version:1,projects:[
    {id:'criticism-catalogue',ru:'Каталог критики',en:'Catalog of Criticism',
      urls:{ru:'/objections/',en:'/objections/en/'}},
    {id:'objections-map',ru:'Карта возражений',en:'Map of Objections',urls:{ru:'/mapobjections/'}}
  ]});
  for(const [q,lang,path] of [
    ['Где почитать возражения к монофеноменализму?','ru','/objections/'],
    ['Какая есть критика монофеноменализма?','ru','/objections/'],
    ['Where can I read objections to monophenomenalism?','en','/objections/en/'],
    ['What are the criticisms of monophenomenalism?','en','/objections/en/']
  ]){
    for(const source of [catalog,bundledCatalog]){
      const [hit]=findProjectRoutes(source,q,lang);
      assert.equal(new URL(hit.url).pathname,path);
      assert.ok(hit.score>=78);
    }
  }
  assert.equal(findProjectRoutes(catalog,'Map of Objections','en')[0].id,'objections-map');
  assert.deepEqual(findProjectRoutes(catalog,'What does monophenomenalism not claim?','en'),[]);
  assert.deepEqual(findProjectRoutes(catalog,'Как классифицируются возражения?','ru'),[]);
});
