const examples = {
  ru: {
    'как': ['Как рассматриваются другие сознания?', 'Как время и пространство структурируют опыт движения?', 'Как разобрать конкретный пример, не навязывая ему вывод?'],
    'где': ['Где читать пять тезисов «Модели явления»?', 'Где найти полные тексты?', 'Где искать открытые вопросы Q1–Q8?'],
    'в': ['В чём различие между позицией и моделью?', 'В чём различие с адвайта-ведантой?', 'В чём отличие от радикального конструктивизма?'],
    'чем': ['Чем концепция отличается от словесного ярлыка?', 'Чем позиция отличается от феноменализма?', 'Чем обусловленность отличается от детерминизма?'],
    'что': ['Что такое монофеноменализм?', 'Что значит «явление одно»?', 'Что модель называет квалиа?'],
    'почему': ['Почему это не солипсизм?', 'Почему модель называется концепцией, а не истиной?', 'Почему различение не требует отдельного различающего?'],
    'зачем': ['Зачем приводится пример других вселенных?', 'Зачем нужна «Рабочая карта»?', 'Зачем нужен пример со сном?'],
    'можно': ['Можно ли проверить переживание извне?', 'Можно ли по-прежнему говорить «я вижу» и «вчера»?', 'Можно ли опровергнуть эту позицию?'],
    'есть': ['Есть ли у ИИ сознание?', 'Есть ли родство с монизмом?', 'Есть ли у модели обязательная цель?'],
    'кто': ['Кто я?', 'Кто различает?', 'Кто отвечает за поступки?'],
    'нужно': ['Нужно ли проходить все проверки K01–K58?', 'Нужно ли устранять «я»?', 'Нужно ли вводить отдельного наблюдателя?'],
    'если': ['Если никто не смотрит, существует ли явление?', 'Если усомниться во всём, что останется?', 'Если нет отдельного деятеля, кто действует?'],
    'с': ['С чего начинается аргумент?', 'С чего начать чтение работ?', 'С какой работы начать?'],
    'какие': ['Какие существуют открытые вопросы Q1–Q8?', 'Какие есть статусы следствий?', 'Какие различия между позицией и моделью?'],
    'когда': ['Когда мы говорим о причине и следствии?', 'Когда вопрос считается снятым?'],
    'о': ['О чём «Модель явления»?', 'О чём говорит модель, когда речь идёт о смерти?'],
  },
  en: {
    'how': ['How does the position differ from the model?', 'How are other minds considered?', 'How can a particular case be examined without imposing a conclusion?'],
    'where': ['Where are the five theses of the Model of the Phenomenon?', 'Where can I find the full texts?', 'Where are the open questions Q1–Q8?'],
    'in': ['In what sense is the phenomenon one?', 'In what way does the model approach suffering?', 'In what way are reality and illusion distinguished?'],
    'what': ['What is monophenomenalism?', 'What counts as sensory experiencing?', 'What does the position not claim?'],
    'why': ['Why is this not solipsism?', 'Why is this not reducible to idealism?', 'Why does distinction not require a separate distinguisher?'],
    'can': ['Can experiencing be verified from outside?', 'Can we still say “I see” and “yesterday”?', 'Can the position be falsified?'],
    'does': ['Does the position deny the external world?', 'Does the phenomenon require an observer?', 'Does monophenomenalism deny causality?'],
    'is': ['Is the subject treated as the owner of experience?', 'Is there a relation to monism?', 'Is the argument a tautology?'],
    'do': ['Do you need to run all checks K01–K58?', 'Do concepts create experience?', 'Do other people have experiences?'],
    'who': ['Who am I?', 'Who acts if there is no agent?', 'Who distinguishes?'],
    'which': ['Which version should I cite?', 'Which work should I read first?'],
    'if': ['If there is no observer, is there still a phenomenon?', 'If I doubt everything, how does the model apply?', 'If a world has different laws, what does the model say?'],
    'when': ['When does a conclusion follow from the model?', 'When is a claim merely compatible with the position?'],
    'are': ['Are phenomenon, experiencing, distinction, concept and experience five separate things?', 'Are thoughts included in experiencing?'],
  },
};
// Casual openers are invitations to explore, not searches about the visitor.
const icebreakers = {
  ru: [
    [['привет','приветик','здравствуй','здравствуйте','хай','ку','йо','салют','дарова','здорово'], ['Кто я?', 'Что такое монофеноменализм?', 'С чего начать чтение работ?']],
    [['чё кого','чо кого','как дела','как жизнь','что нового','чё как','чо как','как ты','ну что','привет как дела'], ['Кто я?', 'А вдруг я сплю?', 'Я сам выбираю?']],
    [['как жить','как дальше жить','как правильно жить','как жить эту жизнь'], ['Зачем я живу?', 'Почему что-то важно для меня?', 'Есть ли у меня выбор?']],
  ],
  en: [
    [['hi','hello','hey','yo','hi there','hey there'], ['Who am I?', 'What is monophenomenalism?', 'Which work should I read first?']],
    [["how are you","how's it going","what's up","whats up","sup","hello how are you","how are things"], ['Who am I?', "What if I'm dreaming right now?", 'Do I make my own choices?']],
    [['how to live','how should I live','how do I live'], ['What is the meaning of life?', 'Why does something matter to me?', 'Do I have a choice?']],
  ],
};
const aliases = {
  ru: {'в чем':'в','в ч':'в','можно ли':'можно','есть ли':'есть','нужно ли':'нужно','надо':'нужно','надо ли':'нужно','с чего':'с','о чем':'о','как же':'как','что такое':'что','почему это':'почему'},
  en: {'in what':'in','in what way':'in','can i':'can','can we':'can','do i':'do','do you':'do','is it':'is','is there':'is','are there':'are','what is':'what','what does':'what','where can':'where','how does':'how','how do':'how'},
};
function normalize(value){
  return value.trim().toLowerCase().replace(/ё/g,'е').replace(/[?!….,:]+$/u,'').replace(/\s+/gu,' ').trim();
}
export function questionStarters(raw,lang){
  const q=normalize(raw);
  if(!q||!Object.hasOwn(examples,lang))return [];
  const casual=q.replace(/[,.!?…:;]+/gu,' ').replace(/’/gu,"'").replace(/\s+/gu,' ').trim();
  const opener=icebreakers[lang].find(([phrases])=>phrases.some(phrase=>normalize(phrase)===casual));
  if(opener)return opener[1];
  const group=Object.hasOwn(aliases[lang],q)?aliases[lang][q]:q;
  if(Object.hasOwn(examples[lang],group))return examples[lang][group];
  if(q.length<2||q.includes(' '))return [];
  const matching=Object.keys(examples[lang]).filter(key=>key.startsWith(q));
  return matching.length===1 ? examples[lang][matching[0]] : [];
}
