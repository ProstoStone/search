import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepare, search, queryLanguage, otherKeyboardLayout, hasLayoutEvidence } from '../engine.mjs';

const indexes=Object.fromEntries(['ru','en'].map(lang=>[
  lang,prepare(JSON.parse(readFileSync(new URL('../data/'+lang+'.json',import.meta.url))))
]));
for(const [typed,q,lang,expected] of [
  ['cjkbgcbpv','солипсизм','ru',/солипсизм/i],
  ['dhtvz','время','ru',/врем/i],
  ['gtht;bdfybt','переживание','ru',/пережив/i],
  ['акуу цшдд','free will','en',/free will/i],
  ['вкуфь','dream','en',/dream/i],
]){
  test(typed+' → '+q,()=>{
    const result=otherKeyboardLayout(typed);
    assert.deepEqual(result,{query:q,lang});
    assert.notEqual(queryLanguage(typed),lang);
    const original=search(indexes[queryLanguage(typed)],typed);
    assert.equal(original.faq.length+original.sections.length,0);
    assert.ok(hasLayoutEvidence(indexes[lang],q));
    const r=search(indexes[lang],q);
    assert.ok([...r.faq,...r.sections].some(row=>expected.test(row.title)));
  });
}
test('reject mixed text, identifiers and short strings',()=>{
  for(const s of ['K01–K58','AI сознание','ab','12',':-)', ''])
    assert.equal(otherKeyboardLayout(s),null,s);
});
test('a keyboard mapping alone is not evidence',()=>{
  for(const s of ['ghbdtn','zxqvp','фывапрол']) {
    const {lang,query}=otherKeyboardLayout(s);
    assert.equal(hasLayoutEvidence(indexes[lang],query),false,s);
  }
});
