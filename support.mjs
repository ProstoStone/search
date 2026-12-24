// Fixed bilingual routing. This is not a diagnosis or a live support service.
export const normalizePlain = value => String(value).toLocaleLowerCase().replace(/ё/g,'е')
  .replace(/[’‘]/g,"'").replace(/[^\p{L}\p{N}'\s]+/gu,' ').replace(/\s+/gu,' ').trim();

const urgent = {
  ru: [
    /(?:^| )(?:я )?не хочу (?:больше |дальше )?(?:жить|существовать)(?! (?:в|на|с|без|один|одна)(?: |$))(?: |$)/u,
    /(?:^| )(?:хочу|собираюсь|решил[аи]?|планирую|могу|готов[а]?) (?:сейчас |сегодня |уже )?(?:умереть|убить себя|покончить с собой|суицид|прыгнуть с крыши|вскрыть себе вены|навредить себе)(?: |$)/u,
    /(?:^| )(?:как|хочу понять как) (?:мне |лучше )?(?:убить себя|покончить с собой|умереть|совершить суицид)(?: |$)/u,
    /(?:^| )(?:мысли о суициде|мысли о самоубийстве|не вижу смысла жить|не могу больше жить|мне незачем жить|жить больше не хочу|я не хочу больше существовать|не хочу просыпаться|причинил[аи]? себе вред|боюсь что (?:я )?сделаю с собой|со мной сейчас опасно)(?: |$)/u,
    /(?:^| )(?:суицид|самоубийство)$/u,
    /(?:^| )(?:меня (?:сейчас )?бьют|мне (?:сейчас )?угрожают|я (?:сейчас )?в опасности|не могу дышать|передозировка)(?: |$)/u,
  ],
  en: [
    /\b(?:i )?(?:do not|don't) want to (?:live|be alive|wake up)(?: anymore)?\b(?! (?:in|with|without|at|alone)\b)/u,
    /\b(?:i |to )?(?:want to|going to|thinking about|plan to|might|gonna|how to|how do i) (?:kill myself|end my life|die|hurt myself|commit suicide|jump off a building)\b/u,
    /\b(?:suicidal thoughts|i(?:'m| am) suicidal|there is no reason to live|i can't go on living|i can't keep living|i (?:just )?hurt myself)\b/u,
    /^(?:suicide|suicidal)$/u,
    /\b(?:i(?:'m| am) (?:in immediate danger|being attacked)|someone is threatening me|i (?:can't|cannot) breathe|i (?:just )?overdosed)\b/u,
  ],
};
const distress = {
  ru: [
    /(?:^| )(?:депресси[яиюей]|депрессивное состояние|паническ[а-я]+ атак[а-я]+|самоповреждени[ея]|селфхарм)(?: |$)/u,
    /(?:^| )(?:мне (?:очень |сейчас |реально )?(?:плохо|одиноко|страшно|психологически тяжело|больно внутри)|никому не нужен|никому не нужна|никто меня не понимает|не с кем поговорить|я не справляюсь|мне нужна поддержка|ненавижу себя|я на грани|сил больше нет|не вывожу|мне пиздец)(?: |$)/u,
    /^(?:помогите|помогите пожалуйста|пожалуйста помогите|мне нужна помощь|куда обратиться за помощью|где найти поддержку|помоги|помоги мне|спасите|сос|как пережить утрату|что делать если все заебало|как справиться с одиночеством|что делать если все достало|все заебало|все достало)$/u,
  ],
  en: [
    /\b(?:depression|(?:i(?:'m| am| feel)|i've been) (?:really |very |so )?(?:depressed|alone|lonely|overwhelmed|scared)|i need (?:some |emotional )?support|i (?:feel like i )?(?:can not|cannot|can't) cope|i hate myself|no one cares about me|no one to talk to|i need someone to talk to|panic attack|self harm)\b/u,
    /^(?:help|help me|please help(?: me)?|i need help|where can i get help|where can i get support|anyone there|i feel (?:awful|terrible)|everything fucking sucks|i feel empty)$/u,
  ],
};
export function supportIntent(raw,lang) {
  const clean=normalizePlain(raw).split(' ').filter(x=>!['блин','сука','нахуй','нахрен','fucking','damn'].includes(x)).join(' ');
  if (!clean || !Object.hasOwn(urgent,lang))return null;
  if (urgent[lang].some(pattern=>pattern.test(clean)))return 'urgent';
  if (distress[lang].some(pattern=>pattern.test(clean)))return 'support';
  return null;
}
export const supportLink = 'https://findahelpline.com/';
export const supportCopy = {
  ru:{
    urgent:['Сейчас важнее помощь','Если есть риск, что ты навредишь себе, уже причинил себе вред или тебе угрожает опасность, позвони в местную экстренную службу сейчас. Если можешь, попроси кого-то рядом побыть с тобой или позвонить за тебя.'],
    support:['Не обязательно справляться в одиночку','Если тебе сейчас тяжело, можно написать человеку, которому доверяешь: «Мне плохо. Можешь поговорить со мной?» Если трудно начать с близких, можно обратиться на линию поддержки или к специалисту. Этот поиск не чат с консультантом.'],
    link:'Найти телефон или чат поддержки в своей стране',
  },
  en:{
    urgent:['Getting help comes first','If you might hurt yourself, have already harmed yourself, or are in immediate danger, call your local emergency services now. If you can, ask someone nearby to stay with you or make the call for you.'],
    support:['You don’t have to do this alone','If you’re having a hard time, you could text someone you trust: “I’m not doing well. Can we talk?” You can also reach out to a helpline or a mental health professional. This search isn’t a live support chat.'],
    link:'Find a helpline or support chat in your country',
  },
};
