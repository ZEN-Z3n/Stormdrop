/* BOSS FIRE - Island renderer */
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
// Four photo material atlases, a panoramic sky and one baked sunlight map. Each vertex is xyz, rgb, uv and material.
let pilotPass=false,mat=0,unitSize=1,projectUV=null;
function surface(id=0,size=1,uv=null){mat=id;unitSize=size;projectUV=uv}
function pushPoint(p,col,light,uv,id){
 if(offset+9>vertices.length){let next=new Float32Array(vertices.length*2);next.set(vertices);vertices=next}
 let i=offset;offset+=9;vertices[i]=p[0];vertices[i+1]=p[1];vertices[i+2]=p[2];
 vertices[i+3]=(col>>16)*light/255;vertices[i+4]=((col>>8)&255)*light/255;vertices[i+5]=(col&255)*light/255;
 vertices[i+6]=uv[0];vertices[i+7]=uv[1];vertices[i+8]=id||(pilotPass?28:0)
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
let shadowTex,skyBuffer,skyProgram,atlasImages=[],atlasReady=[false,false,true,false,false,false,false];
let loadingTextures=false,assetErrors=[],afterLoad=null,textureGeneration=0;
const atlasRetry=[];
function retryMaterials(){
 const missing=assetErrors.splice(0);
 loadingTextures=true;
 for(const index of missing)atlasRetry[index]()
}
// The pilot can move as soon as the face, clothes, kit and armor are ready.
// Sky and foliage continue to load in the background until a match needs them.
function pilotReady(){
 return !loadingTextures||(gl?[0,1,3,6]:[0,1,2,3]).every(i=>atlasReady[i])
}
function assetsFinished(){
 if(pilotReady()){
  $('lobby').classList.remove('preview-wait');
  document.body.classList.add('ready')
 }
 if(atlasReady.some((ok,i)=>!ok&&!assetErrors.includes(i)))return;
 loadingTextures=false;
 $('lobby').classList.remove('preview-wait');
 document.body.classList.add('ready');
 if(afterLoad){const run=afterLoad;afterLoad=null;run()}
}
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
 const generation=textureGeneration,img=new Image();atlasImages.push(img);
 atlasRetry[index]=()=>{img.src=name.startsWith('data:')?name:name+'?reload='+Date.now()};
 img.onload=()=>{
  if(generation!==textureGeneration)return;
  let c=document.createElement('canvas');c.width=c.height=min(gl.getParameter(gl.MAX_TEXTURE_SIZE),index===4||index===0&&stats.hd&&!handheld()?2048:1024);
  let ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';if(index===4)c.height=c.width/2;ctx.drawImage(img,0,0,c.width,c.height);
  gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(gl.TEXTURE_2D,handle);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);atlasReady[index]=true;
  if(index===5){gl.deleteTexture(shadowTex);bakeSun()}
  assetsFinished()
 };
 img.onerror=()=>{
  if(generation!==textureGeneration)return;
  if(!img.retried&&name.indexOf('data:')!==0){img.retried=true;img.src=name+'?v=9';return}
  assetErrors.push(index);assetsFinished()
 };
 img.src=name;
}
function bakeSun(){
 const dim=min(handheld()&&!stats.hd?1024:2048,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
 const shadow=gpuProgram('attribute vec3 p,tex;varying vec3 leaf; varying float h; void main(){leaf=tex;h=(p.y+3.)/34.;gl_Position=vec4((p.xz-p.y*vec2(1.61,3.69))/96.,1.-h*2.,1.);}',
 'precision highp float;varying vec3 leaf;uniform sampler2D leaves;varying float h;void main(){if(leaf.z>28.5){vec3 l=texture2D(leaves,leaf.xy).rgb;if(max(l.g,l.r)<.16)discard;}gl_FragColor=vec4(floor(h*255.)/255.,fract(h*255.),0.,1.);}');
 let frame=gl.createFramebuffer(),depth=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
 shadowTex=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,shadowTex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,dim,dim,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(let q of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,q,gl.NEAREST);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shadowTex,0);
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,dim,dim);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
 gl.viewport(0,0,dim,dim);gl.useProgram(shadow);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.bindBuffer(gl.ARRAY_BUFFER,sceneBuffer);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,36,0);
 const leafAttr=gl.getAttribLocation(shadow,'tex');gl.enableVertexAttribArray(leafAttr);gl.vertexAttribPointer(leafAttr,3,gl.FLOAT,false,36,24);gl.uniform1i(uniform(shadow,'leaves'),5);
 gl.drawArrays(gl.TRIANGLES,0,staticGeo.length/9);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(frame);gl.deleteRenderbuffer(depth);gl.deleteProgram(shadow)
}
function initRenderer(){
 try{initGraphics()}catch(err){
  // A device may support WebGL but reject the material shader.
  if(gl?.isContextLost?.())return;
  console.warn('3D initialization failed, switching to canvas',err);
  const next=world.cloneNode(false);world.replaceWith(next);world=next;gl=null;
  useCanvas()
 }
}
function useCanvas(){
 textureGeneration++;assetErrors=[];atlasImages=[];loadingTextures=false;
 fallback=world.getContext('2d');
 if(typeof Image==='function')loadCanvasMaterials();
 else document.body.classList.add('ready')
}
function initGraphics(){
 gl=world.getContext('webgl',{alpha:true,antialias:stats.hd&&(!handheld()||(navigator.deviceMemory||4)>=4),powerPreference:'high-performance',premultipliedAlpha:false});
 if(!gl){useCanvas();return}
 let vs=`precision highp float;
 attribute vec3 p,col,tex;uniform float shadowPass;uniform vec3 eye,rt,up,fw;uniform vec2 scale;
 varying vec3 tint,uv,pos;
 void main(){vec3 pt=p;if(shadowPass>.5)pt=vec3(p.x-1.61*p.y,.023,p.z-3.69*p.y);vec3 v=pt-eye;float d=dot(v,fw);gl_Position=vec4(dot(v,rt)*scale.x,dot(v,up)*scale.y,d*1.00022-.155,d);
 tint=col;uv=tex;pos=pt;}`;
 const deriv=gl.getExtension('OES_standard_derivatives');
 const skySource=`
 const vec3 lightDir=vec3(.395,.222,.892);
 vec2 skyUV(vec3 v){
  return vec2(.504+(atan(v.x,v.z)-.414)*.15915494,.536-.304*asin(clamp(v.y,-1.,1.)));
 }
 vec3 horizon(vec3 v){
  float along=pow(max(0.,dot(v,lightDir)),4.);
  return mix(vec3(.562,.632,.689),vec3(1.,.678,.409),along);
 }
 `;
 let fs=(deriv?'#extension GL_OES_standard_derivatives : enable\n':'')+`precision highp float;
 varying vec3 tint,uv,pos;uniform vec3 eye;uniform sampler2D island,fabric,sun,kits,panorama,leaves,gearMap;
 uniform float gearReady;
 uniform float studio,clock,shadowPass,flora;uniform vec4 ready;
 `+skySource+`
 float shade(vec2 q,float h){vec2 sampleH=texture2D(sun,q).rg;return step(h+.005,sampleH.x+sampleH.y/255.);}
 float hash(vec2 p){vec3 z=fract(p.xyx*.1031);z+=dot(z,z.yzx+33.33);return fract((z.x+z.y)*z.z);}
 float noise(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-f*2.);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 vec2 tile(vec2 p){return 1.-abs(mod(p,2.)-1.);}
 void main(){
  float d=distance(pos,eye),id=floor(uv.z+.5);
  vec3 V=(eye-pos)/max(.0001,d),L=studio>.5?normalize(vec3(.65,.58,-.39)):lightDir;
  vec3 N=`+(deriv?'cross(dFdx(pos),dFdy(pos))':'vec3(0.,1.,0.)')+`;
  N=N*inversesqrt(max(dot(N,N),1.e-23));if(dot(N,V)<0.)N=-N;
  vec3 rgb=tint;bool fabricPart=(id>9.5&&id<28.5)||(id>.5&&id<3.5)||id>32.5;
  bool leaf=id>28.5&&id<32.5;bool floorMat=(id==7.||id==9.||shadowPass>.5);
  if(shadowPass>.5)fabricPart=false;float glint=pow(max(dot(N,normalize(L+V)),0.),22.);
  float sideSun=max(0.,dot(-V,L));
  if(leaf){
   vec3 plant=texture2D(leaves,uv.xy,-1.45).rgb;
   if(flora<.5||max(plant.g,plant.r)<(id==31.?.255:.183))discard;
   plant*=1.+max(0.,.59-max(plant.g,plant.r))*2.1;
   rgb*=plant*1.07+vec3(.051,.036,.012);
   if(id==31.)rgb=mix(rgb,vec3(.409,.384,.207),.55);
  }else if(floorMat){
   vec2 q=pos.xz;
   float flecks=noise(q*.82)*.38+noise(q*.172)*.62;
   vec2 g=tile(q*.389+flecks*.17),s=tile(q.yx*.154);
   vec3 grass=mix(texture2D(island,(vec2(0.,2.)+.044+g*.912)/3.,-.4).rgb,texture2D(island,(vec2(0.,2.)+.061+s*.878)/3.,-.31).rgb,.32);
   vec3 earth=texture2D(island,(vec2(2.,2.)+.037+tile(q*.285)*.926)/3.,-.4).rgb;
   float dust=smoothstep(.58,.87,flecks)*.72;
   if(id==9.&&length(q)>72.)dust=1.;
   for(int k=0;k<3;k++){
    float a=k==0?0.:k==1?1.97:-1.08;
    vec2 road=vec2(dot(q,vec2(cos(a),-sin(a))),dot(q,vec2(sin(a),cos(a))));
    float edge=abs(road.x)+1.94*(flecks-.5)+.13*sin(2.7*road.y);
    float path=(1.-smoothstep(1.62,3.4,edge))*smoothstep(-3.,1.,road.y)*(1.-smoothstep(67.,72.,road.y));
    float wheel=1.-smoothstep(.09,.42,abs(abs(road.x)-.98));
    dust=max(dust,path*(.82+wheel*.18));
    earth*=1.-.16*path*wheel;
   }
   rgb=mix(grass*vec3(.989,.898,.81),earth*vec3(.862,.771,.682),dust);
   rgb*=.83+.25*noise(q*.23)+.045*sin(q.x+q.y);
   if(shadowPass>.5)rgb*=vec3(.37,.46,.59);
  }else if(id>32.5){
   float k=id-33.;
   vec2 tileIndex=vec2(mod(k,3.),floor(k/3.));
   vec2 coords=(tileIndex+.015+.97*tile(uv.xy))/3.;
   vec3 cloth=texture2D(gearMap,coords,-.66).rgb;
   vec2 oldTile=id<36.?tileIndex+vec2(0.,1.):vec2(mod(k,3.),2.);
   vec3 old=texture2D(kits,(oldTile+.02+.96*tile(uv.xy))/3.,-.36).rgb;
   if(id==41.)old=vec3(.704,.455,.31);
   rgb*=mix(old,cloth,gearReady);
   if(id<=38.){
    float vivid=max(rgb.r,max(rgb.g,rgb.b))-min(rgb.r,min(rgb.g,rgb.b));
    rgb*=1.14+.27*smoothstep(.084,.31,vivid);
   }
  }else if(id>.5&&id<27.5){
   float i=mod(id-1.,9.);
   vec2 off=vec2(mod(i,3.),floor(i/3.));
   float inset=fabricPart?.01:clamp(.006+d*.00082,.009,.13);
   vec2 tc=(off+mix(vec2(inset),vec2(1.-inset),tile(uv.xy)))/3.;
   if(id<9.5)rgb*=mix(vec3(.64),texture2D(island,tc,-.55).rgb,ready.x);
   else if(id<18.5)rgb*=mix(vec3(.53),texture2D(fabric,tc,-.48).rgb,ready.y);
   else rgb*=mix(vec3(.37),texture2D(kits,tc,-.54).rgb*1.13,ready.z);
   if(id==4.||id==6.)rgb*=.72+.28*smoothstep(.02,1.29,pos.y)+.054*noise(pos.xz*2.+pos.y);
  }
  float shadow=0.;
  if(studio<.5){
   vec2 coord=(pos.xz-pos.y*vec2(1.61,3.69))/192.+.5;
   if(max(abs(coord.x-.5),abs(coord.y-.5))<.499){
    float h=(pos.y+3.)/34.;vec2 e=vec2(.00029,0.);
    shadow=(shade(coord+e,h)+shade(coord-e,h)+shade(coord+e.yx,h)+shade(coord-e.yx,h))*.25;
   }
   if(shadowPass>.5)shadow=0.;
  }
  if(leaf){
   rgb*=mix(vec3(.97,.92,.83)+vec3(.43,.27,.036)*sideSun*sideSun,vec3(.59,.68,.71),shadow);
  }else if(fabricPart){
   float fres=pow(1.-clamp(dot(N,V),0.,1.),3.);
   float rim=fres*(.08+.33*max(0.,dot(N,L))+.25*sideSun*sideSun);
   float spec=(id==40.?.32:id==28.?.13:id==17.?.041:.049)*glint;
   if(id>=33.&&id<41.)spec+=.092*pow(max(0.,dot(N,normalize(V+L))),7.);
   if(id==28.){
    float matte=hash(floor(pos.xy*988.+pos.z*614.));
    rgb*=.811+.059*matte+.103*max(dot(N,L),0.);
    rgb+=matte*.011;
   }
   rgb*=mix(vec3(1.064,1.019,.975),vec3(.81,.87,.969),shadow);
   rgb+=vec3(1.,.686,.34)*(rim+spec)*(1.-shadow*.73);
   if(id>=19.&&id<41.){
    float edge=pow(1.-clamp(dot(N,V),0.,1.),2.5);
    rgb+=vec3(1.,.51,.179)*edge*(.093+.28*max(dot(N,normalize(vec3(.84,.35,.36))),0.))*(1.-shadow*.6);
   }
   if(id==28.&&abs(tint.b-tint.r)>.45&&max(tint.b,tint.r)>.89)rgb+=tint*.081;
  }else{
   float diffuse=max(0.,dot(N,L));
   float fill=.685+.096*N.y;
   vec3 illumination=vec3(.947,.987,1.048)*fill+vec3(1.,.758,.487)*diffuse*(floorMat?1.41:.704)*(1.-shadow);
   if(shadowPass>.5)illumination=vec3(1.);
   rgb*=illumination;
   rgb+=glint*(id<.5?.18:.04)*(1.-shadow)*vec3(1.,.76,.55);
   if(id<.5){
    float patina=noise(pos.xy*2.4+pos.z*3.)*.14+hash(floor((pos.xy+pos.z)*94.))*.114;
    rgb*=.856+patina;
    if(shadowPass<.5&&max(tint.r,tint.b)>.91)rgb=mix(rgb,tint,.46);
   }
  }
  if(studio<.5){
   if(pos.y< -2.11&&id<.5){
    float wave=noise(pos.xz*vec2(1.76,4.)+clock*.47)+.57*noise(pos.zx*vec2(6.,2.2)-clock*.6);
    vec3 ref=reflect(-V,normalize(vec3((wave-.71)*.19,1.,(noise(pos.xz*.53)-.5)*.36)));
    vec3 reflection=texture2D(panorama,skyUV(ref)).rgb;
    float shallow=1.-smoothstep(91.,122.,length(pos.xz));
    rgb=mix(vec3(.057,.217,.309),vec3(.226,.592,.526),shallow);
    rgb=mix(rgb,reflection,.19+.68*pow(1.-clamp(V.y,0.,1.),4.));
    rgb+=.133*(wave-.74)+vec3(1.,.58,.25)*pow(max(dot(ref,L),0.),139.);
    rgb+=.29*shallow*smoothstep(1.2,1.5,wave);
   }
   float fog=1.-exp(-d*d*.000041-d*.00123);
   if(pos.y< -2.11&&id<.5)fog*=smoothstep(114.,332.,d);
   vec3 aerial=horizon(-V);
   if(eye.y>5.&&pos.y< -2.11&&id<.5)aerial=mix(aerial,vec3(.23,.394,.464),.58*smoothstep(.043,.2,V.y));
   rgb=mix(rgb,aerial,fog);
   rgb+=vec3(1.,.62,.361)*pow(sideSun,32.)*(.084+.18*fog);
  }
  if(studio>.5){
   // Warm edge light from the runway, soft cool fill on the shadow side.
   float edge=pow(1.-clamp(dot(N,V),0.,1.),2.4);
   float back=max(dot(N,normalize(vec3(.77,.43,.58))),0.);
   float sunEdge=edge*back;
   float fill=clamp(.5-.5*N.x,0.,1.);
   rgb*=mix(vec3(1.04,.985,.956),vec3(.84,.894,.977),fill);
   rgb+=vec3(1.,.49,.13)*(.45*sunEdge+.049*back*back);
   rgb+=vec3(.081,.12,.161)*edge*max(-N.x,0.);
   rgb*=.81+.19*smoothstep(.015,.53,pos.y);
  }
  float luma=dot(rgb,vec3(.26,.63,.11));
  rgb=mix(vec3(luma),rgb,fabricPart?1.01:.884);
  rgb=rgb*1.044-.014+vec3(.012,.008,.018);
  gl_FragColor=vec4(rgb,1.);
 }`;
 program=gpuProgram(vs,fs);
 skyProgram=gpuProgram(`attribute vec2 p;uniform vec3 rt,fw,up;uniform vec2 aspect;varying vec3 ray;
 void main(){gl_Position=vec4(p,.999991,1.);ray=fw+rt*p.x*aspect.x+up*p.y*aspect.y;}`,`
 precision highp float;varying vec3 ray;uniform sampler2D panorama;uniform float loaded;
 `+skySource+`
 void main(){
  vec3 v=normalize(ray);
  vec3 base=mix(horizon(v),vec3(.13,.28,.47),smoothstep(.0,.8,v.y));
  vec2 tc=skyUV(v);
  vec3 sky=texture2D(panorama,tc,-.54).rgb;
  float seam=smoothstep(.484,.5,abs(fract(tc.x)-.5));
  sky=mix(sky,texture2D(panorama,vec2(.018,tc.y)).rgb,seam);
  sky=mix(vec3(dot(sky,vec3(.26,.55,.19))),sky,.826);
  sky=mix(horizon(v),sky,smoothstep(-.014,.139,v.y));
  gl_FragColor=vec4(mix(base,sky,loaded),1.);
 }`);
 skyBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.depthFunc(gl.LEQUAL);
 sceneBuffer=gl.createBuffer();buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sceneBuffer);gl.bufferData(gl.ARRAY_BUFFER,staticGeo,gl.STATIC_DRAW);
 loadingTextures=true;textureGeneration++;assetErrors=[];atlasImages=[];atlasReady=[false,false,true,false,false,false,false];
 setupAtlas('material.jpg',0);setupAtlas('cloth.jpg',1);setupAtlas('wardrobe.jpg',3);setupAtlas('ember-sky.jpg',4);setupAtlas('canopy.jpg',5);setupAtlas('armor.jpg',6);bakeSun();
 gl.useProgram(skyProgram);gl.uniform1i(uniform(skyProgram,'panorama'),4);
 gl.useProgram(program);['island','fabric','sun','kits','panorama','leaves','gearMap'].forEach((name,i)=>gl.uniform1i(uniform(program,name),i))
}
function render(studio=false){
 dynamicGeo=vertices.subarray(0,offset);offset=0;
 if(!gl){softRender(studio);return}
 gl.viewport(0,0,world.width,world.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 function orient(p){gl.useProgram(p);for(let [n,a] of [['rt',right],['up',up],['fw',forward]])gl.uniform3fv(uniform(p,n),a)}
 if(!studio){
  orient(skyProgram);gl.uniform1f(uniform(skyProgram,'loaded'),+atlasReady[4]);gl.uniform2f(uniform(skyProgram,'aspect'),W/(2*F),H/(2*F));
  gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
 orient(program);
 gl.uniform3fv(uniform(program,'eye'),[C.x,C.y,C.z]);gl.uniform1f(uniform(program,'clock'),t);
 gl.uniform1f(uniform(program,'studio'),studio?1:0);gl.uniform1f(uniform(program,'gearReady'),+atlasReady[6]);gl.uniform1f(uniform(program,'flora'),+atlasReady[5]);gl.uniform4f(uniform(program,'ready'),+atlasReady[0],+atlasReady[1],+atlasReady[3],+atlasReady[4]);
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
// Use the same face and gear maps if the browser only has a software canvas.
const canvasMaps=[];
function loadCanvasMaterials(){
 const generation=textureGeneration;
 loadingTextures=true;atlasReady=[false,false,false,false,false];
 for(const [slot,name] of [[0,'material.jpg'],[1,'cloth.jpg'],[2,'wardrobe.jpg'],[3,'armor.jpg'],[4,'ember-sky.jpg']]){
  const img=new Image();atlasImages.push(img);
  atlasRetry[slot]=()=>{img.src=name.startsWith('data:')?name:name+'?reload='+Date.now()};
  img.onload=()=>{if(generation!==textureGeneration)return;canvasMaps[slot]=img;atlasReady[slot]=true;assetsFinished()};
  img.onerror=()=>{
   if(generation!==textureGeneration)return;
   if(!img.retried&&!name.startsWith('data:')){img.retried=true;img.src=name+'?v=9';return}
   assetErrors.push(slot);assetsFinished()
  };
  img.src=name
 }
}
function faceUV(ctx,item){
 const [,a,b,c,,source,index]=item,id=source[index+8];
 const img=canvasMaps[id>32?3:floor((id-1)/9)];
 if(!img)return false;
 const tile=id>32?id-33:(id-1)%9;
 const axis=(n,i)=>((n===0?tile%3:floor(tile/3))+.014+.972*(1-abs(abs(source[index+6+n+9*i])%2-1)))*(n===0?img.width:img.height)/3;
 let X=axis(0,0),Y=axis(1,0),u=axis(0,1)-X,v=axis(1,1)-Y,U=axis(0,2)-X,V=axis(1,2)-Y;
 const det=u*V-U*v;
 if(abs(det)<.001)return false;
 const A=((b.x-a.x)*V-(c.x-a.x)*v)/det,B=((b.y-a.y)*V-(c.y-a.y)*v)/det;
 const D=(u*(c.x-a.x)-U*(b.x-a.x))/det,E=(u*(c.y-a.y)-U*(b.y-a.y))/det;
 ctx.save();ctx.clip();ctx.transform(A,B,D,E,a.x-A*X-D*Y,a.y-B*X-E*Y);
 ctx.drawImage(img,0,0);ctx.restore();return true
}
// Painter's algorithm on devices without a hardware 3D context.
function softRender(studio=false){
 let ctx=fallback;ctx.setTransform(world.width/W,0,0,world.height/H,0,0);ctx.clearRect(0,0,W,H);let list=[];
 if(!studio){
  const horizon=H/2+F*Math.tan(C.pitch);
  if(canvasMaps[4])ctx.drawImage(canvasMaps[4],0,horizon-H,W,H*1.88);
  ctx.fillStyle='#907c55';ctx.fillRect(0,horizon,W,H)
 }
 for(let v of (studio?[dynamicGeo]:[staticGeo,dynamicGeo]))for(let i=0;i<v.length;i+=27){
  if(abs(v[i]-C.x)>82||abs(v[i+2]-C.z)>82)continue;
  let a=project(v[i],v[i+1],v[i+2]);if(!a||a.d>96)continue;
  let b=project(v[i+9],v[i+10],v[i+11]),c=project(v[i+18],v[i+19],v[i+20]);if(!b||!c||max(a.x,b.x,c.x)<0||min(a.x,b.x,c.x)>W||min(a.y,b.y,c.y)>H||max(a.y,b.y,c.y)<0)continue;
  if(v[i+8]>29&&v[i+8]<33)continue;
  if(v[i+8]!==0){
   const id=v[i+8];
   if(canvasMaps.length&&a.d<7&&(id<4||id>9&&id<28||id>=33)&&abs((c.x-a.x)*(b.y-a.y)-(c.y-a.y)*(b.x-a.x))>5){
    list.push([a.d+b.d+c.d,a,b,c,'#453935',v,i]);continue
   }
   let pal=[0,0xc18762,0xba825e,0x995d42,0xe3cca7,0x995034,0x8e7555,0x879653,0x827970,0xc3a277,0x30353b,0x23413d,0x752939,0x38393b,0x2a4a42,0x6d2d36,0x4b5058,0x231f1d,0x746e5f,0x3b3d41,0x355142,0x742535,0x3b3d41,0x355142,0x742535,0x373737,0x363b36,0x393235,0xffffff,0x779361,0,0,0,0x363944,0x174835,0x692c35,0x333143,0x225441,0x843737,0x342d29,0x515760,0xb58264][v[i+8]]||0xffffff;
   list.push([a.d+b.d+c.d,a,b,c,'rgb('+floor(v[i+3]*(pal>>16))+','+floor(v[i+4]*(pal>>8&255))+','+floor(v[i+5]*(pal&255))+')']);continue
  }
  list.push([a.d+b.d+c.d,a,b,c,'rgb('+floor(v[i+3]*255)+','+floor(v[i+4]*255)+','+floor(v[i+5]*255)+')'])
 }
 list.sort((a,b)=>b[0]-a[0]);
 for(const item of list){let [,a,b,c,col]=item;ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.closePath();if(!item[5]||!faceUV(ctx,item))ctx.fill()}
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
  for(let side of [-1,1]){
   for(let i=0;i<21;i++){
    let X=x-2.76+i*.275;
    quad([X,.16,z+side*1.36],[X+.065,.16,z+side*1.404],[X+.065,2.51,z+side*1.404],[X,2.51,z+side*1.36],c,.65);
    quad([X+.065,.16,z+side*1.404],[X+.169,.16,z+side*1.404],[X+.169,2.51,z+side*1.404],[X+.065,2.51,z+side*1.404],c,.93);
    quad([X+.169,.16,z+side*1.404],[X+.219,.16,z+side*1.36],[X+.219,2.51,z+side*1.36],[X+.169,2.51,z+side*1.404],c,1.19)
   }
  }
 for(let i=0;i<5;i++)box(x,1.31,z-.98+i*.49,6.11,2.41,.046,0x454645);
 for(let s of [-1,1]){
  box(x+s*3.01,1.3,z,.11,2.6,.095,0x253441);
  for(let k of [-1,1]){
   box(x+2.928*k,1.33,z+s*1.369,.117,2.57,.126,0x313634);
   box(x+3.075*s,1.33,z+k*.38,.078,2.35,.039,0xa69d88);
   box(x+3.119*s,.832,z+k*.41,.055,.049,.49,0xb9ab8f)
  }
  box(x+2.2,1.85,z+s*1.429,.72,.385,.02,0xc6bc97);
  for(let n=0;n<3;n++)box(x+2.13,1.943-n*.087,z+s*1.444,n===2?.22:.43,.034,.012,0x43423d)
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
  b(0,0,.111,1.44,1.29,.081,0x162832);
  b(0,.27,.156,1.31,.43,.015,0x5f6969);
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
  // Lantern and gable supports, jamb hardware, shade cloth above the door.
  box(x+1.52,2.19,z+s*3.13,.187,.295,.21,0x3d3932);
  box(x+1.52,2.193,z+s*3.167,.144,.183,.172,0xffc987);
  box(x,2.789,z+s*3.5,3.18,.073,.08,wood);
  for(let j=-3;j<=3;j++)prism([x+j*.41,2.984,z+s*2.99],[x+j*.41,2.853,z+s*3.49],.038,.034,0x594943);
  for(let k of [-1,1])prism([x+k*1.88,3.562,z+s*3.082],[x+k*.14,4.83,z+s*3.082],.088,.084,wood);
  box(x,4.17,z+3.023*s,1.05,.47,.09,0x2e2a23);
  for(let j=-1;j<=1;j++)box(x,4.17+j*.131,z+3.089*s,1.07,.044,.08,paint);
  for(let j=-4;j<=4;j++)prism([x+s*3.65,3.52,z+j*.72],[x+s*4.55,3.235,z+j*.72],.13,.162,wood);
  surface(5,1,P=>[(P[2]-z)*.55,abs(P[0]-x)*.56]);
  quad([x,5.21,z-3.54],[x,5.21,z+3.54],[x+s*4.66,3.388,z+3.54],[x+s*4.66,3.388,z-3.54],0xfff6e9,s===1?1.02:.91);surface();
  box(x+s*4.59,3.313,z,.17,.17,7.18,wood)
 }
 if(n%2===0){
  const X=x-2,Z=z+1.67;
  prism([X,4,Z],[X,7.21,Z],.043,.04,0x494743);
  for(let i=0;i<4;i++)prism([X-.38,7.11,Z-.44+i*.31],[X+.38,7.11,Z-.44+i*.31],.028,.028,0x46494a);
  box(X,7.11,Z,.049,.047,1.22,0x2b3037)
 }
 for(let s of [-1,1]){
  box(x,.042,z+s*3.15,2.7,.074,.55,0x93826c);
  prism([x+s*4.19,.09,z-2.77],[x+s*4.19,3.39,z-2.77],.089,.103,0x4b524c);
  box(x+s*4.15,1.12,z-2.639,.262,.4,.28,0x575753)
 }
 box(x,5.167,z,.205,.19,7.21,0x8b442a);
 if(n%3!==1){surface(4,2);box(x+2.4,4.61,z-1,.61,1.78,.58,0xecdece);surface();box(x+2.4,5.51,z-1,.73,.159,.73,0x433b32)}
}
// Four foliage tiles. UVs stay on the curved fronds even when the camera moves.
function leafPanel(a,b,c,d,tile,col,y=0,Y=1,gain=1){
 
 const p=(point,u,v,f)=>pushPoint(point,col,gain*f,[(tile%2+.009+.982*u)*.5,(floor(tile/2)+.991-.982*v)*.5],29+tile);
 p(a,0,y,.6+.4*y);p(b,1,y,.6+.4*y);p(c,1,Y,.6+.4*Y);
 p(c,1,Y,.6+.4*Y);p(d,0,Y,.6+.4*Y);p(a,0,y,.6+.4*y)
}
function brush(x,z,w,h,tile,rot){
 const col=tile===2?0xacac9d:tile===1?0x9caa83:0x8c9b79;
 for(let i=0;i<(tile===2?2:3);i++){
  let a=rot+i*2.16,X=w*cos(a)*.5,Z=w*sin(a)*.5;
  leafPanel([x-X,-.044,z-Z],[x+X,-.044,z+Z],[x+X+.04,h,z+Z],[x-X+.04,h,z-Z],tile,col,0,1,.85+.13*cos(a))
 }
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
 for(let i=0;i<16;i++){
  let a=i*2.4+seed,l=3.1+.72*cos(i*13+seed),g=i/15*3.27-1.08;
  const tip=(f,w)=>[x+cos(a)*f*l-sin(a)*w,h+sin(f*3.02)*.84+g*f-f*f*.87,z+sin(a)*f*l+cos(a)*w];
  for(let j=0;j<6;j++){
   let f=j/6,q=(j+1)/6,w=l*.296;
   leafPanel(tip(f,-w),tip(f,w),tip(q,w),tip(q,-w),0,i<3?0x947859:0x7d925d,f,q,.81+.14*g+.06*sin(i*7.3+j*2.8))
  }
 }
 for(let i=0;i<5;i++)cone(x+.222*cos(i*2.4),h-.4,z+.222*sin(i*2.4),.154,.33,0x503a22,7,.108)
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
 box(0,-2.35,0,5800,.2,5800,0x16a8b4);
 for(let i=0;i<32;i++){
  let a=i*TAU/32,x=sin(a)*range(126,158),z=cos(a)*range(126,158);
  stone(x,-3,z,range(23,43),range(10,29),14);range(.1,6);range(-8,8)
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
 for(let [x,z] of [[34,35],[45,21],[32,23],[56,32],[-6,-17],[3,30],[-34,-5],[28,-8],[-8,-44],[20,52],[-53,27]])container(x,z,[0x914837,0x3e6261,0x485e70][floor(pr()*3)]);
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
 // Small clusters keep buildings and sight lines open.
 for(let i=0;i<(stats.touch?1470:2490);i++){
  let x=range(-77,77),z=range(-77,77);if(hypot(x,z)>76||crowded(x,z,.23)||inRoof(x,z))continue;
  if([0,1.97,-1.08].some(a=>x*sin(a)+z*cos(a)>0&&abs(x*cos(a)-z*sin(a))<2.57))continue;
  const rot=range(0,6.28),h=range(.111,.317);
  brush(x,z,h*2.07,h,2,rot);
  if(i%5===0)brush(x+.21,z-.28,h*2.6,h*1.36,2,rot+.41);
  if(i%18===0)brush(x+.14,z+.28,1.28,.72,1,rot)
 }
 for(const o of obstacles){
  if(o.kind!=='tree'&&o.kind!=='rock')continue;
  const a=range(0,6.28),r=range(.29,.6);
  brush(o.x+cos(a)*r,o.z+sin(a)*r,1.7,range(.53,1.27),pr()<.46?3:1,a);
  brush(o.x-sin(a)*r,o.z+cos(a)*r,.9,.52,2,a)
 }
 for(const {x,z} of buildings){
  for(let s of [-1,1])brush(x+3.21*s,z+3.54,1.59,.78,1,range(.1,6));
  for(let i=0;i<4;i++)brush(x+4.54,z-2.9+i*1.81,1.38,range(.55,1.28),i%2?1:3,range(.1,5))
 }
 staticGeo=vertices.subarray(0,offset);vertices=new Float32Array(630000);offset=0
}

