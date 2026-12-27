import {mountSearch} from './mount.mjs?v=project-intro';
import {readerQuery,readerStarters} from './reader-query.mjs?v=gradient-contrast';

const pending=new Map();
async function supplemental(raw,normalized,lang,slugs){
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
const extended={readerQuery,supplemental};

// One entry for the embedded and standalone UI. Keep all search options here.
export function mountConfiguredSearch(container, options={}){
  return mountSearch(container,{...options,extended,questionStarters:readerStarters});
}
const standalone=document.querySelector('main.shell');
if(standalone)mountConfiguredSearch(standalone);
