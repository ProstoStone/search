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

test('natural questions on self-awareness and shared experiencing find the intended analyses',()=>{
  const variants={
    en:[['Can I be wrong about my own consciousness?','077'],['Can I be mistaken when I say I am conscious?','077'],['Can a statement about my own consciousness be false?','077'],['Are all perceptions shared?','078'],['Is every experience shared by everyone?','078'],['Does one phenomenon mean we all experience the same thing?','078'],['can i be wrong about my own consciouness','077'],['are all perceptons shared','078']],
    ru:[['Можно ли ошибаться насчёт своего сознания?','077'],['Могу ли я ошибаться, когда говорю, что я сознаю?','077'],['Может ли быть ошибочным утверждение о собственном сознании?','077'],['Все ли переживания общие?','078'],['Переживают ли все люди всё вместе?','078'],['Если явление одно, переживаем ли мы все одно и то же?','078'],['можно ли ошибаться насчет своего сознаия','077'],['если явление одно переживаем ли мы','078']]
  };
  for(const [lang,pairs] of Object.entries(variants)){
    const index=prepareCriticism(JSON.parse(readFileSync(new URL('../data/criticism-'+lang+'.json',import.meta.url))));
    for(const [query,id] of pairs){
      const hit=lookupCriticism(index,query,lang)[0];
      const edition=lang==='en'?'en/':'';
      assert.equal(hit?.note,'CR-'+id,query);
      assert.equal(hit.url,'https://prostostone.github.io/objections/'+edition+'#list/cr-'+id);
      assert.equal(hit.mapUrl,'https://prostostone.github.io/mapobjections/'+edition+'#read-CR-'+id);
    }
  }
});

test('natural questions on logic and theory tests reach the relevant criticism',()=>{
  const examples={
    en:[['Does consistency imply a unique logic?','128'],['Can there be more than one logic?','128'],['Do identity and contradiction determine one logic?','128'],['Can a theory be false if it fits all evidence?','136'],['How can a theory be tested if it explains everything?','136'],['Does agreement with known facts prove a theory?','136'],['does consistency imply a unique logc','128'],['can a theory be false if it fits all evidnce','136']],
    ru:[['Следует ли единственная логика из согласованности?','128'],['Может ли существовать несколько логик?','128'],['Определяют ли тождество и противоречие единственную логику?','128'],['Можно ли опровергнуть теорию, если она согласуется со всеми данными?','136'],['Как проверить теорию, если она объясняет всё?','136'],['Доказывает ли соответствие известным фактам истинность теории?','136'],['следует ли единственная логика из согласованости','128'],['можно ли опровергнуть теорию если она согласуется со всеми данымми','136']]
  };
  for(const [lang,pairs] of Object.entries(examples)){
    const index=prepareCriticism(JSON.parse(readFileSync(new URL('../data/criticism-'+lang+'.json',import.meta.url))));
    for(const [query,id] of pairs){
      const hit=lookupCriticism(index,query,lang)[0], edition=lang==='en'?'en/':'';
      assert.equal(hit?.note,'CR-'+id,query);
      assert.equal(hit.url,'https://prostostone.github.io/objections/'+edition+'#list/cr-'+id);
      assert.equal(hit.mapUrl,'https://prostostone.github.io/mapobjections/'+edition+'#read-CR-'+id);
    }
  }
});

test('natural questions on learning and pain localization reach the intended analyses',()=>{
  const examples={
    en:[['Is every change learning?','149'],['Can any change be called learning?','149'],['How can we tell learning from fatigue?','149'],['is every change learnng','149'],['how can we tell learning from fat','149'],['Is my pain in my brain?','069'],['Is pain in the body or the brain?','069'],['Does the location of pain tell us where neural activity occurs?','069'],['is my pain in my brin','069'],['is pain in the body or the br','069']],
    ru:[['Является ли любое изменение обучением?','149'],['Можно ли назвать любое изменение обучением?','149'],['Как отличить обучение от усталости?','149'],['является ли любое изменение обученем','149'],['как отличить обучение от устал','149'],['Боль в теле или в мозге?','069'],['Где на самом деле находится боль?','069'],['Совпадает ли место боли с местом нервной активности?','069'],['боль в теле или в мозг','069'],['где на самом деле находитя боль','069']]
  };
  for(const [lang,pairs] of Object.entries(examples)){
    const index=prepareCriticism(JSON.parse(readFileSync(new URL('../data/criticism-'+lang+'.json',import.meta.url))));
    for(const [query,id] of pairs){
      const hit=lookupCriticism(index,query,lang)[0],edition=lang==='en'?'en/':'';
      assert.equal(hit?.note,'CR-'+id,query);
      assert.equal(hit.url,'https://prostostone.github.io/objections/'+edition+'#list/cr-'+id);
      assert.equal(hit.mapUrl,'https://prostostone.github.io/mapobjections/'+edition+'#read-CR-'+id);
    }
  }
});
