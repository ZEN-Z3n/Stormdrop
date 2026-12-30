'use strict';
let drill=false,flight=null,weaponSlots=[],slot=0;
let mode='lobby',t=0,elapsed=0,timeLast=0,me,fighters=[],ring,shots=[],sparks=[],drops=[],floaters=[],feed=[],notices=[],input={},pressed=new Set(),tapFire=false,zoom=false,jx=0,jz=0,lookId=null,stickId=null,grabX=0,grabY=0,initialized=false,toast='',toastTime=0,hitTime=0,hurtTime=0,hurtFrom=0,locked=false,closest=null,aimAt=null,ambient=0,stats;
const weapons=[
 {name:'Volt AR',mag:30,rate:.122,dmg:24,range:56,reload:1.6,desc:'Balanced pulse rifle. Steady at mid range.'},
 {name:'Spark SMG',mag:38,rate:.078,dmg:18,range:38,reload:1.3,desc:'Fast bursts for close encounters.'},
 {name:'Gale DMR',mag:12,rate:.36,dmg:56,range:78,reload:1.85,desc:'Heavy hits with extra reach and zoom.'}
];
const lootColors=[0x55e6a0,0x44d9ff,0xffba31], lootNames=['MEDKIT','SHIELD','AMMO'];
const names=['Rook','Vega','Nyx','Kestrel','Drift','Iris','Rio','Mica','Haze','Rune','Flint','Sage','Pulse','Koa','Sol','Nim'];
const detectedTouch=navigator.maxTouchPoints>0||!!window.matchMedia?.('(any-pointer: coarse)').matches;
const defaults={pilot:0,rigs:[1,1,1],matches:0,wins:0,kos:0,xp:0,best:0,gun:0,site:2,audio:true,radio:true,...BOSS_AUDIO.defaults,pulse:true,orders:true,host:true,sens:1,assist:true,hd:true,touch:detectedTouch};
try{stats={...defaults,...JSON.parse(localStorage.getItem('stormdrop1')||'{}')}}catch{stats={...defaults}}
if(!Array.isArray(stats.rigs)||stats.rigs.length!==3)stats.rigs=[1,1,1];
stats.rigs=stats.rigs.map(v=>v===0?0:1);
if(!Number.isInteger(stats.pilot)||stats.pilot<0||stats.pilot>2)stats.pilot=0;
if(detectedTouch&&!stats.touchManual)stats.touch=true;
let fireId=null,fireX=0,fireY=0,zoomAmount=0,stickOrigin=null;
const save=()=>{try{localStorage.setItem('stormdrop1',JSON.stringify(stats))}catch{}};
const gun=()=>weapons[weaponSlots[slot]?.id??stats.gun],alive=()=>fighters.filter(a=>a.hp>0);
let audio,noise;
function soundOn(){
 prepareAudio();
 if(audio?.state==='suspended')audio.resume().catch(()=>{});
 mix.sync()
}
function sfx(f,d=.2,v=.07,to=f,delay=0,type='sine',destination=null){
 if(!audio||!stats.audio)return;
 let time=audio.currentTime+delay,g=audio.createGain(),o;
 if(type==='noise'){o=audio.createBufferSource();o.buffer=noise;let filter=audio.createBiquadFilter();filter.frequency.value=f;filter.type='lowpass';o.connect(filter);filter.connect(g)}
 else{o=audio.createOscillator();o.type=type;o.frequency.setValueAtTime(f,time);o.frequency.exponentialRampToValueAtTime(to,time+d);o.connect(g)}
 g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(v,time+.005);g.gain.exponentialRampToValueAtTime(.0001,time+d);
 g.connect(destination||mix.master||audio.destination);o.start(time);o.stop(time+d+.01)
}
function chime(n=0){sfx(520+n,.12,.055,700+n);sfx(880+n,.21,.047,1140+n,.09)}
function notice(str,d=2.1){toast=str;toastTime=d}
function resetInputs(){pressed.clear();input={};jx=jz=0;lookId=stickId=fireId=null;tapFire=zoom=false;zoomAmount=0;stickOrigin=null;
 $('scopeBtn').setAttribute('aria-pressed','false');
 $('stick').style.transform='';$('stick').classList.remove('engaged','sprint');$('fireBtn').classList.remove('engaged');$('stick').firstElementChild.style.transform=''}
