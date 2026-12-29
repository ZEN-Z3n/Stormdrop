'use strict';
// Posed in metres. The same skeleton drives the pilot carousel, rivals, flight and ground movement.
const pilots=['Rook','Sahil','Arin'];
function actor(a,studio=false){
 const own=studio||a===me, look=own?stats.pilot:(a.id%3),distance=dist(C,a),hi=own||distance<8,mid=hi||distance<19;
 const sides=own?(gl?16:10):hi?10:mid?8:6, faceN=own&&gl?32:sides;
 const {x,z,yaw,alt}=a,fly=!studio&&own&&mode==='drop',slide=a.boost>0;
 const run=fly||slide?0:a.walk,phase=a.phase,cycle=sin(phase),breath=sin(t*2.24+a.id);
 const skin=[0xbc805a,0xc58a64,0x975d42][look],pants=look===2?18:16,cloth=10+look,hair=17,boot=0x302a24;
 const c=cos(yaw),s=sin(yaw),bank=fly?flight.roll*.27:0;
 const diving=fly?(flight.phase==='dive'?clamp(flight.time*4,0,1):max(0,1-(flight.time-1.6)*3)):0,roll=diving*1.14;
 const recoil=clamp(a.flash/.073,0,1),reload=a.reloading>0?sin(PI*clamp(a.reloading/gun().reload,0,1)):0,aid=a.heal>0?sin(PI*a.heal/1.5):0;
 const footDir=studio?0:a.travel||0,dx=sin(footDir),dz=cos(footDir);
 const bob=run*(.026*cos(phase*2)+.012),lift=slide?-.155:fly?-.096:0;
 const pelvis=.957+bob+lift,lean=studio?.018:.056+.099*run+(slide?.19:0)+.016*recoil;
 const hipShift=.021*cycle*run+(studio?.026:0),swing=run*cycle*.091;
 const neckY=pelvis+.59+.006*breath,skullZ=lean+.023+recoil*.006;
 const collar=look===1?0xc7a45b:look===2?0xa24243:0xea6c23;
 const light=studio?[.69,.54,-.49]:[.587,.733,.38];
 const localSun=[light[0]*c-light[2]*s,light[1],light[0]*s+light[2]*c];
 const localEye=unit([(C.x-x)*c-(C.z-z)*s,C.y-alt-1.23,(C.x-x)*s+(C.z-z)*c]);
 function p(i,j,k){
  if(fly){
   let h=j-1;j=1+h*cos(roll)-k*sin(roll);k=k*cos(roll)+h*sin(roll);
   let b=i;i=b*cos(bank)+(j-1)*sin(bank);j=1+(j-1)*cos(bank)-b*sin(bank)
  }
  return [x+i*c+k*s,j+alt+.018,z-i*s+k*c]
 }
 function lit(n,gain=1){
  let diffuse=dot(n,localSun),rim=1-abs(dot(n,localEye));
  return gain*(.79+.17*n[1]+.4*max(0,diffuse)+.105*diffuse+.22*rim*rim*max(0,diffuse+.24))
 }
 function linePart(u,v,w,h,tint){prism(p(...u),p(...v),w,h,tint)}
 function skinTri(A,B,D,id,tint,back=false){
  for(let pt of [A,B,D])pushPoint(pt[0],tint,pt[1],back?pt[3]:pt[2],id)
 }
 function stitch(lower,upper,id,col,rev=id){
  for(let j=1;j<lower.length;j++){
   let back=j>(lower.length-1)*.25&&j<=(lower.length-1)*.75,m=back?rev:id;if(back&&id>0&&id<4)m=0;
   skinTri(lower[j-1],lower[j],upper[j],m,back&&id>0&&id<4?skin:col,back);skinTri(lower[j-1],upper[j],upper[j-1],m,back&&id>0&&id<4?skin:col,back)
  }
 }
 // Horizontal contours, UV projection for front and back, and smooth per-vertex illumination.
 function loft(rows,id,col,n=sides,back=id,warp=null,gain=1){
  let last;
  for(let i=0;i<rows.length;i++){
   let [y,w,r,oz=0,ox=0,V=1-i/(rows.length-1)]=rows[i],row=[];
   let a=rows[max(0,i-1)],b=rows[min(i+1,rows.length-1)];
   for(let j=0;j<=n;j++){
    let rad=j*TAU/n,sa=sin(rad),ca=cos(rad);
    let P=[ox+w*sa,y,oz+r*ca],uv=[.5-sa*.46,V],rev=[.5+sa*.46,V];
    if(warp)warp(P,uv,rev,sa,ca,i,rad);
    let upSlope=clamp(((a[1]-b[1])*sa*sa+(a[2]-b[2])*ca*ca)/max(.003,b[0]-a[0]),-2.8,2.8);
    row.push([p(...P),lit(unit([sa,upSlope,ca]),gain),uv,rev])
   }
   if(last)stitch(last,row,id,col,back);last=row
  }
 }
 // Local section perpendicular to a bone. Radius values give a tapered muscle or folded fabric profile.
 function tube(A,B,profile,col,id=0,n=sides,ratio=1,uvScale=1,uvStart=0,gain=1){
  let vec=sub(B,A),axis=unit(vec),r1=unit(cross(axis,abs(axis[2])>.88?[0,1,0]:[0,0,1])),r2=cross(axis,r1),last;
  let len=max(.0001,hypot(...vec));
  for(let i=0;i<profile.length;i+=2){
   let h=profile[i],r=profile[i+1],P=add(A,mul(vec,h)),row=[];
   let lo=max(0,i-2),up=min(profile.length-2,i+2),slope=(profile[lo+1]-profile[up+1])/max(.001,(profile[up]-profile[lo])*len);
   for(let j=0;j<=n;j++){
    let theta=TAU*j/n,sa=sin(theta),ca=cos(theta),out=add(mul(r1,sa),mul(r2,ca*ratio)),Q=add(P,mul(out,r));
    let uv=[.5+.41*sa,clamp(uvStart+uvScale*h,.02,.98)];
    row.push([p(...Q),lit(unit(add(out,mul(axis,slope))),gain),uv,uv])
   }
   if(last)stitch(last,row,id,col);last=row
  }
 }
 function oval(x,y,z,w,h,r,col,id=0,n=8){
  tube([x,y-h,z],[x,y+h,z],[0,.001,.18,w*.76,.49,w,.82,w*.76,1,.001],col,id,n,r/w)
 }
 function joint(a,b,via,length){
  let axis=unit(sub(b,a)),mid=mul(add(a,b),.5),bend=unit(sub(via,mul(axis,dot(axis,via))));
  return add(mid,mul(bend,sqrt(max(.001,length*length-dot(sub(b,a),sub(b,a))*.25))))
 }
 if(!studio&&!fly&&!gl){
  let shade=0x344026;
  surface(7,2.7);disk(x-.08,.081,z-.055,.37,.23,0x89868a,12);surface();
  for(let i of [-1,1]){let A=p(i*.11,.064,.01),B=add(A,[-.69,0,-.42]);prism(A,B,.15,.008,shade)}
 }
 const darkCloth=look===2?0xe9e3d8:0xe2e8eb;
 loft([[pelvis-.107,.095,.071,0,hipShift],[pelvis-.043,.17,.133,0,hipShift],[pelvis+.064,.16,.12,.006,hipShift],[pelvis+.108,.136,.099,0,hipShift]],pants,darkCloth,sides,pants,null,.86);
 for(let k of [-1,1]){
  let stride=cycle*run*k,air=max(0,k*cos(phase))*run;
  let hip=[k*.096+hipShift,pelvis,.006+k*swing*.24];
  let ankle=[k*(studio?.165:.136)+dx*stride*.376,.104+air*.245,studio?k*.093-.05:k*.074+dz*stride*.376-air*.17];
  if(fly)ankle=[k*(.19+.03*sin(3*t)),.14+.11*(k+1),-.13+k*.22+.06*cos(t*5)];
  if(slide)ankle=[k*.144,k===1?.31:.115,k===1?.19:-.44];
  let knee=joint(hip,ankle,[k*.19,0,1],.449);
  const thigh=mid?[-.09,.073,.07,.102,.24,.105,.47,.094,.73,.08,.82,.084,1.06,.069]:[-.1,.096,.38,.104,1.06,.068];
  const shin=mid?[-.1,.068,.02,.078,.13,.072,.23,.079,.47,.072,.74,.054,.8,.059,.95,.048]:[-.09,.068,.3,.079,1,.047];
  tube(hip,knee,thigh,darkCloth,pants,sides,.99,.78,.08);
  tube(knee,ankle,shin,darkCloth,pants,sides,1.09,.52,.38);
  if(mid){
   let pocket=add(mul(hip,.52),mul(knee,.48));pocket[0]+=k*.075;
   tube(add(pocket,[0,.082,0]),add(pocket,[0,-.08,0]),[0,.012,.09,.04,.25,.037,.89,.04,1,.013],darkCloth,pants,8,1.82,.55,.12);
   tube(add(knee,[0,.068,.057]),add(knee,[0,-.075,.053]),[0,.032,.24,.066,.76,.058,1,.025],0x454441,0,8,.56);
   tube(ankle,add(ankle,[0,.105,0]),[-.32,.063,.74,.066,.85,.071,1,.059],boot,0,10,1.13)
  }
  let sole=[ankle[0]+k*.019,ankle[1]-.043,ankle[2]+.055],front=add(sole,[k*.035,-.012,.144]),heel=add(sole,[-k*.019,.005,-.12]);
  tube(heel,front,[0,.035,.09,.062,.5,.072,.87,.069,1,.04],boot,0,mid?10:6,.77);
  if(mid)linePart(add(heel,[0,-.042,0]),add(front,[0,-.034,0]),.122,.026,0x18191a);
  if(hi)for(let j=0;j<4;j++){
   let q=add(ankle,[k*.014,.039-j*.012,.05+j*.022]);linePart(add(q,[-.04,0,0]),add(q,[.04,0,.011]),.009,.01,0x5e5549)
  }
 }
 // A spine tilt, shoulder counter-rotation and breathing keep the rifle connected to the torso.
 const twist=(studio?.11:0)+swing,spine=(f)=>hipShift*(1-f)+.007*sin(phase)*run*f;
 let bounds=[[.046,.159,.117],[.087,.168,.124],[.13,.166,.12],[.158,.176,.122],[.204,.167,.116],[.285,.18,.129],[.366,.202,.148],[.417,.212,.146],[.47,.224,.126],[.51,.204,.104],[.551,.129,.085],[.571,.071,.068]];
 if(!mid)bounds=bounds.filter((b,i)=>[0,4,7,9,11].includes(i));
 let rows=bounds.map(([h,w,d])=>[pelvis+h+breath*h*.009,w,d+.004*breath,lean*h/.57,spine(h/.57),.98-(h-.046)*1.78]);
 loft(rows,cloth,0xfffbf7,sides,cloth+3,(q,front,back,sa,ca,i)=>{
  q[2]+=sa*twist*rows[i][1];front[0]=.5-.408*sa;back[0]=.5+.435*sa
 },1.055);
 if(mid){
  loft([[pelvis+.06,.169,.132,.012,hipShift],[pelvis+.114,.167,.126,.014,hipShift]],0,0x251e19);
  linePart([-.042+hipShift,pelvis+.09,.144],[.042+hipShift,pelvis+.09,.144],.028,.052,0x928268);
  for(let i of [-1,1])linePart([i*.151+hipShift,pelvis+.13,-.046],[i*.153+hipShift,pelvis+.031,-.042],.071,.109,0x393835)
 }
 tube([0,neckY-.092,lean],[0,neckY+.088,skullZ],[0,.087,.4,.068,1,.063],skin,0,sides,1.04);
 if(mid){
  let trim=look===1?0x324b3f:look===2?0x632832:0x272831;
  loft([[neckY-.068,.129,.106,lean],[neckY-.035,.101,.096,lean],[neckY-.016,.091,.087,lean]],0,trim);
  if(hi)loft([[neckY-.028,.101,.094,lean],[neckY-.02,.1,.093,lean]],0,look===1?0xc3a66c:0x2a2826);
 }
 const chin=neckY+.003,headX=studio?.003:fly?0:.044;
 const headAngle=studio?-.19+.117*sin(t*1.22):-.07+.038*cycle*run;
 const headZ=skullZ+.019,headTilt=studio?sin(1.95*t)*.035:fly?.035:(a.pitch||0)*.52+.062*recoil;
 function swivel(q){
  let i=q[0]-headX,k=q[2]-headZ,j=q[1]-chin-.125;
  q[0]=headX+i*cos(headAngle)+k*sin(headAngle);
  q[2]=headZ+k*cos(headAngle)-i*sin(headAngle)-j*sin(headTilt);
  q[1]+=k*sin(headTilt);return q
 }
 let contours=mid?[[0,.028,.039,.049,.968],[.011,.051,.068,.028,.933],[.041,.078,.087,.015,.84],[.077,.091,.099,.005,.736],[.103,.097,.101,.003,.656],[.124,.10,.105,0,.587],[.143,.098,.097,0,.528],[.164,.098,.104,.002,.452],[.19,.095,.108,.001,.365],[.23,.091,.092,-.005,.239],[.26,.064,.056,-.005,.12],[.269,.018,.022,0,.07]]:[[0,.053,.08,.015,.94],[.108,.1,.11,0,.55],[.195,.098,.107,0,.32],[.248,.06,.062,0,.145]];
 const headRows=contours.map(([h,w,r,off,v])=>[chin+h,w,r,headZ+off,headX,v]);
 loft(headRows,look+1,0xfff6ed,faceN,0,(q,uv,rev,sa,ca,i)=>{
  const h=contours[i][0],u=sa*min(1,h*12+.62);
  uv[0]=.5-u*.252;uv[1]-=look===0?0:look===1?.027:.05;
  if(ca>0){q[2]+=.024*Math.exp(-sa*sa*38)*Math.exp(-((h-.105)**2)/.00124);q[2]+=.012*abs(sa)*ca}
  swivel(q)
 },1.065);
 // Cover the rear hemisphere and taper the hairline into a short fade.
 if(mid){
  for(let k of [-1,1])oval(...swivel([headX+k*.098,chin+.106,headZ-.005]),.019,.036,.019,skin,0,8);
 }
 const short=look!==1;
 let hairRows=[[.066,.089,.107],[.11,.105,.118],[.184,.107,.12],[.22,.117,.128],[.267,.107,.109],[.291,.081,.081],[.302,.004,.004]];
 if(!mid)hairRows=hairRows.filter((v,i)=>![1,3,5].includes(i));
 loft(hairRows.map(([h,w,r],i)=>[chin+h,w,r,headZ-.009,headX,1-i/(hairRows.length-1)]),hair,0xb7a9a1,sides,hair,(q,u,v,sa,ca,i,r)=>{
  let f=i/(hairRows.length-1),edge=max(0,ca);
  q[1]+=(1-f)*(.14*edge+.056*sa*sa)+.006*sin(7*r+1.5*f);
  q[2]+=.014*ca*edge;
  if(!short){q[0]+=sa*.034;q[1]-=(1-f)*.209*max(0,1-1.75*edge);q[2]-=.027*(1-f)}
  else if(look===2){q[1]-=.046*f;q[0]=headX+(q[0]-headX)*.903;q[2]-=.025*edge}
  else {q[0]+=.014*f;q[1]-=.008*f}
  swivel(q)
 });
 if(hi){
  let count=look===2?13:look===1?16:13;
  for(let j=0;j<count;j++){
   let w=(j/(count-1)-.5)*1.9;
   if(look===0){
    let b=swivel([headX+.097*w,chin+.212+.009*cos(j*4),headZ+.094*(1-w*w*.66)]);
    let v=swivel([headX+.105*w+.032,chin+.294-.035*w*w+.008*sin(23*j),headZ+.021]);
    tube(b,v,[0,.008,.32,.024,.72,.026,1,.003],0x9f9386,hair,7,1.56)
   }else if(look===1){
    let r=1.06+j*4.12/(count-1);
    let b=swivel([headX+.115*sin(r),chin+.197,headZ+.102*cos(r)]),v=[headX+.15*sin(r),chin-.075+.025*sin(j*5),headZ+.14*cos(r)-.067-.018*run*sin(phase+j)];
    tube(b,v,[0,.018,.42,.032,.76,.027,1,.003],0xaba09c,hair,7,1.13)
   }else{
    let b=swivel([headX+w*.091,chin+.216+.034*(1-w*w),headZ+.084-.037*w*w]),m=swivel([headX+.092*w,chin+.288-.042*w*w,headZ-.029]),v=swivel([headX+.054*w,chin+.152,headZ-.124]);
    tube(b,m,[0,.009,.4,.014,1,.014],0x958c87,hair,6);
    tube(m,v,[0,.014,.68,.012,1,.011],0x958c87,hair,6);
    tube(v,[v[0]+.029*w,v[1]-.213+.036*sin(j*3),v[2]-.043-.021*sin(phase+j)*run],[0,.012,.74,.009,1,.003],0x756760,hair,6)
   }
  }
 }
 let low=studio?.98:fly?0:clamp(.38*run+.81*reload+aid+.42*Number(slide),0,1);
 if(own&&zoom&&!studio)low=0;
 const grip=[.154-low*.042,pelvis+.425-.241*low,lean+.341-.035*low-.029*recoil];
 const ang=-(studio?1.18:low*.95),pitch=studio?-.32:(own?a.pitch*.64:0)-.25*low+.27*reload+.084*recoil;
 const rail=[sin(ang)*cos(pitch),sin(pitch),cos(ang)*cos(pitch)],side=[cos(ang),0,-sin(ang)],rise=cross(rail,side);
 function gunPoint(x,y,z){return add(grip,add(mul(side,x),add(mul(rise,y),mul(rail,z))))}
 for(let k of [-1,1]){
  let shoulder=[k*.205,pelvis+.477+breath*.008,lean*.87+twist*k*.185];
  let hand=k===1?grip:gunPoint(-.026,.018,.268-.182*reload);
  if(k<0)hand[1]-=.075*reload;
  if(aid>0)hand=add(mul(hand,1-aid),mul([-.073+sin(t*16)*.061,pelvis+.271+k*.054,lean+.189],aid));
  if(fly)hand=[k*(.47+.375*diving),pelvis+1.004-diving*.715,.05+diving*.018];
  let elbow=joint(shoulder,hand,[k*.54,-.96,-.4],.334);
  if(fly)elbow=add(mul(add(shoulder,hand),.5),[.093*k,.018,-.1]);
  let sleeve=look===0?.59:.94;
  if(look===0)tube(shoulder,elbow,[.39,.075,.63,.078,.86,.056,1.04,.055],skin,0,sides,.98);
  tube(shoulder,elbow,mid?[-.205,.017,-.122,.068,.057,.091,.18,.094,sleeve-.084,.078,sleeve,.08,sleeve+.03,.064]:[-.13,.062,.18,.09,sleeve+.04,.068],look===0?0xc8bdac:look===1?0x89c989:0xff8578,16,sides,1.08,.55,.29,look===2?1.34:1.08);
  if(mid){
   tube(shoulder,elbow,[sleeve-.095,.079,sleeve-.057,.084,sleeve+.013,.081],look===1?0xac8a49:look===2?0x482332:0x212328,0,sides,1.09);
   if(look===0&&k===-1)tube(shoulder,elbow,[.318,.094,.375,.091],collar,0,sides,1.03)
  }
  tube(elbow,hand,mid?[-.1,.052,.077,.062,.232,.063,.48,.055,.81,.036,1,.035]:[-.1,.059,1,.038],skin,0,sides,.93);
  if(mid)tube(elbow,hand,[.662,.05,.693,.052,.83,.044,.847,.041],k===1?0x262c2d:0x3a3026,0,sides);
  oval(...hand,.047,.063,.056,0x282828,0,mid?10:6);
  if(hi&&!fly){
   for(let j=0;j<4;j++)linePart(add(hand,[-.031,.026-.018*j,.034]),add(hand,[.026,.026-.018*j,.041]),.014,.017,0x574635)
  }
 }
 if(!fly&&aid<.6){
  const id=own?weaponSlots[slot]?.id??stats.gun:a.id%3,len=[.662,.498,.842][id];
  function gunBar(u,v,w,h,col){prism(p(...gunPoint(...u)),p(...gunPoint(...v)),w*.82,h*.82,col,[0,1,0])}
  if(hi){
   for(let k of [-1,1]){
    gunBar([k*.031,.074,-.11],[k*.031,.074,.228],.008,.058,0x45494c);
    gunBar([k*.035,.091,.013],[k*.035,.091,.115],.008,.021,0x1a1917);
    gunBar([k*.036,.078,-.063],[k*.036,.078,-.025],.009,.026,0xb08f56);
    gunBar([k*.029,.06,-.246],[k*.029,.087,-.113],.007,.028,0x474849);
    gunBar([k*.025,.033,.095],[k*.025,-.103,.145],.01,.036,0x48494a)
   }
   for(let j=0;j<11;j++)gunBar([0,.142,-.078+j*.028],[0,.142,-.068+j*.028],.052,.008,0x45464a)
  }
  gunBar([0,.046,-.258],[0,.069,-.07],.057,.105,0x2e2f2e);
  gunBar([0,.07,-.123],[0,.07,.269],.072,.111,0x292e32);
  gunBar([0,.063,.198],[0,.063,len*.77],.065,.079,0x584d3e);
  gunBar([0,.066,.296],[0,.066,len],.027,.029,0x202323);
  if(mid){
   gunBar([0,.064,len-.061],[0,.064,len+.029],.041,.043,0x252928);
   gunBar([0,.129,-.087],[0,.129,.246],.047,.018,0x121820);
   gunBar([0,.041,.095],[0,-.116,.157],.059,.078,0x242a2d);
   gunBar([0,.038,.0],[0,-.084,-.027],.044,.05,0x2d3030);
   gunBar([0,.157,-.004],[0,.157,id===2?.214:.075],.061,.057,0x15191d);
   gunBar([-.037,.072,.048],[-.037,.072,.14],.008,.021,collar);
   if(hi)for(let j=0;j<7;j++)gunBar([0,.065,.246+j*.023],[0,.065,.256+j*.023],.072,.087,0x29282a)
  }
  if(a.flash>0){let m=gunPoint(0,.065,len);oval(...m,.079,.073,.078,0xffdf66);gunBar([0,.065,len],[0,.065,len+.19],.052,.046,0xfffcdc)}
 }
 if(slide)for(let k of [-1,1]){trig(p(0,1.28,-.3),p(k*1.6,1.56,-1.6),p(k*.7,1.23,-1.24),0xffab16);trig(p(0,1.25,-.3),p(k*1.2,1.25,-1.68),p(k*.53,1,-1.34),0xff6330)}
 if(fly&&flight.phase==='canopy'){
  let open=clamp((flight.time-1.6)*4.4,.01,1);
  function canopy(i,k,bulge=0){return p(i*.343*open,2.18+(3.03-.019*i*i-k*k*.066+bulge)*open,k*1.11*open)}
  for(let i=-9;i<9;i++){
   let tint=abs(i+.5)>7?0xf4c34b:abs(i+.5)>4?0x292c30:0xe9581d;
   for(let k=-1;k<1;k++){
    quad(canopy(i,k),canopy(i+.5,k,.085),canopy(i+.5,k+1,.085),canopy(i,k+1),tint,k<0?.88:1);
    quad(canopy(i+.5,k,.085),canopy(i+1,k),canopy(i+1,k+1),canopy(i+.5,k+1,.085),tint,k<0?.76:.95)
   }
   if(i%2)for(let k of [-1,1])prism(p(Math.sign(i)*.47,1.856,0),canopy(i,k),.012,.012,0xe6d8c8)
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
 offset=0;
 let plane=mode==='drop'&&flight.phase==='plane';shadowEnd=0;
 if(plane)transport();
 if(mode==='drop')landingBeacon();
 for(let a of fighters)if(a.hp>0&&(!a.human||(!plane&&C.near===false))&&dist(C,a)<98){
  if(!a.human){let pin=project(a.x,1.1,a.z);if(!pin||pin.x< -pin.k*1.8||pin.x>W+pin.k*1.8)continue}
  actor(a)
 }
 shadowEnd=mode==='live'?offset/9:0;
 for(let q of drops){
  let pin=project(q.x,.35,q.z);if(dist(me,q)>49||!pin||pin.x< -pin.k||pin.x>W+pin.k)continue;
  const c=lootColors[q.kind],y=.188,body=[0x304331,0x273c48,0x58492e][q.kind];
  box(q.x,y,q.z,.66,.32,.46,body);
  box(q.x,y+.137,q.z,.684,.087,.478,0x283335);
  box(q.x,y+.086,q.z,.68,.032,.475,c);
  if(dist(me,q)<18){
   for(let sign of [-1,1]){
    box(q.x+sign*.221,y,q.z,.061,.379,.495,0x202629);
    box(q.x+sign*.221,y,q.z-.252,.05,.074,.028,0x9f936d)
   }
   if(q.kind===0){box(q.x,y+.192,q.z,.081,.022,.304,0xf8eee1);box(q.x,y+.191,q.z,.302,.022,.084,0xf8eee1)}
   else box(q.x,y+.207,q.z,.166,.052,.05,0x2c2c2a)
  }
  cone(q.x,.91+.07*sin(t*3+q.z),q.z,.123,-.204,c,4)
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

