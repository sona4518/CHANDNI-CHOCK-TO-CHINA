// Run on a review copy. Results are bibliographic evidence, never automatic admission or rejection.
import fs from "node:fs";
import {pathToFileURL} from "node:url";
import Papa from "papaparse";
import {createJournalClient} from "./journal-http.mjs";
const clean=s=>String(s||"").normalize("NFKC").toLowerCase().replace(/&amp;/g,"and").replace(/&/g,"and").replace(/[^\p{L}\p{N}]/gu,"");
export function isbn13(s){
  const n=String(s).replace(/[- ]/g,"");
  return /^(978|979)\d{10}$/.test(n)&&[...n].reduce((sum,c,i)=>sum+Number(c)*(i%2?3:1),0)%10===0?n:"";
}
export function reviewBook(row,item){
  const isbn=isbn13(row.PossibleISBN13);
  const doi=row.Source.replace(/^https:\/\/doi.org\//i,"").toLowerCase();
  const ids=(item?.ISBN||[]).map(isbn13).filter(Boolean);
  const title=item?.title?.[0]||"",publisher=item?.publisher||"";
  const ref={...row,RegistryTitle:title,RegistryPublisher:publisher,RegistryType:item?.type||"",RegistryISBN:ids.join(" | "),Record:"https://api.crossref.org/works/"+doi};
  let decision="No usable registry record";
  if(!isbn)decision="Invalid ISBN";
  else if(item?.DOI?.toLowerCase()!==doi)decision="Check DOI";
  else if(!["book","monograph","edited-book","reference-book"].includes(item.type))decision="Check publication type";
  else if(!ids.includes(isbn))decision="ISBN not listed on this DOI";
  else if(!title||clean(title)!==clean(row.Title))decision="Compare edition and title";
  else if(!publisher)decision="Check publisher";
  else decision="DOI, title and ISBN agree";
  return {...ref,Decision:decision};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const rows=Papa.parse(fs.readFileSync(process.argv[2],"utf8"),{header:true,skipEmptyLines:true}).data;
 const file=process.argv[3];
 const results=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,"utf8")):[];
 const previous=new Set(results.map(x=>x.Source+"|"+x.PossibleISBN13));
 const fetchArticle=createJournalClient();
 for(const row of rows){
  const id=row.Source+"|"+row.PossibleISBN13;
  if(previous.has(id))continue;
  let item,error;
  if(/^https:\/\/doi.org\/10\.\d{4,9}\/[^?#\s]+$/i.test(row.Source)){
    try{const info=await fetchArticle("https://api.crossref.org/works/"+encodeURIComponent(row.Source.slice(16)));item=info?.message;}
    catch(e){error=e.message}
  }
  const record=reviewBook(row,item);
  record.checked=new Date().toISOString().slice(0,10);
  if(error)record.Decision="Retry registry · "+error;
  results.push(record);
  if(results.length%20===0)console.log("Checked",results.length);
  fs.writeFileSync(file,JSON.stringify(results,null,2));
 }
 console.log("Reviewed",results.length,"Exact metadata",results.filter(x=>x.Decision==="DOI, title and ISBN agree").length);
}
