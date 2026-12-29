/* Stormdrop • lightweight flat-shaded scene builder */
'use strict';
const $=id=>document.getElementById(id),TAU=Math.PI*2,{sin,cos,atan2,hypot,min,max,abs,floor,sqrt}=Math,PI=Math.PI;
const clamp=(n,a,b)=>max(a,min(b,n)), lerp=(a,b,t)=>a+(b-a)*t,angle=a=>atan2(sin(a),cos(a));
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z),rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[floor(rand(0,a.length))];
let world=$('world'),hud=$('hud'),ui=hud.getContext('2d'),W=0,H=0,dp=1,F,C={x:0,y:3,z:0,yaw:0,pitch:0},right,up,forward;
let gl,program,buffer,fallback,staticGeo,dynamicGeo,vertices=[],sceneBuffer;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,n)=>[a[0]*n,a[1]*n,a[2]*n],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(hypot(...a)||1));
function view(){
 let s=sin(C.yaw),c=cos(C.yaw),v=sin(C.pitch),w=cos(C.pitch);
 right=[c,0,-s];up=[-s*v,w,-c*v];forward=[s*w,v,c*w];F=H*(W/H<1?.71:.88)*(C.zoom||1);
}
function project(x,y,z){
 const v=[x-C.x,y-C.y,z-C.z],d=dot(v,forward);
 if(d<.17)return null;
 return {x:W/2+F*dot(v,right)/d,y:H/2-F*dot(v,up)/d,d,k:F/d}
}
function trig(a,b,c,color,shade=1){
 let r=(color>>16)*shade/255,g=((color>>8)&255)*shade/255,m=(color&255)*shade/255;
 for(let p of [a,b,c])vertices.push(p[0],p[1],p[2],r,g,m);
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
function initRenderer(){
 gl=world.getContext('webgl',{alpha:true,antialias:true,powerPreference:'high-performance',premultipliedAlpha:false});
 if(!gl){fallback=world.getContext('2d');return}
 let compile=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 let vs=compile(gl.VERTEX_SHADER,`precision highp float;
 attribute vec3 p,col; uniform vec3 eye,rt,up,fw; uniform vec2 scale; varying vec3 tint;
 void main(){vec3 v=p-eye;float d=dot(v,fw);
 gl_Position=vec4(dot(v,rt)*scale.x,dot(v,up)*scale.y,d*1.00065-.255,d);
 float fog=smoothstep(15.,195.,length(v));tint=mix(col,vec3(.75,.87,.89),fog*.68);}`);
 let fs=compile(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`);
 program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.depthFunc(gl.LEQUAL);
 sceneBuffer=gl.createBuffer();buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sceneBuffer);gl.bufferData(gl.ARRAY_BUFFER,staticGeo,gl.STATIC_DRAW);
}
function render(){
 dynamicGeo=new Float32Array(vertices);vertices=[];
 if(!gl){softRender();return}
 gl.viewport(0,0,world.width,world.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 for(let [name,value] of [['eye',[C.x,C.y,C.z]],['rt',right],['up',up],['fw',forward]])gl.uniform3fv(gl.getUniformLocation(program,name),value);
 gl.uniform2f(gl.getUniformLocation(program,'scale'),2*F/W,2*F/H);
 for(let [b,geo] of [[sceneBuffer,staticGeo],[buffer,dynamicGeo]]){
  gl.bindBuffer(gl.ARRAY_BUFFER,b);if(b===buffer)gl.bufferData(gl.ARRAY_BUFFER,geo,gl.DYNAMIC_DRAW);
  for(let [n,off] of [['p',0],['col',12]]){let a=gl.getAttribLocation(program,n);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,off)}
  gl.drawArrays(gl.TRIANGLES,0,geo.length/6)
 }
}
// Painter's algorithm on devices without a hardware 3D context.
function softRender(){
 let ctx=fallback;ctx.setTransform(world.width/W,0,0,world.height/H,0,0);ctx.clearRect(0,0,W,H);let list=[];
 ctx.fillStyle='#82c6ad';ctx.fillRect(0,H/2+F*Math.tan(C.pitch),W,H);
 for(let v of [staticGeo,dynamicGeo])for(let i=0;i<v.length;i+=18){
  let a=project(v[i],v[i+1],v[i+2]);if(!a||a.d>96)continue;
  let b=project(v[i+6],v[i+7],v[i+8]),c=project(v[i+12],v[i+13],v[i+14]);if(!b||!c||max(a.x,b.x,c.x)<0||min(a.x,b.x,c.x)>W||min(a.y,b.y,c.y)>H||max(a.y,b.y,c.y)<0)continue;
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
 obstacle(x,z,1.75,1.7,h);disk(x-.25,.022,z-.14,1.7,1.25,0x6c7749);
 for(let i=0;i<h-.01;i+=1.4){box(x,i+.7,z,1.7,1.38,1.66,c);
 for(let a of [-1,1])box(x+a*.57,i+.7,z,.105,1.42,1.7,0x353f46);
 for(let a of [-1,1])box(x,i+.67,z+a*.839,.6,.36,.025,0xfce3a5)}
}
function container(x,z,c){
 obstacle(x,z,6,2.7,2.65,'cargo');box(x,.017,z,7.5,.022,3.5,0x62704d);
 box(x,1.33,z,6,2.63,2.7,c);
 for(let i=0;i<10;i++)box(x-2.7+.6*i,1.3,z,.13,2.44,2.78,c);
 for(let s of [-1,1]){
 box(x+s*3.01,1.3,z,.11,2.6,.095,0x253441);box(x+1.6,1.53,z+s*1.408,1.45,.67,.03,0xecebc8);box(x+1.6,1.53,z+s*1.43,.93,.18,.03,c)
 }
 for(let y of [.12,2.6])box(x,y,z,6.15,.16,2.87,0x35444a)
}
function hut(x,z,c){

 buildings.push({x,z});box(x-.5,.017,z-.35,10,.025,7.9,0x6d774a);
 box(x,.03,z,8,.06,6,0x827864);
 for(let i=-3;i<=3;i++)box(x+i,.062,z,.025,.012,6,0x63594d);
 box(x,3.82,z,8,.13,6,0x594935);
 for(let s of [-1,1]){
  let end=z+s*2.86;
  obstacle(x+s*3.85,z,.3,6,3.93,'hut');
  box(x+s*3.85,1.96,z,.3,3.92,6,c);box(x+s*3.85,.57,z,.34,1.08,6,0x557377);
  box(x,3.36,end,2.66,1.12,.27,c);box(x,2.82,end,2.73,.22,.48,0xffac22);
  for(let sign of [-1,1]){
   let X=x+sign*2.6;
   obstacle(X,end,2.6,.27,3.92,'hut');
   box(X,1.96,end,2.6,3.92,.27,c);box(X,.58,end,2.6,1.1,.33,0x53777a);
   box(x+sign*1.31,1.41,end,.16,2.82,.4,0x313d44);
   box(X,1.94,z+s*3.03,1.54,1.11,.1,0xf4dbaf);
   box(X,1.94,z+s*3.1,1.31,.88,.08,0x234758);
   box(x+s*4.06,2.1,z+sign*1.56,.08,1.12,1.24,0x214759)
  }
  box(x+s*2.6,3.65,z,.14,.12,5.65,0xffdf94);
  trig([x-4,3.9,z+s*3],[x+4,3.9,z+s*3],[x,5.38,z+s*3],c);
  prism([x,5.4,z-3.54],[x,5.4,z+3.54],.23,.32,0x4d4741)
  quad([x,5.45,z-3.5],[x,5.45,z+3.5],[x+s*4.68,3.8,z+3.5],[x+s*4.68,3.8,z-3.5],s===1?0xc3603b:0x9d4537)
  box(x+s*4.58,3.77,z,.25,.23,7,0x69433a)
 }
 box(x+2.4,5,z-1,.6,2,.5,0x695357)
}
function palm(x,z,h){
 obstacle(x,z,.6,.6,h,'tree');disk(x-.28,.018,z-.15,1.46,1.16,0x677f4a);
 let lean=range(-1.25,1.25);
 cone(x,0,z,.39,h,0x745036,7,.21,1,lean);
 x+=lean;
 for(let i=0;i<10;i++){
  let a=TAU*i/10+.13*pr(),l=range(2.4,4.5),r=[cos(a),0,sin(a)],s=[-sin(a),0,cos(a)],base=[x,h,z],middle=add(add(base,mul(r,l*.55)),[0,range(.5,1.65),0]),end=add(add(base,mul(r,l)),[0,range(-1.6,.65),0]),c=[0x33805a,0x499647,0x5d9f43,0x247453,0x96b541][i%5];
  for(let b of [-1,1]){let j=add(add(middle,mul(s,b*.61)),[0,-.48,0]);trig(base,middle,j,c,b===1?.78:1);trig(middle,j,end,c,b===1?.92:1.14)}
 }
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
 vertices=[];terrSeed=77;obstacles=[];buildings=[];
 box(0,-2.35,0,550,.2,550,0x16a8b4);
 for(let i=0;i<32;i++){
  let a=i*TAU/32,x=sin(a)*range(126,158),z=cos(a)*range(126,158);
  cone(x,-3,z,range(14,36),range(14,53),i%2?0x538a91:0x46748a,6,range(.1,6),1,range(-8,8))
 }
 const N=110,rad=(i,n)=>{let a=i*TAU/N,d=shore(a)+n;return [sin(a)*d,n> -4?max(-2.1,(-n-4)*.25):0,cos(a)*d]};
 for(let i=0;i<N;i++)for(let j of [-14,-9,-4,0,3]){
  let k=j===0?3:j===3?8:j+5;if(j===-4)k=0;
  quad(rad(i,j),rad(i+1,j),rad(i+1,k),rad(i,k),j===-14?0xa5bc67:j===3?0xeae4bf:0xf1ce83,.92+.08*pr())
 }
 for(let x=-84;x<84;x+=6)for(let z=-84;z<84;z+=6){
  if(hypot(x+3,z+3)>shore(atan2(x+3,z+3))-9)continue;
  let c=[0x94b95a,0x90b356,0x8caf59,0x96b65f][floor(pr()*4)];
  quad([x,-.01,z],[x+6,-.01,z],[x+6,-.01,z+6],[x,-.01,z+6],c)
 }
 disk(0,-.022,0,85,85,0x99b665,80);
 for(let a of [0,1.97,-1.08]){
  let r=[sin(a),0,cos(a)],w=[cos(a)*2.65,0,-sin(a)*2.65],o=[0,.004,0],d=add(o,mul(r,71));
  quad(add(o,w),sub(o,w),sub(d,w),add(d,w),0xc9ae74);
 }
 radio(-51,41);radio(43,-50);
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
   let r=range(1,2.7),h=r*range(.75,1.35);obstacle(x,z,r*1.64,r*1.64,h,'rock');cone(x,0,z,r,h,0x727d74,7,r*.58,1,.17);disk(x-.5,.02,z,1.32*r,1.06*r,0x607445)
  }else if(i%2||d>56)palm(x,z,range(5.5,9.6));
  else{obstacle(x,z,.6,.6,6,'tree');box(x,1.6,z,.45,3.2,.45,0x6e4536);disk(x-.6,.018,z,2.45,1.8,0x697f46);cone(x,2,z,2.8,3.6,0x287256,7);cone(x,4,z,2.25,3.6,0x3d8952,7);cone(x,6,z,1.55,3.5,0x60a14c,7)}
 }
 for(let i=0;i<1250;i++){
  let x=range(-77,77),z=range(-77,77);if(hypot(x,z)>76)continue;
  let r=range(.18,.54);
  for(let j of [-1,1])trig([x-.11,.01,z],[x+.11,.01,z],[x+r*.55*j,r,z+.07],i%3?0x638f39:0xc2d259)
 }
 staticGeo=new Float32Array(vertices);vertices=[]
}

