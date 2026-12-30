'use strict';
// The host channel owns its cue timing. Clips never overlap or bleed into a replay.
const hostSheet=[["welcome",0.12,3.7],["fly",4.32,3.45],["mark",8.22,3.35],["still",12.07,4.05],["rush",16.72,3.95],["hunt",21.27,3.85],["pass",25.62,2.6],["fail",28.72,2.1],["extra",31.37,3.35],["duel",35.37,3.55],["win",39.47,3.3],["out",43.47,3.65],["combo",47.77,2.35],["storm",50.72,3.15]];
const captions={
 welcome:'Boss Fire mein aapka swagat hai!',fly:'16 khiladi. Vijeta sirf ek.',
 mark:'Sunehra nishaan pakdo!',still:'3 second tak bilkul mat hilna.',
 rush:'Bina goli chalaye 20 metre daudo.',hunt:'Peele nishaan wale ko harao.',
 pass:'Shabash! Task poora hua.',fail:'Waqt khatam!',extra:'Tumhein mila ek aur mauka!',
 duel:'Ab sirf do khiladi bache hain.',win:'Baazi tumhari hai. Kya jeet hai!',out:'Aaj ka safar yahin khatam hota hai.',
 combo:'Lagataar do shikaar!',storm:'Toofaan aa raha hai. Bhaago!'
};
let channel={clip:null,buffer:null,rank:0,busy:0,beat:0,step:0,caption:'',until:0,fx:null};
let orders={task:null,total:0,enabled:false};
function silenceRadio(){
 if(channel.clip){try{channel.clip.stop()}catch{}channel.clip=null}
 channel.busy=channel.rank=channel.beat=channel.step=0;
 channel.caption='';channel.until=0;
 if(channel.fx){channel.fx.disconnect();channel.fx=null}
 if(channel.out){channel.out.disconnect();channel.out=null}
}
function radioBus(){
 if(!channel.fx){
  channel.out=audio.createGain();channel.out.connect(audio.destination);
  channel.fx=audio.createGain();channel.fx.connect(channel.out);
  // Two fading reflections in the arena. A separate dry path keeps the cue legible.
  for(let [time,weight] of [[.139,.17],[.317,.09]]){
   const delay=audio.createDelay(1),wet=audio.createGain(),low=audio.createBiquadFilter();
   delay.delayTime.value=time;wet.gain.value=weight;low.frequency.value=2300;
   channel.fx.connect(delay);delay.connect(low);low.connect(wet);wet.connect(channel.out)
  }
 }
 return channel.fx
}
// Modulate live game effects in real time, including the two pulses of each heartbeat.
function pulse(f,d,v,end=f,delay=0,shape='sine'){
 if(!audio||!stats.audio||!stats.pulse||document.hidden)return;
 sfx(f,d,v,end,delay,shape,radioBus())
}
function sting(key){
 const up=['pass','win','extra','combo'].includes(key);
 const down=['fail','out','storm'].includes(key);
 if(up){
  [220,329.63,440,key==='extra'?880:659.25].forEach((n,i)=>pulse(n,.49,.064,n*1.004,i*.087,'triangle'));
  pulse(93,.66,.17,48);
 }else if(down){
  pulse(147,.62,.086,55,0,'triangle');pulse(110,.64,.077,45,.16);pulse(510,.38,.086,55,0,'noise')
 }else{
  pulse(850,.14,.05,150,0,'noise');pulse(165,.59,.125,48);
  const notes=({mark:[220,330,440],rush:[293.66,392,587.33,784],still:[392,293.66],hunt:[246.94,233.08,246.94]})[key]||[293.66,220];
  notes.forEach((hz,i)=>pulse(hz,.46,.074,hz*.994,.09+i*(key==='rush'?.089:.171),'triangle'));
  if(key==='hunt'||key==='still')pulse(73.42,1.3,.115,55,.33,'triangle');
  if(key==='mark'||key==='rush')pulse(146.83,1.08,.083,147,.28);
  if(key==='duel'||key==='welcome'||key==='fly'){
   pulse(73.42,1.36,.115,72,.34);pulse(110,1.12,.075,109,.52,'triangle');
   pulse(440,.72,.039,438,.65);pulse(1300,.37,.06,360,.62,'noise')
  }
 }
}
function broadcast(key,rank=2){
 const [,at,span]=hostSheet.find(q=>q[0]===key);
 if(t<channel.busy&&rank<channel.rank)return;
 channel.rank=rank;channel.busy=t+span;channel.caption=captions[key];channel.until=t+span;
 if(channel.clip){try{channel.clip.stop()}catch{}channel.clip=null}
 if(!stats.audio||!audio||document.hidden)return;
 sting(key);
 if(!stats.host||!channel.buffer)return;
 let source=audio.createBufferSource(),gain=audio.createGain(),start=audio.currentTime+.15;
 source.buffer=channel.buffer;source.connect(gain);gain.connect(radioBus());
 gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.9,start+.025);
 gain.gain.setValueAtTime(.9,start+span-.052);gain.gain.linearRampToValueAtTime(0,start+span);
 source.start(start,at,span);channel.clip=source
}
// Record a single position per sweep. Players can dodge the next pulse by moving.
function duelSweep(){
 const rival=enemyList(me)[0];if(!rival)return;
 const a=angle(atan2(rival.x-me.x,rival.z-me.z)-me.yaw);
 orders.echo={x:rival.x,z:rival.z,at:elapsed};
 if(!audio||!stats.audio||!stats.pulse||document.hidden)return;
 const bus=radioBus(),pan=audio.createStereoPanner?.();
 if(pan){pan.pan.value=sin(a);pan.connect(bus)}
 const hz=clamp(1020-dist(me,rival)*13,375,990);
 sfx(hz,.39,.078,hz*.994,0,'sine',pan||bus);
 sfx(hz*.75,.36,.07,hz*.747,.164,'sine',pan||bus);
 if(pan){
  // Detach the panner once both transients and their envelopes finish.
  setTimeout(()=>pan.disconnect(),750)
 }
}
function mapEcho(c){
 const p=orders.echo;if(!p||!orders.duel||mode!=='live')return;
 const age=elapsed-p.at;if(age>1.9)return;
 c.save();c.globalAlpha=clamp(2.8-age*1.46,0,1);c.beginPath();
 c.arc(p.x,-p.z,5,0,TAU);c.fillStyle='#ffb550';c.fill();
 c.beginPath();c.arc(p.x,-p.z,6+age*12,0,TAU);
 c.lineWidth=2.8;c.strokeStyle='#ffda67';c.stroke();c.restore()
}
function pressure(dt,count){
 if(!audio||!stats.audio||!stats.pulse||document.hidden)return;
 channel.beat-=dt;if(channel.beat>0)return;
 const last=orders.task&&orders.task.left<4,panic=me.hp<=32||dist(me,ring)>ring.r,duel=!drill&&count===2;
 const urgency=panic||last||duel;
 if(!urgency&&!orders.task){channel.beat=.25;return}
 let step=channel.step++%8,interval=urgency?.49:.81,duck=t<channel.busy?.48:1;
 channel.beat=interval;
 pulse(108,.19,(urgency?.145:.063)*duck,44);
 pulse(91,.15,(urgency?.097:.04)*duck,41,.145);
 if(step%2===0){
  let n=(duel?[73.42,77.78,65.41,69.30]:[73.42,55,65.41,55])[step>>1];
  pulse(n,interval*1.83,.042*duck,n*.995,.024,'triangle');
  pulse(n*2.005,interval*1.59,.022*duck,n*2,.055)
 }
 if(duel||panic)pulse(1550,.077,.028,640,interval*.5,'noise');
 if(last)pulse(orders.task.left<1.2?1150:830,.095,.044,670)
}
// Optional local playback of a 54.5 s host master. No uploads, microphone or account.
async function loadHost(file,status){
 try{
  if(!file||file.size>18000000||file.size<1000)throw Error();
  if(!stats.audio){status.textContent='Enable Sound first, then choose the WAV.';return}
  soundOn();
  const data=await audio.decodeAudioData(await file.arrayBuffer());
  if(Math.abs(data.duration-54.5)>.08)throw Error();
  if($('hostStatus')!==status||!stats.audio||document.hidden)return;
  channel.buffer=data;stats.host=true;save();silenceRadio();broadcast('welcome');
  $('hostOpt').textContent='ON';
  status.textContent='Voice loaded for this tab. Tap Preview to listen again.'
 }catch{status.textContent='Choose the 54.5 second WAV with the 14 timed calls.'}
}
function beginRadio(training){
 silenceRadio();
 orders={enabled:stats.orders,task:null,total:0,next:training?1.9:1.45,prev:'',bag:[],life:false,used:false,immune:0,duel:false,storm:false,lastKO:-40,feedback:'',until:0,boost:false};
 broadcast(training?'welcome':'fly',4)
}
function placeSignal(){
 // Keep the entire approach clear and allow for the receding shoreline.
 for(let i=0;i<42;i++){
  let a=me.yaw+Math.ceil(i/2)*(i%2?-1:1)*.30,d=i<10?11:i<22?9:6.8;
  let p={x:me.x+sin(a)*d,z:me.z+cos(a)*d};
  if(dist(p,ring)>ring.r-5||hypot(p.x,p.z)>min(77,shore(atan2(p.x,p.z))-7)||inRoof(p.x,p.z))continue;
  let free=true;
  for(let j=1;j<=10;j++)if(crowded(lerp(me.x,p.x,j/10),lerp(me.z,p.z,j/10),j===10?1.45:.42)){free=false;break}
  if(free)return p
 }
 return null
}
function nextTask(){
 const o=orders;
 let gold=placeSignal(),rival=closestVisible(me,gun().range);
 const options=['rush','still'];if(gold)options.push('mark');if(rival)options.push('hunt');
 let available=options.filter(k=>!o.bag.includes(k)&&k!==o.prev);
 if(!available.length){o.bag=[];available=options.filter(k=>k!==o.prev)}
 const key=!o.prev?(gold?'mark':'rush'):pick(available);
 const limit=({mark:14,rush:13,still:11,hunt:18})[key];
 o.task={key,limit,left:limit,target:key==='mark'?gold:key==='hunt'?rival:null,value:0,x:me.x,z:me.z,shot:false};
 o.bag.push(key);o.prev=key;broadcast(key,3)
}
function bossMessage(text,seconds=3){
 orders.feedback=text;orders.until=elapsed+seconds
}
function judgeTask(success,voided=false){
 const o=orders;if(!o.task)return;
 o.next=elapsed+(voided?1.6:drill?3.2:4.6);o.task=null;
 if(voided){bossMessage('Target lost  /  New order soon',1.5);return}
 if(!success){broadcast('fail',3);bossMessage('Waqt khatam  /  Next order soon');return}
 o.total++;const gain=min(25,75-me.shield);me.shield+=gain;
 if(!drill&&o.total===2){
  o.life=true;broadcast('extra',4);bossMessage('Auto revive ready  /  +25 XP',3.7)
 }else{
  broadcast('pass',3);bossMessage('SHABASH!'+(gain?'   +'+Math.round(gain)+' SP':'')+(drill?'   /   Practice':'   +25 XP'))
 }
 for(let i=0;i<22;i++){
  const a=TAU*i/22;
  sparks.push({x:me.x+sin(a)*.72,y:.04,z:me.z+cos(a)*.72,vx:sin(a)*.72,vy:rand(1.9,4.65),vz:cos(a)*.72,c:i%2?0xffc739:0xfff8ae,r:.06,life:rand(.44,.82)})
 }
}
function secondChance(){
 if(!orders.life||drill||mode!=='live')return false;
 orders.life=false;orders.used=true;orders.immune=2.25;
 me.hp=55;me.shield=25;me.dash=me.heal=me.reloading=0;me.ammo=gun().mag;
 hurtTime=0;broadcast('extra',5);bossMessage('REVIVED   /   55 HP   +   25 SP',2.25);
 return true
}
function checkKO(a,by){
 const q=orders.task;
 if(q?.key==='hunt'&&q.target===a)judgeTask(by===me,by!==me);
 if(by!==me)return;
 if(elapsed-orders.lastKO<=5){broadcast('combo',1);orders.lastKO=-40;notice('DOUBLE KO   /   Wing Dash ready',1.7)}
 else orders.lastKO=elapsed
}
function tickRadio(dt){
 const o=orders,q=o.task,n=alive().length;
 o.immune=max(0,o.immune-dt);
 if(n<2)return;
 if(n===2&&!drill&&!o.duel){
  o.duel=true;o.task=null;o.sweep=elapsed+3.7;broadcast('duel',5);bossMessage('FINAL DUEL   /   Bas do khiladi!',3.6)
 }
 if(o.enabled&&o.duel&&elapsed>=o.sweep){duelSweep();o.sweep=elapsed+5}
 if(!drill&&dist(me,ring)>ring.r){
  if(!o.storm&&!o.duel){broadcast('storm',2);o.storm=true}
 }else if(dist(me,ring)<ring.r-3)o.storm=false;
 pressure(dt,n);
 if(!o.enabled||o.duel)return;
 if(!q){
  if(elapsed>=o.next&&(!drill||elapsed<15)&&dist(me,ring)<ring.r-1&&ring.r>6)nextTask();
  return
 }
 const travel=hypot(me.x-q.x,me.z-q.z);q.x=me.x;q.z=me.z;
 q.left-=dt;
 if(q.key==='mark'&&dist(q.target,me)<=1.75)return judgeTask(true);
 if(q.key==='rush'){
  q.value=q.shot?0:q.value+travel;q.shot=false;
  if(q.value>=20)return judgeTask(true)
 }
 if(q.key==='still'){
  q.value=travel>.0001?0:q.value+dt;
  if(q.value>=3)return judgeTask(true)
 }
 if(q.left<=0)judgeTask(false)
}
function drawBossWorld(){
 const q=orders.task;if(mode!=='live'||!q?.target)return;
 const {x,z}=q.target,mark=q.key==='mark',y=(mark?1.42:3.19)+sin(t*4)*.115;
 if(mark){
  for(let i=0;i<24;i++){
   let a=i*TAU/24+t*.62,b=a+.215;
   prism([x+1.7*sin(a),.085,z+1.7*cos(a)],[x+1.7*sin(b),.085,z+1.7*cos(b)],.094,.092,i%3?0xffb520:0xffffbf);
   if(i%3===0){
    let phase=(t*.75+i/24)%1;
    box(x+sin(a)*1.4,.17+phase*.92,z+cos(a)*1.4,.05,.16,.05,0xffdc45)
   }
  }
  prism([x,.05,z],[x,y-.36,z],.051,.051,0xffdc4d)
 }
 cone(x,y,z,.36,.38,0xffec79,5);
 cone(x,y,z,.36,-.45,0xffa20a,5)
}
function signalDirection(p){
 const a=angle(atan2(p.x-me.x,p.z-me.z)-me.yaw);
 return (abs(a)<.23?'↑':a>0?'→':'←')+' '+Math.ceil(dist(me,p))+'m'
}
function drawBossHUD(k,mapX,mapY,r){
 let o=orders,q=o.task,live=mode==='live',sign=live&&elapsed<o.until?o.feedback:'';
 if(!live&&mode!=='drop')return;
 if(live&&o.immune>0){
  const alpha=clamp(o.immune*.6,0,1);
  ui.save();ui.globalAlpha=.55*alpha;
  const glass=ui.createRadialGradient(W/2,H/2,H*.29,W/2,H/2,W*.535);
  glass.addColorStop(0,'#34f4ff00');glass.addColorStop(1,'#34f4ff');rect(0,0,W,H,glass);ui.restore()
 }
 let headline='',desc='',progress=0,color='#ffd14d';
 if(o.immune>0){
  headline='REVIVED';desc='Shield active   '+o.immune.toFixed(1)+'s';color='#68f5ff'
 }else if(q){
  const name=({mark:'SIGNAL',still:'FREEZE',rush:'NO FIRE',hunt:'HUNT'})[q.key];
  headline=name+'   /   '+Math.ceil(q.left)+'s';
  if(q.key==='hunt')desc='KO  '+q.target.name+'    '+signalDirection(q.target);
  if(q.key==='mark')desc='Nishaan pakdo    '+signalDirection(q.target);
  if(q.key==='still')desc='Mat hilo   '+q.value.toFixed(1)+' / 3s';
  if(q.key==='rush')desc='Bina fire daudo   '+floor(q.value)+' / 20m';
  progress=q.left/q.limit;if(q.left<4)color='#ff845f'
 }else if(sign){
  headline=o.duel?'SHOWDOWN':o.life?'LIFE READY':'BOSS RADIO';desc=sign;color=o.immune>0?'#66f9ff':'#ffde83'
 }else if(channel.until>t&&channel.caption){
  headline='BOSS RADIO';desc=channel.caption
 }else if(o.duel&&o.echo&&elapsed-o.echo.at<1.9){
  headline='DUEL PING';desc='Last seen    '+signalDirection(o.echo);color='#ffb951'
 }else if(o.duel&&o.enabled){headline='FINAL DUEL';desc='Next ping   '+Math.ceil(max(0,o.sweep-elapsed))+'s'}
 else if(o.life){headline='SECOND CHANCE';desc='Auto revive ready';color='#78f1e4'}
 else return;
 const mobile=H<530||W<750,portrait=W<H;
 const scale=clamp(min(H/675,W/1190),.83,1.32),h=(mobile?46:55)*scale;
 let w=min((mobile?239:270)*scale,W-safeL-safeR-20),x=mapX-r,y=mapY+r+13;
 if(mobile&&!portrait){
  x=mapX+r+10;y=safeT+10;
  let span=W/2-x-(W<680?54:103);
  if(span<w&&span>=160)w=span;
  else if(span<w){x=mapX-r;y=mapY+r+7;w=min(w,W*.368)}
 }
 if(portrait){x=(W-w)/2;y=max(91+safeT,y)}
 const badge=o.life?'♥ +1':o.enabled&&!o.used&&!drill&&live&&!o.duel?o.total+'/2  ♥':'';
 rect(x,y,w,h,'#061422e8');rect(x,y,3,h,color);
 for(let i=0;i<5;i++){
  const bh=(.38+.62*abs(sin(i*3.48+t*7)))*13*scale;
  rect(x+(10+i*3.8)*scale,y+h*.279-bh/2,2.3*scale,bh,color)
 }
 label(headline,x+36*scale,y+h*.286,clamp(13*scale,10,17),color);
 if(badge)label(badge,x+w-9,y+h*.286,12*scale,'#ffda78','right');
 label(desc,x+10*scale,y+h*.703,min(15*scale,(w-16)/(.588*desc.length)),'white');
 if(q&&o.immune<=0){
  rect(x,y+h-2,w,2,'#8b9da6');rect(x,y+h-2,w*progress,2.5,color);
  if(q.key==='rush'||q.key==='still')rect(x,y,w*min(1,q.value/(q.key==='rush'?20:3)),2.5,'#65edfa')
 }
}
const radioHelp='<p><b>Boss Orders</b> · Race to the beacon, freeze for 3 seconds, cover 20 m without shooting, or knock out the marked pilot. Firing resets your run. Turn and shoot freely during Freeze as long as your feet stay still.</p><p>Each order earns <b>25 XP</b> and restores up to <b>25 shield</b>. Finish two in one match to revive once with 55 HP, 25 shield and brief protection. Warm-up gives practice only.</p><p><b>Final duel</b> · A stereo ping marks your last rival every 5 seconds. Check the gold ripple on your map. It shows where they were when the sound played. Choose Classic in Boss Radio to play without orders, revives or pings.</p>';
function ordersPanel(){
 const close=()=>{silenceRadio();closePanel()};
 showPanel('EMBER CAY   /   MATCH MODE','Boss Radio',
  '<div class="radioCard"><span class="eq"><i></i><i></i><i></i><i></i><i></i></span><span><b id="callText">Do task poore karo. Ek aur mauka pao.</b><small id="callLine">BOSS ORDERS &nbsp; / &nbsp; HINGLISH</small></span></div>'+
  '<div class="orderModes"><button id="pickBoss" aria-pressed="'+stats.orders+'"><b>Boss Orders</b><small>Timed tasks + one revive</small></button><button id="pickClassic" aria-pressed="'+!stats.orders+'"><b>Classic</b><small>Survival only</small></button></div>'+
  '<p id="orderInfo">'+(stats.orders?'Follow the gold signal. Clear two orders in one round for a second chance.':'The same island and 15 rivals. No orders, bonus XP or revive.')+'</p>',
  [['Deploy',deploy],['Preview',()=>{soundOn();audition()},'ghost'],['Guide',()=>{silenceRadio();guide(ordersPanel)},'ghost']],close);
 let preview=0;
 function audition(){
  const key=['mark','rush','still','hunt','extra','duel'][preview++%6];
  silenceRadio();broadcast(key);
  $('callText').textContent=captions[key];
  $('callLine').textContent=(!stats.audio?'SOUND OFF':!stats.pulse&&!(stats.host&&channel.buffer)?'CAPTIONS':channel.buffer&&stats.host?'HINDI VOICE':'SIGNAL + CAPTIONS')+'   /   '+((preview-1)%6+1)+'/6'
 }
 for(const enabled of [true,false]){
  $(enabled?'pickBoss':'pickClassic').onclick=()=>{
   stats.orders=enabled;refreshMenu();silenceRadio();ordersPanel();sfx(enabled?650:450,.17,.065,enabled?810:270)
  }
 }
}
function setupHost(){
 if(!channel.buffer)$('hostOpt').textContent='ADD';
 else $('hostStatus').textContent='Voice track loaded for this tab.';
 $('addHost').onclick=()=>$('masterInput').click();
 $('masterInput').onchange=e=>{loadHost(e.target.files[0],$('hostStatus'));e.target.value=''};
 $('previewHost').onclick=()=>{
  if(!stats.audio||!stats.host){$('hostStatus').textContent='Enable Sound and Hindi voice to listen.';return}
  if(!channel.buffer){$('hostStatus').textContent='Choose the 54.5 second host WAV first.';return}
  soundOn();silenceRadio();broadcast('welcome')
 }
}
const hostPanel='<details class="hostPanel"><summary>Local voice track</summary><p id="hostStatus">Choose a 54.5 second host WAV for the 14 timed calls. Playback stays in this tab.</p><input hidden id="masterInput" type="file" accept=".wav,audio/wav"><div><button id="addHost">Choose WAV</button><button id="previewHost">Preview</button></div></details>';

