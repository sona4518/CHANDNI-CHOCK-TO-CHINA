// Only the encrypted envelope is persisted. No recovery key or passphrase escrow.
window.ActivityVault=(()=>{
 const utf=new TextEncoder(), decoder=new TextDecoder();
 const encode=b=>{let s="";for(let i=0;i<b.length;i+=16384)s+=String.fromCharCode(...b.subarray(i,i+16384));return btoa(s)};
 const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const iterations=600000;
 async function derive(password,salt){
   const base=await crypto.subtle.importKey("raw",utf.encode(password),"PBKDF2",false,["deriveKey"]);
   return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
 }
 async function create(password){
   if(!password||password.length<12)throw Error("Use a passphrase of 12 or more characters.");
   const salt=crypto.getRandomValues(new Uint8Array(16));
   return {key:await derive(password,salt),salt:encode(salt)};
 }
 async function seal(db,access){
   if(!access)return JSON.stringify(db);
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const result=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:utf.encode(db.profile)},access.key,utf.encode(JSON.stringify(db)));
   return JSON.stringify({vault:1,salt:access.salt,iterations,iv:encode(iv),data:encode(new Uint8Array(result))});
 }
 async function unpack(raw,profile,access,password){
   const v=JSON.parse(raw);
   if(!Object.hasOwn(v,"vault")){
     if(access)throw Error("File protection changed. Reconnect the folder.");
     return {db:v,access:null};
   }
   if(v.vault!==1||v.iterations!==iterations||decode(v.salt).length!==16||decode(v.iv).length!==12)throw Error("Unrecognised file.");
   if(password)access={key:await derive(password,decode(v.salt)),salt:v.salt};
   if(!access||access.salt!==v.salt)throw Error("Locked");
   const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:decode(v.iv),additionalData:utf.encode(profile)},access.key,decode(v.data));
   return {db:JSON.parse(decoder.decode(plain)),access};
 }
 return {create,seal,unpack};
})();