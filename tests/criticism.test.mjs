import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareCriticism,lookupCriticism} from '../criticism.mjs';

for (const [lang,query] of [
  ['en','can we justify the external world from experience'],
  ['ru','можно ли обосновать внешний мир'],
]){
  const rows=JSON.parse(readFileSync(new URL('../data/criticism-'+lang+'.json',import.meta.url)));
  const index=prepareCriticism(rows);
  test('criticism IDs, exact titles and natural questions in '+lang,()=>{
    assert.ok(rows.length>=204);
    assert.ok(rows.filter(row=>row[3].length).length>=190);
    for(const [id,title] of rows){
      const path='/objections/'+(lang==='en'?'en/':'')+'#cr-'+id;
      const code=lookupCriticism(index,'CR-'+id,lang);
      assert.equal(new URL(code[0].url).pathname+new URL(code[0].url).hash,path);
      assert.ok(lookupCriticism(index,title,lang).some(hit=>hit.note==='CR-'+id),id);
    }
    assert.equal(lookupCriticism(index,query,lang)[0].note,'CR-003');
    assert.deepEqual(lookupCriticism(index,'unrelated supermarket discount coupons',lang),[]);
  });
}

for(const [lang,prefix,partial,typo,full] of [
  ['ru','можно','можно ли обосн','Можно ли обосновать вншний мир?','Можно ли обосновать внешний мир?'],
  ['en','can','can belief in an exter','Can we justify the extenral world from experience?','Can we justify the external world from experience?']
]){
  test('criticism suggestions narrow as the reader types in '+lang,()=>{
    const index=prepareCriticism(JSON.parse(readFileSync(new URL('../data/criticism-'+lang+'.json',import.meta.url))));
    const find=q=>lookupCriticism(index,q,lang);
    assert.ok(find(prefix).length>1);
    assert.ok(find(partial).length<find(prefix).length);
    for(const q of [partial,typo,full])assert.equal(find(q)[0]?.note,'CR-003',q);
  });
}
