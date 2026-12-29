/* Stormdrop - Island renderer */
'use strict';
const $=id=>document.getElementById(id),TAU=Math.PI*2,{sin,cos,atan2,hypot,min,max,abs,floor,sqrt}=Math,PI=Math.PI;
const clamp=(n,a,b)=>max(a,min(b,n)), lerp=(a,b,t)=>a+(b-a)*t,angle=a=>atan2(sin(a),cos(a));
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z),rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[floor(rand(0,a.length))];
let world=$('world'),hud=$('hud'),ui=hud.getContext('2d'),W=0,H=0,dp=1,F,C={x:0,y:3,z:0,yaw:0,pitch:0},right,up,forward;
let gl,program,buffer,fallback,staticGeo,dynamicGeo,vertices=new Float32Array(3600000),offset=0,shadowEnd=0,sceneBuffer;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,n)=>[a[0]*n,a[1]*n,a[2]*n],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(hypot(...a)||1));
function view(){
 let s=sin(C.yaw),c=cos(C.yaw),v=sin(C.pitch),w=cos(C.pitch);
 right=[c,0,-s];up=[-s*v,w,-c*v];forward=[s*w,v,c*w];F=H*(W/H<1?clamp(.95*W/H,.505,.79):.88)*(C.zoom||1);
}
function project(x,y,z){
 const v=[x-C.x,y-C.y,z-C.z],d=dot(v,forward);
 if(d<.17)return null;
 return {x:W/2+F*dot(v,right)/d,y:H/2-F*dot(v,up)/d,d,k:F/d}
}
// Two photo material atlases and one baked sunlight map. Each vertex is xyz, rgb, uv and material.
let mat=0,unitSize=1,projectUV=null;
function surface(id=0,size=1,uv=null){mat=id;unitSize=size;projectUV=uv}
function pushPoint(p,col,light,uv,id){
 if(offset+9>vertices.length){let next=new Float32Array(vertices.length*2);next.set(vertices);vertices=next}
 let i=offset;offset+=9;vertices[i]=p[0];vertices[i+1]=p[1];vertices[i+2]=p[2];
 vertices[i+3]=(col>>16)*light/255;vertices[i+4]=((col>>8)&255)*light/255;vertices[i+5]=(col&255)*light/255;
 vertices[i+6]=uv[0];vertices[i+7]=uv[1];vertices[i+8]=id
}
const nilUV=[0,0];
function trig(a,b,c,color,shade=1){
 let uv=projectUV;
 if(mat&&!uv){
  let [x,y,z]=cross(sub(b,a),sub(c,a));x=abs(x);y=abs(y);z=abs(z);
  uv=y>=max(x,z)?p=>[p[0]/unitSize,p[2]/unitSize]:x>z?p=>[p[2]/unitSize,-p[1]/unitSize]:p=>[p[0]/unitSize,-p[1]/unitSize]
 }
 for(let pt of [a,b,c])pushPoint(pt,color,shade,uv?uv(pt):nilUV,mat)
}
function quad(a,b,c,d,color,v=1){trig(a,b,c,color,v);trig(a,c,d,color,v)}
function prism(p,q,w,h,color,axis){
 let d=unit(sub(q,p)),i=mul(unit(cross(d,axis||(abs(d[1])>.91?[0,0,1]:[0,1,0]))),w/2),j=mul(unit(cross(i,d)),h/2);
 let a=add(i,j),b=sub(i,j),ps=[add(p,a),add(p,b),sub(p,a),sub(p,b)],qs=[add(q,a),add(q,b),sub(q,a),sub(q,b)];
 quad(...ps,color,.81);quad(...qs,color,1.05);
 for(let k=0;k<4;k++){let l=(k+1)%4;quad(ps[k],ps[l],qs[l],qs[k],color,[.86,.68,1,1.15][k])}
}
function box(x,y,z,w,h,d,c,a=0){
 let v=[sin(a)*d/2,0,cos(a)*d/2];prism(sub([x,y,z],v),add([x,y,z],v),w,h,c)
}
function cone(x,y,z,r,h,c,n=8,top=0,aspect=1,tilt=0){
 const pt=(i,s,v)=>[x+cos(i*TAU/n)*s+(v?tilt:0),y+v,z+sin(i*TAU/n)*s*aspect];
 for(let i=0;i<n;i++){
  let a=pt(i,r,0),b=pt(i+1,r,0),d=pt(i,top,h),v=.88+.19*cos((i+.4)*TAU/n);
  trig(a,b,d,c,v);if(top){let e=pt(i+1,top,h);trig(b,e,d,c,v);trig(d,e,[x+tilt,y+h,z],c,1.12)}
 }
}
function disk(x,y,z,rx,rz,col,n=10){
 for(let i=0;i<n;i++)trig([x,y,z],[x+cos(TAU*i/n)*rx,y,z+sin(TAU*i/n)*rz],[x+cos(TAU*(i+1)/n)*rx,y,z+sin(TAU*(i+1)/n)*rz],col)
}
let shadowTex,skyBuffer,skyProgram,atlasImages=[],atlasReady=[false,false];
function gpuProgram(vert,frag){
 let p=gl.createProgram();
 for(let [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
  let shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));gl.attachShader(p,shader)
 }
 gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 return p
}
const uniform=(p,n)=>gl.getUniformLocation(p,n);
function setupAtlas(name,index){
 let handle=gl.createTexture();gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(gl.TEXTURE_2D,handle);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 const img=new Image();atlasImages.push(img);
 img.onload=()=>{
  let c=document.createElement('canvas');c.width=c.height=gl.getParameter(gl.MAX_TEXTURE_SIZE)>=2048&&(!stats.touch||(navigator.deviceMemory||4)>=4)?2048:1024;
  let ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,c.width,c.width);
  gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(gl.TEXTURE_2D,handle);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);atlasReady[index]=true;if(atlasReady.every(Boolean))document.body.classList.add("ready")
 };
 img.onerror=()=>document.body.classList.add('ready');
 img.src=name;
}
function bakeSun(){
 const dim=min(stats.touch?1024:2048,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
 const shadow=gpuProgram('attribute vec3 p; varying float h; void main(){h=(p.y+3.)/34.;gl_Position=vec4((p.xz-p.y*vec2(.80,.49))/96.,1.-h*2.,1.);}',
 'precision highp float;varying float h;void main(){gl_FragColor=vec4(floor(h*255.)/255.,fract(h*255.),0.,1.);}');
 let frame=gl.createFramebuffer(),depth=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
 shadowTex=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,shadowTex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,dim,dim,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(let q of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,q,gl.NEAREST);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shadowTex,0);
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,dim,dim);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
 gl.viewport(0,0,dim,dim);gl.useProgram(shadow);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.bindBuffer(gl.ARRAY_BUFFER,sceneBuffer);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,36,0);
 gl.drawArrays(gl.TRIANGLES,0,staticGeo.length/9);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(frame);gl.deleteRenderbuffer(depth);gl.deleteProgram(shadow)
}
function initRenderer(){
 gl=world.getContext('webgl',{alpha:true,antialias:!stats.touch,powerPreference:'high-performance',premultipliedAlpha:false});
 if(!gl){fallback=world.getContext('2d');document.body.classList.add('ready');return}
 let vs=`precision highp float;
 attribute vec3 p,col,tex;uniform float shadowPass;uniform vec3 eye,rt,up,fw;uniform vec2 scale;
 varying vec3 tint,uv,pos;
 void main(){vec3 pt=p;if(shadowPass>.5)pt=vec3(p.x-.80*p.y,.026,p.z-.49*p.y);vec3 v=pt-eye;float d=dot(v,fw);gl_Position=vec4(dot(v,rt)*scale.x,dot(v,up)*scale.y,d*1.00022-.155,d);
 tint=col;uv=tex;pos=pt;}`;
 let fs=`precision highp float;
 varying vec3 tint,uv,pos;uniform vec3 eye;uniform sampler2D island,fabric,sun;uniform float studio,clock,shadowPass;uniform vec2 ready;
 float shade(vec2 q,float h){vec2 sampleH=texture2D(sun,q).rg;return step(h+.0048,sampleH.x+sampleH.y/255.);}
 void main(){
  float d=distance(pos,eye),id=floor(uv.z+.5);vec3 rgb=tint;
  if(id>.5){
   float i=mod(id-1.,9.);
   vec2 off=vec2(mod(i,3.),floor(i/3.));
   vec2 a=1.-abs(mod(uv.xy,2.)-1.);
   float inset=id<3.5||id>9.5?.012:clamp(.006+d*.00068,.006,.15);
   vec2 tc=(off+mix(vec2(inset),vec2(1.-inset),a))/3.;
   vec3 mapA=texture2D(island,tc,-.49).rgb;
   vec3 mapB=texture2D(fabric,tc,-.36).rgb;
   vec3 photo=id<9.5?mapA:mapB;
   if(id==7.){
    float blend=.3+.24*sin(pos.x*.71+sin(pos.z))*.9+.14*cos(pos.z*1.28);
    vec2 grass=1.-abs(mod(pos.zx*.244+3.36,2.)-1.);
    photo=mix(photo,texture2D(island,(off+grass*.90+.05)/3.).rgb,blend);
    photo*=.95+.09*sin(.82*pos.z+pos.x*.45)+.07*sin(pos.x*1.24+cos(pos.z*.63));
    photo+=vec3(.04,.065,.024);
   }
   rgb*=mix(vec3(.64),photo,id<9.5?ready.x:ready.y);
  }
  if(shadowPass>.5){
   vec2 gt=1.-abs(mod(pos.xz*.37,2.)-1.);
   rgb=texture2D(island,(vec2(0.,2.)+gt*.96+.02)/3.).rgb*vec3(.43,.5,.63);
  }
  if(studio<.5){
   vec2 coord=(pos.xz-pos.y*vec2(.80,.49))/192.+.5;
   float h=(pos.y+3.)/34.;
   if(max(abs(coord.x-.5),abs(coord.y-.5))<.499){
    vec2 e=vec2(.00021,.00021);
    float sh=(shade(coord+e,h)+shade(coord-e,h)+shade(coord+vec2(-e.x,e.y),h)+shade(coord+vec2(e.x,-e.y),h))*.25;
    rgb*=mix(vec3(1.05,1.015,.97),vec3(.56,.65,.78),sh);
   }
   if(pos.y< -2.11&&id<.5){
    float w=sin(pos.x*1.3+clock)+sin(pos.z*2.1+sin(pos.x*.53)+clock*.71);
    rgb=mix(vec3(.085,.415,.52),vec3(.23,.78,.755),clamp(1.-(length(pos.xz)-90.)/40.,0.,1.))+.033*w+.22*smoothstep(1.78,2.,w);
   }
   float fog=1.-exp(-d*d*.000057-d*.00115);
   rgb=mix(rgb,vec3(.80,.843,.827),fog);
  }
  gl_FragColor=vec4(rgb,1.);
 }`;
 program=gpuProgram(vs,fs);
 skyProgram=gpuProgram(`attribute vec2 p;uniform vec3 rt,fw,up;uniform vec2 aspect;varying vec3 ray;
 void main(){gl_Position=vec4(p,.999991,1.);ray=fw+rt*p.x*aspect.x+up*p.y*aspect.y;}`,`
 precision highp float;varying vec3 ray;
 float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),mix(hash(a+vec2(0.,1.)),hash(a+vec2(1.,1.)),b.x),b.y);}
 void main(){
  vec3 v=normalize(ray); float h=max(v.y,.01); float sun=max(0.,dot(v,normalize(vec3(.80,.57,.49))));
  vec3 col=mix(vec3(.86,.88,.856),vec3(.116,.45,.73),pow(min(h*1.18,1.),.54));
  vec2 q=v.xz*2./(h+.033);float a=noise(q)*.52+noise(q*2.29)*.26+noise(q*5.21)*.145+noise(q*11.4)*.075;
  col=mix(col,mix(vec3(.825,.847,.88),vec3(1.,.994,.95),smoothstep(.52,.68,a)),smoothstep(.47,.69,a)*smoothstep(.018,.13,h));
  col+=vec3(1.,.74,.41)*(.25*pow(sun,12.)+.4*pow(sun,160.)+.76*pow(sun,1300.));
  gl_FragColor=vec4(col,1.);
 }`);
 skyBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.depthFunc(gl.LEQUAL);
 sceneBuffer=gl.createBuffer();buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sceneBuffer);gl.bufferData(gl.ARRAY_BUFFER,staticGeo,gl.STATIC_DRAW);
 bakeSun();setupAtlas('material.jpg',0);setupAtlas('cloth.jpg',1);
 gl.useProgram(program);['island','fabric','sun'].forEach((name,i)=>gl.uniform1i(uniform(program,name),i))
}
function render(studio=false){
 dynamicGeo=vertices.subarray(0,offset);offset=0;
 if(!gl){softRender(studio);return}
 gl.viewport(0,0,world.width,world.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 function orient(p){gl.useProgram(p);for(let [n,a] of [['rt',right],['up',up],['fw',forward]])gl.uniform3fv(uniform(p,n),a)}
 if(!studio){
  orient(skyProgram);gl.uniform2f(uniform(skyProgram,'aspect'),W/(2*F),H/(2*F));
  gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
 orient(program);
 gl.uniform3fv(uniform(program,'eye'),[C.x,C.y,C.z]);gl.uniform1f(uniform(program,'clock'),t);
 gl.uniform1f(uniform(program,'studio'),studio?1:0);gl.uniform2f(uniform(program,'ready'),+atlasReady[0],+atlasReady[1]);
 gl.uniform2f(uniform(program,'scale'),2*F/W,2*F/H);
 for(let [b,geo] of [[sceneBuffer,staticGeo],[buffer,dynamicGeo]]){
  if(studio&&b===sceneBuffer)continue;
  gl.bindBuffer(gl.ARRAY_BUFFER,b);if(b===buffer)gl.bufferData(gl.ARRAY_BUFFER,geo,gl.DYNAMIC_DRAW);
  for(let [n,off] of [['p',0],['col',12],['tex',24]]){let a=gl.getAttribLocation(program,n);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,off)}
  if(!studio&&b===buffer&&shadowEnd){
   gl.uniform1f(uniform(program,'shadowPass'),1);gl.drawArrays(gl.TRIANGLES,0,shadowEnd);gl.uniform1f(uniform(program,'shadowPass'),0)
  }
  gl.drawArrays(gl.TRIANGLES,0,geo.length/9)
 }
}
// Painter's algorithm on devices without a hardware 3D context.
function softRender(studio=false){
 let ctx=fallback;ctx.setTransform(world.width/W,0,0,world.height/H,0,0);ctx.clearRect(0,0,W,H);let list=[];
 if(!studio){ctx.fillStyle='#82c6ad';ctx.fillRect(0,H/2+F*Math.tan(C.pitch),W,H)}
 for(let v of (studio?[dynamicGeo]:[staticGeo,dynamicGeo]))for(let i=0;i<v.length;i+=27){
  if(abs(v[i]-C.x)>82||abs(v[i+2]-C.z)>82)continue;
  let a=project(v[i],v[i+1],v[i+2]);if(!a||a.d>96)continue;
  let b=project(v[i+9],v[i+10],v[i+11]),c=project(v[i+18],v[i+19],v[i+20]);if(!b||!c||max(a.x,b.x,c.x)<0||min(a.x,b.x,c.x)>W||min(a.y,b.y,c.y)>H||max(a.y,b.y,c.y)<0)continue;
  if(v[i+8]!==0){
   let pal=[0,0xc18762,0xba825e,0x995d42,0xe3cca7,0x995034,0x8e7555,0x879653,0x827970,0xc3a277,0x30353b,0x23413d,0x752939,0x38393b,0x2a4a42,0x6d2d36,0x4b5058,0x231f1d,0x746e5f][v[i+8]];
   list.push([a.d+b.d+c.d,a,b,c,'rgb('+floor(v[i+3]*(pal>>16))+','+floor(v[i+4]*(pal>>8&255))+','+floor(v[i+5]*(pal&255))+')']);continue
  }
  list.push([a.d+b.d+c.d,a,b,c,'rgb('+floor(v[i+3]*255)+','+floor(v[i+4]*255)+','+floor(v[i+5]*255)+')'])
 }
 list.sort((a,b)=>b[0]-a[0]);
 for(let [,a,b,c,col] of list){ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.closePath();ctx.fill()}
}
let obstacles=[],buildings=[],supply=[],terrSeed=71;
function pr(){terrSeed=(Math.imul(1664525,terrSeed)+1013904223)>>>0;return terrSeed/4294967296}
function range(a,b){return a+(b-a)*pr()}
function shore(a){return 92+sin(a*4+1)*4+cos(a*7)*2+sin(a*11)*1.5}
function ground(x,z){return min(0,(shore(atan2(x,z))-hypot(x,z)-4)*.25)}
function obstacle(x,z,w,d,h,kind='crate'){obstacles.push({x,z,w:w/2,d:d/2,h,kind})}
function crowded(x,z,gap=0){return obstacles.some(s=>abs(s.x-x)<s.w+gap&&abs(s.z-z)<s.d+gap)}
function crate(x,z,c=0xc57529,stack=false){
 let h=stack?2.8:1.4;
 obstacle(x,z,1.75,1.7,h);
 for(let i=0;i<h-.01;i+=1.4){surface(6,1.68);box(x,i+.7,z,1.7,1.38,1.66,0xe0cfba);surface();
 for(let a of [-1,1])box(x+a*.57,i+.7,z,.105,1.42,1.7,0x353f46);
 for(let a of [-1,1])box(x,i+.67,z+a*.839,.6,.36,.025,0xfce3a5)}
}
function container(x,z,c){
 obstacle(x,z,6,2.7,2.65,'cargo');
 box(x,1.33,z,6,2.63,2.7,c);
 for(let i=0;i<10;i++)box(x-2.7+.6*i,1.3,z,.13,2.44,2.78,c);
 for(let s of [-1,1]){
 box(x+s*3.01,1.3,z,.11,2.6,.095,0x253441);box(x+1.6,1.53,z+s*1.408,1.45,.67,.03,0xecebc8);box(x+1.6,1.53,z+s*1.43,.93,.18,.03,c)
 }
 for(let y of [.12,2.6])box(x,y,z,6.15,.16,2.87,0x35444a)
}
function hut(x,z,c){
 const n=buildings.length,wood=0x5c4230,paint=[0x365a55,0x70463a,0x3c5760,0x535e3b][n%4],white=0xfff9eb;
 buildings.push({x,z});
 surface(6,2.7);box(x,.03,z,8.05,.06,6.34,0xc9c7bc);box(x,3.51,z,8,.13,6,0xbfb0a3);surface();
 const tint=[0xfffaff,0xf1d2b2,0xa6d1cb,0xf4f1d8,0xffd7a3][n%5];
 function windowPanel(X,Y,Z,side){
  const out=side<2?1:-1,along=!!(side%2);
  function b(i,j,k,w,h,d,col){box(X+(along?k*out:i),Y+j,Z+(along?i:k*out),along?d:w,h,along?w:d,col)}
  b(0,0,.035,1.62,1.47,.12,0x3c3229);
  b(0,0,.111,1.44,1.29,.081,0x203b41);
  b(0,.27,.156,1.31,.43,.015,0x35515a);
  for(let i of [-1,1]){
   b(i*.69,0,.17,.07,1.33,.103,white);b(0,i*.625,.19,1.43,.055,.1,white);
   b(i*.217,0,.19,.045,1.24,.068,0xb6af92);
   b(i*.927,0,.138,.326,1.33,.105,paint);
   for(let j=-4;j<=4;j++)b(i*.927,j*.132,.202,.28,.035,.035,0x28342e)
  }
  b(0,0,.181,1.37,.049,.086,0xb5a887);
  b(0,-.752,.14,1.88,.133,.36,0xbcab8f);b(0,.795,.149,1.91,.122,.35,0x684a34)
 }
 for(let s of [-1,1]){
  let end=z+s*2.86;
  obstacle(x+s*3.85,z,.3,6,3.93,'hut');
  surface(4,3.5);box(x+s*3.85,1.78,z,.3,3.56,6,tint);box(x,3.065,end,2.66,1,.27,tint);
  trig([x-4,3.53,z+s*3],[x+4,3.53,z+s*3],[x,5.12,z+s*3],tint,.9);surface();
  box(x+s*3.85,.291,z,.345,.57,6.05,paint);
  box(x,2.603,end,2.8,.154,.495,wood);
  box(x,2.87,z+s*3.165,3.09,.1,.789,paint);
  for(let sign of [-1,1]){
   let X=x+sign*2.6;
   obstacle(X,end,2.6,.27,3.92,'hut');
   surface(4,3.5);box(X,1.78,end,2.6,3.56,.27,tint);surface();
   box(X,.296,end,2.61,.57,.331,paint);
   box(x+sign*1.31,1.315,end,.132,2.63,.433,wood);
   box(x+sign*3.91,1.8,end,.199,3.52,.36,0xc3a787);
   windowPanel(X,1.79,z+s*3,s>0?0:2);windowPanel(x+s*4,1.77,z+sign*1.43,s>0?1:3);
   prism([x+sign*1.35,2.48,z+s*3.04],[x+sign*1.35,2.814,z+s*3.51],.072,.072,wood);
   box(x+sign*2.53,3.359,z,.14,.18,5.65,0x503b31);
   prism([x,5.166,z+sign*3.49],[x+s*4.6,3.36,z+sign*3.49],.163,.182,wood)
  }
  box(x,4.17,z+3.023*s,1.05,.47,.09,0x2e2a23);
  for(let j=-1;j<=1;j++)box(x,4.17+j*.131,z+3.089*s,1.07,.044,.08,paint);
  for(let j=-4;j<=4;j++)prism([x+s*3.65,3.52,z+j*.72],[x+s*4.55,3.235,z+j*.72],.13,.162,wood);
  surface(5,1,P=>[(P[2]-z)*.55,abs(P[0]-x)*.56]);
  quad([x,5.21,z-3.54],[x,5.21,z+3.54],[x+s*4.66,3.388,z+3.54],[x+s*4.66,3.388,z-3.54],0xfff6e9,s===1?1.02:.91);surface();
  box(x+s*4.59,3.313,z,.17,.17,7.18,wood)
 }
 box(x,5.167,z,.205,.19,7.21,0x8b442a);
 if(n%3!==1){surface(4,2);box(x+2.4,4.61,z-1,.61,1.78,.58,0xecdece);surface();box(x+2.4,5.51,z-1,.73,.159,.73,0x433b32)}
}
function palm(x,z,h){
 obstacle(x,z,.6,.6,h,'tree');
 let lean=range(-1.25,1.25),seed=range(0,6);
 surface(6,1.66);
 for(let i=0;i<5;i++){
  let k=i/5,j=(i+1)/5;
  cone(x+lean*k*k,h*k,z,.33-k*.163,h*.203,0xd6c09d,8,.3-j*.162,1,lean*(j*j-k*k))
 }
 surface();x+=lean;
 for(let i=0;i<11;i++){
  let a=i*2.4+seed,l=2.54+.96*cos(i*13+seed)+.48,g=i/13*2.97-.64;
  const tip=(f,w,dy)=>[x+cos(a)*f*l-sin(a)*w,h+sin(f*2.98)*.88+g*f-f*f*.86+dy,z+sin(a)*f*l+cos(a)*w];
  const color=[0x385722,0x647932,0x2f5527,0x496d28,0x345224][i%5];
  for(let j=0;j<9;j++){
   let f=j/9,q=(j+1)/9,b=.46*sin(.18+2.936*f);
   for(let k of [-1,1]){
    let r=tip(f+.152,b*k,-b-.08),w=tip(f+.219,b*k*.86,-b*.89);
    quad(tip(f,0,0),tip(q,0,0),w,r,color,.83+.22*sin(i*7.3+j*2.8)+g*.09)
   }
  }
 }
}
function stone(x,y,z,w,h,n=11){
 let rings=[],off=x*93+z*11;
 for(let j=0;j<=5;j++){
  let ring=[];
  for(let i=0;i<n;i++){
   let a=i*TAU/n,noise=sin(a*5.3+off+j*.64)*.119+.081*cos(a*3+off);
   let r=w*([1.01,.99,.89,.68,.45,0][j]+(j===5?0:noise));
   ring.push([x+cos(a)*r+j*w*.044,y+h*([-.14,.16,.51,.79,.95,1][j]+(j===5?0:noise*.46)),z+sin(a)*r*.94])
  }
  rings.push(ring)
 }
 surface(8,w>5?12:2.3);
 for(let j=0;j<5;j++)for(let i=0;i<n;i++){
  let a=rings[j][i],b=rings[j][(i+1)%n],c=rings[j+1][(i+1)%n],d=rings[j+1][i];
  let col=w>5&&j>2?0x839c5b:w>5?0xb1beb5:0xd3ccbf;
  let v=unit(cross(sub(d,a),sub(b,a)));quad(a,b,c,d,col,.82+.32*dot(v,[.52,.7,.41]))
 }
 surface()
}
function radio(x,z){
 obstacle(x,z,2.5,2.5,17,'tower');
 for(let k=0;k<4;k++){
  let a=k*PI*.5,pt=(a,i)=>[x+cos(a)*(2-i*.18),i*2.6,z+sin(a)*(2-i*.18)];
  prism(pt(a,0),pt(a,8),.21,.21,0xdc5338);
  for(let i=0;i<8;i++){prism(pt(a,i),pt(a+PI*.5,i+1),.13,.13,i%2?0xebdfc7:0xb8402b)}
 }
 cone(x,19,z,1.44,1.5,0xe4482d,8,.9);box(x,22,z,.2,4,.2,0x41404a);box(x,24,z,.45,.65,.45,0xff5921)
}
const spots=[{name:'Signal Hill',x:-42,z:35},{name:'Cargo Port',x:39,z:28},{name:'South Camp',x:0,z:-52}];
function makeWorld(){
 offset=0;terrSeed=77;obstacles=[];buildings=[];
 box(0,-2.35,0,980,.2,980,0x16a8b4);
 for(let i=0;i<32;i++){
  let a=i*TAU/32,x=sin(a)*range(126,158),z=cos(a)*range(126,158);
  stone(x,-3,z,range(23,43),range(13,42),14);range(.1,6);range(-8,8)
 }
 const N=110,rad=(i,n)=>{let a=i*TAU/N,d=shore(a)+n;return [sin(a)*d,n> -4?max(-2.1,(-n-4)*.25):0,cos(a)*d]};
 for(let i=0;i<N;i++)for(let j of [-14,-9,-4,0,3]){
  let k=j===0?3:j===3?8:j+5;if(j===-4)k=0;
  surface(j===-14?7:9,2.8);quad(rad(i,j),rad(i+1,j),rad(i+1,k),rad(i,k),j===-14?0xa5bc67:j===3?0xeae4bf:0xf1ce83,.92+.08*pr())
 }
 for(let x=-84;x<84;x+=6)for(let z=-84;z<84;z+=6){
  if(hypot(x+3,z+3)>shore(atan2(x+3,z+3))-9)continue;
  surface(7,2.7);let c=[0xe6f1d9,0xebf2dc,0xeff9e2,0xf1f9da][floor(pr()*4)];
  quad([x,-.01,z],[x+6,-.01,z],[x+6,-.01,z+6],[x,-.01,z+6],c)
 }
 disk(0,-.022,0,85,85,0xe6efd5,80);surface(9,3.6);
 for(let a of [0,1.97,-1.08]){
  let r=[sin(a),0,cos(a)],w=[cos(a)*2.65,0,-sin(a)*2.65],o=[0,.004,0],d=add(o,mul(r,71));
  quad(add(o,w),sub(o,w),sub(d,w),add(d,w),0xf9ecde);
 }
 surface();radio(-51,41);radio(43,-50);
 for(let p of [[-36,43],[28,-34],[-44,22],[-22,-33],[12,3],[-13,13],[13,-53],[-15,-58],[45,40],[4,54],[-60,-19]])hut(p[0],p[1],pr()>.5?0xe3b571:0xd4dbbb);
 for(let [x,z] of [[34,35],[45,21],[32,23],[56,32],[-6,-17],[3,30],[-34,-5],[28,-8],[-8,-44],[20,52],[-53,27]])container(x,z,[0xc75d36,0x36818b,0x3a708d][floor(pr()*3)]);
 for(let i=0;i<52;i++){
  let x=range(-73,73),z=range(-74,74);
  if(hypot(x,z)<74&&!crowded(x,z,3)&&!buildings.some(p=>abs(x-p.x)<5&&abs(z-p.z)<6))crate(x,z,pr()>.5?0xc7893a:0x9d6739,pr()>.56)
 }
 for(let i=0;i<157;i++){
  let a=range(0,TAU),d=range(12,78),x=d*sin(a),z=d*cos(a);
  if(crowded(x,z,2.5)||buildings.some(p=>abs(x-p.x)<5&&abs(z-p.z)<8.5))continue;
  if(i%3===0){
   let r=range(1,2.7),h=r*range(.75,1.35);obstacle(x,z,r*1.64,r*1.64,h,'rock');stone(x,0,z,r,h)
  }else{let height=range(5.95,10.1);palm(x,z,height)}
 }
 for(let i=0;i<2130;i++){
  let x=range(-77,77),z=range(-77,77);if(hypot(x,z)>76||crowded(x,z,.21)||inRoof(x,z))continue;
  if([0,1.97,-1.08].some(a=>x*sin(a)+z*cos(a)>0&&abs(x*cos(a)-z*sin(a))<2.5))continue;
  let r=range(.095,.32);
  for(let j=0;j<5;j++){let u=x+range(-.18,.18),v=z+range(-.2,.2);trig([u-.026,0,v],[u+.034,0,v+.02],[u+range(-.18,.18),r*range(.5,1.14),v+range(-.14,.14)],j%3?0x6b782f:0xb09c4d)}
 }
 staticGeo=vertices.subarray(0,offset);vertices=new Float32Array(630000);offset=0
}

