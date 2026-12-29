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
    for(const [id,title,,,,map] of rows){
      const path='/objections/'+(lang==='en'?'en/':'')+'#list/cr-'+id;
      const code=lookupCriticism(index,'CR-'+id,lang);
      assert.equal(new URL(code[0].url).pathname+new URL(code[0].url).hash,path);
      assert.ok(lookupCriticism(index,title,lang).some(hit=>hit.note==='CR-'+id),id);
      const [question, answer]=map;
      const hits=lookupCriticism(index,question,lang);
      assert.equal(hits[0].note,'CR-'+id,question);
      assert.equal(hits[0].answer,answer);
      assert.equal(hits[0].mapUrl,'https://prostostone.github.io/mapobjections/'+(lang==='en'?'en/':'')+'#read-CR-'+id);
      assert.equal(hits.filter(hit=>hit.note==='CR-'+id).length,1);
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

for(const [lang,prefix,typo] of [
  ['en','can there be evid','Can there be evdience for something no one observed directly?'],
  ['ru','возможно ли узнать о том','Возможно ли узнать о том, чего никто не наблдюдал напрямую?'],
]){
  test('plain-language map questions match partial and mistyped queries: '+lang,()=>{
    const index=prepareCriticism(JSON.parse(readFileSync(new URL('../data/criticism-'+lang+'.json',import.meta.url))));
    for(const query of [prefix,typo])assert.equal(lookupCriticism(index,query,lang)[0]?.note,'CR-003',query);
  });
}

test('work abbreviations remain searchable but result text uses full names',()=>{
  for(const [lang,short,long] of [['en','MPh','Monophenomenalism'],['ru','МФ','монофеноменализм']]){
    const index=prepareCriticism(JSON.parse(readFileSync(new URL('../data/criticism-'+lang+'.json',import.meta.url))));
    const hits=lookupCriticism(index,short,lang);
    assert.ok(hits.length);
    assert.deepEqual(hits,lookupCriticism(index,long,lang));
    assert.ok(!hits.some(result=>result.title.includes(short)||result.answer?.includes(short)));
  }
});

test('one typo in a known criticism question keeps the intended card first',()=>{
  const examples={
    en:[['Does everything have to start somewhere if realty is one?','CR-152']],
    ru:[['Можно ли хотеть захтеть чего-то?','CR-096'],['Если всё одно, у всего должно быть начло?','CR-152']],
  };
  for(const [lang,pairs] of Object.entries(examples)){
    const index=prepareCriticism(JSON.parse(readFileSync(new URL('../data/criticism-'+lang+'.json',import.meta.url))));
    for(const [query,id] of pairs)assert.equal(lookupCriticism(index,query,lang)[0]?.note,id,query);
  }
});