function spot(x,z){
 for(let i=0;i<160;i++){
  let a=rand(0,TAU),r=i*.12,X=x+r*sin(a),Z=z+r*cos(a);
  if(!crowded(X,Z,1.05)&&hypot(X,Z)<78)return {x:X,z:Z}
 }
 return {x:0,z:0}
}
function spawn(id,loc){
 let p=spot(loc.x,loc.z);
 return {...p,id,name:names[id],human:id===0,hp:id===0?100:82,shield:id===0?40:8,med:2,alt:id===0?31:0,yaw:atan2(-p.x,-p.z),pitch:-.12,phase:0,walk:0,strideX:0,strideZ:1,fast:0,impact:0,bank:0,aim:0,boost:0,dash:0,cd:rand(.4,1.9),flash:0,ammo:gun().mag,reserve:gun().mag*4,ko:0,reloading:0,heal:0,think:0,goal:null,enemy:null,strafe:rand(-1,1),stuck:0,turn:1,coat:pick([0xb43940,0x94355c,0x7d3059,0xd74a27]),seen:0}
}
function practice(){
  if(!readyForMatch(practice))return;
  deploy(true);drill=true;me.alt=0;me.x=0;me.z=-4;me.yaw=0;
  fighters=fighters.slice(0,9);
  for(let f of fighters.slice(1)){
   let a=(f.id-1)*TAU/8;Object.assign(f,spot(13*sin(a),13*cos(a)-4));f.strafe=f.id*PI/4
  }
  ring.r=92;mode='live';document.body.dataset.mode='live';document.body.dataset.flight='';
  notice(stats.touch?'Drag to aim  /  Hold FIRE':'Press C to lock, then hold F',3);viewCam()
}
function finishPractice(){
  mix.finish(false);
  silenceRadio();
  mode='end';resetInputs();$('playing').hidden=true;chime();
  showPanel('PILOT TRAINING','Warm-up complete',summary([[me.ko,'Targets hit'],[orders.total,'Orders'],[gun().name,'Final weapon']])+
    '<p>Ready to fly? Time a manual jump and land in the gold circle for full armor.</p>',
    [['Deploy',deploy],['Try again',practice,'ghost'],['Lobby',lobby,'ghost']],lobby,false)
}
function deploy(training=false){
 if(!readyForMatch(()=>deploy(training)))return;
 drill=false;
 stopOrbit();soundOn();resetInputs();closePanel();resize();
 if(!initialized){initRenderer();initialized=true}
 slot=0;weaponSlots=[stats.gun,(stats.gun+1)%weapons.length].map(id=>({id,ammo:weapons[id].mag,reserve:weapons[id].mag*4}));closest=aimAt=null;
 me=spawn(0,spots[stats.site]);me.pilot=stats.pilot;me.rig=stats.rigs[me.pilot];me.name=pilots[me.pilot];me.cd=0;fighters=[me];shots=[];sparks=[];drops=[];floaters=[];feed=[];toastTime=hitTime=hurtTime=elapsed=0;
 ring={x:0,z:0,r:92,endX:rand(-14,14),endZ:rand(-14,14)};
 for(let i=1;i<16;i++){
  let p;for(let attempt=0;attempt<70;attempt++){
   let a=rand(0,TAU),r=rand(19,73);p=spot(r*sin(a),r*cos(a));
   if(fighters.every(b=>dist(b,p)>17))break
  }
  fighters.push(spawn(i,p))
 }
 // Position an early rival in the general direction of the centre.
 for(let side of [0,.48,-.48,.91,-.91]){
  let a=me.yaw+side,p=spot(me.x+sin(a)*24,me.z+cos(a)*24);
  if(canSee(me,p)&&dist(me,p)>16){Object.assign(fighters[1],p);me.yaw=atan2(p.x-me.x,p.z-me.z);break}
 }
 for(let p of spots)drops.push({...spot(p.x+2,p.z+3),kind:1});
 for(let home of buildings){
  drops.push({x:home.x-1.94,z:home.z,kind:1},{x:home.x+1.94,z:home.z,kind:0})
 }
 for(let i=0,tries=0;i<57&&tries<500;tries++){
  let a=rand(0,TAU),r=rand(5,75),p=spot(r*sin(a),r*cos(a));
  if(inRoof(p.x,p.z)||drops.some(item=>dist(p,item)<3.6))continue;
  drops.push({...p,kind:i++%3})
 }
 flight={phase:'plane',time:0,target:{x:me.x,z:me.z},manual:false,roll:0};
 me.alt=51;me.x-=sin(me.yaw)*36;me.z-=cos(me.yaw)*36;
 mode='drop';document.body.dataset.mode='drop';document.body.dataset.flight='plane';$('lobby').hidden=true;$('playing').hidden=false;timeLast=performance.now();
 mix.begin(training===true);beginRadio(training===true);sfx(80,.83,.12,300);sfx(440,.53,.06,160,.2);viewCam()
}
function swapGun(){
 if(mode!=='live'||me.heal>0)return;
 Object.assign(weaponSlots[slot],{ammo:me.ammo,reserve:me.reserve});
 slot=1-slot;me.ammo=weaponSlots[slot].ammo;me.reserve=weaponSlots[slot].reserve;
 me.reloading=0;me.cd=max(me.cd,.18);sfx(780,.12,.064,190);notice(gun().name.toUpperCase(),.75)
}
function jump(manual=true){
 if(mode!=='drop'||flight.phase!=='plane')return;
 flight.manual=manual;flight.time=0;flight.phase='dive';document.body.dataset.flight='dive';
 sfx(480,.38,.12,73);sfx(1200,.24,.18,100,0,'noise')
}
function inRoof(x,z){return buildings.some(p=>abs(x-p.x)<4.65&&abs(z-p.z)<3.65)}
function flyIn(dt){
 const f=flight,u=sin(me.yaw),v=cos(me.yaw);f.time+=dt;
 if(f.phase==='plane'){
  const d=-36+7*f.time;
  me.x=f.target.x+u*d;me.z=f.target.z+v*d;
  if(f.time>=3.85)jump(false);return
 }
 const key=k=>Number(pressed.has(k));
 const x=key('KeyD')-key('KeyA')+key('ArrowRight')-key('ArrowLeft')+jx,z=key('KeyW')-key('KeyS')+key('ArrowUp')-key('ArrowDown')+jz;
 const speed=8.6/max(1,hypot(x,z)),ahead=z*speed+1.8;
 f.roll=lerp(f.roll,clamp(x,-1,1),min(1,dt*5));
 let X=me.x+(u*ahead+v*x*speed)*dt,Z=me.z+(v*ahead-u*x*speed)*dt;
 const radius=hypot(X,Z);if(radius>77){X*=77/radius;Z*=77/radius}
 if(f.time<=1.6)me.alt=51-14*f.time;
 else{
  if(f.phase==='dive'){f.phase='canopy';document.body.dataset.flight='canopy';sfx(180,.29,.126,530);sfx(550,.16,.18,80,0,'noise')}
  me.alt=max(0,28.6-(f.time-1.6)*8.4);
 }
 if(me.alt<8){
  if(!f.safe){
   f.safe=spot(X,Z);
   for(let i=0;i<120&&(inRoof(f.safe.x,f.safe.z)||crowded(f.safe.x,f.safe.z,1));i++){
    const a=i*2.39996,r=.085*i;f.safe=spot(X+sin(a)*r,Z+cos(a)*r)
   }
  }
  if(crowded(X,Z,.85)||inRoof(X,Z)){
   let a=clamp(dt*9,0,1);X=lerp(me.x,f.safe.x,a);Z=lerp(me.z,f.safe.z,a)
  }else f.safe={x:X,z:Z}
 }
 me.x=X;me.z=Z;me.phase+=dt;
 if(me.alt<=0){
  me.x=f.safe.x;me.z=f.safe.z;me.impact=1;
  let ace=f.manual&&dist(me,f.target)<5.5;
  if(ace){me.shield=75;chime(400)}
  mode='live';document.body.dataset.mode='live';document.body.dataset.flight='';
  notice(ace?'BULLSEYE   /   Full shield':stats.touch?'Drag to aim  /  Hold FIRE':'C to lock   /   Hold F to fire',3);
  sfx(100,.32,.25,33)
 }
}
function canSee(a,b){
 let dx=b.x-a.x,dz=b.z-a.z;
 for(let ob of obstacles){
  if(ob.h<1.21||abs(ob.x-(a.x+b.x)*.5)>ob.w+abs(dx)*.5||abs(ob.z-(a.z+b.z)*.5)>ob.d+abs(dz)*.5)continue;
  let p=(ob.x-ob.w-a.x)/(dx||.00001),q=(ob.x+ob.w-a.x)/(dx||.00001),r=(ob.z-ob.d-a.z)/(dz||.00001),s=(ob.z+ob.d-a.z)/(dz||.00001);
  if(max(0,min(p,q),min(r,s))<min(1,max(p,q),max(r,s)))return false
 }
 return true
}
function move(a,dx,dz,dt){
 const x=a.x,z=a.z,r=.36;
 a.x+=dx*dt;
 for(let s of obstacles)if(abs(a.z-s.z)<s.d+r&&abs(a.x-s.x)<s.w+r)a.x=s.x+(a.x<s.x?-1:1)*(s.w+r);
 a.z+=dz*dt;
 for(let s of obstacles)if(abs(a.x-s.x)<s.w+r-.0001&&abs(a.z-s.z)<s.d+r)a.z=s.z+(a.z<s.z?-1:1)*(s.d+r);
 let d=hypot(a.x,a.z),edge=min(81,shore(atan2(a.x,a.z))-5);
 if(d>edge){a.x*=edge/d;a.z*=edge/d}
 let l=hypot(a.x-x,a.z-z);
 const vel=l/dt,moving=clamp(vel/2.8,0,1);
 // Resolve real displacement in body space so strafing, reversing and wall contact share the same gait.
 if(l>.0001){
  const sx=(a.x-x)/l,sz=(a.z-z)/l,ux=sx*cos(a.yaw)-sz*sin(a.yaw),uz=sx*sin(a.yaw)+sz*cos(a.yaw);
  const smooth=a.walk<.08?1:1-Math.exp(-17*dt);
  a.strideX=lerp(a.strideX,ux,smooth);a.strideZ=lerp(a.strideZ,uz,smooth)
 }
 a.walk=lerp(a.walk,moving,1-Math.exp(-18*dt));
 a.fast=lerp(a.fast,clamp((vel-5)/4.1,0,1),1-Math.exp(-10*dt));
 a.bank=lerp(a.bank,-a.strideX*moving*(.37+.49*a.fast),1-Math.exp(-9*dt));
 if(a.boost<=0)a.phase+=min(17.3*dt,l*lerp(2.59,1.87,a.fast));
 return l
}
function enemyList(a){return fighters.filter(b=>b!==a&&b.hp>0)}
function closestVisible(a,range=100){
 let b=null,best=range;
 for(let f of fighters)if(f!==a&&f.hp>0){let d=dist(a,f);if(d<best&&canSee(a,f)){best=d;b=f}}
 return b
}
function findAim(){
 let best=Infinity;closest=null;aimAt=null;
 for(let e of enemyList(me)){
  let d=dist(me,e);if(d>gun().range||!canSee(me,e))continue;
  if(!closest||d<dist(me,closest))closest=e;
  let a=abs(angle(atan2(e.x-me.x,e.z-me.z)-me.yaw)),screen=project(e.x,1.2,e.z);
  if(!screen)continue;
  let metric=hypot(screen.x-W/2,(screen.y-H/2)*.66)/F;
  let limit=stats.assist?(stats.touch?.34:.225)+.9/(d+3):.48/(d+3)+.012;
  if((metric<limit||stats.assist&&a<.46&&d<5)&&metric<best){best=metric;aimAt=e}
 }
}
function snap(){
 if(mode!=='live')return;
 let b=closestVisible(me,gun().range),clear=!!b;
 if(!b)b=enemyList(me).sort((x,y)=>dist(x,me)-dist(y,me))[0];
 if(!b)return;
 me.yaw=atan2(b.x-me.x,b.z-me.z);me.pitch=-Math.atan(1.03/(dist(me,b)+3));
 notice(clear?'Target locked':'Rival behind cover',.82);sfx(670,.1,.045,915)
}
function reload(){
 if(mode!=='live'||me.reloading>0||me.ammo===gun().mag||!me.reserve)return;
 me.heal=0;me.reloading=gun().reload;sfx(260,.15,.08,110);sfx(420,.12,.04,950,.18)
}
function heal(){
 if(mode!=='live'||me.heal>0)return;
 if(!me.med||me.hp>=100){notice(me.med?'Health full':'No medkits',1);return}
 me.reloading=0;me.heal=1.5;sfx(220,.75,.061,618)
}
function dash(){
 if(mode!=='live'||me.dash>0)return;
 me.dash=6;me.boost=.38;me.heal=0;sfx(390,.38,.12,80);sfx(800,.22,.1,400,0,'noise')
}
function headHit(target){
 // Only a reticle actually over the projected head counts, even with assisted targeting.
 const p=project(target.x,1.69+target.alt,target.z);
 return !!p&&hypot(p.x-W/2,p.y-H/2)<=clamp(.15*p.k,4,31)
}
function damage(a,n,by,head=false){
 if(a===me&&orders.immune>0)return;
 if(a.hp<=0)return;
 let shield=by?min(n,a.shield):0;a.shield-=shield;a.hp=max(0,a.hp-(n-shield));
 if(a===me){
  hurtTime=.47;hurtFrom=by?atan2(by.x-a.x,by.z-a.z):null;
  if(by)sfx(133,.17,.085,48)
 }
 if(by===me){
  hitTime=.21;floaters.push({x:a.x,z:a.z,y:2.25,life:.84,txt:String(n),color:shield?'#63f5ff':'#ffe684'});
  sfx(1090,.09,.05,530)
 }
 if(a.hp>0)return;
 if(a===me&&secondChance()){mix.emit('knocked');return}
 if(by)by.ko++;
 feed.unshift({txt:(by?by.name:'Storm')+'   ×   '+a.name,life:3.3,mine:by===me});feed=feed.slice(0,3);
 if(a!==me){
  for(let i=0;i<14;i++)sparks.push({x:a.x,y:rand(.4,1.9),z:a.z,vx:rand(-1.9,1.9),vz:rand(-1.9,1.9),vy:rand(1,3),c:i%2?0xffb629:0x60efff,life:rand(.32,.74),r:rand(.055,.145)});
  drops.push({x:a.x,z:a.z,kind:floor(Math.random()*3)});
  if(by===me){me.dash=0;me.reserve+=12;notice('KO  /  '+a.name+'   •   Dash ready',1.8);chime(200)}
  if(by===me){
   const multi=elapsed-orders.lastKO<=5;
   mix.emit(multi?'multi':head?'headshot':'kill');
   if(head)notice('HEADSHOT   /   '+a.name,1.8)
  }
  checkKO(a,by);
 }else endMatch(by)
}
function shoot(a,b){
 let yours=a===me;
 if(a.cd>0||a.hp<=0)return;
 if(yours){
  if(a.reloading>0||a.heal>0)return;
  if(a.ammo<=0){if(a.reserve)reload();else{a.cd=.45;notice('Find gold ammo crates',1)}return}
  a.ammo--;a.cd=gun().rate;if(orders.task?.key==='rush')orders.task.shot=true;
  if(a.ammo===0&&!a.reserve){a.reserve=gun().mag;notice('Emergency magazine',1.6)}
 }else a.cd=rand(.54,1.15);
 let start=[a.x+sin(a.yaw)*.78,1.43+a.alt,a.z+cos(a.yaw)*.78],d=b?dist(a,b):45;
 let hit=b&&b.hp>0&&canSee(a,b)&&(yours||Math.random()<(b===me?clamp(.63-d*.011,.21,.64):.49));
 const head=hit&&yours&&headHit(b);
 let end=hit?[b.x,(head?1.69:1.32)+b.alt,b.z]:[a.x+sin(a.yaw)*d+(!yours?rand(-3,3):0),yours?1.47+sin(a.pitch)*d:rand(.3,3.2),a.z+cos(a.yaw)*d];
 a.flash=.073;shots.push({a:start,b:end,col:yours?0xfff489:0xff8647,life:.069});
 let v=yours?.126:.045*clamp(1-dist(a,me)/61,0,1);
 if(v>.003){sfx(yours?178:131,.166,v,43);sfx(2400,.1,v*1.5,100,0,'noise')}
 if(hit)damage(b,yours?gun().dmg*(head?2:1):b===me?floor(rand(5,10)):floor(rand(7,16)),a,head);
 if(yours&&a.ammo===0)reload()
}
function ai(a,dt){
 a.think-=dt;a.stuck-=dt;
 let rad=dist(a,ring),evade=rad>ring.r-5;
 if(a.think<=0){
  a.think=rand(.25,.49);a.enemy=closestVisible(a,46);a.strafe=rand(-1,1);
  if(!a.goal||dist(a,a.goal)<3||Math.random()<.085){
   let h=rand(0,TAU),r=rand(0,ring.r*.78);a.goal={x:ring.x+sin(h)*r,z:ring.z+cos(h)*r}
  }
 }
 let b=a.enemy;if(b?.hp<=0)b=null;
 let dest=evade?ring:(b||a.goal||ring),d=dist(a,dest),dir=atan2(dest.x-a.x,dest.z-a.z),speed=evade?5.9:3.25;
 if(b){
  a.yaw=atan2(b.x-a.x,b.z-a.z);
  if(!evade&&d<19){dir+=PI*.5*(a.strafe<0?-1:1);speed=1.6;if(d<4)dir=a.yaw+PI}
  if(elapsed>4&&a.cd<=0&&canSee(a,b))shoot(a,b)
 }else a.yaw=dir;
 if(a.stuck>0)dir+=a.turn*1.34;
 if(move(a,sin(dir)*speed,cos(dir)*speed,dt)<speed*dt*.38&&a.stuck<=0){a.stuck=rand(.55,1.35);a.turn=Math.random()>.5?1:-1}
}
function control(dt){
 let key=k=>Number(pressed.has(k));
 let steer=key('ArrowRight')-key('ArrowLeft')+key('KeyE')-key('KeyQ');
 me.yaw+=steer*dt*2.5;me.pitch=clamp(me.pitch+(key('ArrowUp')-key('ArrowDown'))*dt,-.67,.33);
 let x=key('KeyD')-key('KeyA')+jx,z=key('KeyW')-key('KeyS')+jz;
 if(me.boost>0&&!x&&!z)z=1;
 let firing=input.fire||input.mouse||key('KeyF')||tapFire||input.buffer>0;
 if(input.buffer>0)input.buffer-=dt;
 me.aim=lerp(me.aim,(firing||zoom)?1:0,1-Math.exp(-19*dt));
 me.impact=max(0,me.impact-dt*2.62);
 zoomAmount=lerp(zoomAmount,zoom?1:0,1-Math.exp(-19*dt));
 let speed=(me.boost>0?23:me.heal>0?3.4:zoom?4.2:key('ShiftLeft')||hypot(jx,jz)>.86?9.3:6.7)/max(1,hypot(x,z));
 move(me,(x*cos(me.yaw)+z*sin(me.yaw))*speed,(z*cos(me.yaw)-x*sin(me.yaw))*speed,dt);
 if(me.boost>0)me.alt=max(0,.65*sin(me.boost*PI/.38));else me.alt=0;
 if(me.reloading>0&&((me.reloading-=dt)<=0)){let n=min(me.reserve,gun().mag-me.ammo);me.ammo+=n;me.reserve-=n;sfx(490,.1,.05,830)}
 if(me.heal>0&&((me.heal-=dt)<=0)){me.hp=min(100,me.hp+55);me.med--;chime()}
 viewCam();findAim();
 if(firing){
  // Target selection can assist a shot, but only the explicit lock control turns the camera.
  if(me.cd<=0)input.buffer=0;
  shoot(me,aimAt)
 }
 tapFire=false;
 for(let i=drops.length-1;i>=0;i--){
  let q=drops[i];if(dist(q,me)>1.85||!canSee(me,q))continue;
  if(q.kind===1&&me.shield>=75||q.kind===0&&me.med>=5)continue;
  if(!q.kind)me.med++;else if(q.kind===1)me.shield=min(75,me.shield+35);else me.reserve+=gun().mag;
  notice('+ '+lootNames[q.kind],1.3);drops.splice(i,1);chime()
 }
}
function viewCam(){
 let a=me.yaw,s=sin(a),c=cos(a),fall=mode==='drop'||mode==='paused'&&prior==='drop';
 let depth=lerp(2.92,1.96,zoomAmount),side=lerp(W<H?.45:.565,W<H?.32:.52,zoomAmount),height=lerp(1.963,1.83,zoomAmount);
 if(!fall){
  height-=.118*sin(me.impact*PI)*me.impact;
  height+=.015*me.walk*cos(me.phase*2)*(1-zoomAmount)
 }
 if(fall){
  const plane=flight.phase==='plane',dive=flight.phase==='dive';
  const n=clamp(flight.time/.62,0,1),level=clamp(me.alt/9,0,1);
  depth=(plane?20:dive?lerp(18,8,n):lerp(6,9.3,level))*(W<H?1.28:1);
  height=(plane?9:dive?lerp(12,8,n):lerp(3.4,8,level))*(W<H?1.28:1);
  const slope=plane?-.333:dive?lerp(-.46,-.74,n):lerp(-.23,-.47,level);
  const orbit=plane?.39+.087*sin(flight.time*.874):0;
  C={x:me.x-sin(a+orbit)*depth,y:me.alt+height,z:me.z-cos(a+orbit)*depth,yaw:a+orbit,pitch:slope,near:false,zoom:1};
  view();return
 }
 let mul=1;
 if(!fall){
  for(let f=.08;f<=1;f+=.06){
   let x=me.x+(-s*depth+c*side)*f,z=me.z+(-c*depth-s*side)*f;
   if(obstacles.some(o=>o.h>1.58&&abs(x-o.x)<o.w+.13&&abs(z-o.z)<o.d+.13)){mul=max(.04,f-.07);break}
  }
 }
 C={x:me.x+(-s*depth+c*side)*mul,y:1.66+(height-1.66)*mul+me.alt,z:me.z+(-c*depth-s*side)*mul,yaw:a,pitch:me.pitch,near:mul*depth<.98,zoom:lerp(1,gun()===weapons[2]?1.75:1.32,zoomAmount)};
 view()
}
function updateGame(dt){
 t+=dt;toastTime-=dt;hitTime-=dt;hurtTime-=dt;
 if(mode==='drop'){
  flyIn(dt);
  viewCam();return
 }
 elapsed+=dt;mix.step(dt,elapsed>13);
 let p=clamp((elapsed-13)/116,0,1);
 ring.r=max(.15,92-89*p-max(0,elapsed-129)*.8);ring.x=ring.endX*p;ring.z=ring.endZ*p;
 for(let a of fighters)if(a.hp>0){a.cd-=dt;a.flash-=dt;a.dash-=dt;a.boost-=dt}
 control(dt);
 if(mode==='live')tickRadio(dt);
 for(let a of fighters){
  if(mode!=='live')return;
  if(a.hp<=0)continue;
  if(!a.human){
   if(drill){
    a.yaw=a.strafe+1.6*sin(elapsed*1.7);move(a,cos(a.yaw)*1.7,sin(a.yaw)*1.7,dt)
   }else ai(a,dt)
  }
  if(a.hp>0&&dist(a,ring)>ring.r)damage(a,dt*(elapsed>129?52:elapsed>97?13:6),null);
 }
 if(mode!=='live')return;
 if(drill&&(elapsed>=20||alive().length===1)){finishPractice();return}
 if(alive().length===1&&me.hp>0){endMatch();return}
 for(let list of [shots,feed,sparks,floaters])for(let i=list.length-1;i>=0;i--)if((list[i].life-=dt)<=0)list.splice(i,1);
 for(let q of sparks){q.x+=q.vx*dt;q.z+=q.vz*dt;q.y+=q.vy*dt;q.vy-=dt*5}
 for(let q of floaters)q.y+=dt*1.08;
 viewCam()
}

