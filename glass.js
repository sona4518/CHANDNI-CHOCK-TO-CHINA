// Sculpt the caustic in vector space once. The control lens below uses a
// separate displacement map so neither letters nor touch targets are warped.
(()=>{
 const root=document.documentElement,scene=document.createElement("div");
 scene.id="waterScene";scene.ariaHidden="true";scene.inert=true;
 scene.innerHTML=`<svg preserveAspectRatio="none" viewBox="0 0 1440 1030" xmlns="http://www.w3.org/2000/svg">
 <defs>
  <linearGradient id="lakeSatin" x1="0" y1="0" x2=".49" y2="1">
    <stop stop-color="var(--primary)" stop-opacity=".42"/>
    <stop offset=".37" stop-color="#a7f4ed" stop-opacity=".18"/>
    <stop offset=".64" stop-color="var(--surface)" stop-opacity=".54"/>
    <stop offset=".86" stop-color="var(--primary)" stop-opacity=".2"/>
    <stop offset="1" stop-color="#8bc8c6" stop-opacity=".04"/>
  </linearGradient>
  <linearGradient id="waterVeil" x1="0" y1="0" x2=".22" y2="1">
    <stop stop-color="white" stop-opacity=".9"/><stop offset=".05" stop-color="white" stop-opacity=".09"/>
    <stop offset=".6" stop-color="var(--tint)" stop-opacity=".22"/><stop offset=".94" stop-color="var(--primary)" stop-opacity=".13"/>
    <stop offset="1" stop-color="var(--primary)" stop-opacity=".29"/>
  </linearGradient>
  <linearGradient id="lakeRim"><stop stop-color="#fff" stop-opacity=".08"/><stop offset=".15" stop-color="#fff"/><stop offset=".47" stop-color="#fff" stop-opacity=".04"/><stop offset=".81" stop-color="#ffd39e" stop-opacity=".55"/><stop offset="1" stop-color="white" stop-opacity=".92"/></linearGradient>
 </defs>
 <path fill="url(#lakeSatin)" d="M-3 0H1444V515C1281 488 1218 125 880 243S235 569-3 291Z"/>
 <path fill="url(#waterVeil)" stroke="url(#lakeRim)" stroke-width="1.8" d="M-20 12C194 324 496 124 827 66S1339 43 1480 267 L1480 -20H-20Z"/>
 <path fill="url(#lakeSatin)" d="M-2 445C203 584 214 143 646 197S1045 722 1444 562V708C1018 878 904 98 521 229S270 640 -2 603Z"/>
 <path fill="url(#waterVeil)" stroke="url(#lakeRim)" stroke-width="2" d="M-10 625C242 776 282 52 713 287S977 732 1466 504V755C1300 979 930 712 733 436S243 924-10 782Z"/>
 <path stroke="url(#lakeRim)" stroke-width="5" fill="none" d="M-2 636C264 789 299 61 713 291S1115 742 1445 528"/>
 <path stroke="url(#lakeRim)" stroke-width="1" fill="none" d="M-3 637C245 809 285 88 713 306S1115 744 1445 537"/>
 </svg>`;
 document.body.prepend(scene);
 const clock=document.getElementById("times");
 const off=matchMedia("(prefers-reduced-motion:reduce),(forced-colors:active),(prefers-reduced-transparency:reduce)");
 const quiet=()=>off.matches||document.hidden||root.matches("[data-light],[data-economy]")||document.body.matches("[data-motion=false],[data-lite],[data-quiet],[data-theme=Lite],[data-reading=Quiet],[data-theme=Contrast]");
 // Sample the normal of a rounded glass edge. Snell's law maps rays in air to
 // glass (index 1.50). A neutral centre keeps the underlying art undistorted.
 const layers=new WeakMap();
 const search=document.getElementById("finder");
 const controls=[[clock,"waterRim"],[search,"searchRim"]];
 let wait,revision=0;
 // The displacement field is symmetric. Compute the curved part once per
 // quadrant and fill the straight runs, including the flat centre, by row.
 function rimPixels(pixels,w,h,r){
   const d=pixels.data,edge=Math.min(12,r);
   const mirrored=new Uint32Array(d.buffer,d.byteOffset,w*h);
   const half=Math.ceil(w/2),corner=Math.min(half,Math.ceil(r));
   for(let y=0;y<Math.ceil(h/2);y++){
     const dy=Math.max(0,r-y-.5),left=y*w,right=(h-1-y)*w;
     function paint(x){
       const dx=Math.max(0,r-x-.5),len=Math.sqrt(dx*dx+dy*dy);
       const t=Math.min(1,Math.max(0,(r-len)/edge));
       let bend=0;
       if(t>0&&t<1){
         const slope=Math.acos(t),ray=slope-Math.asin(Math.sin(slope)/1.5);
         bend=Math.min(1,(.5+Math.sqrt(2*t-t*t))*Math.tan(ray))*123/len;
       }
       const row=(start,green)=>{
         const a=4*(start+x),b=4*(start+w-1-x);
         d[a]=128+bend*dx;d[b]=128-bend*dx;
         d[a+1]=d[b+1]=green;d[a+2]=d[b+2]=128;d[a+3]=d[b+3]=255;
       };
       row(left,128+bend*dy);row(right,128-bend*dy);
     }
     for(let x=0;x<corner;x++)paint(x);
     if(corner<half){
       paint(corner);
       mirrored.fill(mirrored[left+corner],left+corner,left+w-corner);
       mirrored.fill(mirrored[right+corner],right+corner,right+w-corner);
     }
     if(!dy){
       for(let i=left+w;i<right;i+=w)mirrored.copyWithin(i,left,left+w);
       break;
     }
   }
 }
 function install(task,src,token){
   const {node,id,size}=task;
   if(revision!==token||quiet()||!node.isConnected)return;
   let filter=layers.get(node)?.filter;
   if(!filter){
     filter=document.createElementNS("http://www.w3.org/2000/svg","svg");
     filter.setAttribute("width","0");filter.setAttribute("height","0");
     filter.style.position="absolute";filter.ariaHidden="true";document.body.append(filter);
   }
   filter.innerHTML=`<defs><filter id="${id}" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feImage href="${src}" result="surface" width="100%" height="100%" preserveAspectRatio="none"/><feDisplacementMap in="SourceGraphic" in2="surface" xChannelSelector="R" yChannelSelector="G" scale="14"/></filter></defs>`;
   layers.set(node,{size,filter});node.dataset.lens="";
 }
 function renderEdges(token){
   if(token!==revision||quiet())return;
   // Read geometry together. Encoding a canvas synchronously used to wait
   // for the GPU on the same frame as the first scholarship list.
   const jobs=[];
   for(const [node,id] of controls){
     if(!node?.isConnected)continue;
     const w=node.offsetWidth,h=node.offsetHeight;
     const r=Math.min(parseFloat(getComputedStyle(node).borderRadius)||18,w/2,h/2);
     const size=[w,h,r].join("/");
     jobs.push({node,id,size,w,h,r});
   }
   for(const job of jobs){
     const {node,w,h,size,r}=job;
     if(!w||!h||w*h>56000){delete node.dataset.lens;continue}
     if(layers.get(node)?.size===size){if(!node.hasAttribute("data-lens"))node.dataset.lens="";continue}
     const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
     const ctx=canvas.getContext("2d",{willReadFrequently:true});
     if(!ctx)continue;
     const pixels=ctx.createImageData(w,h);
     rimPixels(pixels,w,h,r);
     ctx.putImageData(pixels,0,0);
     canvas.toBlob(blob=>{
       if(!blob||token!==revision||quiet())return;
       const reader=new FileReader();
       reader.onload=()=>install(job,reader.result,token);
       reader.readAsDataURL(blob);
     });
   }
 }
 function schedule(){
   const token=++revision;
   clearTimeout(wait);
   if(quiet()){clean();return}
   if(!window.chrome||!CSS.supports("backdrop-filter","url(#waterRim)"))return;
   wait=setTimeout(()=>{
     if("requestIdleCallback" in window)requestIdleCallback(()=>renderEdges(token),{timeout:900});
     else renderEdges(token);
   },310);
 }
 if(clock&&typeof ResizeObserver==="function"){
   const observer=new ResizeObserver(schedule);observer.observe(clock);if(search)observer.observe(search);
   const watch=new MutationObserver(schedule);
   watch.observe(root,{attributes:true,attributeFilter:["data-light","data-economy"]});
   watch.observe(document.body,{attributes:true,attributeFilter:["data-lite","data-quiet","data-theme","data-reading","data-motion"]});
   addEventListener("graphics-changed",schedule);off.addEventListener?.("change",schedule);
   document.addEventListener("visibilitychange",schedule);
 }
 // Update only while the pointer is moving over a glass edge. No render loop.
 let pending=0,target,x=0,y=0,lit;
 function clean(){if(lit){lit.style.removeProperty("--shine-x");lit.style.removeProperty("--shine-y");lit=null}}
 function draw(){
   pending=0;
   if(!target||quiet()||!target.isConnected||!target.getClientRects().length){clean();return}
   if(lit!==target){clean();lit=target}
   const box=lit.getBoundingClientRect();
   lit.style.setProperty("--shine-x",Math.round(x-box.left)+"px");
   lit.style.setProperty("--shine-y",Math.round(y-box.top)+"px");
 }
 document.addEventListener("pointermove",e=>{
   if(e.pointerType!=="mouse"||!e.target.closest)return;
   const next=e.target.closest("#times,#finder,#minimalDouble,.bar nav button,#rail #routes button:not(.unheard),#rail #dock button,#researchLaunch button span:last-child");
   if(!next&&!target)return;
   x=e.clientX;y=e.clientY;target=next;
   if(!pending)pending=requestAnimationFrame(draw);
 },{passive:true});
 const reset=()=>{target=null;clean()};
 document.addEventListener("pointerleave",reset);
 addEventListener("blur",reset);addEventListener("scroll",reset,{passive:true});
})();
