import {mountSearch} from './mount.mjs?v=ask';
mountSearch(document.querySelector('.shell'),{
  promptCopy:{
    ru:{heading:'Задай вопрос',query:'Твой вопрос'},
    en:{heading:'Ask a question',query:'Your question'},
  },
});
