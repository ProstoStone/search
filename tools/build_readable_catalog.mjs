import {readFileSync,writeFileSync} from 'node:fs';
import {bookNames} from '../engine.mjs';
import {projectIntro} from '../project-intro.mjs';
import {supplementURL} from '../supplement.mjs';

const origin='https://prostostone.github.io';
const search=origin+'/search/';
const primary=origin+'/Monophenomenalism/';
const root=new URL('../',import.meta.url);
const read=name=>JSON.parse(readFileSync(new URL(name,root),'utf8'));
const write=(name,body)=>writeFileSync(new URL(name,root),body);
const esc=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
const link=(url,title)=>'<a href="'+esc(url)+'">'+esc(title)+'</a>';
const langPages={ru:'questions-ru.html',en:'questions-en.html'};
const footerCSS='<link rel="stylesheet" href="https://prostostone.github.io/assets/ecosystem-footer.css?v=2">';
const footerNote={
  ru:{title:'Задай вопрос',note:'Поиск по работам Романа Дудникова.',local:'Ссылки поиска',top:'Наверх ↑',index:'Индекс поиска (TXT)',ecosystem:'Экосистема',projects:'Все проекты',works:'Основные работы',map:'Карта смыслов',question:'Задай вопрос',publications:'Публикации',texts:'Полные тексты',ai:'Для ИИ'},
  en:{title:'Ask a Question',note:'Search Roman Dudnikov’s works.',local:'Search links',top:'Back to top ↑',index:'Search index (TXT)',ecosystem:'Ecosystem',projects:'All projects',works:'Original works',map:'Semantic Map',question:'Ask a Question',publications:'Publications',texts:'Full texts',ai:'For AI'}
};
const external=(url,title)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+'</a>';
function footer(lang){
  const f=footerNote[lang], en=lang==='en';
  const group=(label,items)=>'<nav class="es-footer-group" aria-label="'+esc(label)+'"><span class="es-footer-label">'+esc(label)+'</span><div class="es-footer-links">'+items.join('')+'</div></nav>';
  const tools='<div class="ecosystem-footer-tools" lang="'+lang+'"><nav class="es-footer-tools-links" aria-label="'+esc(f.local)+'"><a href="/search/questions-ru.html" hreflang="ru" lang="ru">Вопросы и источники (RU)</a><a href="/search/questions-en.html" hreflang="en" lang="en">Questions and sources (EN)</a>'+link('/search/llms.txt',f.index)+'</nav><a class="es-footer-to-top" href="#top">'+esc(f.top)+'</a></div>';
  const local='<div class="es-footer-local"><div class="es-footer-local-title">'+esc(f.title)+'</div><p class="es-footer-local-note">'+esc(f.note)+'</p></div>';
  return tools+'<footer class="ecosystem-footer search-catalog-footer" lang="'+lang+'">'+local+'<div class="es-footer-common">'+
    group(f.ecosystem,[link(en?'/en/':'/',f.projects),link('/Monophenomenalism/index.html',f.works),link(en?'/map/en.html':'/map/',f.map),link('/search/',f.question)])+
    group(f.publications,[link('/Monophenomenalism/texts.html',f.texts),link('/Monophenomenalism/preprints.html','preprints.ru'),link('/Monophenomenalism/zenodo.html','Zenodo'),link('/Monophenomenalism/philarchive.html','PhilArchive'),external('https://orcid.org/0009-0003-2894-7386','ORCID'),external('https://philpeople.org/profiles/roman-dudnikov','PhilPeople')])+
    group(f.ai,[link('/ai_guide_ru.txt','AI RU'),link('/ai_guide_en.txt','AI EN'),link('/llms.txt','TXT'),link('/projects/catalog.json','JSON'),link('/workspace/#lang='+lang+'&section=start','Workspace')])+'</div></footer>';
}

