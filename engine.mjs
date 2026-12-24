export const bookNames = {
  ru: { model: 'Модель явления', monophenomenalism: 'Монофеноменализм', working_map: 'Рабочая карта' },
  en: { model: 'Model of the Phenomenon', monophenomenalism: 'Monophenomenalism', working_map: 'Working Map' },
};
const STOP = new Set(('а и или но в во на для по как что где зачем почему ли какой какие такое таков это эта этой есть от до из к об о то с со за же когда почему при чем через между не нет быть он она они их его нас мы ты вы моего моей у уже только самого может ли можно сам сама how why what where when which whether do does did have had is are was were be been being the a an about at on for and or as from in into with without to of by it its this that there i my me you your we our they their can could would should but not such if then only same').split(' '));
const RU_ENDINGS = /(?:иями|ями|ами|ого|его|ому|ему|ыми|ими|ировать|овать|евать|иться|аться|яться|ией|иям|иях|ием|иях|иею|ия|иям|ию|ии|ению|ениями|ениям|ений|ений|ев|ов|ей|ом|ем|ой|ое|ую|ая|ою|ею|ые|ие|ий|ый|ым|им|ых|их|ах|ях|ам|ям|ать|ять|ить|еть|уть|ться|ешь|ет|ют|ят|ил|ала|али|ы|и|а|я|у|ю|е|о|ь)$/u;
const EN_ENDINGS = /(?:izations|ization|ations|ation|ments|ment|fulness|ness|ingly|edly|ing|ied|ies|ed|es|s)$/u;
const norm = value => String(value).toLocaleLowerCase().replace(/ё/g, 'е')
  .replace(/[\p{Script=Latin}]/gu, ch => ch.normalize('NFD').replace(/\p{M}/gu, ''));
const lex = s => norm(s).match(/[\p{L}\p{N}]+/gu) ?? [];
export function queryLanguage(s, fallback = 'ru') {
  if (/\p{Script=Cyrillic}/u.test(s)) return 'ru';
  if (/^\s*k\d{0,2}(?:[\s–—-]+k?\d{1,2})?\s*$/i.test(s)) return fallback;
  return /\p{Script=Latin}/u.test(s) ? 'en' : fallback;
}
function stem(s) {
  if (/^различ(?:ен|и|а)/u.test(s)) return s.match(/^различ(?:ен|и|а)/u)[0];
  if (s.length < 5) return s;
  const cut = s.replace(/\p{Script=Cyrillic}/u.test(s) ? RU_ENDINGS : EN_ENDINGS,'');
  return cut.length < 3 ? s : cut;
}
function indexText(s) {
  const tokens = lex(s);
  const words = [...new Set(tokens)];
  return { phrase: tokens.join(' '), words, exact: new Set(words), stems: new Set(words.map(stem)) };
}
function queryTokens(s) {
  const ts = lex(s);
  const terms = [...new Set(ts.filter(w => !STOP.has(w)))].slice(0, 14);
  return terms.length ? terms : ts.length === 1 && (ts[0] === 'я' || ts[0] === 'i') ? ts : [];
}
function strength(t, x, allowPrefix) {
  if (x.exact.has(t)) return 4;
  if (t.length >= 4 && x.stems.has(stem(t))) return 3;
  if (allowPrefix && t.length >= 2 && x.words.some(w => w.startsWith(t))) return t.length === 2 ? 1 : 2;
  return 0;
}
function metrics(terms, x) {
  let score = 0, hits = 0;
  for (let i=0; i<terms.length; i++) {
    const s = strength(terms[i],x,i===terms.length-1 || terms.length===1);
    if (s) { hits++; score += s; }
  }
  return { score,hits };
}
function phrases(q, x) {
  if (!q) return 0;
  if (x === q) return 24;
  if (x.startsWith(q+' ')) return 11;
  if (q.length > 4 && (' '+x+' ').includes(' '+q+' ')) return 8;
  return 0;
}
export function prepare(data) {
  return {
    sections: data.sections.map(([book,title,url,blocks])=>({
      book,title,url, heading:indexText(title), blocks:blocks.map(text=>({text,idx:indexText(text)}))
    })),
    faq: data.faq.map(([title,url,aliases,note])=>({
      title,url,note, heading:indexText(title), aliases:aliases.map(a=>[indexText(a),queryTokens(a).length])
    }))
  };
}
function excerpt(value, terms) {
  if (!value) return '';
  const limit=245;
  if(value.length<=limit) return value;
  const tokens=[...value.matchAll(/[\p{L}\p{N}]+/gu)];
  const hit=tokens.find(x=>terms.some(t=>strength(t,indexText(x[0]),true)>0));
  const position=hit?.index??0;
  let start=position>165 ? Math.max(0,position-75) : 0;
  if(start>0){ const space=value.indexOf(' ',start); if(space>=0&&space<position)start=space+1; }
  let end=Math.min(start+limit,value.length);
  if(end<value.length){ const space=value.lastIndexOf(' ',end); if(space>start+limit/2)end=space; }
  return (start?'…':'')+value.slice(start,end).trim()+(end<value.length?'…':'');
}
export function search(index, raw) {
  const q=lex(raw).join(' ');
  const terms=queryTokens(raw);
  if (!terms.length || terms[0].length<2 && terms[0]!=='я' && terms[0]!=='i') return {faq:[],sections:[]};
  const minHits=terms.length<3?terms.length:Math.ceil(terms.length*.55);
  const faq=[];
  for(const entry of index.faq) {
    const m=metrics(terms,entry.heading);
    let best=m.hits>=minHits ? m.score*1.35 + phrases(q,entry.heading.phrase) : 0;
    for(const [alias, size] of entry.aliases){
      const a=metrics(terms,alias);
      if(a.hits>=minHits && a.hits>=Math.ceil(size*.6)){
        const p=phrases(q,alias.phrase);
        best=Math.max(best,a.score*1.2+p+(p===24?13:0));
      }
    }
    if(best>0) faq.push({entry,score:best});
  }
  faq.sort((a,b)=>b.score-a.score);
  const sections=[];
  const idf = terms.map(term=>{
    const freq=index.sections.reduce((n,r)=>n+Number(r.heading.exact.has(term)),0);
    return 1+Math.log1p(index.sections.length/(6+freq))*.27;
  });
  for (const entry of index.sections) {
    const h=metrics(terms,entry.heading);
    let bestText='', bestScore=0, bestHits=0;
    for(const block of entry.blocks){
      let sum=0,hits=0;
      for(let i=0;i<terms.length;i++){
        const s=strength(terms[i],block.idx,i===terms.length-1 || terms.length===1);
        hits+=Number(s>0 || strength(terms[i],entry.heading,true)>0);
        sum+=s*idf[i];
      }
      const bonus=terms.length>1 ? phrases(q,block.idx.phrase)*.7 : 0;
      const score=sum+bonus;
      if(hits>bestHits || (hits===bestHits && score>bestScore)) {bestHits=hits;bestScore=score;bestText=block.text;}
    }
    if(Math.max(h.hits,bestHits)<minHits) continue;
    const score=h.score*2.7 + phrases(q,entry.heading.phrase)*.85 + bestScore;
    if(score>0)sections.push({entry,score,excerpt:excerpt(bestText||entry.blocks[0]?.text,terms)});
  }
  sections.sort((a,b)=>b.score-a.score || a.entry.title.length-b.entry.title.length);
  return {
    faq:faq.slice(0,4).map(({entry:{title,url,note}})=>({title,url,note})),
    sections:sections.slice(0,8).map(({entry:{title,url,book},excerpt})=>({title,url,book,excerpt}))
  };
}
