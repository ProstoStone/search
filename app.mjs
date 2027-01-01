import {mountSearch} from './mount.mjs?v=private-query-v1';
import {readerQuery,readerStarters} from './reader-query.mjs?v=gradient-contrast';

const pending=new Map(), criticismPending=new Map();
async function criticism(raw,normalized,lang){
  if(!criticismPending.has(lang)){
    criticismPending.set(lang,Promise.all([
      import('./criticism.mjs?v=full-names'),
      fetch(new URL('data/criticism-'+lang+'.json?v=map',import.meta.url),{cache:'no-cache',signal:AbortSignal.timeout(4500)})
        .then(response=>{if(!response.ok)throw Error('Criticism index unavailable');return response.json();})
    ]).then(([module,rows])=>[module.lookupCriticism,module.prepareCriticism(rows)])
      .catch(error=>{criticismPending.delete(lang);throw error;}));
  }
  const [lookup,index]=await criticismPending.get(lang);
  const results=lookup(index,raw,lang);
  return results.length||normalized===raw?results:lookup(index,normalized,lang);
}
async function published(raw,normalized,lang,slugs){
  if(!pending.has(lang)){
    pending.set(lang,Promise.all([
      import('./supplement.mjs?v=published-sources'),
      fetch(new URL('data/supplement-'+lang+'.json?v=published-sources',import.meta.url),{signal:AbortSignal.timeout(4500)})
        .then(response=>{if(!response.ok)throw Error('Supplement index unavailable');return response.json();}),
    ]).catch(error=>{pending.delete(lang);throw error;}));
  }
  const [{lookupSupplement},index]=await pending.get(lang);
  const found=lookupSupplement(index,raw,slugs);
  return found.length||normalized===raw?found:lookupSupplement(index,normalized,slugs);
}
async function supplemental(raw,normalized,lang,slugs){
  const results=await Promise.allSettled([published(raw,normalized,lang,slugs),criticism(raw,normalized,lang)]);
  return results.flatMap(result=>result.status==='fulfilled'?result.value:[]);
}
const extended={readerQuery,supplemental,criticism};

// One entry for the embedded and standalone UI. Keep all search options here.
export function mountConfiguredSearch(container, options={}){
  return mountSearch(container,{...options,extended,questionStarters:readerStarters});
}
const standalone=document.querySelector('main.shell');
if(standalone)mountConfiguredSearch(standalone);
