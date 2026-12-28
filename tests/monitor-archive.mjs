import {test} from 'node:test';
import assert from 'node:assert/strict';
import {archiveMatches} from '../monitor-archive.mjs';
import fs from 'node:fs';
const journal={id:'0001-2345',name:'Journal of Studies',issns:['0001-2345','2222-3333']};
const row={issn:'2222-3333',org:journal.name,authors:['Example'],title:'Research in China',date:'2024-04-01',source:'https://openalex.org/W12345678',url:'https://doi.org/10.1000/example'};
const find=(rows,js=[journal])=>archiveMatches(js,rows,'2026-12-28');
test('Match archive by unambiguous ISSN and journal title, preserving source',()=>{
  const result=find([row,row]);
  assert.equal(result.length,1);assert.equal(result[0].id,journal.id);
  assert.equal(result[0].data[0].external,row.source);assert.equal(result[0].data[0].doi,'10.1000/example');
  assert.equal(find([row],[journal,{...journal,id:'2211-3333'}]).length,0);
  assert.equal(find([row,{...row,title:'Different title'}]).length,0);
});
test('Exclude future, invalid, withdrawn, missing and mismatched metadata',()=>{
  for(const delta of [{book:true},{date:'2027-01-01'},{date:'2026-02-30'},{is_retracted:true},{source:''},{url:'http://example.org'},{org:'Other'}, {authors:[]},{issn:'8888-8888'},{title:'Retracted paper'}])
    assert.deepEqual(find([{...row,...delta}]),[],JSON.stringify(delta));
});
test('Published archive additions preserve original identifiers and do not claim full text',()=>{
  const d=JSON.parse(fs.readFileSync('research.json'));
  const rows=d.articles.filter(a=>a.source==='OpenAlex archive');
  assert.equal(new Set(d.articles.map(a=>a.id)).size,d.articles.length);
  for(const r of rows){assert.match(r.external,/^https:\/\/openalex\.org\/W\d+$/);assert.equal(r.oa,false);assert.equal(r.pdf,'');assert.equal(r.url,'https://doi.org/'+r.doi)}
});