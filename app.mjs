import {mountSearch} from './mount.mjs?v=starters';
import {questionStarters} from './question-starters.mjs?v=starters';
mountSearch(document.querySelector('.shell'),{questionStarters});
