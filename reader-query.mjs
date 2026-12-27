import {normalizePlain} from './normalize.mjs';
import {questionStarters} from './question-starters.mjs?v=library';

const everyday = {
  ru: [
    ['ya-ne-nuzhno-ustranyat','кто я','кто я|кто я вообще|кто я такой|кто я такая|кто я на самом деле|кто я нахуй|я это мои мысли|как избавиться от эго|надо ли убить эго|нужно ли отказываться от своего я|нужно ли растворить я|надо ли перестать быть собой|куда деть свое я|что делать со своим эго'],
    ['bol-ne-vydumka','что модель говорит о страдании','боль ненастоящая|значит боль выдумка|если боль концепция значит ее нет|если боль это концепция она выдумка|боль это просто мысли|почему настоящая боль если все концепция|чужая боль реальна|если все переживание боль это иллюзия'],
    ['nihilism-without-verdict','смысл жизни','в чем смысл жизни|зачем мы вообще живем|смысл жизни|зачем я живу|есть ли у жизни смысл|есть ли высший смысл|а если высшего смысла нет|что если у жизни нет смысла|почему отсутствие смысла не значит пустота|в чем блин смысл жизни'],
    ['fear',null,'что такое страх|почему мы боимся будущего|страх это выдумка|страх не настоящий|почему я заранее боюсь того чего еще нет|откуда берется страх перед будущим|чего мы боимся когда боимся будущего'],
    ['freedom','есть ли у меня выбор','свобода|помоги понять свободу|есть ли свобода воли|я сам выбираю|есть ли у меня выбор|свобода без свободы воли|что значит быть свободным|что такое абсолютная свобода|разве можно быть свободным если есть ограничения|я вообще сам хоть что то решаю'],
    ['mistakes',null,'ошибка|ошибки|ошибаться|все ли ошибки иллюзия|если ошибок нет почему я косячу|значит ошибок не бывает|что такое ошибка|почему я так часто ошибаюсь|почему я всегда косячу|я постоянно косячу|я опять облажался|если все одно как можно ошибиться'],
    ['odno-ne-znachit-odinakovo','что значит явление одно','если все одно почему мы разные|все одно значит все одинаково|если все одно мы один человек|зачем различать если все одно|если все одно то все одинаковое|так мы все один и тот же человек|все одно и то же что ли'],
    ['ya-mir-drugie','как рассматриваются другие сознания','есть ли у других сознание|другие люди вообще существуют|другие просто нпс|другие люди нпс|как узнать что у других есть переживания|один ли я тут настоящий|существуют ли другие люди'],
    ['start','что такое монофеноменализм','монофеноменализм простыми словами|как это понять без философии|объясни как для пятилетнего|объясни на пальцах|что за хрень этот монофеноменализм|что за фигня монофеноменализм|что за нахрен монофеноменализм|а можно по человечески|как объяснить другу монофеноменализм'],
    ['advaita-monophenomenalism',null,'чем это отличается от адвайты|это же адвайта|монофеноменализм и веданта|а это не адвайта'],
    ['zen-monophenomenalism',null,'это же дзен|нужно ли выключить мысли в дзен|это похоже на дзен|а где тут дзен'],
    ['daoism-monophenomenalism',null,'дао это явление|дао и явление одно и то же|не одно ли это и дао'],
    ['after-ubermensch',null,'монофеноменализм и ницше|при чем тут ницше|а ницше что сказал бы|зачем становиться сверхчеловеком'],
    ['monophenomenalism-boundaries','почему это не солипсизм','а вдруг существую только я|только я существую|это солипсизм или нет|какая разница между идеализмом и монофеноменализмом|звучит как солипсизм'],
    ['yavlenie-chto-znachit-eto-slovo',null,'явление это вещь|что вообще означает слово явление|явление это видимость|явление это галлюцинация'],
    ['gradient',null,'мазки и картина|градиент в модели|почему картина не сводится к мазкам'],
    ['gradient','как из градиента получается картина','почему один и тот же цвет выглядит по разному|почему один цвет выглядит по разному|один и тот же цвет на разных фонах|почему фон меняет восприятие цвета|как фон влияет на восприятие цвета|почему одинаковые квадраты выглядят по разному'],
    ['weightlessness',null,'почему существование нужно оправдывать|надо ли доказывать что жизнь оправдана|нужно ли оправдывать существование'],
  ],
  en: [
    ['ya-ne-nuzhno-ustranyat','who am I','who am i|who even am i|who am i really|what the fuck am i|who the hell am i|am i my thoughts|do i have to get rid of my ego|do i have to dissolve the self|do i have to stop being myself'],
    ['bol-ne-vydumka','why do we suffer','is pain imaginary|is pain just made up|if pain is a concept is it unreal|is pain an illusion|is pain just a thought|is someone else\'s pain real'],
    ['nihilism-without-verdict','what is the meaning of life','what is the meaning of life|why am i alive|what is the point of life|what if life has no meaning|what if there is no ultimate meaning|what the hell is the point of life|does life have meaning'],
    ['fear',null,'what is fear|why do we fear the future|is fear made up|why am i afraid of things that have not happened|why do we fear what has not happened yet'],
    ['freedom','do i have a choice','freedom|free will|do i have free will|do i have a choice|am i really choosing|what does it mean to be free|what is absolute freedom|can you be free with constraints'],
    ['mistakes',null,'mistake|mistakes|what is a mistake|are mistakes an illusion|why do i keep messing up|i screwed up again|if there are no mistakes how can we be wrong'],
    ['odno-ne-znachit-odinakovo','what does it mean to say that the phenomenon is one','if all is one why are we different|does oneness mean sameness|if all is one are we all one person|if everything is one is it all the same'],
    ['ya-mir-drugie','how are other minds considered','are other people real|are others just npcs|do other people even exist|how can i know other people experience things|are other people conscious'],
    ['start','what is monophenomenalism','what is monophenomenalism in plain english|explain it like im five|explain it like i\'m five|what the fuck is monophenomenalism|what the hell is monophenomenalism|explain monophenomenalism without jargon'],
    ['advaita-monophenomenalism',null,'is this advaita|is it just vedanta|is this just advaita in different words'],
    ['zen-monophenomenalism',null,'is this just zen|do i have to stop thinking in zen|does this sound like zen'],
    ['daoism-monophenomenalism',null,'is dao the phenomenon|is the dao the same as the phenomenon'],
    ['after-ubermensch',null,'what about nietzsche|nietzsche and monophenomenalism|why become an ubermensch'],
    ['monophenomenalism-boundaries','why is this not solipsism','what if only i exist|is this solipsism or not|this sounds like solipsism|am i the only one who exists'],
    ['yavlenie-chto-znachit-eto-slovo',null,'is a phenomenon a thing|does phenomenon mean appearance|does phenomenon mean hallucination'],
    ['gradient',null,'brushstrokes and a painting|gradient in the model|why is a painting not just brushstrokes'],
    ['gradient','how a gradient becomes a picture','why does the same color look different|why does the same colour look different|why does the same color look different on different backgrounds|why does the same colour look different on different backgrounds|why does the background change how a color looks|how does the background affect color perception|why do identical squares look different'],
    ['weightlessness',null,'do i have to justify my existence|does existence require justification'],
  ],
};

