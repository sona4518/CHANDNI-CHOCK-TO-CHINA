// Keep click coordinates in viewport space. Keyboard activation starts at the control centre.
window.CCTCMotion=(()=>{
 const media=matchMedia("(prefers-reduced-motion: reduce)");
 const enabled=()=>!media.matches&&!document.hidden&&!document.body?.matches('[data-motion=false],[data-lite],[data-quiet],[data-deep-reading],[data-theme=Lite],[data-reading=Quiet]')&&!window.StudyHealth?.light();
 let click, home, view, pending;
 const origins=new WeakMap();
 function centre(node){
   const r=node?.getBoundingClientRect?.();
   return r?.width?{x:r.left+r.width/2,y:r.top+r.height/2}:{x:innerWidth/2,y:innerHeight/2};
 }
 function source(){
   return click&&performance.now()-click.time<2500?click:centre(document.activeElement);
 }
 document.addEventListener("click",e=>{
   if(!e.isTrusted&&click&&performance.now()-click.time<100)return;
   const node=e.composedPath().find(n=>n.matches?.('button,a,summary,[role=button],[role=tab],input,select'));
   if(!node)return;
   const point=e.detail?{x:e.clientX,y:e.clientY}:centre(node);
   click={...point,time:performance.now()};
   if(!enabled()||node.disabled||!node.animate||node.matches("input,select"))return;
   // The feedback is local to the control. Never wait for animation to run its action.
   node.animate([{scale:"0.97"},{scale:"1"}],{duration:170,easing:"ease-out"});
 },true);
 function origin(d,p){
   const r=d.getBoundingClientRect();
   d.style.setProperty("--from-x",Math.max(0,Math.min(innerWidth,p.x))-r.left+"px");
   d.style.setProperty("--from-y",Math.max(0,Math.min(innerHeight,p.y))-r.top+"px");
 }
 function connect(root){
   // Observe only changes to 'open'. Data refreshes never replay a transition.
   const observer=new MutationObserver(records=>{
     const targets=new Set(records.map(r=>r.target));
     for(const d of targets){
       if(!d.isConnected||!d.open||!enabled()||!d.animate)continue;
       if(d.tagName==="DETAILS"){
         if(click&&performance.now()-click.time<300)for(const n of d.children){
           if(n.tagName!=="SUMMARY")n.animate([{opacity:.35,translate:"0 -5px"},{opacity:1,translate:"0 0"}],{duration:175,easing:"ease-out"});
         }
         continue;
       }
       if(d.tagName!=="DIALOG"||d.matches(".film,#film,#overture"))continue;
       const point=source();
       origins.set(d,point);origin(d,point);
       d.dataset.bloom="";
       d.animate([{scale:".16 .24",opacity:0},{scale:".84 .88",opacity:.9,offset:.48},{scale:"1",opacity:1}],
         {duration:295,easing:"cubic-bezier(.18,.72,.27,1)"});
     }
   });
   observer.observe(root,{subtree:true,attributes:true,attributeFilter:["open"]});
   root.addEventListener("beforetoggle",e=>{
     const d=e.target;
     if(e.newState!=="closed"||d.tagName!=="DIALOG")return;
     if(!enabled()){delete d.dataset.bloom;return}
     const p=origins.get(d);if(p)origin(d,p);
   },true);
 }
 connect(document);
 function remove(d){
   if(!enabled())return d.remove();
   setTimeout(()=>{if(!d.open)d.remove()},225);
 }
 function page(action,back=false){
    if(view){view.skipTransition?.();pending?.()}
    const dest=back&&home?home:source();
   if(!back)home=dest;
    if(!enabled()||!click||performance.now()-click.time>800)return action();
   const root=document.documentElement;
   if(document.startViewTransition&&!view&&!document.querySelector("dialog[open]")){
     root.style.setProperty("--point",dest.x+"px "+dest.y+"px");
     root.dataset.turn=back?"back":"forward";
     let ran=false;
     const swap=()=>{if(!ran){ran=true;action()}};
     try{
        pending=swap;
        view=document.startViewTransition(swap);
       const current=view;
       // A skipped snapshot must not repeat navigation.
       const done=()=>{if(current===view){view=null;pending=null;delete root.dataset.turn}};
       current.finished.then(done,done);
       return;
     }catch{delete root.dataset.turn;if(ran)return}
   }
   view?.skipTransition?.();
   action();
   const panel=document.querySelector(document.body.hasAttribute("data-browse")||tab!=="Explore"?".layout":"#researchLaunch");
   if(panel?.animate){
     origin(panel,dest);
     panel.animate([{opacity:.25,scale:".94",transformOrigin:"var(--from-x) var(--from-y)"},{opacity:1,scale:"1"}],{duration:210,easing:"ease-out"});
   }
 }
 function section(node){
   if(!node?.animate||!enabled()||!click||performance.now()-click.time>800)return;
   origin(node,click);
   node.animate([{opacity:.4,scale:".93 .95",transformOrigin:"var(--from-x) var(--from-y)"},{opacity:1,scale:"1",transformOrigin:"var(--from-x) var(--from-y)"}],
     {duration:235,easing:"cubic-bezier(.17,.73,.25,1)"});
 }
 return {enabled,connect,page,remove,section};
})();