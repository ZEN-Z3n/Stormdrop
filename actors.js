'use strict';
// Posed in metres. The same skeleton drives the pilot carousel, rivals, flight and ground movement.
const pilots=['Rook','Sahil','Arin'];
function actor(a,studio=false){
 pilotPass=true;
 const own=studio||a===me, look=studio?stats.pilot:own?(a.pilot??stats.pilot):(a.id%3);
 const distance=dist(C,a),hi=own||distance<(stats.hd?8:5),mid=hi||distance<(stats.hd?20:14);
 const field=own?(studio?stats.rigs[look]:(a.rig??stats.rigs[look]))===1:true;
 const elite=field&&hi,ember=[0xff771a,0x5aefb7,0x74d6ff][look],gold=[0xffca77,0xeebb58,0xacc5cc][look];
 const sides=own?(gl?(stats.hd?24:16):10):hi?12:mid?8:6,faceN=own&&gl?(stats.hd?44:28):sides;
 const {x,z,yaw,alt}=a,fly=!studio&&own&&mode==='drop',slide=a.boost>0;
 const phase=a.phase,cycle=sin(phase),breath=sin(t*2.24+a.id);
 const dashBend=slide?sin(PI*clamp(a.boost/.38,0,1)):0;
 const landing=max(0,a.impact||0),compress=sin(landing*PI)*landing*1.55;
 const run=fly?0:a.walk*(1-dashBend),fast=a.fast||0,banking=a.bank||0;
 const relaxed=studio?1-run:0;
 // Shift weight between planted feet and bring the rifle up for the tap pose.
 const gesture=studio?(a.gesture||0):0;
 const sway=relaxed*sin(t*1.14+look*.9);
 const ready=gesture*.84+relaxed*.19*(.5+.5*sin(t*1.52+.26))**4;
 const skin=[0xbc805a,0xc58a64,0x975d42][look],pants=field?25+look:look===2?18:16,cloth=(field?19:10)+look,hair=17,boot=0x242328;
 const c=cos(yaw),s=sin(yaw),bank=fly?flight.roll*.27:0;
 const diving=fly?(flight.phase==='dive'?clamp(flight.time*4,0,1):max(0,1-(flight.time-1.6)*3)):0,roll=diving*1.14;
 const recoil=clamp(a.flash/.073,0,1),reload=a.reloading>0?sin(PI*clamp(a.reloading/gun().reload,0,1)):0,aid=a.heal>0?sin(PI*a.heal/1.5):0;
 const dx=studio?0:(a.strideX||0),dz=studio?1:(a.strideZ??1);
 const bob=run*((.018+fast*.018)*cos(phase*2)+.001),lift=fly?-.096:-.184*dashBend-.206*compress;
 const pelvis=.954+bob+lift+.006*sway-.018*gesture,lean=.018*relaxed+.034*gesture+(1-relaxed)*(.042+.087*run+.069*fast+.168*dashBend+.074*compress)+.016*recoil;
 const hipShift=.027*cycle*run+.019*relaxed+.032*sway-.028*banking,swing=run*cycle*(.085+.085*fast);
 const neckY=pelvis+.59+.006*breath,skullZ=lean+.023+recoil*.006;
 const collar=look===1?0xc7a45b:look===2?0x66b8d8:0xca5e20;
 const light=studio?[.69,.54,-.49]:[.392,.217,.894];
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
  return gain*(.89+.123*n[1]+.36*max(0,diffuse)+.085*diffuse+.17*rim*rim*max(0,diffuse+.24))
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
    if((id>=25&&id<=27||id>=36&&id<=38)&&hi){
     let fold=.0024*sin(34*h+sa*3.2)+.0014*sin(7*theta+56*h)*sin(h*PI);
     Q=add(Q,mul(out,fold))
    }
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
 const darkCloth=field?0xfff9f5:look===2?0xe9e3d8:0xe2e8eb;
 loft([[pelvis-.107,.095,.071,0,hipShift],[pelvis-.043,.17,.133,0,hipShift],[pelvis+.064,.16,.12,.006,hipShift],[pelvis+.108,.136,.099,0,hipShift]],pants,darkCloth,sides,pants,null,.86);
 for(let k of [-1,1]){
  // Plant the foot through stance and curl the heel through the returning half of the stride.
  let wave=cycle*k,returning=max(0,k*cos(phase)),air=returning*returning*run;
  let reach=wave*(.36+.048*fast)*run,turn=k*.11+dx*(.32+.12*fast);
  let hip=[k*.096+hipShift,pelvis,.006+k*swing*.24];
  let ankle=[k*(.123+.042*relaxed)+dx*reach,.104+air*(.165+.192*fast)+.052*abs(wave)*run,
    k*(.071+.022*relaxed)*(1-.67*run)-.05*relaxed+dz*reach-air*(.083+.154*fast)*dz];
  if(fly)ankle=[k*(.19+.03*sin(3*t)),.14+.11*(k+1),-.13+k*.22+.06*cos(t*5)];
  if(slide)ankle=add(mul(ankle,1-dashBend),mul([k*.144,k===1?.31:.115,k===1?.19:-.44],dashBend));
  let leg=sub(ankle,hip),legLength=hypot(...leg);
  if(legLength>.901)ankle=add(hip,mul(leg,.901/legLength));
  let knee=joint(hip,ankle,[k*.19+dx*.37,0,1],.452);
  const thigh=mid?[-.09,.073,.07,.102,.24,.105,.47,.094,.73,.08,.82,.084,1.06,.069]:[-.1,.096,.38,.104,1.06,.068];
  const shin=mid?[-.1,.068,.02,.078,.13,.072,.23,.079,.47,.072,.74,.054,.8,.059,.95,.048]:[-.09,.068,.3,.079,1,.047];
  tube(hip,knee,thigh,darkCloth,pants,sides,.99,.78,.08);
  tube(knee,ankle,shin,darkCloth,pants,sides,1.09,.52,.38);
  if(mid){
   let pocket=add(mul(hip,.52),mul(knee,.48));pocket[0]+=k*.075;
   tube(add(pocket,[0,.082,0]),add(pocket,[0,-.08,0]),[0,.012,.09,.04,.25,.037,.89,.04,1,.013],darkCloth,pants,8,1.82,.55,.12);
   if(hi){
    if(elite){
     linePart(add(knee,[-.042,.02,.112]),add(knee,[.042,.02,.112]),.012,.015,ember);
     linePart(add(pocket,[k*.048,.046,.025]),add(pocket,[k*.054,-.053,.016]),.041,.082,0x191b21);
     linePart(add(pocket,[k*.071,.034,.046]),add(pocket,[k*.071,.023,.011]),.009,.019,gold)
    }
    let kneeFront=[.035*dx,0,.058],strap=field?0x26292a:0x403b37;
    tube(hip,knee,[.573,.096,.635,.094],0x24262a,0,9,1.04);
    tube(knee,ankle,[.19,.083,.258,.085],strap,0,9,1.12);
    for(let j=-1;j<=1;j++){
     let cap=add(add(knee,kneeFront),[0,j*.046,.009-.011*abs(j)]);
     tube(add(cap,[0,.024,0]),add(cap,[0,-.024,0]),[0,.046,.18,.061,.83,.059,1,.043],j?strap:0xe1d8cb,j?0:40,12,.54)
    }
    linePart(add(pocket,[k*.04,.044,-.046]),add(pocket,[k*.04,.044,.046]),.017,.02,field?collar:0x292b2f);
   }
   tube(ankle,add(ankle,[0,.105,0]),[-.32,.063,.74,.066,.85,.071,1,.059],0xf3ede8,39,14,1.13,-.56,.77)
  }
  let pointed=air*(.38+.48*fast)+dashBend*.27;
  const bootXYZ=(u,h,l)=>add(ankle,[u*cos(turn)+l*sin(turn),h-l*sin(pointed),l*cos(pointed)*cos(turn)-u*sin(turn)]);
  let front=bootXYZ(0,-.055,.193),heel=bootXYZ(0,-.039,-.071);
  tube(heel,front,[0,.035,.09,.064,.45,.074,.87,.071,1,.04],mid?0xf0e6dc:boot,mid?39:0,mid?14:6,.78,.58,.35);
  if(mid)tube(bootXYZ(0,-.082,-.078),bootXYZ(0,-.092,.201),[0,.041,.13,.067,.48,.067,.78,.076,.94,.067,1,.038],0x17191b,0,12,.226);
  if(hi){
   if(elite){
    for(let m of [-1,1])linePart(bootXYZ(.065*m,-.073,-.048),bootXYZ(.071*m,-.088,.161),.011,.015,ember);
    linePart(bootXYZ(-.046,-.083,.189),bootXYZ(.046,-.083,.189),.013,.016,gold);
    linePart(bootXYZ(-.043,-.062,-.075),bootXYZ(.043,-.062,-.075),.014,.015,ember)
   }
   for(let j=0;j<4;j++)linePart(bootXYZ(-.04,.043-j*.012,.048+j*.023),bootXYZ(.04,.043-j*.012,.06+j*.023),.009,.01,0x867660);
   linePart(bootXYZ(-.025,.046,-.069),bootXYZ(.025,.046,-.069),.018,.045,0x564e43)
  }
 }
 // A spine tilt, shoulder counter-rotation and breathing keep the rifle connected to the torso.
 const twist=.105*relaxed+swing-.13*banking+.067*sway-.13*gesture,spine=f=>hipShift*(1-f)+(.01*cycle*run-.094*banking+.009*breath*relaxed+.019*sway-.024*gesture)*f;
 let bounds=[[.046,.159,.117],[.087,.168,.124],[.13,.166,.12],[.158,.176,.122],[.204,.167,.116],[.285,.18,.129],[.366,.202,.148],[.417,.212,.146],[.47,.224,.126],[.51,.204,.104],[.551,.129,.085],[.571,.071,.068]];
 if(!mid)bounds=bounds.filter((b,i)=>[0,4,7,9,11].includes(i));
 let rows=bounds.map(([h,w,d])=>[pelvis+h+breath*h*.009,w,d+.004*breath,lean*h/.57,spine(h/.57),.98-(h-.046)*1.78]);
 loft(rows,cloth,0xfffbf7,sides,cloth+3,(q,front,back,sa,ca,i)=>{
  q[2]+=sa*twist*rows[i][1];front[0]=.5-.47*sa;back[0]=.5+.478*sa
 },1.055);
 if(mid){
  loft([[pelvis+.06,.169,.132,.012,hipShift],[pelvis+.114,.167,.126,.014,hipShift]],0,0x251e19);
  linePart([-.042+hipShift,pelvis+.09,.144],[.042+hipShift,pelvis+.09,.144],.028,.052,0x928268);
  for(let i of [-1,1])linePart([i*.151+hipShift,pelvis+.13,-.046],[i*.153+hipShift,pelvis+.031,-.042],.071,.109,0x393835)
 }
 tube([spine(.93),neckY-.092,lean],[spine(1),neckY+.088,skullZ],[0,.087,.4,.069,1,.064],[0xffeee0,0xfff8ed,0xe5d1c6][look],41,sides,1.04,.28,.3,.88);
 if(mid){
  let trim=look===1?0x324b3f:look===2?0x632832:0x272831;
  loft([[neckY-.068,.129,.106,lean,spine(.9)],[neckY-.035,.101,.096,lean,spine(.96)],[neckY-.016,.091,.087,lean,spine(1)]],0,trim);
  if(hi)loft([[neckY-.028,.101,.094,lean,spine(.96)],[neckY-.02,.1,.093,lean,spine(1)]],0,look===1?0xc3a66c:0x2a2826);
 }
 // Attach every layer to the moving spine. Long seams follow the shirt's contour.
 if(mid){
  const textile=[0x252e38,0x153f35,0x51222d][look],edge=[0x656a69,0xbba772,0xa27259][look];
  const webbing=0x292b2a,matt=0x171b1d,buckle=0xa49a80,stitchCol=look===1?0xe8ca7d:0x968774;
  function bodyPoint(x,h,z){
   return [x+spine(h/.57),pelvis+h*(1+.009*breath),lean*h/.57+z+twist*x]
  }
  function band(coords,w,d,color){
   let anchor;
   for(let entry of coords){
    let next=bodyPoint(...entry);
    if(anchor)prism(p(...anchor),p(...next),w,d,color,[s,0,c]);
    anchor=next
   }
  }

  // Padded, bevelled pockets and the pack use the same flexible local frame as the harness.
  function pad(x,y,z,w,h,d,color,atlas=0,sway=0){
   let a=bodyPoint(x,y,z),skinTone=atlas>=19?0xfff9f4:atlas?0xe4ded4:color;
   loft([[-.5,.75,.58],[-.395,1,.93],[.32,1,1],[.455,.89,.88],[.5,.64,.26]].map(([k,u,b],i)=>
    [a[1]+k*h,w*u*.5,d*b*.5,a[2]-sway*(.5-k)+k*h*lean/.57,a[0],.5-k*.96]),atlas,skinTone,atlas>=19?20:10,atlas,(q)=>{q[2]+=twist*(q[0]-a[0])},.94);
  }
  if(hi){
   // Folded lapels, top-stitching, a steel zipper and a moving belt clasp.
   band([[0,.12,.135],[0,.2,.125],[0,.31,.145],[0,.42,.154],[0,.523,.109]],.012,.01,look===1?collar:webbing);
   for(let k of [-1,1]){
    band([[k*.108,.536,.067],[k*.081,.49,.114],[k*.034,.451,.146],[0,.476,.14]],.038,.018,textile);
    band([[k*.092,.539,.085],[k*.063,.498,.125],[k*.016,.463,.147]],.006,.009,look===1?collar:edge);
    band([[k*.148,.144,.07],[k*.138,.085,.087],[k*.148,.043,.076]],.027,.02,matt);
    band([[k*.152,.144,-.071],[k*.144,.087,-.082],[k*.151,.043,-.073]],.026,.018,webbing);
   }
   band([[0,.409,.167],[0,.447,.159]],.018,.012,buckle);
   pad(0,.091,-.136,.132,.058,.019,matt);
   if(!field){
    pad(-.093,.295,.117,.111,.108,.044,textile);
    pad(-.093,.339,.143,.114,.031,.015,edge);
    band([[-.094,.34,.157],[-.094,.319,.157]],.016,.008,buckle);
    band([[-.145,.461,-.111],[-.08,.468,-.139],[0,.471,-.149],[.08,.468,-.139],[.145,.461,-.111]],.012,.011,look===1?collar:edge);
   }
  }
  // Harness straps go over the shoulders and meet a woven field pack.
  if(field){
   for(let k of [-1,1]){
    const strip=[[.146,.16,.09],[.133,.24,.101],[.107,.356,.143],[.135,.468,.125],[.147,.523,.077],[.15,.541,-.012],[.14,.495,-.11],[.113,.426,-.152],[.155,.275,-.103],[.152,.143,-.081]].map(([x,h,z])=>[x*k,h,z]);
    band(strip,.056,.029,matt);
    if(hi){
     band(strip.map(([x,h,z])=>[x,h,z+Math.sign(z)*.016]),.04,.011,0x4b4b43);
     band([[.117*k,.385,.162],[.129*k,.426,.154]],.065,.018,buckle);
     band([[.118*k,.395,.173],[.126*k,.417,.169]],.042,.011,matt);
     pad(.094*k,.224,.145,.13,.142,.064,webbing);
     pad(.094*k,.269,.176,.125,.054,.022,0x494941);
     band([[.094*k,.279,.195],[.094*k,.224,.193]],.023,.008,stitchCol);
    }
   }
   if(elite){
    // A turned-up jacket collar curves down in front.
    for(const [zoff,rise,trim] of [[0,0,textile],[.003,.004,look===1?gold:edge]]){
     const high=rise>0;
     loft((high?[[.606,.15,.126],[.614,.15,.126]]:[[.494,.161,.114],[.543,.143,.11],[.603,.15,.126],[.616,.146,.124],[ .604,.135,.121]]).map(([h,w,r])=>[pelvis+h,w,r+zoff,lean,spine(1)]),high?0:pants,high?trim:[0xd2d6df,0x90dba4,0xd47978][look],sides,high?0:pants,(q,uv,rev,sa,ca)=>{
      q[1]-=.124*max(ca,0)**3;q[2]-=.017;
      q[1]+=.012*sa+.009*sin(sa*3.14);
      uv[1]=rev[1]=.53+.28*uv[1]
     })
    }
    for(let m of [-1,1]){
     if(look===1)band([[.057*m,.52,.104],[.04*m,.415,.149],[.03*m,.32,.149]],.008,.008,gold);
     band([[.061*m,.531,.117],[0,.434,.157]],.004,.006,gold);
     pad(.153*m,.198,.14,.055,.115,.073,0x14191f);
     pad(.153*m,.221,.18,.045,.018,.012,0xcb9057)
    }
    pad(-.004,.412,.158,.033,.047,.009,0xafb0a4);
    pad(-.174,.461,.106,.061,.124,.057,0x101621);
    band([[-.186,.511,.112],[-.19,.62,.087]],.009,.009,0x1b2022);
    for(let j=0;j<4;j++)pad(-.174,.49-j*.013,.139,.042,.005,.007,j?0x63645d:ember);
   }
   const pendulum=run*.014*(1+cos(phase*2))+.024*dashBend+.018*compress;
   // A shallow curved armour panel keeps the full stitched insignia visible.
   const rear=33+look;
   let h=look===1?.262:.304;
   pad(0,h,-.148,.411,look===1?.417:.454,.066,textile,rear,pendulum*.32);
   if(hi){
    for(let k of [-1,1]){
     const tab=.166*k;
     band([[tab,.513,-.069],[tab,.432,-.116],[k*.172,.34,-.122],[k*.152,.239,-.153],[k*.132,.148,-.151]],.022,.012,matt);
     band([[tab,.42,-.122],[k*.172,.37,-.132]],.01,.011,look===1?gold:edge);
     pad(.153*k,.17,-.117,.075,.135,.1,matt,25+look,pendulum*.15);
     pad(.153*k,.193,-.168,.061,.025,.015,edge);
     pad(.153*k,.193,-.175,.038,.014,.013,matt);
     pad(.153*k,.154,-.172,.011,.022,.01,ember)
    }
    pad(-.184,.409,-.112,.052,.124,.044,0x242b2f);
    band([[-.19,.46,-.117],[-.2,.634,-.139-.014*run*sin(phase)]],.008,.008,matt);
    pad(-.184,.435,-.139,.038,.014,.009,ember);
    if(look===1){
     // Split brocade coat tails swing independently with the legs.
     for(let k of [-1,1]){
      const hem=.199+run*.072*(1+k*cycle),f=.045*k;
      let A=bodyPoint(k*.154,.153,-.121),B=bodyPoint(k*.008,.15,-.19);
      let X=bodyPoint(k*.196+f*.22,-.134,-hem+.048),Y=bodyPoint(k*.011+f*.33,-.14,-hem-.04);
      const clothVertex=(pt,u,v)=>pushPoint(p(...pt),0xb5efbb,.91,[u,v],26);
      clothVertex(A,.19,.31);clothVertex(B,.74,.31);clothVertex(Y,.74,.86);
      clothVertex(Y,.74,.86);clothVertex(X,.19,.86);clothVertex(A,.19,.31);
      linePart(X,Y,.01,.011,gold);linePart(Y,B,.008,.009,gold)
     }
    }
    // Loose woven tabs lag behind the spine when running or dashing.
    for(let k of [-1,1]){
     let wind=run*(.044+.021*sin(phase+k))+.09*dashBend+.009*breath;
     band([[.145*k,.185,-.169-pendulum*.36],[k*(.15+wind*.24),.118,-.181-wind],[k*(.155+wind*.29),.067+wind*.34,-.162-wind*1.72]],.024,.012,k>0?collar:webbing)
    }
   }
  }
 }

 const chin=neckY+.003,headX=spine(1)+(studio?.003:fly?0:.039);
 const headAngle=studio?-.17+.145*sin(t*1.22)+.11*gesture:-.07+.038*cycle*run;
 const headZ=skullZ+.019,headTilt=studio?sin(1.95*t)*.04-.093*gesture:fly?.035:(a.pitch||0)*.52+.062*recoil;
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
  uv[0]=.5-u*(look===1?.268:.28);uv[1]-=look===0?0:look===1?.027:.05;
  if(ca>0){q[2]+=.024*Math.exp(-sa*sa*38)*Math.exp(-((h-.105)**2)/.00124);q[2]+=.012*abs(sa)*ca}
  swivel(q)
 },1.065);
 // Cover the rear hemisphere and taper the hairline into a short fade.
 if(mid){
  for(let k of [-1,1])oval(...swivel([headX+k*.096,chin+.106,headZ-.005]),.015,.032,.017,skin,0,12);
 }
 if(elite){
  oval(...swivel([headX-.106,chin+.112,headZ]),.014,.027,.021,0x202225,0,9);
  oval(...swivel([headX-.117,chin+.111,headZ]),.005,.012,.011,ember,0,7);
 }
 const short=look!==1;
 let hairRows=[[.066,.089,.107],[.11,.103,.118],[.184,.107,.12],[.22,.117,.128],[.267,.107,.109],[.291,.081,.081],[.302,.004,.004]];
 if(!mid)hairRows=hairRows.filter((v,i)=>![1,3,5].includes(i));
 loft(hairRows.map(([h,w,r],i)=>[chin+h,w,r,headZ-.009,headX,1-i/(hairRows.length-1)]),hair,0xb7a9a1,sides,hair,(q,u,v,sa,ca,i,r)=>{
  let f=i/(hairRows.length-1),edge=max(0,ca);
  q[1]+=(1-f)*(.119*edge+.044*sa*sa)+.004*sin(7*r+1.5*f);
  q[2]+=.014*ca*edge;
  if(!short){q[0]+=sa*(.021+.009*sin(13*r+f*4))*(1-f);
    q[1]-=(1-f)*.209*max(0,1-1.75*edge)+.009*f;
    q[2]-=.027*(1-f);q[1]+=.012*ca*sa-.021*f*sa*sa;
    q[0]+=.019*sin(1.3*PI*f)}
  else if(look===2){q[1]-=.033*f;q[0]=headX+(q[0]-headX)*.963;q[2]-=.017*edge}
  else {q[0]+=.014*f;q[1]-=.008*f}
  swivel(q)
 });
 if(hi){
  let count=look===2?11:look===1?24:18;
  if(look===1){
   for(let j=0;j<15;j++){
    let w=j/7-1;
    let A=swivel([headX+.102*w,chin+.211-.045*w*w+.017*w,headZ+.104-.064*w*w]),
        B=swivel([headX+.119*w-.014,chin+.292-.083*w*w+.018*w,headZ+.046-.036*w*w]),
        D=swivel([headX+.116*w-.01,chin+.264-.085*w*w,headZ-.106+.029*w*w]);
    tube(A,B,[0,.003,.46,.014,.84,.02,1,.018],0x928580,hair,8,1.14);
    tube(B,D,[0,.019,.38,.023,.72,.019,1,.003],0x99908b,hair,8,1.29)
   }
  }
  if(look===0){
   for(let i=0;i<36;i++){
    let r=i*2.4,g=sqrt((i+.5)/36),H=chin+.303-.049*g*g+.012*sin(i);
    oval(...swivel([headX+.096*g*cos(r)+.013,H,headZ+.107*g*sin(r)]),.023,.02,.026,0x928884,17,7)
   }
  }
  for(let j=0;j<count;j++){
   let w=(j/(count-1)-.5)*1.9;
   if(look===0){
    let b=swivel([headX+.09*w,chin+.212+.009*cos(j*4),headZ+.094*(1-w*w*.66)]);
    let v=swivel([headX+.098*w+.014,chin+.301-.054*w*w+.013*sin(23*j),headZ+.021]);
    tube(b,v,[0,.008,.32,.024,.72,.026,1,.003],0x9f9386,hair,7,1.56)
   }else if(look===1){
    let r=1.06+j*4.12/(count-1);
    let b=swivel([headX+.106*sin(r),chin+.19,headZ+.102*cos(r)]),v=[headX+.128*sin(r),chin-.061+.025*sin(j*5),headZ+.14*cos(r)-.067-.018*run*sin(phase+j)];
    let bend=add(mul(add(b,v),.5),[.008*sin(r),.027,.012*cos(r)]);
    tube(b,bend,[0,.01,.42,.021,1,.022],0xaba09c,hair,7,1.27);
    tube(bend,v,[0,.021,.39,.018,.81,.011,1,.002],0xb4aaa6,hair,7,1.08)
   }else{
    let b=swivel([headX+w*.094,chin+.193+.043*(1-w*w),headZ+.105-.043*w*w]),m=swivel([headX+.096*w,chin+.288-.062*w*w,headZ-.029]),v=swivel([headX+.054*w,chin+.152,headZ-.124]);
    tube(b,m,[0,.009,.28,.016,.41,.012,.58,.018,.73,.013,.82,.017,1,.016],0xaaa39b,hair,7);
    tube(m,v,[0,.014,.68,.012,1,.011],0x958c87,hair,6);
    const tail=[v[0]+.047*w+.012*sin(phase+j)*run,v[1]-.206+.036*sin(j*3),v[2]-.043-.021*sin(phase+j)*run];
    tube(v,tail,[0,.012,.13,.008,.22,.011,.32,.008,.41,.011,.54,.007,.64,.01,.77,.007,.85,.009,1,.002],0x928884,hair,6);
    if(!(j%3))tube(v,tail,[.66,.01,.72,.01],gold,0,6)
   }
  }
 }
 let low=fly?0:clamp(.98*relaxed+(.41+.35*fast)*run*(1-(a.aim||0))+.81*reload+aid+.44*dashBend+.4*compress,0,1);
 if(own&&zoom&&!studio)low=0;
 const grip=[spine(.8)+.154-low*.042+.055*swing,pelvis+.425-.198*low+.008*breath+.028*cycle*run+.096*ready+.017*sway,lean+.341-.035*low-.029*recoil-.047*ready];
 const ang=lerp(-low*(.95+.24*relaxed)-.42*swing-.032*sway,-1.33,ready),pitch=(own?a.pitch*.64:0)+.38*ready-.07*relaxed+.043*sway-(.17+.063*relaxed)*low+.27*reload+.084*recoil-.076*cycle*fast;
 const rail=[sin(ang)*cos(pitch),sin(pitch),cos(ang)*cos(pitch)],side=[cos(ang),0,-sin(ang)],rise=cross(rail,side);
 function gunPoint(x,y,z){return add(grip,add(mul(side,x),add(mul(rise,y),mul(rail,z))))}
 for(let k of [-1,1]){
  let shoulder=[spine(.84)+k*.205,pelvis+.477+breath*.008,lean*.87+twist*k*.185];
  let hand=k===1?grip:gunPoint(-.026,.018,.268-.182*reload);
  if(k<0)hand[1]-=.075*reload;
  if(aid>0)hand=add(mul(hand,1-aid),mul([-.073+sin(t*16)*.061,pelvis+.271+k*.054,lean+.189],aid));
  if(fly)hand=[k*(.47+.375*diving),pelvis+1.004-diving*.715,.05+diving*.018];
  let elbow=joint(shoulder,hand,[k*.54,-.96,-.4],.334);
  if(fly)elbow=add(mul(add(shoulder,hand),.5),[.093*k,.018,-.1]);
  let sleeve=field?.96:look===0?.59:.94;
  if(look===0)tube(shoulder,elbow,[.39,.075,.63,.078,.86,.056,1.04,.055],skin,0,sides,.98);
  tube(shoulder,elbow,mid?[-.205,.017,-.122,.068,.057,.091,.18,.094,sleeve-.084,.078,sleeve,.08,sleeve+.03,.064]:[-.13,.062,.18,.09,sleeve+.04,.068],field?0xfff8f3:look===0?0xc8bdac:look===1?0x89c989:0xff8578,field?36+look:16,sides,1.08,.88,.07,1.01);
  if(mid){
   tube(shoulder,elbow,[sleeve-.095,.079,sleeve-.057,.084,sleeve+.013,.081],look===1?0xac8a49:look===2?0x482332:0x212328,0,sides,1.09);
   if(!field&&look===0&&k===-1)tube(shoulder,elbow,[.318,.094,.375,.091],collar,0,sides,1.03)
  }
  tube(elbow,hand,mid?[-.1,.052,.077,.062,.232,.063,.48,.055,.81,.036,1,.035]:[-.1,.059,1,.038],[0xffefdc,0xfff7e0,0xd3b8a6][look],41,sides,.93,.55,.19,.94);
  if(mid)tube(elbow,hand,[.662,.05,.693,.052,.83,.044,.847,.041],k===1?0x262c2d:0x3a3026,0,sides);
  if(hi){
   tube(elbow,hand,[.802,.044,.838,.048,.962,.044,1,.031],0xdad7d1,39,12,1.02);
   if(field){
    tube(shoulder,elbow,[-.125,.067,.013,.102,.17,.102,.267,.094,.28,.092],0xd7d6d2,40,16,1.06);
    tube(shoulder,elbow,[.186,.103,.224,.101],collar,0,10,1.065)
   }
  }
  if(elite){
   tube(shoulder,elbow,[-.14,.052,-.055,.088,.016,.102,.072,.108,.141,.105,.173,.099],0xe8e5e1,40,16,1.12);
   tube(elbow,hand,[-.1,.062,.023,.074,.064,.071,.121,.079,.165,.073,.18,.065],look===1?0x235442:look===2?0x643139:0x39393b,0,12);
   tube(elbow,hand,[.135,.079,.158,.077],look===1?gold:collar,0,12);
   tube(shoulder,elbow,[.093,.107,.127,.107],ember,0,10,1.09);
   tube(elbow,hand,[.681,.052,.716,.053],ember,0,10);
   tube(elbow,hand,[.847,.048,.876,.049],gold,0,10);
   for(let j=0;j<3;j++)oval(...add(hand,[.047*k,.024-j*.023,.018]),.008,.008,.013,ember,0,6)
  }
  oval(...hand,.047,.063,.056,mid?0xdbd8d5:0x282828,mid?39:0,mid?12:6);
  if(hi&&!fly){
   for(let j=0;j<4;j++){
    let base=add(hand,[-.032,.03-.018*j,.029]),tip=add(hand,[.033,.026-.018*j,.042]);
    tube(base,tip,[0,.008,.21,.012,.6,.011,.91,.009,1,.004],0xc2b8aa,39,7,1.02,.44,.25);
    oval(...tip,.009,.008,.009,skin,0,6)
   }
  }
 }
 if(!fly&&aid<.6){
  const id=studio?stats.gun:own?weaponSlots[slot]?.id??stats.gun:a.id%3,len=[.662,.498,.842][id];
  function gunBar(u,v,w,h,col){
   if(hi&&w>.027&&h>.03&&col!==ember&&col!==gold&&col!==0xfffcdc){
    tube(gunPoint(...u),gunPoint(...v),[0,.33*w,.061,.443*w,.93,.443*w,1,.354*w],0xd2d4d8,40,10,h/w,.74,.12)
   }else prism(p(...gunPoint(...u)),p(...gunPoint(...v)),w*.82,h*.82,col,[0,1,0])
  }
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
  if(elite){
   for(let k of [-1,1]){
    for(let j=0;j<5;j++){
     let u=.031+j*.046;
     gunBar([k*.041,.049,u],[k*.041,.104,u+.03],.007,.009,j%2?gold:ember)
     const bolt=gunPoint(k*.034,.044,u+.002);
     oval(...bolt,.003,.005,.005,0x92938a,0,6)
    }
    gunBar([k*.036,.069,.262],[k*.036,.07,len*.75],.013,.02,ember);
    gunBar([k*.034,.082,-.239],[k*.034,.096,-.075],.012,.013,gold);
    gunBar([k*.033,.139,.057],[k*.033,.21,.057],.015,.019,0x987247);
    gunBar([k*.033,.211,.057],[0,.211,.057],.013,.014,ember)
   }
   tube(gunPoint(0,.065,len-.071),gunPoint(0,.065,len+.046),[0,.02,.14,.022,.2,.026,.86,.026,.97,.023,1,.004],0x373532,0,14);
   tube(gunPoint(0,.065,len-.071),gunPoint(0,.065,len+.046),[.29,.027,.37,.027,.44,.026],ember,0,14);
   tube(gunPoint(0,.17,-.066),gunPoint(0,.17,.096),[0,.018,.04,.038,.19,.037,.24,.029,.74,.028,.81,.035,.94,.035,1,.026],0xbfc0c0,40,16);
   tube(gunPoint(0,.17,-.066),gunPoint(0,.17,.096),[.05,.039,.094,.039],gold,0,14);
   tube(gunPoint(0,.17,-.066),gunPoint(0,.17,.096),[.996,.025,1.01,.025],0x366572,0,14);
   tube(gunPoint(0,.065,len-.071),gunPoint(0,.065,len+.046),[.91,.027,.98,.026],gold,0,14)
  }
  if(a.flash>0){let m=gunPoint(0,.065,len);oval(...m,.079,.073,.078,0xffdf66);gunBar([0,.065,len],[0,.065,len+.19],.052,.046,0xfffcdc)}
 }
 if(slide)for(let k of [-1,1])for(let j=0;j<5;j++){
  let drop=j*.071,u=dashBend*(.82+.29*cos(j*7));
  const trail=f=>p(k*(.174+u*f*(.68-drop)),1.311-drop+f*(.21-drop)+.06*sin(f*PI),-.17-f*u*(1.5-drop));
  prism(trail(0),trail(.48),.018,.019,ember);prism(trail(.48),trail(1),.011,.012,j%2?gold:ember)
 }
 if(fly&&flight.phase==='canopy'){
  let open=clamp((flight.time-1.6)*4.4,.01,1);
  function canopy(i,k,bulge=0){return p(i*.343*open,2.18+(3.03-.019*i*i-k*k*.066+bulge)*open,k*1.11*open)}
  for(let i=-9;i<9;i++){
   let tint=abs(i+.5)>8?ember:abs(i+.5)>5?0x36383b:abs(i+.5)>4?gold:[0x9c4120,0x29574c,0x76353a][look];
   for(let k=-1;k<1;k++){
    quad(canopy(i,k),canopy(i+.5,k,.085),canopy(i+.5,k+1,.085),canopy(i,k+1),tint,k<0?.88:1);
    quad(canopy(i+.5,k,.085),canopy(i+1,k),canopy(i+1,k+1),canopy(i+.5,k+1,.085),tint,k<0?.76:.95)
   }
   if(i%2)for(let k of [-1,1])prism(p(Math.sign(i)*.47,1.856,0),canopy(i,k),.012,.012,0xbbb6a3)
  }
 }
 pilotPass=false;
}
function transport(){
 const a=me.yaw,u=sin(a),v=cos(a),bank=.046*sin(flight.time*2),orange=0xff7027,ink=0x203744,white=0xe5ebe7;
 function p(i,j,k){return [me.x+i*v+k*u,me.alt+j+bank*i,me.z-i*u+k*v]}
 function beam(x,y,w,h,c){prism(p(...x),p(...y),w,h,c)}
 const steel=0x78807d, dark=0x3e4748, slate=0x525d60, rim=0xadb1a2, trim=0xd58038;
 // Cross sections in fuselage space. The rear ramp curves up into the tail spar.
 function shell(x,rows,n=24){
  let prev;
  for(const [z,y,w,h,col] of rows){
   let row=[];
   for(let i=0;i<=n;i++){
    let r=i*TAU/n,pt=p(x+sin(r)*w,y+cos(r)*h,z);
    if(prev&&i)quad(prev[i-1],prev[i],pt,row[i-1],col,.822+.213*cos(r)+.063*sin(r));
    row.push(pt)
   }
   prev=row
  }
 }
 shell(0,[[-6.12,1.07,.02,.02,dark],[-5.86,1.03,.27,.21,dark],[-4.4,.77,.615,.552,slate],[-3.56,.43,.893,.837,steel],[-2.52,.15,1.123,1.136,steel],[-1.87,.102,1.195,1.202,slate],[-1.81,.102,1.2,1.204,rim],[-1.33,.102,1.202,1.203,steel],[1.72,.102,1.202,1.204,steel],[2.6,.085,1.154,1.129,steel],[3.38,.047,.96,.965,slate],[3.92,.008,.786,.662,dark],[4.62,-.15,.582,.435,steel],[4.97,-.17,.33,.236,slate],[5.12,-.16,.001,.001,dark]]);
 const panel=(a,b,c,d,col,gain=1)=>quad(p(...a),p(...b),p(...c),p(...d),col,gain);
 for(let k of [-1,1]){
  // Upper and lower wing surfaces with a tapered trailing edge.
  function wing(data){
   let prev;
   for(let [x,y,z,len,h,col] of data){
    let wingRow=[[0,0],[.049,.73],[.26,1],[.78,.42],[1,.02],[.69,-.33],[.12,-.5],[0,0]].map(([f,g])=>[x*k,y+g*h,z-len*f]);
    if(prev)for(let i=1;i<wingRow.length;i++)panel(prev[i-1],prev[i],wingRow[i],wingRow[i-1],col,[1,.87,1.03,.99,.78,.72,.73,.85][i]);
    prev=wingRow
   }
  }
  wing([[.3,1.02,1.92,3.21,.37,steel],[1.8,1.04,1.73,3.06,.31,slate],[4.42,1.05,1.28,2.48,.24,steel],[6.88,1.19,.67,1.79,.154,steel],[7.28,1.22,.56,1.67,.138,trim],[8.38,1.29,.26,1.25,.069,slate],[8.64,1.32,.094,.92,.01,dark]]);
  wing([[.08,1.06,-4.13,1.82,.19,slate],[2.98,1.26,-5.16,1.15,.089,steel],[3.55,1.36,-5.56,.736,.012,slate]]);
  const fin=[[.126,1.16,-3.08],[.079,3.594,-5.24],[.043,3.563,-6.226],[.114,1,-5.94]].map(([x,y,z])=>[k*x,y,z]);
  panel(...fin,slate);
  panel([k*.083,3.231,-4.935],[k*.08,3.423,-5.125],[k*.065,3.401,-6.19],[k*.07,3.214,-6.184],trim);
  beam([0,1.26,-3.26],[0,3.595,-5.24],.16,.135,steel);
  beam([0,3.57,-5.24],[0,3.57,-6.222],.154,.09,dark);
  beam([0,3.56,-6.18],[0,1.05,-5.95],.124,.14,dark);
  for(let i=0;i<5;i++){
   let z=-1.88+i*.82;
   beam([k*1.187,.392,z],[k*1.187,.392,z+.253],.03,.164,ink)
  }
  for(let i=0;i<4;i++){
   let x=2.5+i*1.53;
   beam([k*x,1.032,-1.39+i*.081],[k*x,1.019,-.63+i*.05],.096,.105,dark)
  }
  for(let j of [2.59,5.45]){
   let x=k*j,z=j<3?2.28:1.76;
   shell(x,[[-1.611,.552,.032,.032,ink],[-1.614,.552,.222,.232,ink],[-1.31,.558,.22,.231,dark],[-1.28,.61,.301,.309,rim],[-.742,.64,.37,.366,slate],[z-.61,.61,.471,.469,steel],[z-.23,.61,.486,.486,slate],[z-.117,.61,.467,.467,rim],[z-.115,.61,.376,.376,ink],[z-.177,.61,.355,.355,dark],[z-.18,.61,.01,.01,ink]],16);
   shell(x,[[z-.2,.61,.189,.189,slate],[z+.075,.61,.169,.169,steel],[z+.33,.61,.009,.009,dark]],12);
   for(let i=0;i<5;i++){
    const r=t*32+i*TAU/5+j;
    const blade=(f,b)=>[x+f*cos(r)-b*sin(r),.61+f*sin(r)+b*cos(r),z+.039];
    panel(blade(.15,-.038),blade(.15,.052),blade(1.21,.186),blade(1.25,.043),0x242728);
    panel(blade(1.21,.186),blade(1.25,.043),blade(1.334,.059),blade(1.307,.167),trim)
   }
  }
  beam([k*8.59,1.32,-.03],[k*8.59,1.32,-.23],.097,.092,k>0?0x96ee9a:0xfd4437)
 }
 beam([0,3.58,-6.11],[0,3.63,-6.16],.12,.12,0xff5741);
 beam([0,1.31,-1.49],[0,1.6,-1.74],.048,.09,dark)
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
 drawBossWorld();
 for(let q of drops){
  let pin=project(q.x,.35,q.z);if(dist(me,q)>49||!pin||pin.x< -pin.k||pin.x>W+pin.k)continue;
  const c=lootColors[q.kind],y=.188,body=[0x304331,0x273c48,0x58492e][q.kind];
  box(q.x,y,q.z,.66,.32,.46,body);
   if(dist(me,q)<12)for(let j of [-1,1]){
    box(q.x,y+.061,q.z+j*.236,.177,.041,.038,0x98937e);
    for(let k of [-2,-1,0,1,2])box(q.x+k*.086,y-.043,q.z+j*.232,.032,.072,.028,0x202728)
   }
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
  if(dist(me,q)<12){
    const k=.73+.042*sin(t*3+q.z);
    for(let i of [-1,1])prism([q.x+i*.074,k,q.z],[q.x,k-.048,q.z],.015,.016,c)
   }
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

