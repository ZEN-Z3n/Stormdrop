'use strict';
let safeL=0,safeR=0,safeT=0,safeB=0,renderBudget=1,loadTime=0,loadFrames=0;
function resize(){
 if(stats.touch&&(W!==innerWidth||abs(H-innerHeight)>120)&&(mode==='live'||mode==='drop'))resetInputs();
 const css=window.getComputedStyle?.(document.body);
 [safeL,safeR,safeT,safeB]=['left','right','top','bottom'].map(k=>parseFloat(css?.getPropertyValue('--inset-'+k))||0);
 W=innerWidth;H=innerHeight;dp=min(devicePixelRatio||1,2,Math.sqrt(2900000/W/H));
 let s=min(dp,Math.sqrt((stats.touch?980000*renderBudget:1650000)/W/H));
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
  if(mode==='live'&&orders.task?.target){const p=orders.task.target;circ(p.x,-p.z,8,'#382509');circ(p.x,-p.z,6,'#ffda28')}
  mapEcho(c);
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
 ui.clearRect(0,0,W,H);let mid=W/2,cy=H/2,small=H<520,narrow=W<600,k=clamp(min(H/700,W/1130),.76,1.4),m=small?10:16,r=clamp(min(W,H)*.103,narrow?32:36,narrow?57:94),size=clamp(15*k,12,22),live=mode!=='drop';
 const mapX=m+r+safeL,mapY=m+r+safeT;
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
 ui.save();ui.beginPath();ui.arc(mapX,mapY,r,0,TAU);ui.clip();paintMap(ui,mapX,mapY,r,true);ui.restore();
 ui.beginPath();ui.arc(mapX,mapY,r,0,TAU);ui.lineWidth=2;ui.strokeStyle='#e6f4edc9';ui.stroke();label('N',mapX,m+safeT+8,12,'#fff','center');
 let mult=me.dash>0?1-me.dash/6:1;
 if(!narrow&&(!stats.touch||W>=680)){
  let deg=((me.yaw*180/PI)%360+360)%360;
  rect(mid-128*k,safeT,256*k,42*k,'#09131c8c');
  for(let i=Math.round(deg/15)-3;i<=Math.round(deg/15)+3;i++){
   let ang=(i*15+360)%360,x=mid+(i*15-deg)*2.05*k;
   line(x,safeT+6,x,safeT+10,'#ddd',1);
   label(['N','NE','E','SE','S','SW','W','NW'][ang/45]??String(ang),x,safeT+24*k,size*.9,'#f8f3e7','center')
  }
  label('▴',mid,safeT+39*k,size,'#ffba1e','center')
 }
 let wait=elapsed<13?'RING IN  '+Math.ceil(13-elapsed)+'s':'RING   '+Math.ceil(ring.r)+' m';
 if(live)label(drill?'WARM-UP   '+Math.ceil(20-elapsed)+'s':wait,mid,safeT+(narrow&&W<H?76:narrow||stats.touch&&W<680?28:61*k),size,elapsed<13?'white':'#7df8ff','center');
 let rightEdge=W-m-safeR-(small?50:51),bw=narrow?96:173*k;
 rect(rightEdge-bw,m+safeT,bw,small?32:40,'#09151eef');
 label((narrow?'● ':'ALIVE  ')+alive().length,rightEdge-bw+9,safeT+m+(small?16:20),size,'#fff');
 label('KO '+me.ko,rightEdge-10,safeT+m+(small?16:20),size,'#ffcb38','right');
 if(!narrow&&(!small||!stats.touch))feed.forEach((f,i)=>label(f.txt,W-safeR-m-49,safeT+m+(small?47:59)+i*20*k,size*.91,f.mine?'#ffe361':'#eff4f4','right'));
 drawBossHUD(k,mapX,mapY,r);
 if(!live){

  let plane=flight.phase==='plane',distance=dist(me,flight.target),good=plane?distance<14.5:distance<5.5;
  let w=min(narrow?W*.86:362*k,410),y=narrow?H*.72:H*.83;
  if(stats.touch){
   // Keep the pilot and target visible. In portrait the drop guide sits above the pilot.
   if(W<H){w=min(W*.86,350);y=max(safeT+116,H*.222)}
   else{
    const wingRoom=W-2*max(safeL,safeR)-2*max(126,min(205,H*.31+W*.04));
    w=max(182*k,min(336*k,wingRoom));y=H-safeB-max(48*k,H*.115);
   }
  }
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
 const rowSpace=(W-2*m-2*max(safeL,safeR)-108)*.5;
 let wide=narrow?min(239,(W-safeL-safeR)*.43):min(286*k,W*.29),bx=m+safeL,by=H-m-safeB-15*k;
 if(stats.touch&&W>H)wide=min(wide,rowSpace);
 rect(bx-5,by-33*k,wide+10,51*k,'#0b151fc7');
 rect(bx,by-8*k,wide,5*k,'#535f68');rect(bx,by-8*k,wide*me.shield/75,5*k,'#45e3ff');
 rect(bx,by,wide,12*k,'#3a4554');rect(bx,by,wide*me.hp/100,12*k,me.hp>32?'#67eba7':'#ff633b');
 label('HP '+Math.ceil(me.hp)+'   /   '+Math.ceil(me.shield)+' SP',bx+2,by-21*k,size,'#fff');
 if(!narrow&&!stats.touch)label('+ '+me.med+' KITS',bx+wide-2,by-21*k,size,'#7cedbf','right');
 let aw=narrow?min(239,(W-safeL-safeR)*.41):198*k;
 if(stats.touch&&W>H)aw=min(aw,rowSpace);
 let ax=W-m-safeR-aw;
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
 if(toastTime>0){let span=stats.touch?(W<H?W*.91:clamp(W*.39,146,W-2*max(safeL,safeR)-380)):W*.93;let w=min(span,max(167,toast.length*size*.59));let y=stats.touch?(W<H?H*.29:min(H*.805,by-38*k-20)):small?H*.76:H*.788;rect(mid-w*.5,y-14,w,28,'#0b1828c9');label(toast,mid,y,min(size,(w-10)/(toast.length*.57)),'#ffde80','center')}
 if(stats.touch){$('medCount').textContent=me.med;$('boostBtn').style.opacity=me.dash>0?.48:1}
}
function refreshMenu(){
 syncAudioUI();syncPortrait();
 $('ruleName').textContent=stats.orders?'BOSS ORDERS':'CLASSIC ROYALE';
 if(!stats.audio)silenceRadio();
 document.body.classList.toggle('touch',stats.touch);
 $('kitName').textContent=stats.rigs[stats.pilot]?['Elite','Regal','Frost'][stats.pilot]:'Classic';
 $('outfit').setAttribute('aria-label','Change outfit, currently '+$('kitName').textContent);
 $('location').textContent=spots[stats.site].name;
 $('pilotName').textContent=pilots[stats.pilot].toUpperCase();
 $('lineup').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===stats.pilot)));
 $('level').textContent=elitePilot()?'LV 99':'LV '+String(1+floor(stats.xp/500)).padStart(2,'0');
 $('level').title=elitePilot()?'Showcase level · Career tracks earned XP':'Career level';
 $('xp').style.width=max(4,stats.xp%500/5)+'%';
 $('mute').querySelector('use').setAttribute('href','#sound'+Number(stats.audio));$('mute').title=stats.audio?'Mute':'Unmute';
 let map=$('mapCard');paintMap(map.getContext('2d'),349,95,116,false);
 save()
}
function closePanel(){
 endPreview();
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
 showPanel(pilots[stats.pilot].toUpperCase()+'  /  DEVICE RECORD','Career',summary([[stats.matches,'Matches'],[stats.wins,'Wins'],[stats.kos,'Knockouts'],[stats.best||'–','Best KOs']])+'<p><b>'+stats.xp+' XP</b> earned. Career level '+(1+floor(stats.xp/500))+'. '+(stats.cleared||0)+' Boss Orders completed. You level up every 500 XP. Match results stay in this browser.</p>',[['Back',closePanel]],closePanel)
}
function settings(back=closePanel){
 const toggles=['audio','pulse','assist','touch'];
 const done=()=>{endPreview();mix.clearVoice();back()};
 const controls=toggles.map((s,i)=>'<div class="option">'+['Sound','Boss signals & heartbeat','Aim assist','Touch controls'][i]+'<button id="'+s+'Opt">'+(stats[s]?'ON':'OFF')+'</button></div>').join('');
 showPanel('PREFERENCES','Settings',mixPanel()+controls+hostPanel+'<label class="option">Look sensitivity <input id="sens" type="range" min="0.35" step="0.05" max="2.1" value="'+stats.sens+'"></label>',[['Done',done]],done);
 setupMixer();setupHost();
 $('sens').oninput=e=>{stats.sens=Number(e.target.value);save()};
 for(const s of toggles)$(s+'Opt').onclick=()=>{
  stats[s]=!stats[s];silenceRadio();
  if(s==='touch'){stats.touchManual=true;resize()}
  refreshMenu();soundOn();sfx(700);$(s+'Opt').textContent=stats[s]?'ON':'OFF'
 }
}
function guide(back=closePanel){
 showPanel('EMBER CAY  /  SOLO','Field guide','<p><b>Be the last pilot standing.</b> Choose a landing zone and a weapon before deploying against 15 bots. Stay inside the shrinking blue circle.</p>'+radioHelp+'<p><b>Outfits</b> &nbsp; Tap the vest for Classic or tactical gear. All three tactical outfits have cinematic portraits. Tap 3D or drag the hero to inspect the playable model. LV 99 is a showcase badge for tactical outfits. Career XP stays separate. Tap the runner to preview movement, drag to turn your pilot and tap the magnifier to zoom.</p><p><b>Boss Radio</b> · The equalizer toggles music and announcements. Choose Match mode using the button above the title. Settings lets you load personal audio tracks and adjust levels. A direct head hit deals double damage. Get two KOs within five seconds for a double KO.</p><p><b>Precision drop</b> &nbsp; Press Space or tap Jump as the marker reaches gold. Steer with WASD or the stick. Jump manually and land inside the gold circle for a full shield. Miss the jump and your pilot exits automatically.</p><p><b>Desktop</b> · WASD to move, Shift to sprint. Drag to look or use Q and E. Hold left click or F to fire, right click to zoom. C faces the nearest visible rival. X swaps weapons, R reloads, H heals and Esc pauses.</p><p><b>Touch</b> · Drag the left stick to walk or push to the edge to sprint. Swipe the right side to aim. Hold FIRE and slide to track a rival as you shoot. Tap the crosshair to turn to a rival or the magnifier to zoom. Tap the circular arrow to reload, + to heal and Swap to change weapons. Enable Touch controls in Settings if needed.</p><p><b>Wing Dash</b> · Press Space or tap the wings. A knockout instantly recharges your dash. Walk over green, blue and gold crates for medkits, armor and ammo.</p><p>Use a modern browser on phone or computer. Landscape view recommended.</p>',[['Got it',back]],back)
}
let prior='live';
function pause(){
 if(!['drop','live'].includes(mode))return;prior=mode;mode='paused';mix.pause();silenceRadio();resetInputs();$('playing').hidden=true;pauseMenu()
}
function pauseMenu(){
 showPanel(drill?'TARGET PRACTICE':'EMBER CAY','Paused','<p>'+gun().name+' &nbsp; / &nbsp; '+alive().length+' alive &nbsp; / &nbsp; '+me.ko+' KOs</p><div class="cols"><button class="choice" id="controls">Field guide</button><button class="choice" id="prefs">Settings</button></div>',[['Resume',resume],['Leave match',lobby,'ghost']],resume);
 $('controls').onclick=()=>guide(pauseMenu);$('prefs').onclick=()=>settings(pauseMenu)
}
function resume(){closePanel();mode=prior;$('playing').hidden=false;timeLast=performance.now();soundOn();mix.resume()}
function lobby(){mix.reset();silenceRadio();mode='lobby';document.body.dataset.mode=mode;closePanel();resetInputs();$('playing').hidden=true;$('lobby').hidden=false;refreshMenu()}
function endMatch(by){
 if(mode!=='live')return;
 mode='end';resetInputs();$('playing').hidden=true;
 let win=me.hp>0,rank=win?1:alive().length+1,xp=30+orders.total*25+me.ko*32+floor(elapsed)+(win?180:0);
 mix.finish(!win);silenceRadio();broadcast(win?'win':'out',6);
 stats.cleared=(stats.cleared||0)+orders.total;stats.xp+=xp;stats.kos+=me.ko;stats.best=max(stats.best,me.ko);stats.matches++;if(win)stats.wins++;save();
 sfx(win?430:260,.83,.14,win?920:62);if(win)chime(390);
 showPanel('EMBER CAY  /  FINAL REPORT',win?'Sky champion':'Placed #'+rank+' of 16',summary([[me.ko,'KOs'],[floor(elapsed)+'s','Survived'],['+'+xp,'XP']])+'<p><b>'+captions[win?'win':'out']+'</b></p>'+(orders.enabled?'<p>'+orders.total+' orders cleared &nbsp; / &nbsp; +'+orders.total*25+' XP included'+(orders.used?' &nbsp; / &nbsp; 1 revive':'')+'</p>':'')+'<p>'+(win?'The island is yours.':by?'Knocked out by <b>'+by.name+'</b>. Use cover to heal before your next push.':'The storm caught you. Follow the blue circle and dash back to safety.')+'</p>',[['Play again',deploy],['Lobby',lobby,'ghost']],lobby,false)
}
async function requestGameFullscreen(){
 const doc=document,el=doc.documentElement;
 try{
  const full=doc.fullscreenElement||doc.webkitFullscreenElement;
  if(full){const exit=doc.exitFullscreen||doc.webkitExitFullscreen;if(exit)await exit.call(doc);return}
  const enter=el.requestFullscreen||el.webkitRequestFullscreen;
  if(enter)await enter.call(el);
 }catch(e){/* CSS keeps the game in landscape if fullscreen is denied. */}
 try{if(screen.orientation?.lock&&(doc.fullscreenElement||doc.webkitFullscreenElement||window.matchMedia?.('(display-mode: standalone)').matches))await screen.orientation.lock('landscape')}catch(e){}
}
function handheld(){
 const nav=navigator;
 return Boolean((nav.userAgentData?.mobile)||/Android|iPhone|iPad|iPod|IEMobile|Mobile/i.test(nav.userAgent||'')||(nav.maxTouchPoints>0&&window.matchMedia?.('(pointer: coarse)').matches)||(nav.maxTouchPoints>1&&/Macintosh/.test(nav.userAgent||'')));
}
function embeddedGame(){
 return Boolean(window.location&&new URLSearchParams(window.location.search).get('bossView')==='1');
}
async function expandGame(){
 if(embeddedGame()&&window.parent!==window){
  try{if(typeof window.parent.bossFullscreen==='function')return await window.parent.bossFullscreen()}catch(e){}
  // file: origins may be isolated. The parent verifies the sender.
  window.parent.postMessage({type:'boss-fire-fullscreen'},'*');return;
 }
 if(handheld())return await requestGameFullscreen();
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){}
}
function launchMobile(){
 const shell=$('mobileShell'),frame=$('mobileGame'),intro=$('mobileIntro'),enter=$('mobileEnter');
 document.body.classList.add('boss-shell');
 shell.hidden=false;
 const gameURL=new URL(window.location.href);gameURL.searchParams.set('bossView','1');gameURL.hash='';
 frame.src=gameURL.href;
 window.bossFullscreen=requestGameFullscreen;
 enter.onclick=()=>{
  intro.hidden=true;
  requestGameFullscreen();
 };
 window.addEventListener('message',event=>{
  if(event.source===frame.contentWindow&&event.data?.type==='boss-fire-fullscreen')requestGameFullscreen();
 });
 const onFullscreenChange=()=>{
  if(!(document.fullscreenElement||document.webkitFullscreenElement)){
   try{screen.orientation?.unlock?.()}catch(e){}
  }
 };
 document.addEventListener('fullscreenchange',onFullscreenChange);
 document.addEventListener('webkitfullscreenchange',onFullscreenChange);
 // Standalone/mobile browsers may allow an orientation lock without a click.
 try{
  if(window.matchMedia?.('(display-mode: standalone)').matches&&screen.orientation?.lock)screen.orientation.lock('landscape').catch(()=>{});
 }catch(e){}
}
function bind(){
 let buttons={radio:setRadio,hudRadio:setRadio,chooseMode:ordersPanel,warm:practice,gear:armory,landing:chooseDrop,guide:()=>guide(),career,settings:()=>settings(),mute:()=>{stats.audio=!stats.audio;refreshMenu();soundOn();sfx(440)},expand:expandGame,deploy,pauseGame:pause};
 Object.entries(buttons).forEach(([id,f])=>{$(id).onclick=()=>{soundOn();sfx(470,.08,.039,270);f()}});
 $('outfit').onclick=()=>{
  stats.rigs[stats.pilot]=1-stats.rigs[stats.pilot];refreshMenu();soundOn();sfx(475,.14,.065,820);
  spin=.11
 };
 $('previewRun').onclick=()=>{
  runPreview=!runPreview;if(runPreview){closeUp=false;inspect=true}syncPortrait();$('previewRun').setAttribute('aria-pressed',String(runPreview));
  soundOn();sfx(runPreview?510:330,.12,.054,runPreview?750:298)
 };
 $('jumpBtn').onclick=()=>{jump();$('jumpBtn').blur()};
 $('swapBtn').onclick=()=>{swapGun();$('swapBtn').blur()};
 if(!document.fullscreenEnabled&&!embeddedGame())$('expand').hidden=true;
 for(let [id,f] of Object.entries({boostBtn:dash,lockBtn:snap,healBtn:heal,reloadBtn:reload}))$(id).onpointerdown=e=>{e.preventDefault();f()};
 // Each thumb owns its pointer until release. It may leave the original button during a drag.
 const stick=$('stick'),fire=$('fireBtn'),scope=$('scopeBtn');
 scope.onpointerdown=e=>{
  if(mode!=='live')return;
  e.preventDefault();zoom=!zoom;scope.setAttribute('aria-pressed',String(zoom))
 };
 function setStick(e,floating){
  if(stickId!==null||!(mode==='live'||mode==='drop'&&flight.phase!=='plane'))return;
  e.preventDefault();
  let b=stick.getBoundingClientRect(),r=b.width*.5,cx=b.left+r,cy=b.top+r;
  let x=floating?clamp(e.clientX,r+5,W*.47):cx,y=floating?clamp(e.clientY,H*.44,H-r-45):cy;
  stickId=e.pointerId;stickOrigin={x,y,r};
  stick.style.transform='translate('+(x-cx)+'px,'+(y-cy)+'px)';
  stick.classList.add('engaged');
  e.currentTarget.setPointerCapture(stickId);stickMove(e)
 }
 function stickMove(e){
  if(stickId!==e.pointerId||!stickOrigin)return;
  let x=e.clientX-stickOrigin.x,y=e.clientY-stickOrigin.y,d=hypot(x,y),r=stickOrigin.r;
  const strength=clamp((d/r-.092)/.626,0,1),n=strength/max(.01,d);
  jx=x*n;jz=-y*n;
  stick.firstElementChild.style.transform='translate('+jx*r*.67+'px,'+(-jz*r*.67)+'px)';
  stick.classList.toggle('sprint',strength>.86)
 }
 function stickEnd(e){
  if(stickId!==e.pointerId)return;
  stickId=stickOrigin=null;jx=jz=0;stick.style.transform=stick.firstElementChild.style.transform='';
  stick.classList.remove('engaged','sprint')
 }
 stick.onpointerdown=e=>setStick(e,false);
 stick.onpointermove=stickMove;
 stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=stickEnd;
 function turn(dx,dy,mouse=false){
  let speed=stats.sens*(mouse?.0055:clamp(3.5/min(W,H),.0055,.011))/(zoom?1.67:1);
  me.yaw+=dx*speed;me.pitch=clamp(me.pitch-dy*speed*.66,-.67,.33)
 }
 fire.onpointerdown=e=>{
  if(fireId!==null||mode!=='live')return;
  e.preventDefault();fireId=e.pointerId;fireX=e.clientX;fireY=e.clientY;
  fire.setPointerCapture(fireId);fire.classList.add('engaged');
  input.fire=true;tapFire=true;
  if(stats.assist&&!aimAt&&!zoom)snap()
 };
 fire.onpointermove=e=>{
  if(e.pointerId!==fireId||mode!=='live')return;
  turn(e.clientX-fireX,e.clientY-fireY);fireX=e.clientX;fireY=e.clientY
 };
 fire.onpointerup=fire.onpointercancel=fire.onlostpointercapture=e=>{
  if(e.pointerId!==fireId)return;
  input.fire=false;fireId=null;fire.classList.remove('engaged')
 };
 hud.onpointerdown=e=>{
  if(stats.touch&&e.clientX<W*.43&&e.clientY>H*.47&&stickId===null){
   setStick(e,true);return
  }
  if(mode!=='live')return;
  e.preventDefault();if(e.button===2)zoom=true;
  if(lookId!==null)return;lookId=e.pointerId;hud.setPointerCapture(e.pointerId);grabX=e.clientX;grabY=e.clientY;
  if(e.pointerType==='mouse'&&e.button===0){input.mouse=true;input.downTime=performance.now()}
 };
 hud.onpointermove=e=>{
  if(e.pointerId===stickId){stickMove(e);return}
  if(mode!=='live'||e.pointerId!==lookId)return;
  turn(e.clientX-grabX,e.clientY-grabY,e.pointerType==='mouse');grabX=e.clientX;grabY=e.clientY
 };
 function lookEnd(e){
  if(e.pointerId===stickId){stickEnd(e);return}
  if(e.button===2)zoom=false;if(e.pointerId!==lookId)return;
  if(e.type==='pointerup'&&input.mouse&&performance.now()-input.downTime<110)tapFire=true;
  lookId=null;input.mouse=false
 }
 hud.onpointerup=hud.onpointercancel=hud.onlostpointercapture=lookEnd;
 window.addEventListener('pointerup',e=>{if(e.button===2)zoom=false});
 window.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'&&!stats.touch&&!stats.touchManual){
   stats.touch=true;document.body.classList.add('touch');save();resize()
  }
 },true);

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
 window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden){endPreview();mix.clearVoice();silenceRadio();pause()}mix.sync()});
 window.addEventListener('resize',resize);
}
let inspect=false;
function elitePilot(){return stats.rigs[stats.pilot]===1}
function syncPortrait(){
 $('lobby').setAttribute('data-pilot',String(stats.pilot));
 const cinematic=elitePilot()&&!inspect&&!runPreview;
 $('lobby').classList.toggle('cinematic',cinematic);
 $('view3d').hidden=!elitePilot();
 $('view3d').textContent=cinematic?'3D VIEW':'HERO ART';
 $('view3d').setAttribute('aria-pressed',String(!cinematic))
}
function initPilot(){
 $('view3d').onclick=()=>{
  inspect=!inspect;
  if(!inspect){runPreview=false;closeUp=false;$('previewRun').setAttribute('aria-pressed','false')}
  syncPortrait()
 };
 const stage=$('turntable');
 pilots.forEach((name,i)=>{
  let b=document.createElement('button');b.className='pilot';
  b.title='Select '+name;b.setAttribute('aria-label','Select '+name);b.style.backgroundPosition=(i*50)+'% 0%';
  b.onclick=()=>{inspect=false;runPreview=false;closeUp=false;$('previewRun').setAttribute('aria-pressed','false');stats.pilot=i;poseAngle=.23;spin=0;refreshMenu();soundOn();chime(i*34)};
  $('lineup').appendChild(b)
 });
 let pivot=null,drag=0;
 stage.onpointerdown=e=>{inspect=true;syncPortrait();pivot=e.clientX;drag=0;stage.setPointerCapture(e.pointerId)};
 stage.onpointermove=e=>{if(pivot==null)return;let diff=e.clientX-pivot;drag+=abs(diff);poseAngle+=diff*.016;spin=diff*.008;pivot=e.clientX};
 stage.onpointerup=()=>{if(drag<5)closeUp=!closeUp;pivot=null};
 stage.onpointercancel=()=>{pivot=null};
 $('portraitZoom').onclick=()=>{inspect=true;syncPortrait();closeUp=!closeUp};
 if(!initialized){initRenderer();initialized=true}
}
let runPreview=false,runBlend=0,runTime=0;
let poseAngle=.23,spin=0,closeUp=false,portraitFactor=0,studioTime=-100;
function lobbyFrame(dt){
 t+=dt;spin*=Math.exp(-dt*8);poseAngle+=spin*dt*29;portraitFactor=lerp(portraitFactor,closeUp?1:0,1-Math.exp(-dt*8));
 runBlend=lerp(runBlend,+runPreview,1-Math.exp(-8*dt));runTime+=dt*11.8*runBlend;
 const tall=W/H<=.8,level=portraitFactor;
 C={x:0,y:lerp(tall?.791:1.28,1.658,level),z:-4.24,yaw:0,pitch:lerp(tall?-.055:-.074,-.034,level),zoom:1};view();
 F=H*lerp(tall?1.16:1.94,tall?2.85:4.53,level);
 offset=0;actor({id:0,x:0,z:0,yaw:PI+poseAngle+.038*sin(t*.87),alt:0,phase:runTime,boost:0,walk:runBlend,fast:.71*runBlend,flash:0,pitch:0},true);
 render(true)
}
function main(now){
 mix.pump();
 let dt=clamp((now-timeLast)/1000,0,.105),frameSeconds=dt;timeLast=now;
 if(mode==='lobby'&&(!elitePilot()||inspect||runPreview)&&!document.hidden&&now-studioTime>(gl?32:65)){
  let delta=min(.08,(now-studioTime)/1000);studioTime=now;lobbyFrame(delta)
 }
 if(mode==='live'||mode==='drop'){
  while(dt>.000001&&['live','drop'].includes(mode)){let d=min(dt,.025);updateGame(d);dt-=d}
  buildFrame();render();drawHud();
  if(stats.touch&&gl){
   loadTime+=frameSeconds;loadFrames++;
   if(loadFrames>=54){
    let prev=renderBudget;
    if(loadTime/loadFrames>.033)renderBudget=max(.35,renderBudget-.18);
    else if(loadTime/loadFrames<.021)renderBudget=min(1,renderBudget+.09);
    if(prev!==renderBudget){const s=min(dp,sqrt(980000*renderBudget/W/H));if(world.width!==Math.round(W*s)){world.width=Math.round(W*s);world.height=Math.round(H*s)}}
    loadFrames=loadTime=0
   }
  }
 }
 requestAnimationFrame(main)
}
function init(){
 resize();makeWorld();
 let c=document.createElement('canvas').getContext('2d');c.font='90px Impact, monospace';let fw=c.measureText('BOSS FIRE').width;
 if(fw>485)document.body.classList.add('compact');
 for(let i=0;i<47;i++){let part=document.createElement('i');part.style.cssText='left:'+rand(0,100)+'%;bottom:'+rand(-18,50)+'%;animation-delay:-'+rand(0,8)+'s;animation-duration:'+rand(3,9)+'s;scale:'+rand(.3,1.22);$('ash').appendChild(part)}
 prepareAudio();initPilot();bind();refreshMenu();requestAnimationFrame(main)
}
if(window.location&&!embeddedGame()&&window.top===window&&handheld())launchMobile();
else init();

