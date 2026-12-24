import {normalizePlain} from './normalize.mjs';

const skip = new Set(('а и или но в на во по из со с у о об к от за для при как что чем чего кто когда где куда какие какой какая зачем почему если чтобы это я ты вы мы он она они оно их ваш вашими мой мои наше себя себе меня мне мне бы не ни ли нет да же вот быть был была есть уже даже все еще очень там тут тогда совсем чем-то можно над надо нужно лишь только сам вообще вообще-то конечно значит того так такой такое могли мою моих этот эти этой своих вообще почему-то мне было мои другой это под до без раз чем мне самого ям лишь такой такие скажи пожалуйста покажи объясни расскажи помоги найти вопрос вопросы хочу узнать the an a to of and or in on at for from with about if then now is are was were been be being do did does can could would should what when where how why which who not no me my i im it its this that there we you your they them please tell explain help show find want know really just even still only very anything something some any more as by like have has had all else after before also').split(' '));
const ruEnd = /(?:иями|ями|ами|ого|его|ому|ему|ыми|ими|ировать|овать|евать|иться|аться|яться|ией|иям|иях|ием|ию|ией|ии|ев|ов|ей|ом|ем|ой|ое|ую|ая|ою|ею|ые|ие|ий|ый|ым|им|ых|их|ах|ях|ам|ям|ать|ять|ить|еть|уть|ться|ешь|ет|ют|ят|ил|ала|али|ы|и|а|я|у|ю|е|о|ь)$/u;
const enEnd = /(?:izations|ization|ations|ation|ments|ment|fulness|ness|ingly|edly|ing|ied|ies|ed|es|s)$/u;
export function contentKeys(raw) {
  return normalizePlain(raw).replace(/'/g,'').split(' ').filter(x=>x.length>=3&&!skip.has(x)).map(x=>{
    if(x.length<5)return x;
    const s=x.replace(/[а-я]/u.test(x)?ruEnd:enEnd,'');
    return s.length>=3?s:x;
  });
}
const allowed = /^\/(?:[A-Za-z0-9][A-Za-z0-9_-]*\/)+(?:[A-Za-z0-9][A-Za-z0-9_-]*\.html)?$/u;
export function supplementURL(path) {
  return typeof path==='string'&&!/^\/search\//i.test(path)&&allowed.test(path) ? 'https://prostostone.github.io'+path : null;
}
export function lookupSupplement(index, raw, targetSlugs=[]) {
  const keys=[...new Set(contentKeys(raw))].slice(0,16);
  const hits=new Map();
  for(const key of keys){
    const postings=Object.hasOwn(index.terms,key)?index.terms[key]:[];
    const idf=Math.log1p(index.docs.length/(postings.length/2+2));
    for(let i=0;i<postings.length;i+=2){
      const id=postings[i],weight=postings[i+1], h=hits.get(id)??{n:0,headline:0,score:0};
      h.n++;h.headline+=Number(weight>=8);h.score+=idf*weight;
      hits.set(id,h);
    }
  }
  const normalized=normalizePlain(raw);
  const issue=normalized.match(/^(?:второе чтение(?: выпуск)?|second reading(?: issue)?|выпуск|issue) (\d{1,2})$/u);
  const entry=normalized.match(/^(?:обычное дело(?: запись)?|запись|(?:everyday things|ordinary life)(?: entry)?|entry) (\d{1,2})$/u);
  const exactNumber=issue?'/second-reading/'+(index.docs.some(doc=>doc[2].startsWith('/second-reading/en/'))?'en/':'')+issue[1].padStart(2,'0')+'.html':
    entry?'/Justresearch/'+(index.docs.some(doc=>doc[2].startsWith('/Justresearch/en/'))?'en/':'')+entry[1].padStart(2,'0')+'.html':null;
  const wanted=targetSlugs.map(x=>'/'+x+'/');
  const ranked=[];
  for(const [id,[kind,title,path,note]] of index.docs.entries()){
    if(!supplementURL(path))continue;
    const exact=normalizePlain(title)===normalized||path===exactNumber;
    const manual=wanted.findIndex(p=>kind==='article'&&path.endsWith(p));
    const hit=hits.get(id);
    const min=keys.length<=3?keys.length:Math.max(3,Math.ceil(keys.length*.56));
    if(!exact&&manual<0&&(!hit||hit.n<min||(keys.length===1&&hit.headline===0&&hit.score<8)))continue;
    const score=(exact?200:0)+(manual<0?0:150+(wanted.length-manual)*5)+(hit?.score??0);
    ranked.push({kind,title,url:supplementURL(path),note,score});
  }
  ranked.sort((a,b)=>b.score-a.score);
  return [
    ...ranked.filter(x=>x.kind==='article').slice(0,3),
    ...ranked.filter(x=>['second-reading','Justresearch'].includes(x.kind)).slice(0,4),
    ...ranked.filter(x=>['work','material'].includes(x.kind)).slice(0,3),
  ];
}
