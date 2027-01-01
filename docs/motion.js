// Keep click coordinates in viewport space. Keyboard activation starts at the control centre.
window.CCTCMotion=(()=>{
 const media=matchMedia("(prefers-reduced-motion: reduce)");
 const enabled=()=>!media.matches&&!document.hidden&&!document.body?.matches('[data-motion=false],[data-lite],[data-quiet],[data-deep-reading],[data-theme=Lite],[data-reading=Quiet]')&&!window.StudyHealth?.light();
 let click, home, view, pending, changing=false;
 const openTime=420,closeTime=310;
 const breathe="cubic-bezier(.19,.76,.24,1)";
 const running=new WeakMap();
 function play(el,frames,opts){
   running.get(el)?.cancel();
   const a=el.animate(frames,opts);running.set(el,a);
   const forget=()=>{if(running.get(el)===a)running.delete(el)};
   a.oncancel=a.onfinish=forget;
 }
 // The opening origin remains on the dialog for the reverse animation.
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
   click={...point,target:node.id,time:performance.now()};
   if(!enabled()||node.disabled||!node.animate||node.matches("input,select,summary"))return;
   watchSwap(node,click);
   // The feedback is local to the control. Never wait for animation to run its action.
   play(node,[{scale:".974"},{scale:"1"}],{duration:260,easing:breathe});
 },true);
 // Observe a single interaction for one frame only. A background sync or
 // an autosave must never make the whole page jump. Animate at most one
 // bounded region, even when a filter repaints hundreds of rows.
 function watchSwap(node,point){
   if(node.matches("a[href],[data-tab],#awardsOpen,#backHome,.brand,#thumb button"))return;
   const area=node.closest("dialog,main[data-section],#rail,.layout,#researchLaunch,#studyBar,#news");
   if(!area||area.matches(".film,#film,#overture"))return;
   let changed;
   const observer=new MutationObserver(records=>{
     if(click!==point||view||changed)return;
     for(const rec of records){
       const part=rec.target;
       if(rec.type==="attributes"){
         if(!part.hidden&&part.matches("section,nav,aside,[role=tabpanel],.panel,fieldset,.row,#minimalDouble,#minimalSwitch"))changed=part;
       } else if(part.nodeType===1&&rec.addedNodes.length&&[...rec.addedNodes].some(c=>c.nodeType===1)){
         if(part.matches("ul,ol,section,nav,main,article,div,dialog")&&!part.closest("button,a,summary"))changed??=part;
       }
       if(changed)break;
     }
   });
   observer.observe(area,{subtree:true,childList:true,attributes:true,attributeFilter:["hidden"]});
   const stop=()=>observer.disconnect();
   requestAnimationFrame(()=>{
     stop();
     if(!changed?.isConnected||click!==point||performance.now()-point.time>400||view||point.handled||!enabled()||area.closest("dialog:not([open])"))return;
     if(changed.tagName==="DIALOG")changed=changed.querySelector(".panel,section,.stage,main")||changed;
     if(changed.tagName==="DIALOG"||changed.querySelector("dialog[open]")||!changed.getClientRects().length)return;
     section(changed,true);
   });
   setTimeout(stop,150);
 }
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
         if(CSS.supports("selector(details::details-content)")&&root===document)continue;
         if(click&&performance.now()-click.time<300)for(const n of d.children){
           if(n.tagName!=="SUMMARY")n.animate([{opacity:.35,translate:"0 -5px"},{opacity:1,translate:"0 0"}],{duration:295,easing:breathe});
         }
         continue;
       }
       if(d.tagName!=="DIALOG"||d.matches(".film,#film,#overture"))continue;
       const point=source();
       if(point===click)click.handled=true;
       running.get(d)?.cancel();origin(d,point);
       d.dataset.bloom="";
       // The report grows asynchronously. Keep its header and input targets
       // stationary even when the compositor starts late or a tab changes.
       if(d.id==="trustCentre"){
         play(d,[{opacity:.35},{opacity:1}],{duration:235,easing:breathe});
         continue;
       }
       play(d,[{scale:".10 .16",opacity:.04},{scale:".82 .86",opacity:.91,offset:.46},{scale:"1",opacity:1}],
         {duration:openTime,easing:breathe});
     }
   });
   observer.observe(root,{subtree:true,attributes:true,attributeFilter:["open"]});
   root.addEventListener("beforetoggle",e=>{
     const d=e.target;
     if(e.newState!=="closed"||d.tagName!=="DIALOG")return;
     if(!enabled()){delete d.dataset.bloom;return}
     running.get(d)?.cancel();
     // Reuse the opening CSS origin. Measuring after cancelling a transform
     // forces the entire reader and the page beneath it to lay out during Close.
   },true);
 }
 connect(document);
 function afterClose(d,action){
   if(!enabled()||!d.hasAttribute("data-bloom"))return action();
   setTimeout(()=>{if(!d.open)action()},closeTime+28);
 }
 function remove(d){afterClose(d,()=>d.remove())}
 function page(next,back=false){
    const action=()=>{changing=true;try{return next()}finally{changing=false}};
    if(click)click.handled=true;
    if(view){view.skipTransition?.();pending?.()}
    const dest=back&&home?home:source();
   if(!back)home=dest;
    if(!enabled()||!click||performance.now()-click.time>800)return action();
   const root=document.documentElement;
   // Capturing the whole page on a busy device can hold navigation behind
   // two oversized compositor surfaces. Use a bounded local transition instead.
   const pixels=innerHeight*innerWidth*(devicePixelRatio||1)**2;
   if(!["backHome","awardsOpen"].includes(click.target)&&document.startViewTransition&&!view&&!root.hasAttribute("data-economy")&&pixels<=4500000&&!document.querySelector("dialog[open]")){
     root.style.setProperty("--point",dest.x+"px "+dest.y+"px");
     root.dataset.turn=back?"back":"forward";
     let ran=false;
     const swap=()=>{if(!ran){ran=true;action()}};
     try{
        pending=swap;
        view=document.startViewTransition(swap);
       const current=view;
       // A skipped snapshot must not repeat navigation.
       const deadline=setTimeout(()=>{
          if(current!==view)return;
          current.skipTransition?.();
          try{swap()}finally{done()}
        },700);
        // The callback can be skipped on a visibility or GPU change. Navigation
        // must commit exactly once, even if the transition never becomes ready.
        const done=()=>{clearTimeout(deadline);if(current===view){view=null;pending=null;delete root.dataset.turn}};
       const finish=()=>{try{swap()}finally{done()}};
        current.finished.then(finish,finish);
       return;
     }catch{delete root.dataset.turn;if(ran)return}
   }
   view?.skipTransition?.();
   action();
   if(click.target==="awardsOpen"||click.target==="backHome"){
     const stage=document.querySelector(document.body.hasAttribute("data-browse")?"#cards":"#researchLaunch");
     // Avoid promoting an entire long feed into one GPU layer.
     const visible=stage?.id==="cards"?[...stage.children].slice(0,3):[stage];
     for(const part of visible)if(part?.animate)play(part,[{opacity:.72,translate:"0 5px"},{opacity:1,translate:"0 0"}],{duration:290,easing:breathe});
     return;
   }
   const panel=document.querySelector(document.body.hasAttribute("data-browse")||tab!=="Explore"?".layout":"#researchLaunch");
   if(panel?.animate){
     if(root.hasAttribute("data-economy")||pixels>4500000||panel.offsetHeight>innerHeight*1.7){
       const part=document.body.hasAttribute("data-browse")?document.querySelector("#cards"):panel;
       if(part)section(part,true);
       return;
     }
     origin(panel,dest);
     panel.animate([{opacity:.25,scale:".94",transformOrigin:"var(--from-x) var(--from-y)"},{opacity:1,scale:"1"}],{duration:325,easing:breathe});
   }
 }
 function section(node,small=false){
   if(!node?.animate||!enabled()||!click||performance.now()-click.time>800)return;
   if(changing||view||!node.isConnected)return;
   click.handled=true;
   const rect=node.getBoundingClientRect();
   if(!rect.width||!rect.height)return;
   if(rect.height>innerHeight*1.7){
     const items=node.querySelectorAll(":scope > :is(section,article,header,nav,.panel,.row,.grid)");
     let n=0;
     // Bound GPU memory on long research and scholarship lists.
     for(const item of items){
       const r=item.getBoundingClientRect();
       if(r.top>innerHeight)break;
       if(r.bottom<=0||r.height>innerHeight*1.7)continue;
       reveal(item,small);
       if(++n===4)break;
     }
   }else reveal(node,small);
 }
 function reveal(node,small){
   origin(node,click);
   const transformOrigin="var(--from-x) var(--from-y)";
   play(node,[{opacity:small ? .72:.44,scale:small?".988 .975":".91 .93",transformOrigin},{opacity:1,scale:"1",transformOrigin}],{duration:small?305:365,easing:breathe});
 }
 return {enabled,connect,page,remove,afterClose,section};
})();