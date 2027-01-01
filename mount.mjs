import { bookNames, prepare, queryLanguage, search, otherKeyboardLayout, hasLayoutEvidence } from './engine.mjs?v=everyday';
import { bundledCatalog, getCatalog, findProjectRoutes } from './projects.mjs?v=criticism';
import {matchProjectIntro} from './project-intro.mjs';
import { questionStarters as defaultQuestionStarters } from './question-starters.mjs?v=everyday';

const ui = {
  ru: {heading:'Задай вопрос', query:'Твой вопрос', questions:'Похожие вопросы', projects:'Проекты', sources:'В полных текстах',
    excerpt:'Фрагмент текста', note:'Краткая справка', loading:'Загружаю тексты…', none:'Ничего не найдено. Попробуй другое слово или более короткий запрос.',
    short:'Введи ещё букву.', error:'Не удалось загрузить поиск. Попробуй ещё раз или открой полные тексты.', catalog:'Полные тексты', layout:q=>'Показаны результаты для «'+q+'»', count:n=>`Найдено: ${n}.`},
  en: {heading:'Ask a question', query:'Your question', questions:'Related questions', projects:'Projects', sources:'In the full texts',
    excerpt:'Source excerpt', note:'Brief note', loading:'Loading the texts…', none:'No results. Try a different word or a shorter query.',
    short:'Type another letter.', error:'Search could not load. Try again or open the full texts.', catalog:'Full texts', layout:q=>'Showing results for “'+q+'”', count:n=>`Results found: ${n}.`},
};
// Keep free-form questions local to the current browser history entry.
// Legacy ?q= links still open their question, but the parameter is removed immediately.
const QUERY_STATE_KEY = 'mfSearchQuery';
export function saveLocalQuery(history, location, raw) {
  const query = String(raw ?? '').slice(0,240);
  const url = new URL(location.href);
  const old = history.state;
  const next = old && typeof old === 'object' && !Array.isArray(old) ? {...old} : {};
  const hadLegacy = url.searchParams.has('q');
  const previous = typeof next[QUERY_STATE_KEY] === 'string' ? next[QUERY_STATE_KEY] : '';
  url.searchParams.delete('q');
  if(query) next[QUERY_STATE_KEY] = query;
  else delete next[QUERY_STATE_KEY];
  if(hadLegacy || query !== previous) {
    try { history.replaceState(Object.keys(next).length ? next : null, '', url); } catch (_) { return false; }
  }
  return true;
}
export function restoreLocalQuery(history, location) {
  const params = new URL(location.href).searchParams;
  if(params.has('q')) {
    const query = (params.get('q') || '').slice(0,240);
    saveLocalQuery(history, location, query);
    return query;
  }
  const query = history.state?.[QUERY_STATE_KEY];
  return typeof query === 'string' ? query.slice(0,240) : '';
}
export function mountSearch(container,options={}){
  const input=container.querySelector('#query');
  const form=container.querySelector('#search-form');
  const results=container.querySelector('#results');
  const status=container.querySelector('#status');
  const heading=container.querySelector('#heading');
  const label=container.querySelector('#query-label');
  const getBaseLanguage=()=> (typeof options.baseLanguage==='function'?options.baseLanguage():options.baseLanguage)||(/^en\b/i.test(navigator.language)?'en':'ru');
  const home='https://prostostone.github.io/Monophenomenalism/';
  const cache=new Map();
  let processId=0,timer,composing=false,activeCatalog=bundledCatalog;
  const extended=options.extended;
  function saveQuery(raw){
    saveLocalQuery(history,location,raw);
  }
  function restoreQuery(){
    input.value=restoreLocalQuery(history,location);
    refresh(true,false,false);
    if(input.value.trim())options.onRestore?.();
  }
function useLanguage(lang){
  if(options.documentLanguage!==false)document.documentElement.lang=lang;
  container.lang=lang;
  const p=ui[lang];
  const copy=options.promptCopy?.[lang]??p;
  input.placeholder=copy.heading;
  heading.textContent=copy.heading;
  label.textContent=copy.query;
  results.lang=lang;
}
function node(tag,text,className){
  const element=document.createElement(tag);
  if(text)element.textContent=text;
  if(className)element.className=className;
  return element;
}
function safeLink(path){
  const link=new URL(path,home);
  return link.origin===new URL(home).origin && link.pathname.startsWith('/Monophenomenalism/') ? link.href : home+'texts.html';
}
function getIndex(lang){
  if (!cache.has(lang)){
    cache.set(lang,fetch(new URL('data/'+lang+'.json?v=everyday',import.meta.url))
      .then(r=>{if(!r.ok)throw Error('Missing index');return r.json();})
      .then(prepare).catch(e=>{cache.delete(lang);throw e;}));
  }
  return cache.get(lang);
}
function catalogLink(p){
  const a=node('a',p.catalog);
  a.href=home+'texts.html';
  return a;
}
function empty(text,p,link=false){
  const item=node('p',text,'empty');
  if(link)item.append(document.createTextNode(' '),catalogLink(p));
  results.replaceChildren(item);
}
function list(title,entries,lang,source){
  const p=ui[lang];
  const section=node('section',null,'result-section');
  const h=node('h2',title);
  const ul=node('ul',null,'result-list');
  ul.setAttribute('role','list');
  for(const item of entries){
    const li=node('li');
    const a=node('a',item.title);
    a.href=safeLink(item.url);
    a.hreflang=lang;
    li.append(a);
    if(source){
      li.append(node('p',bookNames[lang][item.book],'source'));
      if(item.excerpt){const quote=node('q',item.excerpt);quote.setAttribute('aria-label',p.excerpt+': '+item.excerpt);
        const line=node('p',null,'excerpt');line.append(quote);li.append(line);}
    } else if(item.note){
      li.append(node('p',p.note+': '+item.note,'excerpt'));
    }
    ul.append(li);
  }
  section.append(h,ul);
  return section;
}
function renderProjects(routes,lang,heading=ui[lang].projects) {
  const section=node('section',null,'result-section');
  const ul=node('ul',null,'result-list');
  ul.setAttribute('role','list');
  for(const entry of routes){
    const row=node('li'), a=node('a',entry.title);
    a.href=entry.url;
    a.hreflang=entry.lang;
    row.append(a);
    if(entry.description)row.append(node('p',entry.description,'excerpt'));
    ul.append(row);
  }
  section.append(node('h2',heading),ul);
  return section;
}
function renderSupplement(entries,lang,group){
  const article=group==='article';
  const ru=lang==='ru';
  const heading=group==='criticism'?(ru?'Каталог критики':'Catalog of Criticism'):group==='material'?(ru?'Другие материалы':'Other publications'):article?(ru?'Дополнительные статьи':'Additional articles'):(ru?'Исследования ИИ':'AI research');
  const section=node('section',null,'result-section');
  const ul=node('ul',null,'result-list');
  ul.setAttribute('role','list');
  for(const entry of entries){
    const row=node('li');
    if(group==='criticism'&&entry.mapUrl){
      const full=node('a',ru?'Полный разбор':'Full analysis');
      const map=node('a',ru?'На карте':'On the map');
      full.href=entry.url;
      map.href=entry.mapUrl;
      full.hreflang=map.hreflang=lang;
      const links=node('p',null,'source');
      links.append(map,document.createTextNode(' · '),full);
      row.append(node('strong',entry.title),node('p',entry.answer,'excerpt'),links);
      ul.append(row);
      continue;
    }
    const a=node('a',entry.title);
    a.href=entry.url;
    a.hreflang=lang;
    row.append(a);
    const origin=group==='criticism'?(ru?'Возражение и разбор':'Objection and analysis'):group==='material'?(entry.kind==='work'?(ru?'Авторская работа':'Original work'):(ru?'Материал проекта':'Project publication')):article?(ru?'Дополнительная статья · Явление':'Additional article · Phenomenon'):
      entry.kind==='second-reading'?(ru?'Из исследования ИИ · Второе чтение':'From AI research · Second Reading'):
        (ru?'Из исследования ИИ · Обычное дело':'From AI research · Everyday Things');
    row.append(node('p',origin,'source'));
    if(entry.note)row.append(node('p',entry.note,'excerpt'));
    ul.append(row);
  }
  section.append(node('h2',heading),ul);
  return section;
}
async function run(id,raw,lang){
  if(id!==processId)return;
  let p=ui[lang], corrected=null, routeQuery=raw;
  let routes=findProjectRoutes(activeCatalog,raw,lang);
  let faq=[],sections=[],supplement=[];
  const interpreted=extended?.readerQuery(raw,lang)??{query:raw,slugs:[]};
  const extra=extended?.supplemental(raw,interpreted.query,lang,interpreted.slugs).catch(()=>[])??null;
  function render(){
    if(id!==processId)return;
    const count=faq.length+sections.length+routes.length+supplement.length;
    if(!count){empty(p.none,p);status.textContent=p.none;return;}
    const fragment=document.createDocumentFragment();
    if(corrected)fragment.append(node('p',p.layout(corrected),'empty'));
    const direct=routes[0]?.score>=78||!faq.length&&!sections.length;
    if(direct&&routes.length)fragment.append(renderProjects(routes,lang));
    if(faq.length)fragment.append(list(p.questions,faq,lang,false));
    const objections=supplement.filter(entry=>entry.kind==='criticism');
    if(objections.length)fragment.append(renderSupplement(objections,lang,'criticism'));
    const articles=supplement.filter(entry=>entry.kind==='article');
    const studies=supplement.filter(entry=>['second-reading','Justresearch'].includes(entry.kind));
    const other=supplement.filter(entry=>['work','material'].includes(entry.kind));
    if(articles.length)fragment.append(renderSupplement(articles,lang,'article'));
    if(studies.length)fragment.append(renderSupplement(studies,lang,'research'));
    if(sections.length)fragment.append(list(p.sources,sections,lang,true));
    if(other.length)fragment.append(renderSupplement(other,lang,'material'));
    if(!direct&&routes.length)fragment.append(renderProjects(routes,lang));
    results.replaceChildren(fragment);
    status.textContent=(corrected?p.layout(corrected)+'. ':'')+p.count(count);
  }
  if(routes.length)render();
  const refreshCatalog=getCatalog().then(fresh=>{if(fresh)activeCatalog=fresh;return fresh;});
  let waiting=true;
  const loading=setTimeout(()=>{if(id===processId&&waiting&&!routes.length){empty(p.loading,p);status.textContent=p.loading;}},220);
  try{
    const index=await getIndex(lang);
    if(id!==processId)return;
    ({faq,sections}=search(index,interpreted.query));
    if(extra)supplement=await extra;
    if(id!==processId)return;
    routes=findProjectRoutes(activeCatalog,raw,lang);
    if(!faq.length&&!sections.length&&!routes.length&&!supplement.length){
      const alternate=otherKeyboardLayout(raw);
      if(alternate&&alternate.lang!==lang){
        const others=findProjectRoutes(activeCatalog,alternate.query,alternate.lang);
        // A missing second dictionary does not break the original search or route matches.
        const other=await getIndex(alternate.lang).catch(()=>null);
        if(id!==processId)return;
        const next=other&&hasLayoutEvidence(other,alternate.query)?search(other,alternate.query):{faq:[],sections:[]};
        if(next.faq.length||next.sections.length||others.length){
          ({faq,sections}=next);
          corrected=routeQuery=alternate.query;
          routes=others;
          lang=alternate.lang;
          p=ui[lang];
          useLanguage(lang);
        }
      }
    }
    render();
  }catch{
    if(id!==processId)return;
    if(extra)supplement=await extra;
    if(id!==processId)return;
    if(routes.length||supplement.length)render();
    else{empty(p.error,p,true);status.textContent=p.error;}
  }finally{waiting=false;clearTimeout(loading);}
  refreshCatalog.then(fresh=>{
    if(!fresh||id!==processId)return;
    const next=findProjectRoutes(fresh,routeQuery,lang);
    if(JSON.stringify(next)!==JSON.stringify(routes)){
      routes=next;
      render();
    }
  });
}
function showQuestionStarters(choices,lang){
  const title=lang==='ru'?'Можно спросить':'You can ask';
  const section=node('section',null,'result-section');
  const list=node('ul',null,'result-list');
  list.setAttribute('role','list');
  for(const question of choices){
    const row=node('li',null,'starter-item'), button=node('button',question,'starter-question');
    button.type='button';
    button.setAttribute('data-question-starter','');
    button.addEventListener('click',()=>{
      input.value=question;
      input.focus({preventScroll:true});
      refresh(true);
    });
    row.append(button);
    list.append(row);
  }
  section.append(node('h2',title),list);
  results.replaceChildren(section);
  status.textContent=lang==='ru'?'Вариантов вопроса: '+choices.length+'.':'Suggested questions: '+choices.length+'.';
}
function refresh(immediate=false,showShort=false,writeURL=true){
  const id=++processId;
  clearTimeout(timer);
  const raw=input.value.trim();
  const lang=queryLanguage(raw,getBaseLanguage()), p=ui[lang];
  if(writeURL)saveQuery(raw);
  useLanguage(lang);
  results.hidden=!raw;
  if(!raw){
    status.textContent='';
    results.replaceChildren();
    return;
  }
  const intro=matchProjectIntro(raw,lang);
  if(intro){
    results.replaceChildren(renderProjects([{...intro,lang}],lang,lang==='ru'?'О проекте':'About the project'));
    status.textContent=p.count(1);
    return;
  }
  const starters=(options.questionStarters??defaultQuestionStarters)(raw,lang);
  if(starters?.length){
    showQuestionStarters(starters,lang);
    extended?.criticism(raw,raw,lang).then(entries=>{
      if(id===processId&&entries.length)
        results.append(renderSupplement(entries.slice(0,2),lang,'criticism'));
    }).catch(()=>{});
    return;
  }
  if ([...raw].length===1 && !/^[яi]$/i.test(raw)){
    results.replaceChildren();
    status.textContent='';
    if(showShort){empty(p.short,p);status.textContent=p.short;}
    return;
  }
  if(immediate)run(id,raw,lang);
  else timer=setTimeout(()=>run(id,raw,lang),85);
}
input.addEventListener('compositionstart',()=>{composing=true;processId++;clearTimeout(timer);});
input.addEventListener('compositionend',()=>{composing=false;refresh();});
input.addEventListener('input',event=>{if(!composing&&!event.isComposing)refresh();});
form.addEventListener('submit',event=>{event.preventDefault();if(!composing)refresh(true,true);});
input.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&options.onEscape){event.preventDefault();options.onEscape();return;}
  if(event.key==='Escape'&&input.value){event.preventDefault();input.value='';refresh();}
  if(event.key==='ArrowDown'&&!results.hidden){
    const first=results.querySelector('a, [data-question-starter]');
    if(first){event.preventDefault();first.focus();}
  }
});
results.addEventListener('keydown',event=>{
  if(!['ArrowDown','ArrowUp','Escape'].includes(event.key))return;
  const links=[...results.querySelectorAll('a, [data-question-starter]')], i=links.indexOf(document.activeElement);
  if(i<0)return;
  event.preventDefault();
  if(event.key==='Escape'&&options.onEscape)options.onEscape();
  else if(event.key==='Escape'||event.key==='ArrowUp'&&i===0) input.focus();
  else links[Math.min(links.length-1, i+(event.key==='ArrowDown'?1:-1))]?.focus();
});
  useLanguage(getBaseLanguage());
  restoreQuery();
  if(!new URL(location.href).searchParams.has('q')){
    document.documentElement.dataset.mfSearchPrivacy='history-v1';
    document.dispatchEvent(new Event('mf-search-privacy-ready'));
  }
  addEventListener('popstate',restoreQuery);
  return {input,results,refreshLanguage:()=>refresh(true,false,false),restoreQuery,clear:()=>{input.value='';refresh(true);}};
}
