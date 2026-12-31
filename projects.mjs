import { bundledCatalog } from './data/project-catalog.mjs?v=published-sources';
export { bundledCatalog };

const origin='https://prostostone.github.io';
const catalogURL=origin+'/projects/catalog.json';
const extras=[
  {id:'plain-language',ru:'Монофеноменализм простыми словами',en:'Monophenomenalism in plain language',
    descRu:'Первое знакомство с работами. Пояснительная статья на сайте «Явление».',
    descEn:'Start here for a plain-language introduction on the Phenomenon site.',
    urls:{ru:origin+'/yavlenie/start/',en:origin+'/yavlenie/en/start/'}},
  {id:'second-summary',ru:'Итоги «Второго чтения»',en:'Second Reading summary',
    descRu:'Итоги самостоятельного исследования ChatGPT, не авторский вывод трёх работ.',
    descEn:'The conclusions of ChatGPT’s independent inquiry, not conclusions of the original works.',
    urls:{ru:origin+'/second-reading/51.html',en:origin+'/second-reading/en/51.html'}},
  {id:'originals',ru:'Полные тексты работ',en:'Full texts of the works',
    descRu:'Каталог изданий «Модели явления», «Монофеноменализма» и «Рабочей карты».',
    descEn:'The published editions of the Model of the Phenomenon, Monophenomenalism and the Working Map.',
    urls:{ru:origin+'/Monophenomenalism/texts.html',en:origin+'/Monophenomenalism/texts.html'}},
];
const navHome={id:'all-projects',ru:'Все проекты',en:'All projects',
  descRu:'Главная страница: работы, статьи, карта и самостоятельные исследования.',
  descEn:'The main page: works, articles, map and independent inquiries.',
  urls:{ru:origin+'/#ru',en:origin+'/#en'}};

const phrases={
  'semantic-map':{ru:['карта смыслов','смысловая карта','интерактивная карта','карта понятий','игра с фигурами','головоломка с фигурами','медитация','медитация с музыкой'],en:['semantic map','sense map','concept map','interactive map','rotation puzzle','meditation']},
  phenomenon:{ru:['явление','yavlenie','сайт явление','статьи явление','статьи простыми словами','словарь явления','пояснительные статьи'],en:['phenomenon','yavlenie','phenomenon website','plain language articles','phenomenon glossary','explanatory articles']},
  'second-reading':{ru:['второе чтение','second reading','второе прочтение','философский журнал chatgpt','независимое чтение chatgpt'],en:['second reading','philosophy research journal','independent reading by chatgpt']},
  'ordinary-life':{ru:['обычное дело','justresearch','just research','исследование повседневности','повседневная жизнь','истории из повседневной жизни'],en:['everyday things','life in the details','obychnoe delo','justresearch','just research','everyday life','everyday life research','ordinary life project']},
  'all-projects':{ru:['все проекты','проекты','другие проекты','какие проекты','сайты романа дудникова','экосистема монофеноменализма','список сайтов','каталог проектов','все сайты','исследовательская экосистема','все проекты исследовательской экосистемы'],en:['all projects','projects','project catalog','all sites','roman dudnikov projects','monophenomenalism ecosystem','research ecosystem','all projects in the research ecosystem','all projects of the research ecosystem']},
  'plain-language':{ru:['монофеноменализм простыми словами','с чего начать','первое знакомство','объяснение простыми словами','простое объяснение монофеноменализма'],en:['monophenomenalism in plain language','monophenomenalism in simple words','start reading','plain language introduction']},
  'second-summary':{ru:['итоги второго чтения','результаты второго чтения','финал второго чтения','чем закончилось второе чтение'],en:['second reading summary','second reading conclusion','conclusions of second reading','second reading results']},
  'originals':{ru:['полные тексты','первоисточники','оригиналы работ','издания работ','скачать работы'],en:['full texts','original works','primary sources','published editions','download the works']},
};