const englishFiller=/^(?:actually |so )?(?:what|who|why|how|where) the (?:hell|fuck) /iu;
export function readerQuery(raw,lang){
  const q=normalizePlain(raw);
  const simplified=lang==='ru'
    ? q.split(' ').filter(term=>!['блин','нахрен','нахуй','нахуя','сука','ёмае','ебаный','ебаная','сраный','сраная'].includes(term)).join(' ')
    : q.replace(englishFiller,m=>m.replace(/ the (?:hell|fuck) /u,' ')).split(' ').filter(term=>!['fucking','damn','dammit'].includes(term)).join(' ');
  const entries=(everyday[lang]??[]).filter(([, ,forms])=>forms.split('|').some(x=>x===q||x===simplified));
  // Preserve ordinary queries verbatim so project IDs and existing ranking keep working.
  return {query:entries.find(([,main])=>main)?.[1]??(simplified!==q&&simplified?simplified:raw),slugs:entries.map(([slug])=>slug)};
}
const openers = {
  ru:{
    forms:'не знаю|не знаю что спросить|а что спросить|че спросить|что здесь делать|что это за сайт|что за фигня|что за хрень|какого черта|нихрена не понял|ничего не понял|ну и че|прикол|удиви меня|расскажи что нибудь|ваще ничего не понял|ну здрасьте|привет мир|добрый вечер|добрый день|доброе утро',
    choices:['Что такое монофеноменализм?','Кто я?','А вдруг я сплю?'],
  },
  en:{
    forms:"i don’t know|i don't know what to ask|what should i ask|what the hell|what is this site|what do i do here|surprise me|tell me something|hello world|good evening|good morning",
    choices:['What is monophenomenalism?','Who am I?','What if I am dreaming?'],
  },
};
export function readerStarters(raw,lang){
  const data=openers[lang];
  if(data?.forms.split('|').some(q=>normalizePlain(q)===normalizePlain(raw)))return data.choices;
  return questionStarters(raw,lang);
}
