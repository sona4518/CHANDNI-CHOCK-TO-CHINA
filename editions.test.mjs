import assert from 'node:assert/strict';
import test from 'node:test';
import E from './editions.js';
import {readFileSync} from 'node:fs';
const base={url:"https://example.edu.cn/study",title:"Scholarship",country:"CN",posted:"2015-05-01"};
test("Same source is not a unique notice",()=>{
 for(const name of ["title","country","org","programme","department","round","revision","intake","date","quote","sourceQuote","funding","deadline","candidate","applicationRound","degree","documentUrl","deadlineAt","status","posted"]){
  const changed={...base,[name]:"corrected"};
  assert.equal(E.merge([base],[changed]).length,2,name);
  assert.equal(E.details(base,changed)[0].field,name);
  assert.notEqual(E.opportunity(base).id,E.opportunity(changed).id);
 }
});
test("Repeated checks do not create copies",()=>{
 const [single,...rest]=E.merge([{...base,seen:"2024-03-01",signals:["a"]}],[{...base,title:" Scholarship ",last:"2026-12-20",signals:["a"]}]);
 assert.equal(rest.length,0);assert.equal(single.seen,"2024-03-01");assert.equal(single.last,"2026-12-20");
});
test("Edition comparison ignores only presentation and check times",()=>{
 assert.equal(E.key({...base,checked:"today",funding:{a:1,b:2}}),E.key({...base,checked:"yesterday",funding:{b:2,a:1}}));
 assert.equal(E.opportunity(base).date,"");
 assert.match(E.opportunity(base).desc,/2015/);
});
test("No age gate in the scholarship finder",()=>{
 const s=readFileSync("compass.js","utf8");
 assert.doesNotMatch(s,/185\s*\*|Date\.parse\(a\.posted\)|guides\(\)\.filter\(\(x\) => !x.date/);
});
test("Encrypted backups are profile-bound and wrong passphrases cannot modify a file",async()=>{
 globalThis.window={};await import("./vault.js");
 const {create,unpack,seal}=window.ActivityVault;
 const profile="demo";const db={profile,secret:"unpublished"};
 const access=await create("test long passphrase");
 const sealed=await seal(db,access);
 assert.notEqual(sealed,await seal(db,access));assert(!sealed.includes(db.secret));
 assert.deepEqual((await unpack(sealed,profile,null,"test long passphrase")).db,db);
 await assert.rejects(unpack(sealed,"other",access));
 await assert.rejects(unpack(sealed,profile,null,"wrong phrase"));
 const changed=JSON.parse(sealed);
 changed.data=(changed.data.startsWith("A")?"B":"A")+changed.data.slice(1);
 await assert.rejects(unpack(JSON.stringify(changed),profile,access));
 await assert.rejects(unpack(JSON.stringify(db),profile,access));
});