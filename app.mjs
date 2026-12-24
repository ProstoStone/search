import { bookNames, prepare, queryLanguage, search, otherKeyboardLayout, hasLayoutEvidence } from './engine.mjs?v=layout';

const ui = {
  ru: {heading:'Поиск по работам', query:'Поисковый запрос', questions:'Похожие вопросы', sources:'В полных текстах',
    excerpt:'Фрагмент текста', note:'Краткая справка', loading:'Загружаю тексты…', none:'Ничего не найдено. Попробуй другое слово или более короткий запрос.',
    short:'Введи ещё букву.', error:'Не удалось загрузить поиск. Попробуй ещё раз или открой полные тексты.', catalog:'Полные тексты', layout:q=>'Показаны результаты для «'+q+'»', count:n=>`Найдено: ${n}.`},
  en: {heading:'Search the works', query:'Search query', questions:'Related questions', sources:'In the full texts',
    excerpt:'Source excerpt', note:'Brief note', loading:'Loading the texts…', none:'No results. Try a different word or a shorter query.',
    short:'Type another letter.', error:'Search could not load. Try again or open the full texts.', catalog:'Full texts', layout:q=>'Showing results for “'+q+'”', count:n=>`Results found: ${n}.`},
};
const input=document.querySelector('#query');
const form=document.querySelector('#search-form');
const results=document.querySelector('#results');
const status=document.querySelector('#status');
const heading=document.querySelector('#heading');
const label=document.querySelector('#query-label');
const baseLanguage=/^en\b/i.test(navigator.language) ? 'en' : 'ru';
const home='https://prostostone.github.io/Monophenomenalism/';
const cache=new Map();
let processId=0,timer,composing=false;

function useLanguage(lang){
  document.documentElement.lang=lang;
  const p=ui[lang];
  input.placeholder=p.heading;
  heading.textContent=p.heading;
  label.textContent=p.query;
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
    cache.set(lang,fetch(new URL('data/'+lang+'.json',import.meta.url))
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
async function run(id,raw,lang){
  if(id!==processId)return;
  let p=ui[lang], corrected=null;
  const loading=setTimeout(()=>{if(id===processId){empty(p.loading,p);status.textContent=p.loading;}},220);
  try{
    const index=await getIndex(lang);
    if(id!==processId)return;
    let {faq,sections}=search(index,raw);
    if(!faq.length&&!sections.length){
      const alternate=otherKeyboardLayout(raw);
      if(alternate && alternate.lang!==lang){
        // Failure to fetch the second dictionary is not an error in the original search.
        const other=await getIndex(alternate.lang).catch(()=>null);
        if(id!==processId)return;
        if(other&&hasLayoutEvidence(other,alternate.query)){
          const next=search(other,alternate.query);
          if(next.faq.length||next.sections.length){
            ({faq,sections}=next);
            corrected=alternate.query;
            lang=alternate.lang;
            p=ui[lang];
            useLanguage(lang);
          }
        }
      }
    }
    if(!faq.length&&!sections.length){empty(p.none,p);status.textContent=p.none;return;}
    const fragment=document.createDocumentFragment();
    if(corrected)fragment.append(node('p',p.layout(corrected),'empty'));
    if(faq.length)fragment.append(list(p.questions,faq,lang,false));
    if(sections.length)fragment.append(list(p.sources,sections,lang,true));
    results.replaceChildren(fragment);
    status.textContent=(corrected?p.layout(corrected)+'. ':'')+p.count(faq.length+sections.length);
  }catch{
    if(id===processId){empty(p.error,p,true);status.textContent=p.error;}
  }finally{clearTimeout(loading);}
}
function refresh(immediate=false,showShort=false){
  const id=++processId;
  clearTimeout(timer);
  const raw=input.value.trim();
  const lang=queryLanguage(raw,baseLanguage), p=ui[lang];
  useLanguage(lang);
  results.hidden=!raw;
  if(!raw){
    status.textContent='';
    results.replaceChildren();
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
  if(event.key==='Escape'&&input.value){event.preventDefault();input.value='';refresh();}
  if(event.key==='ArrowDown'&&!results.hidden){
    const first=results.querySelector('a');
    if(first){event.preventDefault();first.focus();}
  }
});
results.addEventListener('keydown',event=>{
  if(!['ArrowDown','ArrowUp','Escape'].includes(event.key))return;
  const links=[...results.querySelectorAll('a')], i=links.indexOf(document.activeElement);
  if(i<0)return;
  event.preventDefault();
  if(event.key==='Escape'||event.key==='ArrowUp'&&i===0) input.focus();
  else links[Math.min(links.length-1, i+(event.key==='ArrowDown'?1:-1))]?.focus();
});
useLanguage(baseLanguage);
const preset=new URLSearchParams(location.search).get('q');
if(preset){input.value=preset.slice(0,240);refresh(true);}
