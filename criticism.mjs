import {normalizePlain} from './normalize.mjs';
import {contentKeys} from './supplement.mjs';

export function prepareCriticism(rows){
  const prepared=rows.map(([id,title,keywords,related,summary=[]])=>({
    id,title, titleText:normalizePlain(title), relatedText:related.map(normalizePlain),
    titleKeys:new Set(contentKeys(title)), topicKeys:new Set(contentKeys(keywords)),
    relatedKeys:new Set(related.flatMap(contentKeys)), summaryKeys:new Set(summary.flatMap(contentKeys))
  }));
  const counts=new Map();
  for(const row of prepared)
    for(const key of new Set([...row.titleKeys,...row.topicKeys,...row.relatedKeys,...row.summaryKeys]))
      counts.set(key,(counts.get(key)??0)+1);
  return {prepared,counts};
}
export function lookupCriticism({prepared,counts},raw,lang){
  const q=normalizePlain(raw), code=q.match(/^cr\s*0*(\d+)$/u);
  const keys=[...new Set(contentKeys(q))];
  if(!code&&!keys.length)return [];
  const results=[];
  for(const row of prepared){
    let score=0, matched=0, core=0, distinctive=0;
    for(const key of keys){
      const f=counts.get(key)??0;
      const weight=row.titleKeys.has(key)?6:row.topicKeys.has(key)?4:row.relatedKeys.has(key)?2:row.summaryKeys.has(key)?1:0;
      if(!weight)continue;
      matched++;
      if(weight>=4)core++;
      if(f<=prepared.length*.2)distinctive++;
      score+=weight*Math.log1p(prepared.length/(f+1));
    }
    const exactCode=code&&Number(row.id)===Number(code[1]);
    const exactTitle=q===row.titleText;
    const exactRelated=row.relatedText.includes(q);
    if(!(exactCode||exactTitle||exactRelated)){
      if(code||!distinctive||!core||matched<Math.min(keys.length,Math.max(2,Math.ceil(keys.length*.6))))continue;
    }
    results.push({kind:'criticism',title:row.title,
      url:'https://prostostone.github.io/objections/'+(lang==='en'?'en/':'')+'#cr-'+row.id,
      note:'CR-'+row.id,score:score+(exactCode?3000:exactTitle?2000:exactRelated?1000:0)});
  }
  return results.sort((a,b)=>b.score-a.score).slice(0,3);
}
