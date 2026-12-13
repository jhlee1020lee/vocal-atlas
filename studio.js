import {vowels} from './guide.js';
import {readSyllable} from './korean-syllable.js';
import {icon} from './studio-icons.js';
import {createBody,createFolds,defaultPose} from './studio-body.js?v=sing1';
import {createLesson} from './studio-learn.js?v=sing1';
import {createVoiceRoom} from './voice-room.js?v=sing1';
import {createMouth} from './studio-mouth.js?v=relax1';
import {createVoice} from './studio-sound.js?v=lift1';
import {createPitchMonitor} from './studio-pitch.js?v=learn1';
import {hz,name,sol,clamp,band,stepAt,steps,duration,onset,release,poseAt,describe,coaching,humNote} from './studio-motion.js?v=relax1';

const $=id=>document.getElementById(id);
const all=selector=>Array.from(document.querySelectorAll(selector));
const press=(button,on)=>button.setAttribute('aria-pressed',String(on));
const set=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
const voice=createVoice();
const monitor=createPitchMonitor($('monitor'));
const stored='vocal-atlas.studio.v1';
const params=new URLSearchParams(location.search);
const validNote=n=>Number.isInteger(n)&&n>=21&&n<=108;
const state={low:48,high:72,note:60,base:55,upper:67,easeNote:67,text:'아',personal:false};
try{
  const data=JSON.parse(localStorage.getItem(stored)||localStorage.getItem('vocal-atlas.voice-map.v1'));
  if(data&&validNote(data.low)&&validNote(data.high)&&data.low<data.high){
    state.low=data.low;state.high=data.high;state.personal=!!data.personal;
    if(typeof data.text==='string'&&readSyllable(data.text))state.text=data.text.trim().normalize('NFC');
    for(const k of ['base','upper','note','easeNote','lessonNote'])if(validNote(data[k]))state[k]=data[k];
    if(Array.isArray(data.pair)&&data.pair.length===2&&data.pair.every(validNote)){
      [state.base,state.upper]=data.pair;
    }
    if(!data.easeNote)state.easeNote=state.upper;
  }
}catch{}
function normalize(){
  const {low,high}=state;
  for(const k of ['note','easeNote'])state[k]=clamp(state[k],low,high);
  if(state.base<low||state.upper>high||state.base>=state.upper||state.upper<low||state.base>high){
    const span=high-low;
    state.base=low+Math.floor(.25*span);state.upper=low+Math.ceil(.75*span);
  }
}
normalize();
function save(){try{localStorage.setItem(stored,JSON.stringify(state));}catch{}}
let mode=['practice','ease','solo','learn'].includes(params.get('mode'))?params.get('mode'):location.hash==='#compare'?'practice':'learn';
let lesson,room;
let focus='body',camera=defaultPose(focus),selected='upper',method='direct',vowel;
let speed=1,repeat=false,audible=true,inside=true,flow=true,labels=true,hands=false;
let time=2.82,playing=false,preview=true,raf=0,start=0,noticeTimer,listenTimer;
let monitoring=false,highOnly=false,following=false,audition=-1;
let feel,pairTurn=0,keyboardStart=0,keyboardEnd=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let sampleFrame=0,previewed=false;
const fields=()=>mode==='practice'?['base','upper']:mode==='ease'?['easeNote']:['note'];
const target=()=>mode==='practice'?selected:fields()[0];
const isHum=(i=1)=>mode==='practice'?highOnly&&i===1:method==='hum'&&mode==='solo';
const presentations=[];
function notice(text){
  clearTimeout(noticeTimer);
  $('notice').textContent=text;noticeTimer=setTimeout(()=>$('notice').textContent='',3200);
}
function addBody(){
  const host=$('body-template').content.firstElementChild.cloneNode(true);
  $('bodies').append(host);
  const el=selector=>host.querySelector(selector);
  const model=el('.model');
  const view=createBody(model,next=>{camera=next;draw();},spot=>chooseFocus(focus===spot?'body':spot));
  const folds=createFolds(el('.folds')),mouth=createMouth(el('.section-mouth'));
  const spots=Array.from(host.querySelectorAll('.spot'),node=>({key:node.dataset.spot,caption:node.querySelector('small')}));
  const body={host,model,view,folds,mouth,spots,el};
  presentations.push(body);
  const sizeObserver=new ResizeObserver(()=>{if(model.clientWidth)draw();});
  sizeObserver.observe(model);
  sizeObserver.observe(el('.folds'));
}
function chooseFocus(next){
  focus=({outer:'neck',diaphragm:'flank'})[next]||next;
  if(!labels&&['mouth','neck'].includes(focus)){labels=true;press($('labels'),true);}
  if(focus==='flank'&&!inside){inside=true;press($('layers'),true);}
  hands=focus==='flank'||mode==='practice'&&['body','whole'].includes(focus);
  press($('hands'),hands);
  camera=defaultPose(focus);
  document.body.dataset.focus=focus;
  for(const b of all('button[data-focus]'))press(b,b.dataset.focus===(focus==='larynx'?'neck':focus));
  set($('larynx-view'),focus==='larynx'?'목 전체 보기':'후두 근육 확대');
  draw();
}
function draw(){
  if(!vowel||mode==='learn')return;
  document.body.dataset.labels=labels?'on':'off';
  document.body.dataset.inside=inside?'on':'off';
  const notes=mode==='practice'?[state.base,state.upper]:[state[target()],state[target()]];
  const slowBy=Math.max(160,Math.ceil(hz(notes[1])/100)*50);
  const step=stepAt(time);
  const active=mode==='practice'?(audition>=0?audition:following?pairTurn:-1):-1;
  if(monitoring)monitor.target(hz(active>=0?notes[active]:state[target()]));
  presentations.forEach(({host,view,folds,mouth,spots,el},i)=>{
    if(host.hidden)return;
    const note=notes[i];
    const waiting=active>=0&&active!==i;
    const part=mode==='practice'?(i?'upper':'lower'):'solo';
    const body=poseAt(waiting?duration:time,note,state,vowel,mode==='ease'&&!i,isHum(i),slowBy,part);
    Object.assign(body,{inside,flow,labels,hands:hands&&(part!=='lower'||focus==='flank')});
    const tips=describe(body,mode,i,focus);
    const title=mode==='ease'?(i?'편하게 낸 예':'목을 조인 예'):(i?'높은 음':'낮은 음');
    host.classList.toggle('singing',i===active&&time<duration);
    host.classList.toggle('waiting',waiting&&time<duration);
    set(el('.paired-title strong'),title);
    set(el('.paired-title span'),name(note)+'  '+(isHum(i)?'음~':'')+vowel.ko+'  '+Math.round(hz(note))+' Hz');
    set(el('.detail-caption'),tips.caption);set(el('.compare-caption'),waiting?'':tips.comparison);
    for(const {key,caption} of spots)set(caption,tips.detail[key]);
    view.update(body,focus,camera);
    if(el('.folds').offsetWidth)folds(body);
    if(el('.section-mouth').offsetWidth)mouth.update(vowel,body.open,body.phase,body.jawScale);
  });
  const finished=time>=duration&&!playing;
  $('finish').hidden=!finished;
  const [title,heading,text]=coaching({step,focus,mode,vowel,high:state.upper,low:state.base,hum:isHum(),finished,active,highBand:band(state.note,state)==='높은 쪽'});
  const pairPrefix=active>=0?(active?'높은 음  /  ':'낮은 음  /  '):'';
  set($('phase-name'),pairPrefix+title);set($('prompt'),heading);set($('instruction'),text);
  const cue=document.querySelector('.mobile-cue');
  cue.hidden=!playing||!['body','whole'].includes(focus);
  set(cue.firstElementChild,heading);
  set($('check-open').querySelector('span'),name(state[target()])+'  ‘'+vowel.ko+'’  내 목소리 비교');
  $('check-open').classList.toggle('after',finished);
  $('seek').value=String(time);
  const labelsForSteps=highOnly?['들숨','음~',vowel.ko+' 유지','힘 풀기']:steps;
  $('seek').setAttribute('aria-valuetext',labelsForSteps[step]+' '+time.toFixed(1)+'초');
  for(const [i,button] of Array.from($('steps').children).entries()){
    set(button,labelsForSteps[i]);press(button,i===step);
    $('segments').children[i].className=i<step?'past':i===step?'current':'';
  }
}
function buttons(){
  $('high-run').hidden=mode!=='practice';
  for(const high of [false,true]){
    const button=high?$('high-run'):$('play');
    const current=high===highOnly;
    const running=current&&playing;
    button.querySelector('i').innerHTML=icon(running?'pause':'play');
    const action=mode==='practice'?(high?'고음만 음~'+vowel.ko:'두 음 차례로'):mode==='ease'?'오른쪽 따라 하기':'따라 하기';
    const resume=current&&!preview&&time>0&&time<duration;
    set(button.querySelector('span'),running?'일시정지':resume?(high?'고음 이어 하기':'이어 하기'):mode!=='practice'&&time>=duration?'다시 하기':action);
    press(button,running);
  }
}
function quiet(){
  voice.stop();clearTimeout(listenTimer);cancelAnimationFrame(sampleFrame);audition=-1;
  all('.hear').forEach(button=>press(button,false));
}
function pause(){
  playing=false;cancelAnimationFrame(raf);raf=0;quiet();buttons();
}
function showTarget(){
  highOnly=false;following=false;pause();preview=true;pairTurn=0;time=2.82;buttons();draw();
}
function synth(options){
  if(!voice.play(options))notice('이 브라우저에서 소리를 재생할 수 없어요.');
}
function previewMotion(from,until){
  if(reduced.matches)return;
  const then=performance.now();
  preview=true;buttons();
  const advance=now=>{
    time=clamp(from+(now-then)/1000,from,until);
    draw();
    if(time<until)sampleFrame=requestAnimationFrame(advance);
  };
  sampleFrame=requestAnimationFrame(advance);
}
function hear(field){
  if(monitoring)return;
  const button=$('hear-'+field);
  const was=button.getAttribute('aria-pressed')==='true';
  if(mode==='practice')showTarget();
  else{pause();draw();}
  if(was)return;
  const note=state[field];
  audition=mode==='practice'?Number(field==='upper'):-1;
  previewMotion(onset-.08,onset+(isHum()?1.95:1.36));
  synth({hz:hz(note),vowel,duration:isHum()?2.2:1.45,humFrom:isHum()?hz(humNote(note,state.low)):undefined});
  press(button,true);
  listenTimer=setTimeout(()=>{press(button,false);audition=-1;draw();},isHum()?2250:1500);
}
function scheduleAudio(){
  quiet();
  if(!audible||monitoring||time>=release-.035)return;
  const note=mode==='practice'?(pairTurn?state.upper:state.base):state[target()];
  const elapsed=Math.max(0,time-onset);
  const remaining=(release-Math.max(time,onset))/speed;
  const hum=isHum(pairTurn);
  synth({hz:hz(note),vowel,duration:remaining,delay:Math.max(0,onset-time)/speed,
    humFrom:hum?hz(humNote(note,state.low)):undefined,
    humDuration:.85/speed,humElapsed:elapsed/speed});
}
function tick(now){
  if(!playing)return;
  time=clamp((now-start)*speed/1000,0,duration);
  if(time>=duration){
    if((mode==='practice'&&!pairTurn)||repeat){
      pairTurn=highOnly?1:mode==='practice'?1-pairTurn:0;
      time=0;start=now;scheduleAudio();
    }else{following=false;pause();}
  }
  draw();
  if(playing)raf=requestAnimationFrame(tick);
}
function play(high=highOnly){
  if(highOnly!==high){
    pause();highOnly=high;preview=true;
  }else if(playing){pause();draw();return;}
  if(preview||time>=duration){time=0;pairTurn=highOnly?1:0;}
  following=mode==='practice';preview=false;playing=true;start=performance.now()-1000*time/speed;
  scheduleAudio();buttons();raf=requestAnimationFrame(tick);
}
function seek(t){
  following=highOnly&&t<duration;preview=false;time=t;pause();draw();
}
function optionsFor(select,min,max,note){
  select.replaceChildren();
  for(let n=min;n<=max;n++)select.add(new Option(name(n)+' '+sol(n),String(n)));
  select.value=String(note);
}
function bounds(field){
  return [field==='upper'?state.base+1:state.low,field==='base'?state.upper-1:state.high];
}
function changeNote(field,n,listen=false){
  const [min,max]=bounds(field);
  state[field]=clamp(n,min,max);
  if(field==='upper')state.easeNote=state.upper;
  if(field==='note'){
    state.easeNote=state.note;
    if(state.note>state.low){
      state.upper=state.note;
      if(state.base>=state.upper)state.base=Math.max(state.low,state.upper-4);
    }else state.base=state.note;
  }
  if(mode==='practice')selected=field;
  save();refresh();
  if(listen)hear(field);
}
function buildNote(field){
  const note=state[field],title=field==='base'?'낮은 음':field==='upper'?'높은 음':'연습할 음';
  const [min,max]=bounds(field);
  const card=document.createElement('div');
  card.className='note';card.dataset.field=field;
  if(mode==='practice'){
    card.classList.toggle('active',field===selected);
    const label=document.createElement('button');
    label.textContent=title;label.className='note-title';press(label,field===selected);
    label.onclick=()=>{selected=field;refresh();};
    card.append(label);
  }
  const label=document.createElement('label');label.className='pitch-select';
  label.innerHTML='<b>'+name(note)+'</b><span>'+sol(note)+'<br>'+hz(note).toFixed(1)+' Hz</span>';
  const select=document.createElement('select');
  select.setAttribute('aria-label',title);select.id='pitch-'+field;
  optionsFor(select,min,max,note);
  select.onchange=()=>changeNote(field,Number(select.value),true);
  label.append(select);card.append(label);
  for(const [by,key,hint] of [[-1,'minus',' 반음 내리기'],[1,'plus',' 반음 올리기'],[0,'volume',' 합성음 듣기']]){
    const control=document.createElement('button');
    control.className=by?'step-note':'hear';control.innerHTML=icon(key);
    control.setAttribute('aria-label',title+hint);control.title=title+hint;
    if(!by){control.id='hear-'+field;press(control,false);}
    control.disabled=note+by<min||note+by>max||(!by&&monitoring);
    control.onclick=()=>by?changeNote(field,note+by,true):hear(field);
    card.append(control);
  }
  $('notes').append(card);
}
function piano(){
  const field=target(),note=state[field],[min,max]=bounds(field);
  const sharp=n=>[1,3,6,8,10].includes(n%12);
  let first=note>=keyboardStart&&note<=keyboardEnd?keyboardStart:clamp(note-8,21,93);
  if(sharp(first))first--;
  const whites=[];
  for(let n=first;whites.length<10&&n<=108;n++)if(!sharp(n))whites.push(n);
  const last=whites.at(-1);
  keyboardStart=first;keyboardEnd=last;
  $('keys').replaceChildren();
  const width=100/whites.length;
  let index=0;
  for(let n=first;n<=last;n++){
    const black=sharp(n),key=document.createElement('button');
    key.className='key'+(black?' sharp':'');
    key.style.left=(index*width-(black?.31*width:0))+'%';
    key.style.width='calc('+width*(black?.62:1)+'% - 1.5px)';
    key.disabled=n<min||n>max;
    key.title=name(n)+' '+sol(n);
    key.setAttribute('aria-label',key.title);
    key.classList.toggle('chosen',n===note);
    key.classList.toggle('secondary',mode==='practice'&&n!==note&&(n===state.base||n===state.upper));
    press(key,n===note);
    if(!black){index++;if(n%12===0||n===note)key.textContent=name(n);}
    key.onclick=()=>changeNote(field,n,true);
    $('keys').append(key);
  }
  set($('piano-label'),mode==='practice'?(field==='base'?'낮은 음 선택 중':'높은 음 선택 중'):name(first)+' ~ '+name(last));
  set($('band'),(state.personal?'내':'예시')+' 음역의 '+band(note,state));
}
function refresh(){
  const previous=document.activeElement;
  const syllable=readSyllable(state.text);
  vowel=vowels.find(v=>v.id===syllable.vowelId);
  document.body.dataset.mode=mode;
  document.body.dataset.paired=String(mode!=='solo');
  for(const b of all('nav button'))press(b,b.dataset.mode===mode);
  document.querySelector('main').hidden=mode==='learn';
  $('lesson').hidden=mode!=='learn';
  set($('range-kind'),state.personal?'내 음역':'예시 음역');
  set($('range-label'),name(state.low)+' ~ '+name(state.high));
  if(mode==='learn'){
    lesson??=createLesson(state,save,(next,lo,hi,syllable)=>{
      state.text=syllable;
      if(next==='practice'){state.base=lo;state.upper=hi;}
      state.easeNote=hi;state.note=hi;
      save();changeMode(next);
    });
    lesson.open(vowel);
    return;
  }
  if(!presentations.length)addBody();
  if(mode!=='solo'&&presentations.length<2)addBody();
  if(presentations[1])presentations[1].host.hidden=mode==='solo';
  for(const [i,entry] of presentations.entries()){
    const label=mode==='solo'?'발성':mode==='practice'?(i?'높은 음':'낮은 음'):(i?'편하게 낸 예':'목을 조인 예');
    entry.host.setAttribute('aria-label',label+' 모형');
    entry.el('.body-mesh').setAttribute('aria-label',label+' 3D 몸. 방향키로 회전, 더하기와 빼기로 확대와 축소');
  }
  set($('pitch-heading'),mode==='practice'?'비교할 두 음':mode==='ease'?'두 몸이 낼 음':'연습할 음');
  $('notes').replaceChildren();fields().forEach(buildNote);piano();
  for(const button of all('#vowels button'))press(button,button.textContent===vowel.ko);
  const custom=state.text!==vowel.ko;
  set($('spell-open').querySelector('span'),custom?'입력한 글자  '+state.text:'한 글자 입력');
  $('spell-cue').hidden=!custom;
  set($('spell-cue'),'‘'+state.text+'’에서 ‘'+vowel.ko+'’를 길게 내요. '+syllable.steps.join(' '));
  $('methods').hidden=mode!=='solo';
  for(const b of all('[data-method]'))press(b,b.dataset.method===method);
  $('relief').hidden=mode==='solo'&&!isHum()&&band(state.note,state)!=='높은 쪽';
  if(mode==='practice'){
    $('relief').hidden=state.upper-state.base<=2;
    set($('relief'),'두 음을 한 음 간격으로 좁히기');
  }else{
    $('relief').hidden||=state[target()]===state.low;
    set($('relief'),'반음 낮춰서 다시');
  }
  showTarget();
  if(previous&&!previous.isConnected){
    const id=previous.id;
    const replacement=id?$(id):all('#notes button,#keys button').find(b=>b.title===previous.title&&b.title);
    replacement?.focus({preventScroll:true});
  }
}
function changeMode(next){
  if(mode==='learn')lesson?.close();
  if(monitoring&&next==='learn')toggleMonitor();
  pause();
  mode=next;selected='upper';
  const url=new URL(location.href);
  url.searchParams.set('mode',mode);
  url.hash='';history.replaceState(null,'',url);
  refresh();
  if(mode==='learn')return;
  chooseFocus('body');
  if(mode==='practice')previewMotion(0,2.82);
}
function openRoom(){
  const choice=mode==='learn'?lesson.target():{note:state[target()],vowel};
  skipIntro();
  openDialog('voice-room');
  room??=createVoiceRoom();
  room.open(state,choice.note,choice.vowel);
}
function openDialog(id){
  if(mode==='learn')lesson.suspend();
  if(monitoring)toggleMonitor();
  pause();draw();$(id).showModal();
}
function toggleMonitor(){
  monitoring=!monitoring;
  document.body.dataset.monitor=monitoring?'on':'off';
  $('monitor-panel').hidden=!monitoring;
  $('monitor-open').innerHTML='<i>'+icon(monitoring?'close':'mic')+'</i>'+(monitoring?'마이크 끄기':'내 음 확인');
  press($('monitor-open'),monitoring);
  $('mute').disabled=monitoring;
  press($('mute'),!monitoring&&audible);
  $('mute').querySelector('i').innerHTML=icon(!monitoring&&audible?'volume':'muted');
  all('.hear').forEach(b=>b.disabled=monitoring);
  quiet();
  if(monitoring)monitor.start(hz(state[target()]));
  else monitor.stop();
  if(playing)scheduleAudio();
}
function setupDialogs(){
  for(const b of all('[data-close]'))b.onclick=()=>b.closest('dialog').close();
  for(const d of all('dialog'))d.addEventListener('click',e=>{
    const box=d.getBoundingClientRect();
    if(e.target===d&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))d.close();
  });
  $('range-open').onclick=()=>{
    for(const id of ['low','high'])optionsFor($(id),21,108,state[id]);
    set($('range-error'),'');openDialog('range-dialog');
  };
  function setRange(low,high,personal){
    Object.assign(state,{low,high,personal});normalize();save();
    $('range-dialog').close();refresh();
  }
  $('range-form').onsubmit=e=>{
    e.preventDefault();
    const low=Number($('low').value),high=Number($('high').value);
    if(low>=high){set($('range-error'),'높은 음을 낮은 음보다 높게 골라 주세요.');return;}
    setRange(low,high,true);
  };
  $('example').onclick=()=>setRange(48,72,false);
  $('spell-open').onclick=()=>{
    $('spell').value=state.text;set($('spell-error'),'');openDialog('spell-dialog');$('spell').select();
  };
  $('spell-form').onsubmit=e=>{
    e.preventDefault();
    const syllable=readSyllable($('spell').value);
    if(!syllable){set($('spell-error'),'한글 한 글자만 입력해 주세요.');return;}
    state.text=syllable.text;save();$('spell-dialog').close();refresh();chooseFocus('mouth');
  };
  $('help-open').onclick=()=>openDialog('help-dialog');
  for(const a of all('dialog a')){a.target='_blank';a.rel='noopener';}
  $('monitor-open').onclick=toggleMonitor;
  document.addEventListener('keydown',event=>{
    if(monitoring&&event.key==='Escape')toggleMonitor();
  });
  $('check-open').onclick=$('room-open').onclick=openRoom;
  let otherNote,otherVowel;
  $('vr-other').onclick=()=>{
    otherNote=Number($('vr-note').value);
    otherVowel=vowels.find(item=>item.id===$('vr-vowel').value);
    $('voice-room').close();
    openDialog('check-dialog');set($('feedback'),'');$('retry').hidden=true;$('comfort').hidden=true;
    all('[data-feel]').forEach(b=>press(b,false));
  };
  $('check-pair').onclick=()=>{
    const note=otherNote;
    $('check-dialog').close();
    changeMode('learn');lesson.pair(note,otherVowel);
  };
  $('check-dialog').onclose=()=>{if(!playing)quiet();};
  $('easy-listen').onclick=()=>synth({hz:hz(Number($('easy-pitch').value)),vowel:otherVowel});
  $('review').onclick=()=>{pairTurn=highOnly?1:0;seek(2.08);};
  $('review-feel').onclick=()=>$('check-open').click();
  for(const button of all('[data-feel]'))button.onclick=()=>{
    feel=button.dataset.feel;
    quiet();
    $('comfort').hidden=feel!=='unsure';
    if(feel==='unsure'){
      const note=otherNote;
      const suggested=Math.min(note,Math.round(state.low+.35*(state.high-state.low)));
      optionsFor($('easy-pitch'),state.low,state.high,suggested);
    }
    all('[data-feel]').forEach(b=>press(b,button===b));
    const lower=otherNote>state.low;
    const feedback={
      neck:['소리를 멈추고 어금니를 살짝 떼세요. 편한 높이로 돌아와 작은 ‘음’에서 입을 열어 보세요.',lower?'반음 낮춰 허밍으로 시작':'이 음에서 작게 허밍하기'],
      side:['먼저 ‘스’ 하고 고르게 숨을 내쉬세요. 한 번 쉬고, 같은 느낌으로 모음을 짧게 이어 보세요.','옆구리를 보며 다시 하기'],
      unsure:['평소에 ‘음, 그래’ 하고 대답할 때의 높이를 골라 보세요. 그 높이에서 작게 시작하세요.','편한 음부터 다시 연습'],
      easy:['같은 높이와 크기로 한 번 더 해 보세요. 소리를 끝낼 때도 턱이 편안한지 살펴보세요.','같은 음으로 한 번 더']
    }[feel];
    $('retry').hidden=false;set($('feedback'),feedback[0]);set($('retry'),feedback[1]);
  };
  $('retry').onclick=()=>{
    $('check-dialog').close();
    const note=otherNote;
    if(vowel!==otherVowel)state.text=otherVowel.ko;
    if(feel==='unsure'){
      const easy=Number($('easy-pitch').value);
      if(easy<note){
        state.base=easy;state.upper=note;save();changeMode('practice');
      }else{
        state.note=easy;method='hum';save();changeMode('solo');
      }
      revealStage();play();return;
    }
    if(feel==='neck'||feel==='side'||feel==='easy'){
      state.note=Math.max(state.low,note-(feel==='neck'?1:0));save();
      method=feel==='neck'?'hum':'direct';
      changeMode('solo');chooseFocus(feel==='side'?'flank':'body');
    }
    showTarget();revealStage();play();
  };
}
function revealStage(){
  if($('bodies').getBoundingClientRect().top<0){
    document.querySelector('.workspace').scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
  }
}
function wire(){
  for(const i of all('i[data-icon]'))i.innerHTML=icon(i.dataset.icon);
  for(const b of all('nav button'))b.onclick=()=>changeMode(b.dataset.mode);
  for(const b of all('button[data-focus]'))b.onclick=()=>chooseFocus(b.dataset.focus);
  for(const b of all('[data-method]'))b.onclick=()=>{method=b.dataset.method;refresh();revealStage();};
  for(const ko of ['아','어','오','우','으','이','에']){
    const b=document.createElement('button');b.textContent=ko;
    b.onclick=()=>{state.text=ko;save();refresh();hear(target());};
    $('vowels').append(b);
  }
  $('play').onclick=()=>{revealStage();play(false);};
  $('high-run').onclick=()=>{
    if(!highOnly){
      if(selected!=='upper'){selected='upper';refresh();}
      if(!['body','whole','mouth','flank'].includes(focus))chooseFocus('body');
    }
    revealStage();play(true);
  };
  $('seek').oninput=e=>seek(Number(e.target.value));
  steps.forEach((label,i)=>{
    const button=document.createElement('button');
    set(button,label);button.onclick=()=>seek([1.34,2.02,3.38,5.63][i]);
    $('steps').append(button);$('segments').append(document.createElement('span'));
  });
  $('zoom-in').onclick=()=>presentations[0].view.zoom(1.2);
  $('larynx-view').onclick=()=>chooseFocus(focus==='neck'?'larynx':'neck');
  $('zoom-out').onclick=()=>presentations[0].view.zoom(1/1.2);
  $('reset').onclick=()=>{camera=defaultPose(focus);draw();};
  $('hands').onclick=()=>{
    if(!['body','whole','flank'].includes(focus))chooseFocus('body');
    hands=!hands;press($('hands'),hands);draw();
  };
  $('labels').onclick=()=>{labels=!labels;press($('labels'),labels);draw();};
  $('layers').onclick=()=>{inside=!inside;press($('layers'),inside);draw();};
  $('flow').onclick=()=>{flow=!flow;press($('flow'),flow);draw();};
  $('repeat').onclick=()=>{repeat=!repeat;press($('repeat'),repeat);};
  $('speed').onclick=()=>{
    speed=speed===1?.5:1;set($('speed'),speed+'×');
    if(playing){start=performance.now()-time*1000/speed;scheduleAudio();}
  };
  $('mute').onclick=()=>{
    audible=!audible;press($('mute'),audible);
    $('mute').querySelector('i').innerHTML=icon(audible?'volume':'muted');
    if(playing)scheduleAudio();else quiet();
  };
  $('relief').onclick=()=>{
    if(mode==='practice'){state.upper=state.base+2;state.easeNote=state.upper;}
    else state[target()]--;
    save();refresh();revealStage();play();
  };
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){pause();if(monitoring)toggleMonitor();if(mode==='learn')lesson.suspend();}
  });
  window.addEventListener('pagehide',()=>{pause();monitor.stop();lesson?.suspend();});
  document.addEventListener('keydown',e=>{
    if(e.code==='Space'&&e.target===document.body&&!document.querySelector('dialog[open]')){
      e.preventDefault();if(mode==='learn')lesson.toggle();else play();
    }
  });
  setupDialogs();
}
wire();refresh();if(mode!=='learn')chooseFocus('body');

// Show the direction of the breath once before the first interaction.
// User input and the OS motion preference always take precedence.
const intro=new MutationObserver(()=>{
  if(presentations.some(entry=>!entry.model.dataset.ready))return;
  intro.disconnect();
  draw();
  if(!previewed&&!document.hidden)previewMotion(0,2.82);
});
for(const {model} of presentations)intro.observe(model,{attributes:true,attributeFilter:['data-ready']});
function skipIntro(){
  if(previewed)return;
  previewed=true;intro.disconnect();
  cancelAnimationFrame(sampleFrame);
}
document.addEventListener('pointerdown',skipIntro,{once:true,capture:true});
document.addEventListener('keydown',skipIntro,{once:true,capture:true});
if(params.get('sing')==='1')openRoom();
