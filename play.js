'use strict';
function resize(){
 W=innerWidth;H=innerHeight;dp=min(devicePixelRatio||1,2,Math.sqrt(2900000/W/H));
 let s=min(dp,Math.sqrt(1650000/W/H));
 world.width=Math.round(W*s);world.height=Math.round(H*s);hud.width=Math.round(W*dp);hud.height=Math.round(H*dp);ui.setTransform(dp,0,0,dp,0,0);
 if(me)viewCam()
}
function paintMap(c,x,y,r,live){
 c.save();c.translate(x,y);c.scale(r/100,r/100);
 c.fillStyle='#183947';c.fillRect(-300,-220,600,440);
 c.lineWidth=1;c.beginPath();
 for(let i=-250;i<250;i+=25){c.moveTo(i,-200);c.lineTo(i,200);c.moveTo(-250,i);c.lineTo(250,i)}c.strokeStyle='#80deed26';c.stroke();
 c.beginPath();for(let i=0;i<145;i++){let a=TAU*i/144,d=shore(a);c.lineTo(d*sin(a),-d*cos(a))}c.closePath();c.lineWidth=9;c.strokeStyle='#3c8384';c.stroke();c.lineWidth=3;c.strokeStyle='#ebd6a1';c.stroke();c.fillStyle='#597c5a';c.fill();
 for(let a of [0,1.97,-1.08]){c.beginPath();c.moveTo(0,0);c.lineTo(71*sin(a),-71*cos(a));c.lineWidth=4;c.strokeStyle='#bfa974';c.stroke()}
 for(let o of obstacles){c.fillStyle=o.kind==='tree'?'#2d624b':o.kind==='rock'?'#577055':'#253943';let w=max(1.35,o.w);c.fillRect(o.x-w,-o.z-max(o.d,1),w*2,max(2.4,o.d*2))}
 function circ(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
 if(live){
  c.lineWidth=2;c.strokeStyle='#c5ffff';c.beginPath();c.arc(ring.x,-ring.z,ring.r,0,TAU);c.stroke();
  for(let b of fighters)if(b!==me&&b.hp>0&&(dist(b,me)<32||b.flash>0))circ(b.x,-b.z,3.6,'#ff544c');
  if(mode==='drop'){
   const p=flight.target;
   circ(p.x,-p.z,9,'#ffda28');circ(p.x,-p.z,5,'#173446');
   c.beginPath();c.moveTo(me.x,-me.z);c.lineTo(p.x,-p.z);c.strokeStyle='#ffe562';c.lineWidth=2;c.stroke()
  }
  c.translate(me.x,-me.z);c.rotate(me.yaw);c.beginPath();c.moveTo(0,-11);c.lineTo(7,7);c.lineTo(0,4);c.lineTo(-7,7);c.closePath();c.strokeStyle='#152436';c.lineWidth=2.7;c.stroke();c.fillStyle='#ffe84d';c.fill()
 }else for(let p of spots){circ(p.x,-p.z,8,'#20343e');circ(p.x,-p.z,5.5,p===spots[stats.site]?'#ffba21':'#fff')}
 c.restore()
}
function rect(x,y,w,h,c){ui.fillStyle=c;ui.fillRect(x,y,w,h)}
function line(x,y,u,v,c='#fff',width=2){ui.strokeStyle=c;ui.lineWidth=width;ui.beginPath();ui.moveTo(x,y);ui.lineTo(u,v);ui.stroke()}
function label(s,x,y,size,color='white',align='left'){
 ui.font='800 '+size+'px "Segoe UI",Arial,sans-serif';ui.fillStyle=color;ui.textAlign=align;ui.textBaseline='middle';ui.shadowColor='#06121e';ui.shadowBlur=3;ui.shadowOffsetY=1;ui.fillText(s,x,y);ui.shadowBlur=ui.shadowOffsetY=0
}
function drawHud(){
 ui.clearRect(0,0,W,H);let mid=W/2,cy=H/2,small=H<520,narrow=W<600,k=clamp(min(H/700,W/1130),.76,1.4),m=small?10:16,r=clamp(min(W,H)*.108,41,101),size=clamp(15*k,12,22),live=mode!=='drop';
 if(live&&!drill&&dist(me,ring)>ring.r){
  rect(0,0,W,H,'#0089e940');let dir=angle(atan2(ring.x-me.x,ring.z-me.z)-me.yaw);
  label((abs(dir)<.35?'↑':dir>0?'→':'←')+'   REACH THE RING   '+Math.ceil(dist(me,ring)-ring.r)+' m',mid,H*.29,size+2,'#97ffff','center')
 }
 if(hurtTime>0){
  let g=ui.createRadialGradient(mid,cy,H*.28,mid,cy,max(W,H)*.58);g.addColorStop(0,'#ff343400');g.addColorStop(1,'rgba(255,28,17,'+hurtTime*.93+')');rect(0,0,W,H,g);
  if(hurtFrom!=null){let a=angle(hurtFrom-me.yaw);ui.save();ui.translate(mid,cy);ui.rotate(a);ui.strokeStyle='#ff4331';ui.lineWidth=6;ui.beginPath();ui.arc(0,0,77*k,-1.96,-1.18);ui.stroke();ui.restore()}
 }
 if(live)for(let a of enemyList(me)){
  let d=dist(me,a);if(d>55||!canSee(me,a))continue;
  let p=project(a.x,2.42,a.z);
  if(!p||p.y<0||p.x<0||p.x>W)continue;
  let w=clamp(620/(d+1),19,52)*k;
  rect(p.x-w/2-1,p.y-1,w+2,5,'#0d1c26');rect(p.x-w/2,p.y,w*a.hp/82,3,'#ff513e');
  if(a===aimAt)label(a.name+'  '+Math.ceil(d)+'m',p.x,p.y-12*k,size,'#ffffff','center');
  else{ui.beginPath();ui.moveTo(p.x-4,p.y-9);ui.lineTo(p.x+4,p.y-9);ui.lineTo(p.x,p.y-3);ui.fillStyle='#ff563b';ui.fill()}
 }
 for(let f of floaters){let p=project(f.x,f.y,f.z);if(p)label(f.txt,p.x+16,p.y-10,24*k,f.color,'center')}
 const lootTags=[];
 if(live)for(let q of drops)if(dist(me,q)<11&&canSee(me,q)){
  let p=project(q.x,1.48,q.z);
  if(!p||p.x<33*k||p.x>W-33*k||p.y<48||p.y>H-65)continue;
  while(lootTags.some(v=>abs(v.x-p.x)<62*k&&abs(v.y-p.y)<16*k))p.y-=17*k;
  lootTags.push(p);
  label(lootNames[q.kind],p.x,p.y,12*k,['#73ffba','#5beeff','#ffdc49'][q.kind],'center')
 }
 ui.save();ui.beginPath();ui.arc(m+r,m+r,r,0,TAU);ui.clip();paintMap(ui,m+r,m+r,r,true);ui.restore();
 ui.beginPath();ui.arc(m+r,m+r,r,0,TAU);ui.lineWidth=2;ui.strokeStyle='#e6f4edc9';ui.stroke();label('N',m+r,m+8,12,'#fff','center');
 let mult=me.dash>0?1-me.dash/6:1;
 if(!narrow){
  let deg=((me.yaw*180/PI)%360+360)%360;
  rect(mid-128*k,0,256*k,42*k,'#09131c8c');
  for(let i=Math.round(deg/15)-3;i<=Math.round(deg/15)+3;i++){
   let ang=(i*15+360)%360,x=mid+(i*15-deg)*2.05*k;
   line(x,6,x,10,'#ddd',1);
   label(['N','NE','E','SE','S','SW','W','NW'][ang/45]??String(ang),x,24*k,size*.9,'#f8f3e7','center')
  }
  label('▴',mid,39*k,size,'#ffba1e','center')
 }
 let wait=elapsed<13?'RING IN  '+Math.ceil(13-elapsed)+'s':'RING   '+Math.ceil(ring.r)+' m';
 if(live)label(drill?'WARM-UP   '+Math.ceil(20-elapsed)+'s':wait,mid,narrow?24:61*k,size,elapsed<13?'white':'#7df8ff','center');
 let rightEdge=W-m-(small?42:51),bw=narrow?97:173*k;
 rect(rightEdge-bw,m,bw,small?32:40,'#09151eef');
 label((narrow?'● ':'ALIVE  ')+alive().length,rightEdge-bw+9,m+(small?16:20),size,'#fff');
 label('KO '+me.ko,rightEdge-10,m+(small?16:20),size,'#ffcb38','right');
 if(!narrow)feed.forEach((f,i)=>label(f.txt,W-m,m+(small?47:59)+i*20*k,size*.91,f.mine?'#ffe361':'#eff4f4','right'));
 if(!live){

  let plane=flight.phase==='plane',distance=dist(me,flight.target),good=plane?distance<14.5:distance<5.5;
  let w=min(narrow?W*.84:362*k,410),y=narrow?H*.72:H*.83;
  rect(mid-w/2,y-39*k,w,80*k,'#0b172ae0');
  let primary=plane?(good?'JUMP NOW':'APPROACHING'):flight.phase==='dive'?'FREEFALL':'GLIDING';
  label(primary+'   /   '+spots[stats.site].name.toUpperCase(),mid,y-20*k,16*k,good?'#ffde42':'white','center');
  if(plane){
   let bar=w*.8,l=mid-bar/2,progress=clamp(flight.time/3.85,0,1);
   rect(l,y-2,bar,5,'#5f727a');rect(l+bar*.8,y-2,bar*.2,5,'#ffbc1c');rect(l+bar*progress-2,y-6,4,13,'white');
   label((stats.touch?'Tap Jump':'Space to jump')+' in gold for full shield',mid,y+22*k,14*k,'#ffdf91','center')
  }else{
   label(Math.ceil(me.alt)+' m up   /   '+Math.ceil(distance)+' m to target',mid,y+1*k,14*k,'#fff','center');
   label(stats.touch?'Steer with the left stick':'Steer with WASD or arrows',mid,y+22*k,14*k,'#ffdf91','center')
  }
  return
 }
 let wide=narrow?W*.43:min(286*k,W*.29),bx=m,by=H-m-15*k;
 rect(bx-5,by-33*k,wide+10,51*k,'#0b151fc7');
 rect(bx,by-8*k,wide,5*k,'#535f68');rect(bx,by-8*k,wide*me.shield/75,5*k,'#45e3ff');
 rect(bx,by,wide,12*k,'#3a4554');rect(bx,by,wide*me.hp/100,12*k,me.hp>32?'#67eba7':'#ff633b');
 label('HP '+Math.ceil(me.hp)+'   /   '+Math.ceil(me.shield)+' SP',bx+2,by-21*k,size,'#fff');
 if(!narrow)label('+ '+me.med+' KITS',bx+wide-2,by-21*k,size,'#7cedbf','right');
 let aw=narrow?W*.41:198*k,ax=W-m-aw;
 rect(ax,by-37*k,aw,54*k,'#0b151fd6');
 label(gun().name.toUpperCase(),ax+9*k,by-23*k,size,'#ffcf42');
 if(!stats.touch&&!narrow)label('X  SWAP',ax+aw-9*k,by-23*k,12*k,'#fff','right');
 label(me.ammo+' / '+me.reserve,ax+9*k,by+2*k,20*k);
 label(me.dash>0?Math.ceil(me.dash)+'s':'DASH',ax+aw-10,by+1*k,13*k,'#9cfff5','right');
 rect(ax,by+16*k,aw*mult,3,'#46edde');
 if(!stats.touch&&!narrow){
  if(W>1080)label('WASD  Move    •    Drag  Aim    •    F  Fire    •    C  Lock    •    Space  Dash',mid,H-17,clamp(W*.011,11,17),'#fff','center')
  else label('F  Fire    •    C  Lock    •    Space  Dash',mid,H-17,11,'#fff','center')
 }
 let s =(me.flash>0?10:6)*k,clr=aimAt?'#ff7b4d':'#fff';
 for(let i of [-1,1]){
  for(let j of [3.4,1.8]){let col=j>2?'#16273d':clr;line(mid+i*s,cy,mid+i*(s+8),cy,col,j);line(mid,cy+i*s,mid,cy+i*(s+8),col,j)}
  if(hitTime>0)for(let h of [-1,1])line(mid+i*8,cy+h*8,mid+i*14,cy+h*14,'#ffdb52',3)
 }
 rect(mid-1.5,cy-1.5,3,3,clr);
 if(me.reloading>0||me.heal>0){
  let heal=me.heal>0,f=heal?me.heal/1.5:me.reloading/gun().reload;
  label(heal?'HEALING':'RELOADING',mid,cy+53*k,size,'white','center');rect(mid-60,cy+68*k,120,4,'#102131');rect(mid-60,cy+68*k,120*(1-f),4,'#ffd056')
 }
 if(toastTime>0){let w=min(W*.93,max(167,toast.length*size*.56));let y=small?H*.76:H*.788;rect(mid-w*.5,y-14,w,28,'#0b1828c9');label(toast,mid,y,min(size,(W*.9)/(toast.length*.55)),'#ffde80','center')}
 if(stats.touch){$('medCount').textContent=me.med;$('boostBtn').style.opacity=me.dash>0?.48:1}
}
function refreshMenu(){
 document.body.classList.toggle('touch',stats.touch);
 $('location').textContent=spots[stats.site].name;
 $('pilotName').textContent=pilots[stats.pilot].toUpperCase();
 $('lineup').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===stats.pilot)));
 $('level').textContent='LV '+String(1+floor(stats.xp/500)).padStart(2,'0');
 $('xp').style.width=max(4,stats.xp%500/5)+'%';
 $('mute').querySelector('use').setAttribute('href','#sound'+Number(stats.audio));$('mute').title=stats.audio?'Mute':'Unmute';
 let map=$('mapCard');paintMap(map.getContext('2d'),349,95,116,false);
 save()
}
function closePanel(){
 $('overlay').hidden=true;document.activeElement?.blur();$('lobby').inert=false
}
function showPanel(kicker,title,body,buttons,exit,canClose=true){
 $('lobby').inert=true;$('overlay').hidden=false;$('overtitle').textContent=kicker;$('title').textContent=title;
 $('body').innerHTML=body;$('actions').replaceChildren();$('close').hidden=!canClose;$('close').onclick=exit;
 for(let [name,fn,kind] of buttons){let b=document.createElement('button');b.className=kind||'gold';b.textContent=name;b.onclick=fn;$('actions').appendChild(b)}
 $('panel').scrollTop=0;
}
function summary(data){return '<div class="cols">'+data.map(([x,y])=>'<div class="stat"><b class="num">'+x+'</b><small>'+y+'</small></div>').join('')+'</div>'}
function armory(){
 showPanel('FLIGHT KIT','Armory',weapons.map((g,i)=>'<button class="choice '+(i===stats.gun?'selected':'')+'"><span><b class="gunName">'+g.name+'</b>'+g.desc+'</span><small>'+g.mag+' RDS<br>'+g.range+' M</small></button>').join('')+'<p>Your second weapon is '+weapons[(stats.gun+1)%weapons.length].name+'. Press X or tap Swap during a match.</p>',[['Done',closePanel]],closePanel);
 $('body').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{stats.gun=i;refreshMenu();chime();armory()})
}
function chooseDrop(){
 let desc=['A radio tower and hillside cottages.','Bright cargo lanes and close cover.','Two cabins near the southern shore.'];
 showPanel('EMBER CAY  /  SOLO','Landing zone',spots.map((p,i)=>'<button class="choice '+(i===stats.site?'selected':'')+'"><span><b class="gunName">'+p.name+'</b>'+desc[i]+'</span><small>'+['NORTHWEST','NORTHEAST','SOUTH'][i]+'</small></button>').join(''),[['Confirm',closePanel]],closePanel);
 $('body').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{stats.site=i;refreshMenu();chime();chooseDrop()})
}
function career(){
 showPanel(pilots[stats.pilot].toUpperCase()+'  /  DEVICE RECORD','Career',summary([[stats.matches,'Matches'],[stats.wins,'Wins'],[stats.kos,'Knockouts'],[stats.best||'–','Best KOs']])+'<p><b>'+stats.xp+' XP</b> earned. You level up every 500 XP. Match results stay in this browser.</p>',[['Back',closePanel]],closePanel)
}
function settings(back=closePanel){
 showPanel('PREFERENCES','Settings','<label class="option">Look sensitivity <input id="sens" type="range" min="0.35" step="0.05" max="2.1" value="'+stats.sens+'"></label>'+['assist','touch','audio'].map((s,i)=>'<div class="option">'+['Aim assist','Touch controls','Sound'][i]+'<button id="'+s+'Opt">'+(stats[s]?'ON':'OFF')+'</button></div>').join(''),[['Done',back]],back);
 $('sens').oninput=e=>{stats.sens=Number(e.target.value);save()};
 for(let s of ['assist','touch','audio'])$(s+'Opt').onclick=()=>{stats[s]=!stats[s];refreshMenu();soundOn();sfx(700);$(s+'Opt').textContent=stats[s]?'ON':'OFF'}
}
function guide(back=closePanel){
 showPanel('EMBER CAY  /  SOLO','Field guide','<p><b>Be the last pilot standing.</b> Choose a landing zone and a weapon before deploying against 15 bots. Stay inside the shrinking blue circle.</p><p><b>Precision drop</b> &nbsp; Press Space or tap Jump as the marker reaches gold. Steer with WASD or the stick. Jump manually and land inside the gold circle for a full shield. Miss the jump and your pilot exits automatically.</p><p><b>Desktop</b> · WASD to move, Shift to sprint. Drag to look or use Q and E. Hold left click or F to fire, right click to zoom. C faces the nearest visible rival. X swaps weapons, R reloads, H heals and Esc pauses.</p><p><b>Touch</b> · Move with the stick and drag the sky to aim. Use the crosshair to face a rival, then hold the fire button.</p><p><b>Wing Dash</b> · Press Space or tap the wings. A knockout instantly recharges your dash. Walk over green, blue and gold crates for medkits, armor and ammo.</p><p>Use a modern browser on phone or computer. Landscape view recommended.</p>',[['Got it',back]],back)
}
let prior='live';
function pause(){
 if(!['drop','live'].includes(mode))return;prior=mode;mode='paused';resetInputs();$('playing').hidden=true;pauseMenu()
}
function pauseMenu(){
 showPanel(drill?'TARGET PRACTICE':'EMBER CAY','Paused','<p>'+gun().name+' &nbsp; / &nbsp; '+alive().length+' alive &nbsp; / &nbsp; '+me.ko+' KOs</p><div class="cols"><button class="choice" id="controls">Field guide</button><button class="choice" id="prefs">Settings</button></div>',[['Resume',resume],['Leave match',lobby,'ghost']],resume);
 $('controls').onclick=()=>guide(pauseMenu);$('prefs').onclick=()=>settings(pauseMenu)
}
function resume(){closePanel();mode=prior;$('playing').hidden=false;timeLast=performance.now();soundOn()}
function lobby(){mode='lobby';document.body.dataset.mode=mode;closePanel();resetInputs();$('playing').hidden=true;$('lobby').hidden=false;refreshMenu()}
function endMatch(by){
 if(mode!=='live')return;
 mode='end';resetInputs();$('playing').hidden=true;
 let win=me.hp>0,rank=win?1:alive().length+1,xp=30+me.ko*32+floor(elapsed)+(win?180:0);
 stats.xp+=xp;stats.kos+=me.ko;stats.best=max(stats.best,me.ko);stats.matches++;if(win)stats.wins++;save();
 sfx(win?430:260,.83,.14,win?920:62);if(win)chime(390);
 showPanel('EMBER CAY  /  FINAL REPORT',win?'Sky champion':'Placed #'+rank+' of 16',summary([[me.ko,'KOs'],[floor(elapsed)+'s','Survived'],['+'+xp,'XP']])+'<p>'+(win?'The island is yours.':by?'Knocked out by <b>'+by.name+'</b>. Use cover to heal before your next push.':'The storm caught you. Follow the blue circle and dash back to safety.')+'</p>',[['Play again',deploy],['Lobby',lobby,'ghost']],lobby,false)
}
function bind(){
 let buttons={warm:practice,gear:armory,landing:chooseDrop,guide:()=>guide(),career,settings:()=>settings(),mute:()=>{stats.audio=!stats.audio;refreshMenu();soundOn();sfx(440)},expand:async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('expand').hidden=true}},deploy,pauseGame:pause};
 Object.entries(buttons).forEach(([id,f])=>{$(id).onclick=()=>{soundOn();sfx(470,.08,.039,270);f()}});
 $('jumpBtn').onclick=()=>{jump();$('jumpBtn').blur()};
 $('swapBtn').onclick=()=>{swapGun();$('swapBtn').blur()};
 if(!document.fullscreenEnabled)$('expand').hidden=true;
 for(let [id,f] of Object.entries({boostBtn:dash,lockBtn:snap,healBtn:heal,reloadBtn:reload}))$(id).onpointerdown=e=>{e.preventDefault();f()};
 let stick=$('stick'),fire=$('fireBtn');
 function stickMove(e){
  let b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width*.5,y=e.clientY-b.top-b.height*.5,n=max(hypot(x,y),b.width*.34);
  jx=x/n;jz=-y/n;stick.firstElementChild.style.transform='translate('+jx*b.width*.32+'px,'+(-jz*b.width*.32)+'px)'
 }
 stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(e.pointerId);stickMove(e)};
 stick.onpointermove=e=>{if(e.pointerId===stickId)stickMove(e)};
 stick.onlostpointercapture=()=>{stickId=null;jx=jz=0;stick.firstElementChild.style.transform=''};
 fire.onpointerdown=e=>{fire.setPointerCapture(e.pointerId);input.fire=true;tapFire=true;if(stats.assist&&!aimAt)snap()};
 fire.onlostpointercapture=()=>input.fire=false;
 hud.onpointerdown=e=>{
  if(mode!=='live')return;
  e.preventDefault();if(e.button===2)zoom=true
  if(lookId!==null)return;lookId=e.pointerId;hud.setPointerCapture(e.pointerId);grabX=e.clientX;grabY=e.clientY;
  if(e.pointerType==='mouse'&&e.button===0){input.mouse=true;input.downTime=performance.now()}
 };
 hud.onpointermove=e=>{
  if(mode!=='live'||e.pointerId!==lookId)return;
  let dx=e.clientX-grabX,dy=e.clientY-grabY;grabX=e.clientX;grabY=e.clientY;
  let speed=stats.sens*(e.pointerType==='mouse'?.0055:.0083)/(zoom?1.55:1);
  me.yaw+=dx*speed;me.pitch=clamp(me.pitch-dy*speed*.66,-.67,.33)
 };
 function lookEnd(e){if(e.button===2)zoom=false;if(e.pointerId!==lookId)return;if(e.type==='pointerup'&&input.mouse&&performance.now()-input.downTime<110)tapFire=true;lookId=null;input.mouse=false}
 hud.onpointerup=hud.onpointercancel=hud.onlostpointercapture=lookEnd;
 window.addEventListener('pointerup',e=>{if(e.button===2)zoom=false});
 window.addEventListener('contextmenu',e=>{if(mode==='live')e.preventDefault()});
 const codeFor=e=>{
  if(e.code&&e.code!=='Unidentified')return e.code;
  if(e.key===' ')return 'Space';
  if(e.key==='Shift')return 'ShiftLeft';
  return /^[a-z]$/i.test(e.key)?'Key'+e.key.toUpperCase():e.key
 };
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  const code=codeFor(e);
  if(code==='Escape'||code==='KeyP'){
   if(!$('overlay').hidden){if(!$('close').hidden)$('close').click()}else pause();return
  }
  if(mode==='lobby'&&$('overlay').hidden&&code==='Enter'&&document.activeElement===document.body){deploy();return}
  if(mode==='drop'){
   if(code==='Space'){e.preventDefault();jump()}else pressed.add(code);
   return
  }
  if(mode!=='live')return;
  if(code==='KeyX')swapGun();
  if(['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Space','KeyF'].includes(code))e.preventDefault();
  pressed.add(code);
  if(code==='KeyC')snap();if(code==='Space')dash();if(code==='KeyH')heal();if(code==='KeyR')reload();if(code==='KeyF')input.buffer=.15
 });
 addEventListener('keyup',e=>pressed.delete(codeFor(e)));
 window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 window.addEventListener('resize',resize);
}
function initPilot(){
 const stage=$('turntable');
 pilots.forEach((name,i)=>{
  let b=document.createElement('button');b.className='pilot';
  b.title='Select '+name;b.setAttribute('aria-label','Select '+name);b.style.backgroundPosition=(i*50)+'% 0%';
  b.onclick=()=>{stats.pilot=i;poseAngle=.23;spin=0;refreshMenu();soundOn();chime(i*34)};
  $('lineup').appendChild(b)
 });
 let pivot=null,drag=0;
 stage.onpointerdown=e=>{pivot=e.clientX;drag=0;stage.setPointerCapture(e.pointerId)};
 stage.onpointermove=e=>{if(pivot==null)return;let diff=e.clientX-pivot;drag+=abs(diff);poseAngle+=diff*.016;spin=diff*.008;pivot=e.clientX};
 stage.onpointerup=()=>{if(drag<5)closeUp=!closeUp;pivot=null};
 stage.onpointercancel=()=>{pivot=null};
 $('portraitZoom').onclick=()=>{closeUp=!closeUp};
 if(!initialized){initRenderer();initialized=true}
}
let poseAngle=.23,spin=0,closeUp=false,portraitFactor=0,studioTime=-100;
function lobbyFrame(dt){
 t+=dt;spin*=Math.exp(-dt*8);poseAngle+=spin*dt*29;portraitFactor=lerp(portraitFactor,closeUp?1:0,1-Math.exp(-dt*8));
 const tall=W/H<.8,level=portraitFactor;
 C={x:0,y:lerp(tall?.872:1.28,1.658,level),z:-4.24,yaw:0,pitch:lerp(tall?-.052:-.074,-.034,level),zoom:1};view();
 F=H*lerp(tall?1.28:1.96,tall?3.24:4.53,level);
 offset=0;actor({id:0,x:0,z:0,yaw:PI+poseAngle+.038*sin(t*.87),alt:0,phase:0,boost:0,walk:0,flash:0,pitch:0},true);
 render(true)
}
function main(now){
 let dt=clamp((now-timeLast)/1000,0,.105);timeLast=now;
 if(mode==='lobby'&&!document.hidden&&now-studioTime>(gl?32:65)){
  let delta=min(.08,(now-studioTime)/1000);studioTime=now;lobbyFrame(delta)
 }
 if(mode==='live'||mode==='drop'){
  while(dt>.000001&&['live','drop'].includes(mode)){let d=min(dt,.025);updateGame(d);dt-=d}
  buildFrame();render();drawHud()
 }
 requestAnimationFrame(main)
}
function init(){
 resize();makeWorld();
 let c=document.createElement('canvas').getContext('2d');c.font='90px Impact, monospace';let fw=c.measureText('STORMDROP').width;
 if(fw>485)document.body.classList.add('compact');
 for(let i=0;i<47;i++){let part=document.createElement('i');part.style.cssText='left:'+rand(0,100)+'%;bottom:'+rand(-18,50)+'%;animation-delay:-'+rand(0,8)+'s;animation-duration:'+rand(3,9)+'s;scale:'+rand(.3,1.22);$('ash').appendChild(part)}
 initPilot();bind();refreshMenu();requestAnimationFrame(main)
}
init();

