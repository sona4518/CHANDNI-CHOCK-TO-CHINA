// A pinned satin panel in local coordinates (viewBox 300 × 422).
// The texture and the lettering travel with the same surface. The rod stays fixed.
(() => {
  const W=22,H=30,N=(W+1)*(H+1);
  const uv=new Float32Array(N*2), rest=new Float32Array(N*3);
  const triangles=[],ties=[];
  function bind(a,b,stiffness) {
    const i=3*a,j=3*b;
    ties.push(i,j,Math.hypot(rest[i]-rest[j],rest[i+1]-rest[j+1]),stiffness);
  }
  for(let y=0,k=0;y<=H;y++) for(let x=0;x<=W;x++,k++){
    const u=x/W,v=y/H;
    uv.set([u,v],k*2);
    rest.set([18+264*u,9+v*(396-47*(1-Math.abs(2*u-1))),0],k*3);
    if(x) bind(k,k-1,1);
    if(y) bind(k,k-W-1,1);
    if(x>1) bind(k,k-2,.38);
    if(y>1) bind(k,k-2*(W+1),.38);
    if(x&&y){
      bind(k,k-W-2,.65);bind(k-1,k-W-1,.65);
      triangles.push(k-W-2,k-1,k,k-W-2,k,k-W-1);
    }
  }
  const mesh=new Uint16Array(triangles);
  function panel(art,index,button,narrow) {
    const paper=document.createElement('canvas'), g=paper.getContext('2d');
    paper.width=792;paper.height=1188;
    // Paint in hanging coordinates, then map the texture onto the cut hem in the shader.
    g.scale(3,3);g.translate(-18,-9);
    const grad=(x1,y1,x2,y2,colors)=>{
      const c=g.createLinearGradient(x1,y1,x2,y2);
      colors.forEach((color,i)=>c.addColorStop(i/(colors.length-1),color));return c;
    };
    const gold=grad(18,24,276,374,['#a95c32','#ffdcab','#c48650','#ffe2ae','#a45932','#ecc190']);
    g.fillStyle=grad(0,8,0,405,['#0c1c27','#244655','#102c39','#183544','#0b1c26']);
    g.fillRect(0,0,300,430);
    // A single mountain panorama continues across the three silk panels.
    // Its colours and light come from the same local painting as the masthead.
    const mountain=document.getElementById('painting');
    if(mountain?.naturalWidth){
      const w=mountain.naturalWidth/3;
      g.save();
      g.globalAlpha=.94;
      g.drawImage(mountain,w*index,0,w,mountain.naturalHeight,18,205,264,202);
      g.globalAlpha=1;
      const fog=g.createLinearGradient(0,205,0,405);
      for (const [y,c] of [[0,'#122f3d'],[.16,'#132f3dfd'],[.35,'#102b39e8'],[.60,'#142c38a0'],[.84,'#101d2860'],[1,'#081c29ac']])fog.addColorStop(y,c);
      g.fillStyle=fog;g.fillRect(18,205,264,202);
      g.restore();
    }
    const amber=g.createRadialGradient(229,40,1,221,36,163);
    amber.addColorStop(0,'#f2965c80');amber.addColorStop(.56,'#bd704339');amber.addColorStop(1,'#b06e5100');
    g.fillStyle=amber;g.fillRect(18,9,264,205);
    for(let i=18;i<=282;i++){
      g.fillStyle='rgba(0,14,22,'+(.11+.095*Math.sin(i*.135)+.014*Math.sin(i*.59))+')';
      g.fillRect(i,9,1,396);
    }
    g.lineWidth=.36;
    for(let i=-408;i<=410;i+=1.6){
      g.strokeStyle='rgba(250,235,202,.126)';
      g.beginPath();g.moveTo(i,0);g.lineTo(i+410,410);g.stroke();
    }
    function line(x,y,a,b,w=1){
      g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=gold;g.lineWidth=w;g.stroke();
    }
    for(const d of [10,15]){
      g.beginPath();g.moveTo(18+d,23+d);g.lineTo(282-d,23+d);
      g.lineTo(282-d,405-d*1.5);g.lineTo(150,358-d*1.1);
      g.lineTo(18+d,405-d*1.5);g.closePath();
      g.lineWidth=d===10?2.6:.9;g.strokeStyle=gold;g.stroke();
    }
    g.setLineDash([2,1]);line(19,19,281,19,.55);g.setLineDash([]);
    function circle(r,w){g.beginPath();g.arc(150,105,r,0,Math.PI*2);g.strokeStyle=gold;g.lineWidth=w;g.stroke()}
    // Plum blossoms are stitched into the upper corners of the same texture.
    function branch(right, scale){
      g.save();g.translate(right?271:29,36);g.scale(right?-scale:scale,scale);
      g.strokeStyle='#4d2824';g.lineWidth=2.7;g.lineCap='round';
      for(const d of ['M0 40Q4 19 24 16T52 4','M7 27Q19 12 14 3','M25 15Q38 15 50 24','M25 16Q27 9 33 3']){
        g.stroke(new Path2D(d));g.strokeStyle='#b9744f';g.lineWidth=1.3;
      }
      for(const [x,y,size] of [[8,25,5],[22,14,4],[36,15,6],[47,5,4],[15,10,3],[29,7,3],[45,21,3],[57,19,1.75],[46,32,2.5]]){
        g.save();g.translate(x,y);g.rotate(x/7);
        for(let k=0;k<5;k++){
          g.rotate(Math.PI*.4);
          g.fillStyle=['#ffd0a8','#e57758','#d74d3e','#fa9973','#eb8266'][k];
          g.beginPath();g.ellipse(0,size*.58,size*.51,size*.72,0,0,Math.PI*2);g.fill();
        }
        g.fillStyle='#ffde8a';g.beginPath();g.arc(0,0,size*.34,0,Math.PI*2);g.fill();g.restore();
      }
      g.restore();
    }
    branch(true,1.1);branch(false,.76);
    g.save();circle(57,2);g.clip();
    g.fillStyle=grad(110,54,180,160,['#80472d','#60372c','#411f20']);
    g.fillRect(92,47,116,116);
    g.fillStyle=grad(146,54,144,158,['#0d263144','#18334199','#0b2130d9']);
    g.fillRect(92,47,116,116);
    const tile=art.naturalWidth/3;
    g.drawImage(art,index*tile,0,tile,art.naturalHeight,93,48,114,114);
    g.restore();circle(57,2.5);g.setLineDash([.95,2.24]);circle(61,2.4);g.setLineDash([]);circle(64,1);
    for(const s of [-1,1]){
      line(150+s*73,105,150+s*99,105);
      for(const v of [-1,1])line(150+s*89,105+v*4,150+s*99,105);
    }
    g.textAlign='center';g.shadowColor='#001633';g.shadowBlur=6;g.shadowOffsetY=3;
    const size=index===0?(narrow?34:31):(narrow?40:36);
    g.fillStyle='#fff0dc';g.font=size+'px Georgia, "Times New Roman", serif';
    button.querySelector('strong').textContent.trim().split(/\s+/).forEach((word,i)=>g.fillText(word,150,210+i*(size+3),219));
    g.shadowBlur=g.shadowOffsetY=0;
    if(!narrow){
      g.font='600 12.6px system-ui,sans-serif';
      g.fillText(button.querySelector('span').textContent.trim().replace(/\s*↗/,'  ↗'),150,276,214);
    }
    const y=narrow?278:296;
    line(85,y,136,y);line(164,y,215,y);
    g.save();g.translate(150,y);g.rotate(Math.PI/4);g.fillStyle=gold;g.fillRect(-4,-4,8,8);g.restore();
    g.shadowColor='#071c28';g.shadowBlur=8;g.fillStyle='#ffd39e';g.font='bold '+(narrow?22:17)+'px Georgia,serif';
    g.fillText(button.querySelector('small').textContent,150,y+(narrow?37:30),200);
    return paper;
  }

  function simulate(index){
    const p=rest.slice(),previous=p.slice(),pinned=(W+1)*3;
    let gust=0, time=index*1.7;
    function advance(){
      time+=1/60;gust*=.958;
      const air=Math.sin(1.74*time)+.46*Math.sin(3.53*time+.7)+gust;
      for(let k=W+1;k<N;k++){
        const i=k*3, u=uv[k*2],v=uv[k*2+1];
        const wave=2.7*time-7.3*v+u*5.5;
        const ripple=Math.sin(wave)+.47*Math.sin(4.1*time-6*v-10*u);
        const fold= Math.sin(19*u+.76*Math.sin(wave)+v*1.6);
        const x=p[i],y=p[i+1],z=p[i+2];
        p[i]+=(x-previous[i])*.96+.24*v*air-.013*(x-rest[i]);
        p[i+1]+=(y-previous[i+1])*.955+.115;
        p[i+2]+=(z-previous[i+2])*.94+.052*((14*ripple+air*7)*v+fold*(4+7*v)-z);
        previous[i]=x;previous[i+1]=y;previous[i+2]=z;
      }
      // Structural, bias and bending constraints. The first row has zero inverse mass.
      for(let pass=0;pass<3;pass++) for(let n=0;n<ties.length;n+=4){
        const i=ties[n],j=ties[n+1];
        if(i<pinned)continue;
        const dx=p[i]-p[j],dy=p[i+1]-p[j+1],dz=p[i+2]-p[j+2];
        const f=(1-ties[n+2]/Math.sqrt(dx*dx+dy*dy+dz*dz))*ties[n+3]*(j<pinned?1:.5);
        p[i]-=dx*f;p[i+1]-=dy*f;p[i+2]-=dz*f;
        if(j>=pinned){p[j]+=dx*f;p[j+1]+=dy*f;p[j+2]+=dz*f;}
      }
    }
    const normals=new Float32Array(p.length);
    function smooth(){
      // Tangents across adjoining seams avoid a separate specular edge per triangle.
      for(let i=0;i<N;i++){
        const x=i%(W+1),a=(i-(x?1:0))*3,b=(i+(x<W?1:0))*3;
        const c=(i-(i>W?W+1:0))*3,d=(i+(i<N-W-1?W+1:0))*3;
        const ax=p[b]-p[a],ay=p[b+1]-p[a+1],az=p[b+2]-p[a+2];
        const bx=p[d]-p[c],by=p[d+1]-p[c+1],bz=p[d+2]-p[c+2];
        normals[3*i]=ay*bz-az*by;normals[3*i+1]=az*bx-ax*bz;normals[3*i+2]=ax*by-ay*bx;
      }
      return normals;
    }
    return {p,advance,smooth,flutter:()=>gust=1.45};
  }

  window.cctcPennant=(button,i,image)=>{
    const canvas=document.createElement('canvas'), surface=document.createElement('canvas');
    // A separate presentation surface per button prevents shared compositor
    // snapshots from replacing neighbouring labels in embedded WebKit.
    const view=canvas.getContext('2d'),gl=surface.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'});
    if(!gl)return null;
    canvas.className='satin';canvas.setAttribute('aria-hidden','true');
    const program=gl.createProgram();
    function shader(kind,code){
      const sh=gl.createShader(kind);gl.shaderSource(sh,'#version 300 es\n'+code);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);gl.deleteShader(sh);
    }
    shader(gl.VERTEX_SHADER,`
      in vec3 pos; in vec2 uv; in vec3 direction;
      out vec2 coord; out vec3 world;
      void main(){
        world=normalize(direction);
        coord=vec2(uv.x,uv.y*(1.-47./396.*(1.-abs(uv.x*2.-1.))));
        gl_Position=vec4((pos.x-150.)/171.,(211.-pos.y)/223.,-pos.z/400.,1.-pos.z/800.);
      }`);
    shader(gl.FRAGMENT_SHADER,`
      precision highp float;
      in vec2 coord; in vec3 world;
      uniform sampler2D silk;
      out vec4 color;
      void main(){
        vec3 normal=normalize(world);
        vec3 light=normalize(vec3(-.62,-.33,1.));
        float diffuse=max(dot(normal,light),0.);
        float sheen=pow(max(dot(normal,normalize(light+vec3(0.,0.,1.))),0.),22.);
        vec3 ink=texture(silk,coord).rgb;
        color=vec4(ink*(.68+.43*diffuse)+vec3(.104,.088,.068)*sheen,1.);
      }`);
    gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Cloth shader unavailable');
    gl.useProgram(program);
    function bind(name,size,values,usage){
      const a=gl.getAttribLocation(program,name);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,values,usage);
      gl.vertexAttribPointer(a,size,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(a);
    }
    bind('uv',2,uv,gl.STATIC_DRAW);
    bind('direction',3,rest,gl.DYNAMIC_DRAW);
    const normalBuffer=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
    bind('pos',3,rest,gl.DYNAMIC_DRAW);
    const positions=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    for(const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,edge,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    const cloth=simulate(i);
    let size=0,compact,dirty=true;
    document.getElementById('painting')?.addEventListener('load',()=>{compact=undefined;dirty=true});
    const observer=new ResizeObserver(()=>{dirty=true});observer.observe(button);
    button.querySelector('small').before(canvas);
    for(const event of ['pointerenter','pointerdown','focus'])button.addEventListener(event,cloth.flutter);
    surface.addEventListener('webglcontextlost',()=>button.removeAttribute('data-satin'));
    let prev=0,lag=0;
    return now=>{
      if(gl.isContextLost())return;
      if(dirty){
        dirty=false;
        const w=button.clientWidth;
        if(!w){dirty=true;return}
        const small=w<160;
        if(compact!==small){
          compact=small;
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,panel(image,i,button,compact));gl.generateMipmap(gl.TEXTURE_2D);
        }
        const width=Math.ceil(w*1.14*Math.min(3,Math.max(1.6,devicePixelRatio)));
        if(width!==size){
          size=width;surface.width=canvas.width=width;surface.height=canvas.height=Math.round(width*446/342);
          gl.viewport(0,0,canvas.width,canvas.height);
        }
      }
      lag+=Math.min(66,now-prev);prev=now;
      while(lag>=1000/60){cloth.advance();lag-=1000/60}
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER,normalBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,cloth.smooth());
      gl.bindBuffer(gl.ARRAY_BUFFER,positions);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,cloth.p);
      gl.drawElements(gl.TRIANGLES,mesh.length,gl.UNSIGNED_SHORT,0);
      view.globalCompositeOperation='copy';
      view.drawImage(surface,0,0);
      if(!button.hasAttribute('data-satin'))button.setAttribute('data-satin','3d');
    };
  };
})();
