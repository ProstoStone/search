export const bookNames = {
  ru: { model: 'Модель явления', monophenomenalism: 'Монофеноменализм', working_map: 'Рабочая карта' },
  en: { model: 'Model of the Phenomenon', monophenomenalism: 'Monophenomenalism', working_map: 'Working Map' },
};
const STOP = new Set(('а и или но в во на для по как что где зачем почему ли какой какие такое таков это эта этой есть от до из к об о то с со за же когда почему при чем через между не нет быть он она они их его нас мы ты вы моего моей у уже только самого может ли можно сам сама how why what where when which whether do does did have had is are was were be been being the a an about at on for and or as from in into with without to of by it its this that there i my me you your we our they their can could would should but not such if then only same').split(' '));
const FILLER = ('тут там тогда ведь является являются являюсь вообще уже даже реально просто совсем всё все лишь один сама само сами себя так такой такая какую кто то что где когда нибудь каков какова какой какие каким какими мог могу можете может могла могут должен должно должны должность надо нужно нужно ли если скажи объясни покажи допустим считается получается судить отчего обстоят дела пожалуйста моё мое моей мой моему меня мне мной моего нам вас нашу наша моим своей свой своим своим самом самой самым способе помощью помощью этой этого это этих об этих которым которая которые который каждое любой любая всякий далее здесь именно например then there also if some any just even actually really simply please tell explain whether would could should might does did doing have has had who whom whose discuss discussed discussion say tells whatever need needs needed new would still already how about such once ever can until while alone thing things kind itself myself yourself ourselves yourself our what when where which how why me self such say saying said about of from that those before much many so someone somebody something anyone anything').split(' ');
for (const w of FILLER) STOP.add(w);
const COMMON = new Set(('модель карты карта позиция работа текст проблема проблемы результат результаты вещь вещи факт явления явление явлению опыт опыта опыте переживание переживания переживании понятие человек одна стать вопрос язык самого самого work works model map position question argument issue problems problem result results thing phenomenon phenomena experience experiencing terms way talk is anything know').split(' '));
const FAMILIES = [
  [/^(?:наблюд|смотр(?!ен))/u,'наблюдать'], [/^(?:невремен|безвремен)/u,'вневременность'],
  [/^пережив/u,'переживание'], [/^различен/u,'различение'], [/^чувств(?:оват|ует|ую|уют)/u,'чувствовать'],
  [/^сновид|^снится|^сны$|^сном$|^сна$|^сне$/u,'сон'],
  [/^(?:сомнев|сомнен|усомн)/u,'сомнение'], [/^проверк|^провер[ияь]/u,'проверка'],
  [/^(?:предопредел|предреш|определено)/u,'предопределение'], [/^ответствен/u,'ответственность'],
  [/^владель|^владе[тю]|^принадлеж/u,'владение'], [/^нейросет|^нейронн/u,'нейросеть'],
  [/^умр|^помер|^умира/u,'смерть'], [/^предпосыл/u,'предпосылка'], [/^(?:вне|за)рам/u,'граница'], [/^опыт(?:а|е|ом|ы|ов)?$/u,'опыт'], [/^одним$|^одного$|^одно$/u,'одно'], [/^пят(?:и|ь|ью)$/u,'пять'], [/^эксперимент/u,'эксперимент'],
  [/^dream|^asleep$/u,'dream'], [/^feel(?:s|ing)?$/u,'feel'], [/^neural|^neuronal/u,'neural'], [/^paint(?:s|ed|ing)?$/u,'paint'], [/^observ|^watch|^look$/u,'observe'],
  [/^distinguish|^distinct/u,'distinction'], [/^own(?:s|er|ed|ing)?$/u,'owner'],
  [/^falsif/u,'falsify'], [/^predetermin/u,'predetermined'],
  [/^suffer/u,'suffering'], [/^die$|^died$|^dying$|^death$/u,'death']
];
const family = w => FAMILIES.find(([re])=>re.test(w))?.[1]??w;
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
const keyRows = ["qwertyuiop[]asdfghjkl;'zxcvbnm,." , "йцукенгшщзхъфывапролджэячсмитьбю"];
export function otherKeyboardLayout(text) {
  const latin=/[a-z]/i.test(text), cyrillic=/[а-яё]/i.test(text);
  // A bilingual query is intentional; identifiers, punctuation alone and short
  // prefixes are too ambiguous to reinterpret.
  if (latin===cyrillic || (text.match(/[a-zа-яё]/gi)??[]).length<4 || /[0-9]/.test(text)) return null;
  const from=keyRows[cyrillic?1:0], to=keyRows[cyrillic?0:1];
  const query=[...text].map(ch=>{
    const i=from.indexOf(ch.toLowerCase());
    if(i<0) return ch;
    const mapped=to[i];
    return ch!==ch.toLowerCase()?mapped.toUpperCase():mapped;
  }).join('');
  return {query,lang:cyrillic?'en':'ru'};
}
function stem(s) {
  if (/^различ(?:ен|и|а)/u.test(s)) return s.match(/^различ(?:ен|и|а)/u)[0];
  if (s.length < 5) return s;
  const cut = s.replace(/\p{Script=Cyrillic}/u.test(s) ? RU_ENDINGS : EN_ENDINGS,'');
  return cut.length < 3 ? s : cut;
}
const commonStems = new Set([...COMMON].map(stem));
const isCommon = term => COMMON.has(term) || commonStems.has(stem(term));
function indexText(s) {
  const tokens = lex(s);
  const words = [...new Set(tokens)];
  return { phrase: tokens.join(' '), words, exact: new Set(words), stems: new Set(words.map(stem)), families:new Set(words.map(family)) };
}
function queryTokens(s) {
  const ts = lex(s);
  const terms = [...new Set(ts.filter(w => w.length>1 && !STOP.has(w)))].slice(0, 14);
  return terms.length ? terms : ts.length === 1 && (ts[0] === 'я' || ts[0] === 'i') ? ts : [];
}
function strength(t, x, allowPrefix) {
  if (x.exact.has(t)) return 4;
  if (t.length >= 4 && x.stems.has(stem(t))) return 3;
  const f=family(t);
  if ((f!==t || t.length>=5) && x.families.has(f)) return 3;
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
  const vocabulary=new Set([
    ...data.faq.flatMap(([title,,aliases])=>[title,...aliases].flatMap(queryTokens)),
    ...data.sections.flatMap(([,title])=>queryTokens(title))
  ]);
  return {
    sections: data.sections.map(([book,title,url,blocks])=>({
      book,title,url, heading:indexText(title), blocks:blocks.map(text=>({text,idx:indexText(text)}))
    })),
    faq: data.faq.map(([title,url,aliases,note])=>({
      title,url,note, heading:indexText(title), aliases:aliases.map(a=>[indexText(a),queryTokens(a)])
    })),
    lexicon:[...new Set(data.faq.flatMap(([title,,aliases])=>[title,...aliases].flatMap(queryTokens)))].filter(w=>w.length>=5),
    layoutVocabulary:vocabulary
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
function nearOne(a,b) {
  if(Math.abs(a.length-b.length)>1 || a===b)return false;
  let i=0;
  while(i<Math.min(a.length,b.length)&&a[i]===b[i])i++;
  if(a.length===b.length){
    return a.slice(i+1)===b.slice(i+1) ||
      (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
  }
  return a.length>b.length ? a.slice(i+1)===b.slice(i) : a.slice(i)===b.slice(i+1);
}
function synonymFallback(index,terms){
  for(const [i,t] of terms.entries()){
    if(t.length<5 || /\d/u.test(t) || index.lexicon.some(w=>w===t || w.startsWith(t) || stem(w)===stem(t)))continue;
    const matches=index.lexicon.filter(w=>nearOne(t,w));
    if(matches.length===1){const corrected=terms.slice();corrected[i]=matches[0];return corrected;}
  }
  return null;
}
function faqRank(index,q,terms){
  const found=[];
  const topics=terms.filter(t=>!isCommon(t));
  const qs=indexText(q);
  for(const entry of index.faq){
    const checks=[[entry.heading,queryTokens(entry.title),true],...entry.aliases.map(([a,t])=>[a,t,false])];
    let best=0;
    for(const [target,targetTerms,heading] of checks){
      const p=phrases(q,target.phrase);
      if(p===24){best=Math.max(best,heading?115:100);continue;}
      const forward=metrics(terms,target);
      const reverse=metrics(targetTerms,qs);
      const evidence=metrics(topics,target);
      const strongReverse=targetTerms.filter(t=>!isCommon(t)&&strength(t,qs,false)>=3).length;
      const topicMatch=evidence.hits>0||terms.length===1;
      const fullAlias=!heading&&targetTerms.length>0&&reverse.hits===targetTerms.length&&strongReverse>=Math.min(1,targetTerms.length);
      const multi=forward.hits>=2 && (forward.hits>=Math.ceil(terms.length*.45)||strongReverse>=2) && topicMatch;
      const simple=terms.length<=2 && forward.hits===terms.length && (heading||reverse.hits>=Math.ceil(targetTerms.length*.53));
      if(!fullAlias&&!multi&&!simple)continue;
      if(fullAlias&&targetTerms.length===1&&terms.length>2 && isCommon(targetTerms[0]))continue;
      const n=forward.score*1.6 + reverse.score*.55 + evidence.score*1.1 + p +
        (heading?1:0) + (fullAlias?5:0) - Math.max(0, terms.length-forward.hits)*.7;
      best=Math.max(best,n);
    }
    if(best>0)found.push({entry,score:best});
  }
  return found;
}
export function search(index, raw) {
  let q=lex(raw).join(' ');
  let terms=queryTokens(raw);
  // Questions like "Who am I?" can consist entirely of stop words.
  // Match a curated full phrase only; don't turn these words into corpus terms.
  if (!terms.length) {
    const entry=q && (index.faq.find(entry=>entry.heading.phrase===q)
      ?? index.faq.find(entry=>entry.aliases.some(([alias])=>alias.phrase===q)));
    return {faq:entry ? [{title:entry.title,url:entry.url,note:entry.note}] : [],sections:[]};
  }
  let faq=faqRank(index,q,terms);
  if(!faq.length) {
    const corrected=synonymFallback(index,terms);
    if(corrected){
      const candidates=faqRank(index,corrected.join(' '),corrected);
      if(candidates.length){terms=corrected;q=corrected.join(' ');faq=candidates;}
    }
  }
  const significant=terms.filter(t=>!isCommon(t));
  const minHits=terms.length<=2?terms.length:Math.ceil(terms.length*.5);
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
    if(significant.length && !metrics(significant,entry.heading).hits && !metrics(significant,indexText(bestText)).hits) continue;
    const score=h.score*2.7 + phrases(q,entry.heading.phrase)*.85 + bestScore;
    if(score>0)sections.push({entry,score,excerpt:excerpt(bestText||entry.blocks[0]?.text,terms)});
  }
  sections.sort((a,b)=>b.score-a.score || a.entry.title.length-b.entry.title.length);
  return {
    faq:faq.slice(0,4).map(({entry:{title,url,note}})=>({title,url,note})),
    sections:sections.slice(0,8).map(({entry:{title,url,book},excerpt})=>({title,url,book,excerpt}))
  };
}

export function hasLayoutEvidence(index, text) {
  const terms=queryTokens(text);
  if (!terms.some(term=>term.length>=4 && index.layoutVocabulary.has(term))) return false;
  return terms.every(term=>index.layoutVocabulary.has(term) || index.sections.some(entry=>
    entry.blocks.some(block=>block.idx.exact.has(term))));
}
