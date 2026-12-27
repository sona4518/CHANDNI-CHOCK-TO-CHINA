import test from "node:test";
import assert from "node:assert/strict";
import {reconcile} from "../publish-research.mjs";
const row=(url,title=url)=>({url,title,org:"School"});
test("Keep concurrent reviews and withdrawals, accept independent updates and additions",()=>{
 const base=[row("1"),row("2"),row("3"),row("4")];
 const reviewed={...row("1"),links:[{label:"External role evidence",url:"https://example.org"}]};
 const upstream=[reviewed,row("2"),row("4"),row("5","Approved")];
 const scan=[row("1","Different person"),row("2","New details"),row("3"),row("5"),row("6")];
 assert.deepEqual(reconcile(base,upstream,scan),[reviewed,row("2","New details"),row("5","Approved"),row("6")]);
});
test("Reject incomplete or duplicate faculty snapshots",()=>{
 const rows=[row("1")];
 for(const bad of [[],[...rows,...rows],[{}]])assert.throws(()=>reconcile(rows,rows,bad));
});