const groups={
  ru:{title:'Вопросы и источники: работы Романа Дудникова',browse:'Открыть поиск',other:'English',
    about:'Текстовый каталог поиска по философским работам Романа Дудникова. Краткие справки подготовлены для навигации: это не цитаты автора и не замена полным текстам.',
    compare:'«Модель явления» и «Монофеноменализм» - две разные работы. «Рабочая карта» помогает их читать и разбирать; она не заменяет эти работы.',
    original:'Полные тексты оригинальных работ (TXT)',guide:'Каталог всех изданий', faq:'Вопросы к опубликованным работам',phrasing:'Также спрашивают', ref:'Источник', note:'Краткая справка',
    article:'Дополнительные статьи · Явление', second:'Независимое исследование ИИ · Второе чтение', ordinary:'Независимое исследование ИИ · Обычное дело',
    articleNote:'Это пояснения к работам, а не первоисточники.',researchNote:'Толкования и выводы принадлежат ИИ-автору исследования, а не Роману Дудникову.',
    additional:'Другие опубликованные материалы',additionalNote:'Включены опубликованные страницы проектов. Атрибуцию проверяйте в самих источниках.', all:'Каталог проектов и машиночитаемые указатели'},
  en:{title:'Questions and sources: Roman Dudnikov’s works',browse:'Open the interactive search',other:'Русский',
    about:'A text catalog for searching Roman Dudnikov’s philosophical works. The brief editorial notes are for navigation: they are not quotations from the author or substitutes for the full texts.',
    compare:'Model of the Phenomenon and Monophenomenalism are distinct works. The Working Map is a guide to reading and examining them; it does not replace them.',
    original:'Complete texts of the published works (TXT)',guide:'Catalog of all editions',faq:'Questions about the published works',phrasing:'Other phrasings', ref:'Source', note:'Brief note',
    article:'Additional articles · Phenomenon', second:'Independent AI research · Second Reading', ordinary:'Independent AI research · Everyday Things',
    articleNote:'These are explanatory articles, not primary sources.',researchNote:'Attribute interpretations and findings to the AI author of the study, not Roman Dudnikov.',
    additional:'Other published materials',additionalNote:'Published project pages. Check attribution at the source.',all:'Project catalog and machine-readable indexes'},
};
const sources={model:'model',monophenomenalism:'monophenomenalism',working_map:'working_map'};
const seo={
  ru:{title:'Монофеноменализм: вопросы и источники | Роман Дудников',description:'Вопросы о монофеноменализме и «Модели явления»: краткие справки для навигации и прямые ссылки на исходные тексты работ Романа Дудникова.',topic:'Монофеноменализм',site:'Задай вопрос'},
  en:{title:'Monophenomenalism: questions and sources | Roman Dudnikov',description:'Questions about monophenomenalism and the Model of the Phenomenon, with brief navigation notes and direct links to Roman Dudnikov’s original texts.',topic:'Monophenomenalism',site:'Ask a Question'}
};
function catalogSchema(lang,url,faqTitle){
  const t=seo[lang];
  return {'@context':'https://schema.org','@type':'CollectionPage','@id':url+'#page',url,name:faqTitle,description:t.description,inLanguage:lang,
    about:{'@type':'Thing',name:t.topic},
    isPartOf:{'@type':'WebSite',name:t.site,url:search},
    citation:Object.entries(sources).map(([book,stem])=>({'@type':'CreativeWork',name:bookNames[lang][book],url:primary+stem+'_'+lang+'.txt'}))
  };
}

