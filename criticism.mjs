import {normalizePlain} from './normalize.mjs';
import {contentKeys} from './supplement.mjs';

export function prepareCriticism(rows){
  const prepared=rows.map(([id,title,keywords,related,summary=[],map])=>({
    id,title,map, titleText:normalizePlain(title), mapText:map?normalizePlain(map[0]):"", relatedText:related.map(normalizePlain),
    titleKeys:new Set(contentKeys(map ? title+" "+map[0] : title)), topicKeys:new Set(contentKeys(keywords)),
    relatedKeys:new Set(related.flatMap(contentKeys)), summaryKeys:new Set(summary.flatMap(contentKeys))
  }));
  const counts=new Map();
  for(const row of prepared)
    for(const key of new Set([...row.titleKeys,...row.topicKeys,...row.relatedKeys,...row.summaryKeys]))
      counts.set(key,(counts.get(key)??0)+1);
  const vocabulary=new Map();
  for(const key of counts.keys()){
    const candidates=vocabulary.get(key.length)??[];
    candidates.push(key);
    vocabulary.set(key.length,candidates);
  }
  return {prepared,counts,vocabulary};
}
function oneEdit(a,b){
  if(Math.abs(a.length-b.length)>1)return false;
  if(a.length>b.length)return oneEdit(b,a);
  let i=0;
  while(i<a.length&&a[i]===b[i])i++;
  if(i===a.length)return b.length-a.length===1;
  if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
  return a.slice(i+1)===b.slice(i+1)||
    (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
const russianAliases={'мф':'монофеноменализм','мя':'модель явления','рк':'рабочая карта'};
function expandWorkNames(raw,lang){
  if(lang==='ru')return raw.replace(/(?<![\p{L}\p{N}])(?:МФ|МЯ|РК)(?![\p{L}\p{N}])/giu,
    name=>russianAliases[name.toLowerCase()]);
  return raw.replace(/\b(?:MPh|mph|MoP|WM)\b/g,
    name=>name==='MoP'?'Model of the Phenomenon':name==='WM'?'Working Map':'Monophenomenalism');
}
export function lookupCriticism({prepared,counts,vocabulary},raw,lang){
  const q=normalizePlain(expandWorkNames(raw,lang)), code=q.match(/^cr\s*0*(\d+)$/u);
  if(!q||q.length>350)return [];
  const keys=[...new Set(contentKeys(q))].slice(0,20);
  const last=keys.at(-1), trailing=/[\s?!.,]$/u.test(raw.trimEnd())||/\s$/u.test(raw);
  const options=keys.map(key=>{
    const candidates=new Map();
    if(counts.has(key))candidates.set(key,1);
    if(key===last&&!trailing&&key.length>=3&&!counts.has(key)){
      for(const size of [key.length+1,key.length+2,key.length+3,key.length+4,key.length+5])
        for(const candidate of vocabulary.get(size)??[])
          if(candidate.startsWith(key))candidates.set(candidate,.72);
    }
    if(!counts.has(key)&&key.length>=4){
      for(const size of [key.length-1,key.length,key.length+1])
        for(const candidate of vocabulary.get(size)??[])
          if(oneEdit(key,candidate)&&!candidates.has(candidate))candidates.set(candidate,.57);
    }
    return candidates;
  });
  const words=q.split(' '), meaningfulWords=words.map(word=>contentKeys(word).length>0);
  const nearRelated=phrase=>{
    const pw=phrase.split(' ');
    if(words.length<4||pw.length!==words.length)return false;
    let edits=0, meaningful=0;
    for(let i=0;i<words.length;i++){
      if(words[i]===pw[i]){if(meaningfulWords[i])meaningful++;continue;}
      if(++edits>1||Math.min(words[i].length,pw[i].length)<4||!oneEdit(words[i],pw[i]))return false;
    }
    return edits===1&&meaningful>=(words.length>=5?1:2);
  };
  const results=[];
  for(const row of prepared){
    let score=0, matched=0, core=0, distinctive=0;
    for(const variants of options){
      let best=0, bestWeight=0, bestFrequency=0;
      for(const [key,factor] of variants){
        const weight=row.titleKeys.has(key)?6:row.topicKeys.has(key)?4:row.relatedKeys.has(key)?2:row.summaryKeys.has(key)?1:0;
        if(!weight)continue;
        const f=counts.get(key);
        const value=weight*factor*Math.log1p(prepared.length/(f+1));
        if(value>best){best=value;bestWeight=weight;bestFrequency=f;}
      }
      if(!best)continue;
      matched++;
      if(bestWeight>=4)core++;
      if(bestFrequency<=prepared.length*.2)distinctive++;
      score+=best;
    }
    const exactCode=code&&Number(row.id)===Number(code[1]);
    const exactTitle=q===row.titleText;
    const exactMap=q===row.mapText;
    const exactRelated=row.relatedText.includes(q);
    const typoRelated=!exactRelated&&row.relatedText.some(nearRelated);
    const opening=q.length>=2&&(row.titleText.startsWith(q)||row.mapText.startsWith(q))&&!exactTitle;
    const codeOpening=/^cr \d{1,2}$/u.test(q)&&row.id.startsWith(q.slice(3));
    if(!(exactCode||exactTitle||exactMap||exactRelated||typoRelated||opening||codeOpening)){
      if(code||!keys.length||!distinctive||!core||
        matched<Math.min(keys.length,Math.max(2,Math.ceil(keys.length*.66))))continue;
    }
    const edition=lang==='en'?'en/':'', site='https://prostostone.github.io/';
    results.push({kind:'criticism',title:row.map?.[0]||row.title,
      url:site+'objections/'+edition+(row.map?'#list/cr-':'#cr-')+row.id,
      mapUrl:row.map?site+'mapobjections/'+edition+'#read-CR-'+row.id:null,
      answer:row.map?.[1],note:'CR-'+row.id,
      score:score+(exactCode?4000:exactMap?3000:exactTitle?2000:exactRelated?1000:typoRelated?300:opening?100:codeOpening?45:0)});
  }
  return results.sort((a,b)=>b.score-a.score).slice(0,3);
}
