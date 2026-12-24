import {mountSearch} from './mount.mjs?v=materials';
import {readerQuery,readerStarters} from './reader-query.mjs?v=materials';

const pending=new Map();
async function supplemental(raw,normalized,lang,slugs){
  if(!pending.has(lang)){
    pending.set(lang,Promise.all([
      import('./supplement.mjs?v=materials'),
      fetch(new URL('data/supplement-'+lang+'.json?v=library',import.meta.url),{signal:AbortSignal.timeout(4500)})
        .then(response=>{if(!response.ok)throw Error('Supplement index unavailable');return response.json();}),
    ]).catch(error=>{pending.delete(lang);throw error;}));
  }
  const [{lookupSupplement},index]=await pending.get(lang);
  const found=lookupSupplement(index,raw,slugs);
  return found.length||normalized===raw?found:lookupSupplement(index,normalized,slugs);
}
const extended={readerQuery,supplemental};

mountSearch(document.querySelector('.shell'),{extended,questionStarters:readerStarters});
