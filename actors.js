'use strict';
function actor(a){
 let {x,z,yaw:rot,alt}=a,own=a===me,d=dist(C,a),run=a.walk,step=sin(a.phase)*run,v=cos(rot),u=sin(rot),body=alt+.032+abs(step)*.055,fly=own&&mode==='drop',slide=a.boost>0;
 let dark=0x192632,pants=0x273545,cloth=own?0x146071:a.coat,scarf=own?0xff5a0f:0xfb2748,skin=own?0xb87344:0xb9754e;
 function p(i,j,k){
  if(fly){
   let a=flight.phase==='dive'?clamp(flight.time*5,0,1)*1.19:1.19*max(0,1-(flight.time-1.6)*3);
   let g=j-1,h=flight.roll*.22;j=1+g*cos(a)-k*sin(a);k=k*cos(a)+g*sin(a);
   g=i;i=i*cos(h)+(j-1)*sin(h);j=1+(j-1)*cos(h)-g*sin(h)
  }
  return [x+i*v+k*u,j+body,z-i*u+k*v]}
 function part(i,j,k,w,h,l,c){let q=p(i,j,k);box(q[0],q[1],q[2],w,h,l,c,rot)}
 function limb(a,b,w,c,h=w){prism(p(...a),p(...b),w,h,c)}
 disk(x-.13,.04,z-.06,.55,.39,0x536641,9);
 if(!own&&d>30){
  part(0,1.26,0,.59,.72,.39,cloth);part(0,1.77,0,.42,.48,.39,dark);part(0,1.74,.2,.35,.14,.1,0xff523d);part(0,1.53,0,.61,.17,.43,scarf);
  for(let k of [-1,1])limb([k*.14,.96,0],[k*.18,.08,k*step*.43],.22,pants);
  part(.29,1.33,.42,.16,.16,.87,dark);return
 }
 for(let k of [-1,1]){
  let s=step*k,leg=fly?k*.28:s*.43,jump=slide&&k===1?.34:0;
  let ankle=[k*.17,.125+max(0,-s)*.24+jump,leg-.12*abs(s)-.06],knee=[k*.17,.56+jump,.085+leg*.68];
  limb([k*.135,.97,0],knee,.235,pants,.26);limb(knee,ankle,.183,dark,.2);
  part(k*.17,knee[1],knee[2]+.084,.22,.21,.17,0x475466);
  part(k*.17,ankle[1],ankle[2]+.055,.24,.2,.39,dark);part(k*.17,ankle[1]-.091,ankle[2]+.055,.25,.061,.4,own?0xd75a18:0x101a24);
  part(k*.265,.78,leg*.32,.135,.22,.21,0x39404a)
 }
 part(0,.97,0,.51,.26,.36,pants);part(0,1.03,.01,.59,.115,.41,0x101c24);
 part(0,1.31,.04,.542,.54,.374,cloth);part(0,1.47,.06,.65,.22,.391,cloth);
 part(0,1.31,-.192,.448,.457,.155,dark);part(0,1.28,-.27,.35,.293,.09,0x2c4350);
 for(let k of [-1,1]){
  limb([k*.176,1.42,-.325],[0,1.3,-.329],.056,own?0xffefbb:0xf93249);
  part(k*.19,1.28,.23,.077,.48,.07,dark);
  let shoulder=[k*.316,1.492,.059],elbow=fly?[k*.56,1.68,0]:[k*.414,1.165,.265],hand=fly?[k*.52,1.99,0]:[.23+(k===1?.045:-.025),1.367,k===1?.47:.72];
  limb(shoulder,elbow,.209,cloth);limb(elbow,hand,.16,skin);
  part(k*.35,1.39,.109,.209,.066,.27,own?0xffac1f:0xf52e35);
  part(...hand,.179,.176,.19,dark)
 }
 part(0,1.6,.055,.49,.17,.45,scarf);part(.015,1.8,.065,.343,.385,.326,skin);
 if(own){
  part(.01,1.899,.013,.39,.22,.4,0x182333);part(.013,1.806,-.089,.361,.156,.193,0x152331);
  for(let n=-2;n<=2;n++)limb([n*.076,1.938,.14],[n*.09+.037,2.03+cos(n)*.045,-.115],.105,n===1?0xe2e5db:0x1b2435);
  let a=p(-.09,1.635,-.13),b=p(-.318,1.54+.077*sin(t*7),-.43),e=p(-.47+.14*sin(t*8),1.4+.138*cos(t*7),-.7-.24*run);
  quad(a,add(a,[0,-.158,0]),add(b,[0,-.15,0]),b,scarf);
  quad(b,add(b,[0,-.15,0]),add(e,[0,-.095,0]),e,0xef380f);
 }else{part(0,1.88,.074,.428,.33,.439,dark);part(0,1.8,.3,.39,.093,.055,0xff4931);part(0,1.99,.063,.17,.16,.46,scarf)}
 if(!fly){
  let kick=a.flash>0?.06:0;
  part(.259,1.448,.511-kick,.15,.184,.726,dark);part(.259,1.486,.65-kick,.164,.112,.54,own?0xf6e7bf:0x91565a);part(.259,1.42,.87-kick,.089,.094,.552,dark);
  part(.259,1.56,.48-kick,.125,.098,.195,0x1f2832);part(.259,1.47,.97-kick,.14,.107,.12,scarf);
  if(a.flash>0){part(.259,1.44,1.23,.22,.22,.27,0xffce3a);part(.259,1.44,1.48,.13,.13,.57,0xfffdda)}
 }
 if(slide)for(let k of [-1,1]){trig(p(0,1.28,-.3),p(k*1.6,1.56,-1.6),p(k*.7,1.23,-1.24),0xffab16);trig(p(0,1.25,-.3),p(k*1.2,1.25,-1.68),p(k*.53,1,-1.34),0xff6330)}
 if(fly&&flight.phase==='canopy'){
  const open=clamp((flight.time-1.6)*4.5,.03,1);
  for(let i=-4;i<=4;i++){
   let xx=i*.62*open,yy=2.28+(2.87-i*i*.063)*open;
   let color=abs(i)===4?0xffdd77:abs(i)===2?0x1c3848:0xf46c18;
   const point=(j,y,z)=>p(xx+j*open,yy+y*open,z*open);
   for(let k of [-1,1]){
    quad(point(-.326,0,k),point(.326,0,k),point(.326,.17,0),point(-.326,.17,0),color,k>0?.9:1.14);
    quad(point(-.326,0,k),point(.326,0,k),point(.31,-.23,k*.86),point(-.31,-.23,k*.86),color,.73)
   }
   if(i%2===0)limb([Math.sign(i)*.53,1.98,0],[xx,yy,.25],.018,0xe4decf);
  }
 }
}
function transport(){
 const a=me.yaw,u=sin(a),v=cos(a),bank=.046*sin(flight.time*2),orange=0xff7027,ink=0x203744,white=0xe5ebe7;
 function p(i,j,k){return [me.x+i*v+k*u,me.alt+j+bank*i,me.z-i*u+k*v]}
 function beam(x,y,w,h,c){prism(p(...x),p(...y),w,h,c)}
 beam([0,0,-3.2],[0,0,3.2],2.41,1.98,ink);
 beam([0,.84,-2.2],[0,.84,2.6],2.23,.66,white);
 beam([0,.4,2.6],[0,.22,4.6],1.86,1.17,0x3b8193);
 beam([0,.18,-5.8],[0,.05,-3.2],1.48,1.32,orange);
 for(let k of [-1,1]){
  beam([0,.5,.9],[k*7.3,.45,-.44],2.12,.35,white);
  beam([k*6,.5,-.18],[k*7.76,.84,-.54],2.18,.42,orange);
  beam([k*1.24,.08,-3.1],[k*1.24,.08,2.5],.15,.33,orange);
  beam([0,.65,-4.76],[k*3.42,.88,-5.41],1.22,.21,ink);
  beam([k*2.32,.85,-5.07],[k*2.94,2.6,-5.68],1.18,.19,orange);
  for(let j of [3,5.52]){
   beam([j*k,.28,-1.44],[j*k,.28,1.77],.82,.87,ink);
   beam([j*k,.28,1.44],[j*k,.28,1.83],.89,.91,orange);
   const ax=t*42+j;
   for(let q=0;q<3;q++){
    let r=ax+TAU*q/3;
    beam([j*k,.28,1.91],[j*k+cos(r)*1.65,.28+sin(r)*1.65,1.91],.12,.13,ink)
   }
  }
  for(let j=0;j<4;j++)beam([k*7.08,.76,-1.31-j*2.16],[k*7.12,.72,-2.93-j*2.16],.047,.05,0xe2fcff)
 }
}
function landingBeacon(){
 const a=flight.target;
 for(let i=0;i<32;i++){
  const point=(n,h)=>[a.x+5.5*cos(n*TAU/32),h,a.z+5.5*sin(n*TAU/32)];
  prism(point(i,.17),point(i+1,.17),.38,.2,i%4?0xffbe12:0xffffff);
  if(i%4===0)prism(point(i,.2),point(i,1.6+.68*sin(t*4)),.13,.13,0xffd935)
 }
 cone(a.x,3.2+.4*cos(4*t),a.z,1,-1.6,0xffcc0a,4)
}
function buildFrame(){
 vertices=[];
 let plane=mode==='drop'&&flight.phase==='plane';
 if(plane)transport();
 if(mode==='drop')landingBeacon();
 for(let a of fighters)if(a.hp>0&&(!a.human||(!plane&&C.near===false))&&dist(C,a)<98)actor(a);
 for(let q of drops){
  if(dist(me,q)>49)continue;
  let y=.5+.092*sin(t*3+q.z),c=lootColors[q.kind];
  disk(q.x,.04,q.z,.53,.53,0x536b48);box(q.x,y,q.z,.65,.56,.65,0x273742,t);
  box(q.x,y+.18,q.z,.685,.09,.685,c,t);box(q.x,y-.21,q.z,.685,.067,.685,c,t);
  box(q.x,y+.305,q.z,.15,.049,.61,c,t);box(q.x,y+.305,q.z,.61,.05,.15,c,t);
  cone(q.x,y+.85,q.z,.15,-.27,c,4)
 }
 for(let b of shots)prism(b.a,b.b,.024,.024,b.col);
 for(let p of sparks){box(p.x,p.y,p.z,p.r,p.r,p.r,p.c,p.life*5)}
 for(let j=0;j<108;j++){
  let a=j/108*TAU,b=(j+1)/108*TAU;
  let v=(ang,h)=>[ring.x+sin(ang)*ring.r,h,ring.z+cos(ang)*ring.r];
  prism(v(a,.08),v(b,.08),.16,.16,0x1fe6ff);
  if(j%3===0)prism(v(a,.05),v(a,7+3*sin(t+j)),.055,.055,0x41d5ff);
  if(j%2===0)prism(v(a,2.4+.42*sin(t*2)),v(b,2.4+.42*sin(t*2)),.046,.046,0x6cefff)
 }
}

