import {normalizePlain} from './normalize.mjs';

export const projectIntro = {
  ru: {
    title:'Что это за проект?',
    description:'Это поиск по философскому проекту Романа Дудникова о монофеноменализме. Здесь можно задать вопрос своими словами и найти ответ со ссылкой на оригинальную работу, пояснительную статью или отдельное исследование ИИ.',
    url:'https://prostostone.github.io/#ru', link:'Открыть главную проекта',
    variants:[
      'что это','что это такое','это что','это что такое','а что это','а это что','что такое это','это такое что',
      'что вот это','что это тут','это тут что','что это здесь','что это у вас','что тут у вас','что тут такое','что здесь такое',
      'что это вообще такое','это вообще что','что это за штука','это что за штука','что за штука','что это за вещь','это про что','про что это',
      'о чем это','о чем тут речь','о чем здесь речь','что это значит','что это означает','что означает это','что это такое простыми словами',
      'объясни что это','объясните что это такое','что это за сайт','что за сайт','что это за страница','что это за проект',
      'что за проект','что за проект такой','это какой проект','о чем этот проект','о чем сайт','о чем этот сайт','про что сайт','про что этот сайт',
      'зачем этот сайт','для чего этот сайт','что это за поиск','что за поиск','что это за поисковик','что за поисковик',
      'что здесь можно найти','что тут можно найти','что я здесь могу найти','что можно спросить','о чем можно спросить',
      'что это за фигня','что за фигня','что это за хрень','что за хрень','что это за ерунда','что это за хуйня','что за хуйня','это что за нахрен',
    ],
  },
  en: {
    title:'What is this project?',
    description:'This is a search tool for Roman Dudnikov’s philosophy project on monophenomenalism. Ask in your own words to find an answer with a link to an original work, an explanatory article, or a separate AI study.',
    url:'https://prostostone.github.io/#en', link:'Open the project homepage',
    variants:[
      'what is this','what is that','what is it','what is this thing','what is that thing','what is this exactly','what exactly is this',
      'exactly what is this','what even is this','what is this even','what actually is this','can you tell me what this is','tell me what this is',
      'please explain what this is','explain what this is','what kind of thing is this','what am i looking at','what is this all about',
      'what is this about','what is it about','what is this for','what is it for','what does this mean','what does it mean','what does this actually mean',
      'what is this site','what site is this','what is this website','what website is this','what kind of site is this','what page is this',
      'what is this page','what is this project','what project is this','what is the project','what is this project about',
      'what is this site about','what is this website about','what is this search','what is this search tool','what is this search engine',
      'what can i find here','what can i search for here','what can i ask here','what can i ask','what can i do here','what do i do here',
      'what on earth is this','what in the world is this','what the heck is this','what the hell is this','what the fuck is this',
      'what the hell is that','what the fuck is that','what the hell am i looking at','wtf is this','wtf is that',
    ],
  },
};

function introKey(raw,lang) {
  const clean=normalizePlain(raw);
  if(lang==='ru')return clean
    .split(' ').map(word=>({че:'что',чо:'что',шо:'что',што:'что',ето:'это',эт:'это'})[word]??word)
    .filter(word=>!['а','ну','блин','вообще','ваще','нахуй','пожалуйста'].includes(word)).join(' ');
  return clean.replace(/\bwhat'?s\b/gu,'what is').replace(/^(?:(?:so|ok|okay|wait) )+/u,'').replace(/ please$/u,'');
}
const keys=Object.fromEntries(Object.entries(projectIntro).map(([lang,entry])=>
  [lang,new Set([entry.title,...entry.variants].map(q=>introKey(q,lang)))]));
export function matchProjectIntro(raw,lang) {
  return keys[lang]?.has(introKey(raw,lang))?projectIntro[lang]:null;
}
