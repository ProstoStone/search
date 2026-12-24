// Usage: python tools/collect_supplement.py /path/to/checkouts | node tools/build_supplement.mjs
import {writeFileSync,readFileSync} from 'node:fs';
import {contentKeys,supplementURL} from '../supplement.mjs';

const rows=JSON.parse(readFileSync(0,'utf8'));
for(const lang of ['ru','en']){
  const docs=[], terms=Object.create(null);
  for(const [rowLang,kind,title,path,description,body] of rows){
    if(rowLang!==lang)continue;
    if(!supplementURL(path))throw Error(path);
    const i=docs.length, titleKeys=new Set(contentKeys(title));
    const descKeys=new Set(contentKeys(description));
    const counts=new Map();
    for(const word of contentKeys(body))counts.set(word,(counts.get(word)??0)+1);
    docs.push([kind,title,path,description]);
    for(const key of new Set([...counts.keys(),...titleKeys,...descKeys])){
      const tf=counts.get(key)??0;
      const weight=(titleKeys.has(key)?9:0)+(descKeys.has(key)?3:0)+Math.min(5,Math.round(1.6*Math.log2(1+tf)));
      (terms[key]??=[]).push(i,weight);
    }
  }
  const data=JSON.stringify({docs,terms})+'\n';
  writeFileSync(new URL('../data/supplement-'+lang+'.json',import.meta.url),data);
  console.log(lang, docs.length,'pages',Object.keys(terms).length,'terms',Buffer.byteLength(data),'bytes');
}
