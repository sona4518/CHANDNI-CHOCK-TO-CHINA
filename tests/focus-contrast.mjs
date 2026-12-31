// Compare pixels around the same control before and after real keyboard navigation.
// Sampling the perimeter avoids incidental content or clock updates in the page.
export async function checkFocus(p,name,width,theme,folder){
  const zoom=width>=1024?1.5:1.25;
  const control=p.locator('#awardsOpen');
  await p.evaluate(async zoom=>{
    document.documentElement.style.zoom=String(zoom);
    await document.fonts.ready;
    const n=document.querySelector('#awardsOpen');
    n.focus({preventScroll:true});
    n.scrollIntoView({block:"center",behavior:"instant"});
  },zoom);
  try{
    await p.keyboard.press("Tab");
    if(await control.evaluate(n=>n===document.activeElement))throw Error("Tab failed to leave scholarship link");
    await p.keyboard.press("Shift+Tab");
    if(!await control.evaluate(n=>n===document.activeElement&&n.matches(":focus-visible")))throw Error("Keyboard focus was lost "+JSON.stringify(await p.evaluate(()=>({control:document.activeElement?.id,dialog:document.querySelector("dialog[open]")?.id,elapsed:performance.now()}))));
    await p.mouse.move(0,0);
    await control.evaluate(n=>n.scrollIntoView({block:"center",behavior:"instant"}));
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const box=await control.boundingBox();
    if(!box||box.width<100||box.height<44||box.x < -1||box.x+box.width>width+2)throw Error("At "+zoom+"x, clipped card "+JSON.stringify(box));
    const frame={x:Math.max(0,Math.floor(box.x)-8),y:Math.max(0,Math.floor(box.y)-8)};
    frame.width=Math.min(width-frame.x,Math.ceil(box.width)+16);
    frame.height=Math.min(p.viewportSize().height-frame.y,Math.ceil(box.height)+16);
    const base=folder+'/'+name+'-'+width+'-'+theme+'-'+Math.round(zoom*100);
    const capture=async key=>(await p.screenshot({animations:"disabled",clip:frame,path:base+key+'.png',timeout:12000})).toString('base64');
    const focused=await capture('-focus');
    await control.evaluate(n=>n.blur());
    const plain=await capture('-plain');
    const diff=await p.evaluate(async arr=>{
      const images=await Promise.all(arr.map(async src=>{
        const img=new Image();img.src="data:image/png;base64,"+src;await img.decode();
        const c=document.createElement("canvas");c.width=img.width;c.height=img.height;
        const ctx=c.getContext("2d");ctx.drawImage(img,0,0);
        return ctx.getImageData(0,0,c.width,c.height)
      }));
      const [a,b]=images;
      if(a.width!==b.width||a.height!==b.height)return -1;
      let count=0;
      for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){
        if(x>=13&&x<a.width-13&&y>=13&&y<a.height-13)continue;
        const i=(y*a.width+x)*4;
        if(Math.max(...[0,1,2].map(j=>Math.abs(a.data[i+j]-b.data[i+j])))>=42)count++;
      }
      return count
    },[focused,plain]);
    console.log(name,width,theme,'zoom',zoom,'focus contrast pixels',diff);
    if(diff<box.width*.65)throw Error("Missing visible focus ring "+base);
  }finally{
    await p.evaluate(()=>{document.documentElement.style.removeProperty("zoom");window.scrollTo({top:0,behavior:"instant"})});
  }
}