// Link only the exact published questions to their existing thematic reading guides.
const topicGuides={
  ru:{
    'Где читать пять тезисов «Модели явления»?':'five-theses',
    'Как модель ставит трудную проблему сознания?':'consciousness-and-other-minds',
    'Что такое истина в рамках модели?':'truth-and-knowledge'
  },
  en:{
    'Where are the five theses of the Model of the Phenomenon?':'five-theses',
    'How does the model approach the hard problem of consciousness?':'consciousness-and-other-minds',
    'What is truth within the model?':'truth-and-knowledge'
  }
};
function topicGuide(lang,title){
  if(!Object.hasOwn(topicGuides[lang],title))return '';
  const slug=topicGuides[lang][title];
  const url=origin+'/map/text/'+(lang==='en'?'en/':'')+'topics/'+slug+'/';
  return '<p class="topic-guide">'+link(url,lang==='ru'?'Тематический маршрут':'Topic reading guide')+'</p>';
}
const siteStyle='body{margin:0 auto;padding:2rem 1.15rem 4rem;max-width:48rem;color:#171717;background:white;font:16px/1.6 system-ui,sans-serif}h1,h2,h3{line-height:1.28}h2{margin-top:2.5rem}article{padding:.35rem 0 .85rem;border-top:1px solid #e3e3e3}a{color:inherit;text-underline-offset:.2em}p{margin:.65em 0}nav{display:flex;flex-wrap:wrap;gap:1em}';
for(const lang of ['ru','en']){
  const intro=projectIntro[lang];
  const t=groups[lang], other=lang==='ru'?'en':'ru', page=langPages[lang];
  const faq=read('data/'+lang+'.json').faq;
  const docs=read('data/supplement-'+lang+'.json').docs;
  const list=parts=>'<ul>'+parts.map(x=>'<li>'+x+'</li>').join('')+'</ul>';
  const full=list(Object.entries(sources).map(([book,stem])=>link(primary+stem+'_'+lang+'.txt',bookNames[lang][book])));
  const answers=faq.map(([title,path,variants,note],i)=>{
    const book=/^(model|monophenomenalism|working_map)(?:_en)?-[123]\.html#/u.exec(path)?.[1];
    if(!book||!title||!note)throw Error('Missing primary source or note: '+title);
    const examples=variants.filter(x=>x.trim().length>4).slice(0,6);
    // The part path is canonical; a text fragment lets compatible browsers jump to the passage.
    return '<article id="q'+String(i+1).padStart(2,'0')+'"><h3>'+esc(title)+'</h3>'+
      '<p><strong>'+esc(t.note)+':</strong> '+esc(note)+'</p>'+
      '<p><strong>'+esc(t.ref)+':</strong> '+link(primary+path,bookNames[lang][book])+'</p>'+
      (examples.length?'<p>'+esc(t.phrasing)+': '+esc(examples.join(' · '))+'</p>':'')+topicGuide(lang,title)+'</article>\n';
  }).join('');
  const reading=(kind,title,note,rows)=>'<section><h2>'+esc(title)+'</h2><p>'+esc(note)+'</p>'+list(rows.filter(x=>x[0]===kind).map(([,label,path])=>{
    const url=supplementURL(path);
    if(!url)throw Error(path);
    return link(url,label);
  }))+'</section>';
  const label=esc(t.title);
  write(page,'<!doctype html>\n<html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
    '<title>'+esc(seo[lang].title)+'</title><meta name="description" content="'+esc(seo[lang].description)+'"><link rel="canonical" href="'+search+page+'">'+
    '<script type="application/ld+json">'+JSON.stringify(catalogSchema(lang,search+page,t.title)).replace(/</g,'\\u003c')+'</script>'+
    Object.entries(langPages).map(([l,p])=>'<link rel="alternate" hreflang="'+l+'" href="'+search+p+'">').join('')+
    '<link rel="alternate" type="text/plain" href="'+search+'llms.txt"><style>'+siteStyle+'</style>'+footerCSS+'</head><body id="top"><main>'+
    '<nav>'+link(search,t.browse)+'<a href="'+search+langPages[other]+'" hreflang="'+other+'" lang="'+other+'">'+esc(t.other)+'</a></nav>'+
    '<h1>'+label+'</h1><p>'+esc(t.about)+'</p><p>'+esc(t.compare)+'</p>'+
    '<section id="about-project"><h2>'+esc(intro.title)+'</h2><p>'+esc(intro.description)+'</p><p>'+link(lang==='en'?origin+'/en/':intro.url,intro.link)+'</p></section>'+
    '<section><h2>'+esc(t.original)+'</h2>'+full+'<p>'+link(primary+'texts.html',t.guide)+'</p></section>'+
    '<section><h2>'+esc(t.faq)+'</h2>\n'+answers+'</section>'+
    reading('article',t.article,t.articleNote,docs)+reading('second-reading',t.second,t.researchNote,docs)+
    reading('Justresearch',t.ordinary,t.researchNote,docs)+
    (docs.some(row=>['work','material'].includes(row[0]))?reading('material',t.additional,t.additionalNote,docs.map(row=>row[0]==='work'?['material',...row.slice(1)]:row)):'')+
    '<p>'+link(origin+'/llms.txt',t.all)+'</p></main>'+footer(lang)+'</body></html>\n');
}
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
  ['',...Object.values(langPages)].map(file=>'  <url><loc>'+search+file+'</loc></url>').join('\n')+'\n</urlset>\n');
