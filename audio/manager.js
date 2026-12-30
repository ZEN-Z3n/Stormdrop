'use strict';
// A single graph serves game effects, looped music, the legacy timed host and event lines.
class GameAudio {
 constructor(config, prefs) {
  this.cfg=config;
  this.prefs=prefs;
  this.files=[...new Set([config.music,...Object.values(config.lines).flat()].filter(Boolean))];
  this.buffers=new Map();
  this.local=new Set();
  this.queue=[];
  this.prior={};
  this.events=new EventTarget();
  for(const key of Object.keys(config.lines)){
   this.events.addEventListener(key,()=>this.choose(key))
  }
  this.nextVoice=0;
  this.offset=0;
  this.duck=false;
  this.countdown=Infinity;
  this.shrinking=false;
  this.active=false;
  this.paused=false;
  this.preview=false;
  this.loading=false;
  this.current=null;
  this.track=null;
  this.context=null;
 }
 attach(ctx){
  if(this.context)return;
  this.context=ctx;
  this.master=ctx.createGain();
  this.master.connect(ctx.destination);
  this.bed=ctx.createGain();this.bed.connect(this.master);
  this.speech=ctx.createGain();this.speech.connect(this.master);
  this.sync(true);
 }
 enabled(){return this.prefs.audio && this.prefs.master>0 && !document.hidden}
 ramp(param,value,now=false){
  let at=this.context.currentTime;
  param.cancelScheduledValues(at);
  if(now)param.setValueAtTime(value,at);
  else param.setTargetAtTime(value,at,.026)
 }
 sync(initial=false){
  if(!this.context)return;
  const p=this.prefs;
  this.ramp(this.master.gain,this.enabled()?p.master/100:0,initial);
  this.ramp(this.speech.gain,p.voice/100,initial);
  this.ramp(this.bed.gain,(p.radio?p.music/100:0)*(this.duck?this.cfg.duckFactor:1),initial);
  if(!this.enabled()||!p.voice)this.clearVoice();
  else if(!p.radio){
   this.queue=this.queue.filter(q=>!q.radio);
   if(this.current?.radio)this.clearVoice(false)
  }
  this.music()
 }
 async preload(){
  if(this.started||!this.context)return;
  this.started=true;
  if(typeof fetch!=='function'||window.location?.protocol==='file:')return;
  this.loading=true;
  this.status();
  // Missing or undecodable assets are optional. All requests are started in the lobby.
  await Promise.allSettled(this.files.map(async name=>{
   const response=await fetch('audio/'+name.split('/').map(encodeURIComponent).join('/'),{credentials:'same-origin'});
   if(!response.ok)return;
   const buffer=await this.context.decodeAudioData(await response.arrayBuffer());
   if(!this.local.has(name)){
    this.buffers.set(name,buffer);this.music()
   }
  }));
  this.loading=false;this.status()
 }
 status(){
  const hint=$('audioStatus');
  if(hint)hint.textContent=this.loading?'Loading audio…':this.buffers.size?
   this.buffers.size+' / '+this.files.length+' tracks ready'+(this.local.size?' · '+this.local.size+' in this tab':''):
   'No tracks loaded. Game effects and captions are available.';
 }
 async importFiles(files){
  if(!this.context)return;
  let count=0;
  for(const file of files){
   const stem=n=>n.split('/').pop().toLowerCase().replace(/\.(mp3|wav)$/,'');
   const match=this.files.find(n=>n.toLowerCase()===file.name.toLowerCase())||this.files.find(n=>stem(n)===stem(file.name));
   if(!match||!(/\.(mp3|wav)$/i.test(file.name)))continue;
   try{
    const b=await this.context.decodeAudioData(await file.arrayBuffer());
    if(match===this.cfg.music)this.stopMusic(false);
    this.local.add(match);this.buffers.set(match,b);count++
   }catch{}
  }
  this.music();this.status();
  if($('audioStatus')&&!count)$('audioStatus').textContent='No playable matches. Check the names in audio/config.js.'
 }
 music(){
  if(!this.context)return;
  const b=this.buffers.get(this.cfg.music);
  if(!b||(!this.active&&!this.preview)||this.paused||!this.enabled()||!this.prefs.radio||!this.prefs.music){
   this.stopMusic(true);return
  }
  if(this.track)return;
  const src=this.context.createBufferSource();
  src.buffer=b;src.loop=true;src.connect(this.bed);
  this.startedAt=this.context.currentTime;
  this.offset%=b.duration;
  src.start(0,this.offset);this.track=src
 }
 stopMusic(remember){
  if(this.track){
   this.offset+=this.context.currentTime-this.startedAt;
   this.track.stop();this.track.disconnect();this.track=null
  }
  if(!remember)this.offset=0
 }
 setDuck(on){
  if(this.duck===on)return;
  this.duck=on;
  this.ramp(this.bed.gain,(this.prefs.radio?this.prefs.music/100:0)*(on?this.cfg.duckFactor:1))
 }
 clearVoice(flush=true){
  if(flush)this.queue.length=0;
  const old=this.current;
  if(old){
   this.current=null;
   old.src.onended=null;
   old.src.stop();old.src.disconnect();old.fade.disconnect()
  }
  this.setDuck(false)
 }
 emit(name){this.events.dispatchEvent(new Event(name))}
 choose(key){
  const pool=(this.cfg.lines[key]||[]).filter(n=>this.buffers.has(n));
  if(!pool.length)return false;
  let variants=pool.filter(n=>n!==this.prior[key]);
  let name=pick(variants.length?variants:pool);
  this.prior[key]=name;
  return this.enqueue({key,radio:key==='announcement',buffer:this.buffers.get(name),priority:({death:10,knocked:8,multi:6,headshot:6,kill:5})[key]||1})
 }
 enqueue(item){
  if(!this.context||this.paused||!this.enabled()||!this.prefs.voice||(item.radio&&!this.prefs.radio))return false;
  if(item.key==='death'||item.key==='knocked')this.queue.length=0;
  if(item.radio&&this.queue.some(x=>x.radio))return false;
  item.time=this.context.currentTime;
  this.queue.push(item);
  this.queue.sort((a,b)=>b.priority-a.priority);
  this.queue.length=Math.min(this.queue.length,4);
  this.pump();return true
 }
 pump(){
  if(!this.context||this.current||this.paused||!this.enabled()||!this.prefs.voice)return;
  const now=this.context.currentTime;
  if(now<this.nextVoice)return;
  while(this.queue.length){
   const item=this.queue.shift();
   if(item.radio&&!this.prefs.radio||now-item.time>(item.ttl??(item.priority>=8?30:9)))continue;
   const src=this.context.createBufferSource(),fade=this.context.createGain();
   const duration=item.duration||item.buffer.duration;
   src.buffer=item.buffer;src.connect(fade);fade.connect(this.speech);
   const start=now+.025,edge=Math.min(.018,duration*.25);
   fade.gain.setValueAtTime(0,start);
   fade.gain.linearRampToValueAtTime(1,start+edge);
   fade.gain.setValueAtTime(1,start+duration-edge);
   fade.gain.linearRampToValueAtTime(0,start+duration);
   this.current={src,fade,radio:item.radio,key:item.key};
   this.setDuck(true);
   src.onended=()=>{
    if(this.current?.src!==src)return;
    this.current=null;src.disconnect();fade.disconnect();
    this.nextVoice=this.context.currentTime+this.cfg.cooldownSeconds;
    this.setDuck(false)
   };
   src.start(start,item.at||0,duration);
   return
  }
 }
 schedule(){this.countdown=rand(...this.cfg.announcementSeconds)}
 begin(training){
  this.reset();this.active=true;this.training=training;this.schedule();this.music()
 }
 step(dt,ringMoving){
  if(!this.active||this.training||this.paused)return;
  this.countdown-=dt;
  // Edge trigger on the first shrinking frame, never on every frame of the contraction.
  if((ringMoving&&!this.shrinking)||this.countdown<=0){
   this.emit('announcement');this.schedule()
  }
  this.shrinking=ringMoving
 }
 pause(){
  this.paused=true;this.stopMusic(true);this.clearVoice()
 }
 resume(){
  this.paused=false;this.sync()
 }
 finish(died){
  this.stopMusic(false);this.active=false;this.preview=false;
  if(died){this.queue.length=0;this.emit('death')}
  else this.queue=this.queue.filter(x=>!x.radio)
 }
 reset(){
  this.stopMusic(false);this.clearVoice();this.nextVoice=0;
  this.shrinking=this.active=this.preview=this.paused=false
 }
}
const mix=new GameAudio(BOSS_AUDIO,stats);
function prepareAudio(){
 try{
  if(!audio){
   const Ctx=window.AudioContext||window.webkitAudioContext;
   if(!Ctx)return;
   audio=new Ctx();
   mix.attach(audio);
   noise=audio.createBuffer(1,floor(audio.sampleRate*.24),audio.sampleRate);
   const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=rand(-1,1);
   mix.preload()
  }
 }catch{}
}
function setRadio(){
 stats.radio=!stats.radio;syncAudioUI();save();mix.sync();
 if(mode==='live'||mode==='drop')notice(stats.radio?'BOSS RADIO   /   ON':'BOSS RADIO   /   OFF',1.35)
}
function syncAudioUI(){
 for(const id of ['radio','hudRadio','radioOpt']){
  const btn=$(id);if(!btn)continue;
  btn.setAttribute('aria-pressed',String(stats.radio));
  btn.title='Boss Radio '+(stats.radio?'on':'off')+' · music and announcements';
  if(id==='radioOpt')btn.textContent=stats.radio?'ON':'OFF'
 }
}
function mixPanel(){
 const rows=[['master','Master volume'],['music','Background music'],['voice','Voice dialogues']];
 return '<div class="mixer">'+rows.map(([key,name])=>
  '<label class="fader">'+name+'<input id="'+key+'Vol" type="range" min="0" max="100" step="1" value="'+stats[key]+'"><output id="'+key+'Read">'+stats[key]+'%</output></label>'
 ).join('')+'</div><div class="option">Boss Radio <button id="radioOpt"></button></div>'+
 '<details class="hostPanel" id="trackList"><summary>Custom audio · MP3 / WAV</summary>'+
 '<p id="audioStatus" aria-live="polite"></p><p>Load your own clips for this tab. Use matching filenames with either extension. Your files stay on this device.</p>'+
 '<p class="fileList">'+mix.files.join(' · ')+'</p><input id="audioFiles" type="file" multiple hidden accept=".mp3,.wav,audio/mpeg,audio/wav">'+
 '<div><button id="importAudio">Load files</button><button id="testAudio">Test mix</button></div></details>'
}
function setupMixer(){
 syncAudioUI();mix.status();
 for(const key of ['master','music','voice']){
  $(key+'Vol').oninput=e=>{
   stats[key]=Number(e.target.value);$(key+'Read').textContent=stats[key]+'%';
   if(key==='master'&&stats.master>0&&!stats.audio){
    stats.audio=true;$('audioOpt').textContent='ON';refreshMenu()
   }
   soundOn();mix.sync();save()
  }
 }
 $('radioOpt').onclick=()=>{soundOn();setRadio()};
 $('importAudio').onclick=()=>{prepareAudio();$('audioFiles').click()};
 $('audioFiles').onchange=async e=>{
  const files=Array.from(e.target.files);e.target.value='';
  if(!audio){$('audioStatus').textContent='Web Audio is unavailable in this browser.';return}
  $('audioStatus').textContent='Decoding tracks…';await mix.importFiles(files)
 };
 $('testAudio').onclick=()=>{
  soundOn();
  if(!mix.enabled()){$('audioStatus').textContent='Turn up Master volume and enable Sound first.';return}
  if(mix.preview){endPreview();return}
  const available=Object.keys(BOSS_AUDIO.lines).filter(k=>(k!=='announcement'||stats.radio)&&BOSS_AUDIO.lines[k].some(n=>mix.buffers.has(n)));
  if(!(stats.radio&&mix.buffers.has(BOSS_AUDIO.music)&&stats.music)&&!(available.length&&stats.voice)){
   $('audioStatus').textContent='Load matching tracks and check your radio or volume settings.';return
  }
  mix.preview=true;mix.paused=false;mix.music();$('testAudio').textContent='Stop mix';
  if(available.length)mix.emit(available[0]);
  mix.testTimer=setTimeout(endPreview,8000)
 }
}
function endPreview(){
 if(!mix.preview)return;
 clearTimeout(mix.testTimer);mix.preview=false;mix.stopMusic(false);mix.clearVoice();
 mix.paused=mode==='paused';
 if($('testAudio'))$('testAudio').textContent='Test mix'
}