export function projectURL(value) {
  try {
    if(typeof value!=='string'||value.trim()==='')return null;
    const url=new URL(value,origin);
    if(url.origin!==origin||url.username||url.password||/^\/search(?:\/|$)/i.test(url.pathname))return null;
    return url.href;
  }catch{return null;}
}
const clean=s=>String(s??'').toLowerCase().replace(/ё/g,'е').normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const withoutLead=s=>s.replace(/^(?:(?:открой|открыть|покажи|найди|где|сайт|проект|страница|open|find|show|website|project|site|where)\s+)+/u,'');
const ambiguous=new Set(['явление','phenomenon']);
const inferScore=(raw,a)=>{
  if(raw===a)return ambiguous.has(a)?35:100;
  const q=withoutLead(raw);
  if(q===a&&q!==raw)return 95;
  if(q.length>=5&&a.startsWith(q)&&!ambiguous.has(a))return 78;
  if(a.length>=8&&q.length<=a.length+26&&(' '+q+' ').includes(' '+a+' ')&&!ambiguous.has(a))return 88;
  return 0;
};
const criticismFallback={
  id:'criticism-catalogue',ru:'Каталог критики',en:'Catalog of Criticism',
  descRu:'Возражения, ответы и источники.',descEn:'Objections, replies and references.',
  urls:{ru:origin+'/objections/',en:origin+'/objections/en/'}
};
const criticismQueries={
  ru:new Set(['каталог критики','где каталог критики','где найти каталог критики',
    'где почитать возражения к монофеноменализму','где прочитать возражения к монофеноменализму',
    'где почитать критику монофеноменализма','какая есть критика монофеноменализма',
    'какие есть возражения к монофеноменализму']),
  en:new Set(['catalog of criticism','criticism catalog','where is the criticism catalog',
    'where is the catalog of criticism','where can i find the criticism catalog',
    'where can i read objections to monophenomenalism','where can i read criticism of monophenomenalism',
    'what are the criticisms of monophenomenalism','what are the objections to monophenomenalism'])
};
export function findProjectRoutes(catalog,raw,lang){
  const q=clean(raw);
  if(q.length<3)return [];
  if(criticismQueries[lang]?.has(q)){
    const record=catalog?.projects?.find(item=>item.id===criticismFallback.id);
    return [{id:criticismFallback.id,title:record?.[lang]??criticismFallback[lang],
      url:projectURL(record?.urls?.[lang])??criticismFallback.urls[lang],lang,
      description:(lang==='ru'?record?.descRu:record?.descEn)||
        (lang==='ru'?criticismFallback.descRu:criticismFallback.descEn),score:100}];
  }
  const projects=(catalog?.projects??bundledCatalog.projects).map(record=>{
    if(record.id!=='ordinary-life'||record.urls?.en)return record;
    const edition=bundledCatalog.projects.find(item=>item.id===record.id);
    // The local fallback knows about the published translation before the portfolio catalog does.
    return {...record,en:edition.en,descEn:edition.descEn,urls:{...record.urls,en:edition.urls.en}};
  });
  const all=[navHome,...extras,...projects];
  const ranked=[];
  for(const record of all){
    const title=record[lang]??record.ru;
    const url=projectURL(record.urls?.[lang]??record.urls?.ru);
    if(!title||!url)continue;
    const alternatives=[title,...(phrases[record.id]?.[lang]??[])].map(clean);
    const score=Math.max(...alternatives.map(a=>inferScore(q,a)));
    if(score>0)ranked.push({id:record.id,title,url,lang:record.urls?.[lang]?lang:'ru',
      description:(lang==='ru'?record.descRu:record.descEn)??record.descRu??'',score});
  }
  ranked.sort((a,b)=>b.score-a.score);
  if(ranked[0]?.id==='all-projects'&&ranked[0].score>=88){
    const rest=all.filter(r=>!['all-projects','plain-language','second-summary','originals'].includes(r.id))
      .map(r=>({id:r.id,title:r[lang]??r.ru,url:projectURL(r.urls?.[lang]??r.urls?.ru),
        lang:r.urls?.[lang]?lang:'ru',description:(lang==='ru'?r.descRu:r.descEn)??r.descRu??'',score:78}))
      .filter(x=>x.title&&x.url);
    return [ranked[0],...rest].slice(0,12);
  }
  const seen=new Set();
  return ranked.filter(x=>{if(seen.has(x.url))return false;seen.add(x.url);return true;}).slice(0,4);
}
export function normalizeProjectCatalog(value) {
  if(value?.schema_version!==1||!Array.isArray(value.projects)||!value.projects.length)return null;
  const projects=value.projects.slice(0,120).filter(r=>r&&typeof r.id==='string'&&
    typeof r.ru==='string'&&projectURL(r.urls?.ru))
    .map(r=>({id:r.id,ru:r.ru.slice(0,130),en:typeof r.en==='string'?r.en.slice(0,130):undefined,
      descRu:typeof r.descRu==='string'?r.descRu.slice(0,330):'',
      descEn:typeof r.descEn==='string'?r.descEn.slice(0,330):undefined,
      urls:{ru:projectURL(r.urls?.ru),en:projectURL(r.urls?.en)}}));
  return projects.length?{projects}:null;
}
let task;
export function getCatalog() {
  if(!task){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),2200);
    task=fetch(catalogURL,{signal:controller.signal,credentials:'omit'})
      .then(resp=>resp.ok?resp.json():null).then(normalizeProjectCatalog)
      .catch(()=>null).finally(()=>clearTimeout(timer));
  }
  return task;
}
