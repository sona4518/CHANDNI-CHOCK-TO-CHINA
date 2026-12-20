// A moving camera above a mountain lake. No external textures or network requests.
window.paintDawn = function (film, epoch) {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: true,
  });
  if (!gl) return;
  const program = gl.createProgram();
  function shader(type, code) {
    const s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
    gl.deleteShader(s);
  }
  shader(
    gl.VERTEX_SHADER,
    `
 attribute vec3 point;
 uniform float time,aspect,layer;
 varying vec3 world;
 void main(){
 world=point;
 if(layer==0.){gl_Position=vec4(point.xy,0.9999,1.);return;}
 float depth=point.z-time*.20;
 vec2 p=vec2(point.x-.32*sin(time*.18),point.y-1.12);
 gl_Position=vec4(p*vec2(1.37/aspect,1.37)-vec2(0.,.22*depth),depth-.16,depth);
 }`,
  );
  shader(
    gl.FRAGMENT_SHADER,
    `
 precision highp float;
 uniform float time,aspect,layer;
 uniform vec2 size;
 varying vec3 world;
 float hash(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 p=(gl_FragCoord.xy/size-.5)*vec2(aspect,1.);
 float rise=smoothstep(0.,13.,time);
 vec2 sun=vec2(0.,-.19+.39*rise);
 float d=length(p-sun),radius=min(.215,.35*aspect);
 vec3 gold=vec3(1.,.59,.26), blue=vec3(.034,.12,.17);
 vec3 col;
 if(layer==0.){
 float cloud=n(p*vec2(4.,16.)+time*.018)+.35*n(p*vec2(13.,50.)+time*.01);
 col=mix(vec3(.98,.48,.30),vec3(.08,.19,.31),smoothstep(-.17,.54,p.y));
 col+=.25*gold*cloud+gold*.38*exp(-4.*d);
 col=mix(col,vec3(1.,.85,.56)+.17*p.y,(1.-smoothstep(radius-.002,radius+.002,d))*(1.-.17*cloud));
 }else if(layer==1.){
 float fog=1.-exp(-world.z*.034);
 float mist=exp(-world.y*.95)*n(world.xz*.29+vec2(time*.04,0.));
 col=mix(blue*.45,vec3(.30,.42,.47),fog);
 col+=gold*exp(-4.*d)*fog*.9+mist*vec3(.22,.25,.26);
 col+=.052*n(world.xz*3.+world.y*4.);
 }else{
 vec2 v=world.xz;
 float wave=n(v*vec2(1.8,12.)+vec2(.34,-.9)*time)+.44*n(v*vec2(6.,22.)-time*.41);
 float shimmer=exp(-abs(p.x+.045*(wave-.7))*(13.+wave*22.));
 col=mix(blue*.46,vec3(.27,.4,.44),clamp((p.y+.5)*2.3,0.,1.));
 col+=.048*wave+gold*(.15+rise)*shimmer*(.4+1.9*smoothstep(.65,1.15,wave));
 }
 col*=.72+.28*rise;
 col*=1.-.46*smoothstep(.29,.96,length(p));
 gl_FragColor=vec4(col+(hash(gl_FragCoord.xy)-.5)*.012,1.);
 }`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const points = [-1, -1, 0, 3, -1, 0, -1, 3, 0];
  // Successive banks with a central pass and irregular ridgelines.
  for (let k = 0; k < 7; k++) {
    const z = 8 + k * 6,
      span = z * 3,
      step = span / 480;
    const peak = (x) => [
      x,
      Math.max(
        -0.25,
        z *
          (0.012 +
            k * 0.017 +
            0.21 *
              Math.min(1, Math.abs(x / z + 0.13 * Math.sin(k * 5)) * 2.4)) *
          (1 +
            0.29 * Math.sin(x * 0.58 + k) +
            0.13 * Math.sin(x * 1.36) +
            0.068 * Math.sin(x * 5.3) +
            0.028 * Math.cos(x * 16)) -
          1.14,
      ),
      z + 0.6 * Math.sin(x * 0.36 + k),
    ];
    for (let i = -480; i < 480; i++) {
      const a = peak(i * step),
        b = peak((i + 1) * step),
        c = [a[0], -0.3, a[2]],
        d = [b[0], -0.3, b[2]];
      points.push(...a, ...b, ...c, ...c, ...b, ...d);
    }
  }
  const lake = points.length / 3;
  points.push(
    -200,
    0,
    0,
    200,
    0,
    0,
    -200,
    0,
    64,
    -200,
    0,
    64,
    200,
    0,
    0,
    200,
    0,
    64,
  );
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program, "point");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 0, 0);
  const [time, aspect, layer, size] = ["time", "aspect", "layer", "size"].map(
    (n) => gl.getUniformLocation(program, n),
  );
  canvas.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  const holder = film.querySelector(".dawn");
  holder.append(canvas);
  gl.enable(gl.DEPTH_TEST);
  const start = epoch ?? performance.now();
  let last = -100;
  function frame(now) {
    if (!canvas.isConnected || gl.isContextLost()) {
      canvas.remove();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      return;
    }
    requestAnimationFrame(frame);
    if (now - last < 32 || document.hidden) return;
    last = now;
    const w = film.clientWidth,
      h = film.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(devicePixelRatio, 1600 / Math.max(w, h));
    if (
      canvas.width !== Math.round(w * scale) ||
      canvas.height !== Math.round(h * scale)
    ) {
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(time, (now - start) / 1000);
    gl.uniform1f(aspect, w / h);
    gl.uniform2f(size, canvas.width, canvas.height);
    gl.uniform1f(layer, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.uniform1f(layer, 1);
    gl.drawArrays(gl.TRIANGLES, 3, lake - 3);
    gl.uniform1f(layer, 2);
    gl.drawArrays(gl.TRIANGLES, lake, 6);
  }
  frame(epoch == null ? start : performance.now());
};
