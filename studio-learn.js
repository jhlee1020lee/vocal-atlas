import {vowels} from './guide.js';
import {icon} from './studio-icons.js';
import {createBody} from './studio-body.js?v=learn1';
import {createVoice} from './studio-sound.js?v=lift1';
import {createLessonMic} from './lesson-mic.js?v=learn1';
import {name,sol,clamp,hz} from './studio-motion.js?v=lift1';
import {stepNames,plan,end,startSound,endSound,openAt,cueAt,lessonPose,lessonCamera} from './lesson-plan.js?v=learn1';

const $=id=>document.getElementById(id);
const set=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value;};
const press=(el,on)=>el.setAttribute('aria-pressed',String(on));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const asNote=f=>69+12*Math.log2(f/440);
const tracks=['a','o','u','i','e'];
const savedPitch=s=>s.lessonNote??(s.personal?Math.round(s.low+(s.high-s.low)*.34):55);
const hint=(s='')=>{set('learn-hint',s);$('learn-hint').hidden=!s;};

export function createLesson(range,save,jump){
  const voice=createVoice(),mic=createLessonMic();
  const stage=$('lesson'),play=$('learn-play'),seek=$('learn-seek'),dialog=$('pitch-dialog');
  let step=0,v,base,task,camera,inside=false,look='auto',speed=1,sound=true,measure=false;
  let phase='idle',running=false,t=0,raf=0,epoch=0,serial=0,countdown=0;
  let captured=null,tuning=0,timer=0,micReady=false,speech=null,singer=null;
  let tuneMin=0,tuneMax=0;
  const finished=new Set();
  const ref=()=>base+Number(step===3);
  const pitchRange=()=>({low:range.low,high:range.high});
  const view=createBody($('tutor'),pose=>{camera=pose;draw();},()=>{});
  // Only demonstrate the wordless hand placement on the first visit.
  const ready=new MutationObserver(()=>{
    if(!$('tutor').dataset.ready)return;
    ready.disconnect();
    if(!stage.hidden&&phase==='idle'&&step===0&&!reduced.matches&&!document.hidden){
      begin('preview',0);
    }
  });
  ready.observe($('tutor'),{attributes:true,attributeFilter:['data-ready']});
  const nav=stepNames.map((label,i)=>{
    const b=document.createElement('button');
    b.innerHTML='<b>'+(i+1)+'</b><span>'+label+'</span>';
    b.onclick=()=>lessonStep(i);
    $('course').append(b);return b;
  });
  let chimes;
  function unlock(){
    if(!sound)return;
    voice.unlock();
    try{
      chimes??=new (window.AudioContext||window.webkitAudioContext)();
      chimes.resume().catch(()=>{});
    }catch{}
  }
  function tick(n){
    if(!sound||!chimes)return;
    const tone=chimes.createOscillator(),level=chimes.createGain(),now=chimes.currentTime;
    tone.frequency.value=n===1?784:523.25;
    level.gain.setValueAtTime(.001,now);
    level.gain.exponentialRampToValueAtTime(.065,now+.009);
    level.gain.exponentialRampToValueAtTime(.0001,now+.13);
    tone.connect(level).connect(chimes.destination);
    tone.start(now);tone.stop(now+.15);
  }
  function stopAudio(){
    voice.stop();
    if(speech){window.speechSynthesis.cancel();speech=null;}
    if(singer){singer.pause();singer=null;}
    press($('record-hear'),false);
  }
  function stop(){
    serial++;running=false;cancelAnimationFrame(raf);stopAudio();mic.stop();micReady=false;
    clearTimeout(timer);$('live-meter').hidden=true;
    $('ready-count').hidden=true;
  }
  function cueVoice(){
    if(!sound||phase!=='demo'||!step||t>=endSound-.04)return;
    const elapsed=Math.max(0,t-startSound);
    const ok=voice.play({hz:hz(ref()),vowel:v,delay:Math.max(0,startSound-t)/speed,
      duration:(endSound-Math.max(t,startSound))/speed,humFrom:hz(base),
      humDuration:(step===1?8:openAt)/speed,humElapsed:elapsed/speed});
    if(!ok)hint('소리를 재생할 수 없어요. 몸의 움직임을 보며 따라 해 보세요.');
  }
  function buttons(){
    const paused=!running&&['demo','try','count'].includes(phase);
    const pending=phase==='permission';
    const active=running&&phase!=='preview';
    play.querySelector('i').innerHTML=icon(active?'pause':pending?'close':'play');
    play.querySelector('span').textContent=pending?'마이크 없이 계속':active?'일시정지':paused?'이어 하기':'시범 보고 따라 하기';
    $('learn-skip').textContent=phase==='try'||phase==='count'?'다시 준비':'바로 따라 하기';
    $('learn-skip').hidden=pending;
    $('how-it-works').textContent=phase==='try'?'숨이 모자라면 먼저 멈추고 쉬어도 돼요.':phase==='count'?'준비가 끝나면 3D 몸을 따라 하세요.':
      step?'합성 시범이 끝나면 내 차례예요.':'시범 뒤에 3초 동안 준비하고 따라 해요.';
    $('learn-mic').querySelector('span').textContent=measure?'내 차례에 마이크 켜짐':'내 음 확인';
    press($('learn-mic'),measure);press(play,active);
    stage.dataset.phase=phase;
    $('learn-rest').disabled=phase==='rest';
  }
  function frameAt(){
    if(phase==='count'||phase==='permission')return 0;
    if(phase==='idle')return step===0?2.4:1.7;
    if(phase==='feedback')return [2.44,2.3,3.55,3.55][step];
    if(phase==='correct')return 1.65;
    if(phase==='rest')return end;
    return t;
  }
  function draw(){
    if(stage.hidden||!task)return;
    const frame=frameAt(),body=lessonPose(frame,step,v,base,pitchRange(),inside);
    if(['idle','feedback','correct','rest','count','permission'].includes(phase)){
      body.movingAir=false;body.flow=false;
    }
    if(phase==='rest')Object.assign(body,{open:0,reach:0,breath:0,hum:false});
    const pose=camera||lessonCamera(step,look,frame,reduced.matches);
    view.update(body,'body',pose);
    if(step>=2){
      const progress=clamp((frame-startSound)/(endSound-startSound),0,1);
      const frac=clamp(((frame-startSound)*.85/openAt-.15)/.7,0,1);
      const y=step===3?43-33*frac:26;
      $('tone-dot').setAttribute('cx',8+130*progress);
      $('tone-dot').setAttribute('cy',y);
      $('tone-trace').style.strokeDashoffset=String(1-progress);
    }
    const k=cueAt(task.cues,frame);
    let [,label,action,caption]=task.cues[k],badge='';
    if(phase==='idle'){
      badge='준비';action=['아랫갈비 양옆에 손을 얹어요','입술만 살짝 붙여요','같은 높이로 ‘음~'+v.ko+'’','‘음’으로 반음만 올려요'][step];caption=task.watch;
    }else if(phase==='count'||phase==='permission'){
      badge='내 차례';action=phase==='permission'?'마이크 연결 중':'곧 시작해요';
      caption=phase==='permission'?'허용하지 않아도 연습할 수 있어요.':'소리는 잠시 쉬고 자세를 준비해요.';
    }else if(phase==='feedback'){
      badge='내 느낌';action=task.question;caption='조금 전 내 몸의 느낌을 골라 보세요.';
    }else if(phase==='correct'){
      badge='다시 느껴 보기';action='손바닥은 가볍게 얹어요';caption='옆구리가 움직일 때 손도 따라가요.';
    }else if(phase==='rest'){
      badge='쉬는 중';action='편하게 쉬어요';caption='지금은 소리를 내지 않아도 돼요.';
    }else{
      badge=phase==='try'?'내 차례':phase==='preview'?'동작 미리 보기':'시범';
      if(!running&&phase!=='preview')badge+='  /  멈춤';
    }
    set('live-round',badge);set('live-action',action);set('live-caption',caption);
    seek.value=String(phase==='count'||phase==='permission'?0:frame);
    seek.setAttribute('aria-valuetext',label+' '+frame.toFixed(1)+'초');
    seek.style.setProperty('--t',100*Number(seek.value)/end+'%');
    [...$('cue-labels').children].forEach((b,i)=>press(b,i===k));
    [...$('learn-actions').children].forEach((el,i)=>el.classList.toggle('doing',
      phase!=='idle'&&frame<endSound&&(step===0?frame>=2.5:step===1?frame>=startSound:frame>=startSound+openAt)===!!i));
    if(phase==='try'&&measure&&mic.active){
      if(frame>=startSound&&!micReady){mic.reset();micReady=true;}
      const f=micReady?mic.read().hz:null;
      $('live-meter').hidden=false;
      set('meter-value',f?'내 음 '+name(Math.round(asNote(f)))+'  /  목표 '+name(ref()):'소리를 기다리고 있어요');
      const marker=$('meter-line').firstElementChild;
      marker.hidden=!f;
      if(f)marker.style.left=clamp(50+(asNote(f)-ref())*8,2,98)+'%';
      if(frame>=endSound){
        captured=mic.result();mic.stop();$('live-meter').hidden=true;
      }
    }
  }
  function animate(now){
    if(!running)return;
    if(phase==='count'){
      const remaining=Math.max(0,3-(now-epoch)/1000);
      if(remaining<=0){begin('try',0);return;}
      const n=Math.ceil(remaining);
      if(n!==countdown){countdown=n;tick(n);set('ready-count',String(n));}
      $('ready-count').style.setProperty('--left',remaining/3*360+'deg');
    }else{
      t=clamp((now-epoch)*speed/1000,0,end);
      draw();
      if(t>=end){
        running=false;stopAudio();
        if(phase==='preview'){phase='idle';draw();return;}
        if(phase==='demo'){prepare();return;}
        if(phase==='try'){finishTake();return;}
      }
    }
    raf=requestAnimationFrame(animate);
  }
  function begin(next,at){
    cancelAnimationFrame(raf);stopAudio();phase=next;t=at;running=true;
    $('ready-count').hidden=next!=='count';
    if(next==='count'){countdown=0;set('ready-count','3');}
    if(next==='try'&&at===0){micReady=false;captured=null;}
    epoch=performance.now()-at*1000/speed;
    buttons();draw();cueVoice();raf=requestAnimationFrame(animate);
  }
  async function prepare(resume=0){
    stop();
    if(step&&measure){
      const id=serial;
      phase='permission';buttons();draw();
      const ok=await mic.start();
      if(id!==serial)return;
      if(!ok){measure=false;hint((mic.error||'음높이를 확인할 수 없어요.')+' 마이크 없이 진행해요.');}
    }
    begin(resume?'try':'count',resume);
  }
  function pause(){
    stop();buttons();draw();
  }
  function showActivity(){
    $('after-take').hidden=true;$('activity').hidden=false;
    hint();$('live-meter').hidden=true;
  }
  function bringIntoView(){
    if(stage.getBoundingClientRect().top<0||$('tutor').getBoundingClientRect().bottom>innerHeight){
      stage.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
    }
  }
  function toggle(){
    if(!$('after-take').hidden)return;
    if(phase==='permission'){measure=false;prepare();return;}
    if(running&&phase!=='preview'){pause();return;}
    unlock();bringIntoView();
    if(phase==='try'||phase==='count'){prepare(phase==='try'?t:0);return;}
    const at=phase==='demo'&&t<end?t:0;
    stop();showActivity();begin('demo',at);
  }
  function previewAt(value){
    stop();showActivity();t=value;phase='demo';buttons();draw();
  }
  function setLook(next){
    look=next;camera=null;stage.dataset.look=look;
    document.querySelectorAll('button[data-look]').forEach(b=>press(b,b.dataset.look===look));
    draw();
  }
  function lessonStep(index){
    stop();showActivity();step=index;phase='idle';t=0;captured=null;
    base=clamp(base,range.low,range.high-Number(step===3));
    task=plan(step,v);
    stage.dataset.lesson=step;
    nav.forEach((b,i)=>{
      press(b,i===step);b.classList.toggle('passed',finished.has(i));
      b.querySelector('b').textContent=finished.has(i)?'✓':String(i+1);
      if(i===2)b.querySelector('span').textContent='음~'+v.ko;
    });
    set('learn-step','연습 '+(step+1)+' / 4'+(step===3?'   선택':''));
    set('learn-title',['손으로 숨을 느껴요','작은 소리로 시작해요','소리를 끊지 않고 열어요','한 칸만 높여 볼까요?'][step]);set('learn-intro',task.goal);
    $('learn-actions').replaceChildren();
    task.prompts.forEach((text,i)=>{
      const row=document.createElement('div');
      row.innerHTML='<b>'+(i+1)+'</b><span>'+text+'</span>';
      $('learn-actions').append(row);
    });
    $('cue-labels').replaceChildren();
    task.cues.forEach(([at,label],i)=>{
      const next=task.cues[i+1]?.[0]??end;
      const b=document.createElement('button');
      b.textContent=label;b.style.flexGrow=next-at;
      b.onclick=()=>previewAt(at+(next-at)*.62);
      $('cue-labels').append(b);
    });
    $('pitch-open').hidden=!step;
    $('pitch-open').querySelector('span').textContent='편한 음 찾기  '+name(base);
    document.querySelector('.learn-settings').hidden=!step;
    $('learn-note').querySelector('span').textContent=step===3?name(base)+' → '+name(ref())+' 듣기':name(base)+' 듣기';
    $('recordings').hidden=step<2;
    $('melody').hidden=step<2;
    set('tone-vowel',v.ko);
    const d=step===3?'M8 43 H17.3 L60.8 10 H138':'M8 26 H138';
    $('tone-line').setAttribute('d',d);$('tone-trace').setAttribute('d',d);
    set('now-vowel','모음  '+v.ko+'  ▾');
    $('learn-vowel').value=v.id;
    $('record-hear').hidden=!tracks.includes(v.id);
    $('record-hear').querySelector('span').textContent='가수의 ‘'+v.ko+'’ 듣기';
    buttons();setLook('auto');
  }

  function response(title,explain,answers,result=''){
    stop();
    $('activity').hidden=true;$('after-take').hidden=false;
    set('learn-result',result);$('learn-result').hidden=!result;
    set('learn-question',title);set('learn-explain',explain);$('learn-explain').hidden=!explain;
    $('learn-answers').replaceChildren();
    answers.forEach(([text,fn])=>{
      const button=document.createElement('button');button.textContent=text;
      button.onclick=fn;
      const i=document.createElement('i');i.innerHTML=icon('chevron');button.append(i);
      $('learn-answers').append(button);
    });
    buttons();draw();
    $('learn-question').focus({preventScroll:true});
    if($('learn-answers').getBoundingClientRect().bottom>innerHeight){
      $('after-take').scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
    }
  }
  function again(i=step,slow=false){
    lessonStep(i);
    if(slow)setSpeed(.5);
    unlock();bringIntoView();begin('demo',0);
  }
  function finishTake(){
    const result=captured;
    let summary='';
    if(measure&&step){
      if(!result?.hz||result.count<5)summary='음을 충분히 듣지 못했어요. 목의 느낌부터 확인해 보세요.';
      else{
        const estimated=asNote(result.hz),gap=estimated-ref();
        const match=Math.abs(gap)<.5?'목표음에 가까워요.':gap>0?'목표음보다 높게 들렸어요.':'목표음보다 낮게 들렸어요.';
        summary='마지막 소리 약 '+name(Math.round(estimated))+'  /  목표 '+name(ref())+'  '+match+' 목의 힘은 직접 느껴 보세요.';
      }
    }
    phase='feedback';
    response(task.question,'',[
      [task.yes,advance],...task.choices.map(([key,text])=>[text,()=>resolve(key)]),
      ['한 번 더 해 볼게요',()=>again()]
    ],summary);
  }
  function advance(){
    finished.add(step);
    nav[step].classList.add('passed');nav[step].querySelector('b').textContent='✓';
    if(step<2){lessonStep(step+1);bringIntoView();return;}
    const last=step===3;
    const choose=()=>{lessonStep(3);bringIntoView();};
    const same=()=>jump('ease',base,ref(),v.ko);
    phase='rest';
    const next=base===range.high?'시작음을 한 칸 낮추고 반음 올리기':'반음 올려 보기';
    response(last?'두 높이를 모두 연습했어요':'한 음에서 편하게 이어졌어요',
      last?'한 번 쉬었다가 이번엔 ‘음’ 없이 ‘'+v.ko+'’로 두 음을 비교해 보세요.':'여기서 마쳐도 좋아요. 한 번 쉬고 편하면 반음만 올려 보세요.',
      [last?['두 음을 3D로 비교하기',()=>jump('practice',base,ref(),v.ko)]:[next,choose],
        ['같은 음에서 목 조임 비교하기',same],['다시 연습하기',()=>lessonStep(step)],['오늘은 여기까지',()=>rest(true)]]);
  }
  function rest(done=false){
    phase='rest';
    response(done?'수고했어요':'잠깐 쉬어 가요',
      done?'다음에도 편하게 낼 수 있는 음에서 시작하세요.':'입과 어깨를 편하게 두고 평소처럼 숨을 쉬세요. 아프거나 목이 쉬면 연습을 중단하세요. 증상이 반복되면 이비인후과에 상담하세요.',
      [['처음부터 보기',()=>lessonStep(0)],['연습 화면으로 돌아가기',()=>lessonStep(step)]]);
  }
  function resolve(key){
    phase='rest';
    if(key==='tight'){
      response('지금은 소리를 잠깐 쉬어요','목을 누르지 마세요. 불편함이 사라진 뒤 편한 높이에서 작은 ‘음’만 다시 해 보세요.',[
        ['편한 시작음 고르기',()=>{lessonStep(1);pitchDialog();}],
        ['목 조임을 3D로 비교하기',()=>jump('ease',base,ref(),v.ko)],['더 쉬기',()=>rest()]]);
    }else if(key==='break'){
      response('한 음에서 천천히 열어 봐요','입술을 뗄 때 소리를 새로 시작하지 말고 작은 ‘음’을 그대로 이어 보세요.',[
        ['같은 음으로 느리게 보기',()=>again(2,true)],['허밍부터 다시 보기',()=>lessonStep(1)]]);
    }else if(key==='press'||!step){
      phase='correct';setLook('side');
      const pressing=key==='press';
      response(pressing?'배에 준 힘을 먼저 풀어요':'평소처럼 숨을 한 번 쉬어 봐요',
        pressing?'배를 안으로 당기던 힘을 풀고 손을 가볍게 얹어요. 숨이 나갈 때 손으로 밀지 않고 옆구리가 움직이는 대로 따라가세요.':'양손은 얹기만 하세요. 일부러 크게 들이쉬지 마세요. 손바닥에 작은 움직임만 느껴져도 괜찮아요.',[
        ['옆구리만 크게 보기',()=>{again(0);setLook('side');}],['손 얹는 위치 다시 보기',()=>lessonStep(0)]]);
    }else{
      response('평소 말하는 목소리와 비교해요','‘음, 그래’의 첫 ‘음’을 짧게 내 보세요. 방금 연습할 때 턱 밑이 더 굳거나 목을 더 세게 밀었나요?',[
        ['더 힘이 들었어요',()=>resolve('tight')],['비슷하게 편했어요',advance],
        ['다시 천천히 해 볼게요',()=>again(step,true)]]);
    }
  }

  function updateTune(n,listen=false){
    tuning=clamp(n,tuneMin,tuneMax);
    $('tune-select').value=String(tuning);
    $('tune-down').disabled=tuning<=tuneMin;$('tune-up').disabled=tuning>=tuneMax;
    const extend=tuning<range.low||tuning+Number(step===3)>range.high;
    set('tune-done',extend?'예시 음역을 넓혀 이 음으로 시작':'이 음으로 시작');
    set('tune-note',name(tuning));set('tune-name',sol(tuning)+'  '+Math.round(hz(tuning))+' Hz');
    if(listen){
      stop();endTune();
      set('tune-status','이 소리가 불편하면 다른 높이를 고르세요.');
      voice.play({hz:hz(tuning),vowel:v,humFrom:hz(tuning),humDuration:5,duration:1.45});
    }
  }
  function tuneOptions(min,max){
    tuneMin=min;tuneMax=max;
    $('tune-select').replaceChildren();
    for(let i=min;i<=max;i++){
      $('tune-select').add(new Option(name(i)+' '+sol(i),String(i)));
    }
  }
  function pitchDialog(){
    suspend();
    tuneOptions(range.low,range.high-Number(step===3));
    set('tune-status','마이크를 쓰지 않고 직접 음을 골라도 돼요.');
    updateTune(base);dialog.showModal();
  }
  function endTune(){
    mic.stop();clearTimeout(timer);
    press($('tune-capture'),false);
    $('tune-capture').querySelector('span').textContent='내 ‘음’으로 찾기';
  }
  async function calibrate(){
    stop();
    if($('tune-capture').getAttribute('aria-pressed')==='true'){
      endTune();set('tune-status','음 찾기를 멈췄어요.');return;
    }
    const id=serial;press($('tune-capture'),true);
    $('tune-capture').querySelector('span').textContent='그만 듣기';
    set('tune-status','마이크를 연결하고 있어요.');
    const ok=await mic.start();
    if(serial!==id)return;
    if(!ok){endTune();set('tune-status',mic.error+' 직접 고를 수도 있어요.');return;}
    const began=performance.now();
    const sample=()=>{
      if(serial!==id)return;
      const left=Math.ceil(4-(performance.now()-began)/1000);
      const f=mic.read().hz;
      set('tune-status','편하게 ‘음~’ 해 보세요. '+left+'초'+(f?'  /  '+name(Math.round(asNote(f))):''));
      if(left>0){timer=setTimeout(sample,90);return;}
      const r=mic.result();endTune();
      if(!r.hz||r.count<6){set('tune-status','음이 잘 들리지 않았어요. 조용한 곳에서 다시 해 보세요.');return;}
      const n=Math.round(asNote(r.hz));
      if(n<tuneMin||n>tuneMax){
        if(range.personal){
          set('tune-status','약 '+name(n)+'로 들려요. 지금 범위에서는 고를 수 없는 시작음이에요. 이 창을 닫고 위에서 음역을 바꿀 수 있어요.');
          return;
        }
        tuneOptions(Math.min(n,tuneMin),Math.max(n,tuneMax));
      }
      updateTune(n);set('tune-status','약 '+name(n)+'로 들려요. 이 높이가 편하면 시작음으로 정하세요.');
    };
    sample();
  }
  function setSpeed(rate){
    speed=rate;set('learn-speed',rate+'×');press($('learn-speed'),rate!==1);
    if(running&&phase!=='count'){epoch=performance.now()-t*1000/speed;stopAudio();cueVoice();}
  }
  function suspend(){
    if(dialog.open){endTune();set('tune-status','다시 시작하려면 ‘내 음으로 찾기’를 눌러 주세요.');}
    if(phase==='preview'||phase==='permission')phase='idle';
    pause();
  }
  function listenSinger(){
    const already=!!singer;
    suspend();if(already){hint();return;}
    const clip=singer=new Audio('./assets/lesson-voice/'+v.id+'-c4.mp3');
    press($('record-hear'),true);
    hint('가수가 부른 모음이에요. 높이까지 따라 할 필요는 없어요.');
    clip.onended=()=>{if(singer===clip){stopAudio();hint();}};
    clip.play().catch(()=>{if(singer===clip){stopAudio();hint('가수의 녹음을 열지 못했어요. 합성 시범은 계속 쓸 수 있어요.');}});
  }
  function describeAloud(){
    suspend();
    const utter=speech=new SpeechSynthesisUtterance(task.goal+' '+task.watch);
    utter.lang='ko-KR';utter.rate=.95;
    utter.voice=window.speechSynthesis.getVoices().find(x=>x.lang.toLowerCase().startsWith('ko')&&x.localService)||null;
    utter.onerror=()=>{if(speech===utter)hint('기기의 한국어 음성을 재생할 수 없어요.');};
    window.speechSynthesis.speak(utter);
  }
  const tts=window.speechSynthesis;
  function voices(){
    $('learn-speak').hidden=!tts?.getVoices().some(x=>x.lang.toLowerCase().startsWith('ko')&&x.localService);
  }
  voices();tts?.addEventListener('voiceschanged',voices);
  $('learn-speak').onclick=describeAloud;
  $('learn-back').onclick=()=>again();
  $('learn-rest').onclick=()=>rest();
  play.onclick=toggle;
  $('learn-skip').onclick=()=>{unlock();showActivity();bringIntoView();prepare();};
  $('learn-speed').onclick=()=>setSpeed(speed===1?.5:1);
  $('learn-audio').onclick=()=>{
    sound=!sound;stopAudio();press($('learn-audio'),sound);
    $('learn-audio').innerHTML='<i>'+icon(sound?'volume':'muted')+'</i>';
    if(sound&&running){unlock();cueVoice();}
  };
  seek.oninput=()=>previewAt(Number(seek.value));
  $('learn-note').onclick=()=>{
    suspend();voice.play({hz:hz(ref()),vowel:v,humFrom:hz(base),humDuration:step===3?1.2:6,duration:step===3?2.4:1.6});
  };
  $('learn-mic').onclick=()=>{
    measure=!measure;
    if(!measure){mic.stop();$('live-meter').hidden=true;}
    hint(measure?'내 차례에만 이 기기에서 음높이를 확인해요. 목소리는 저장하거나 전송하지 않아요.':'');
    buttons();
    if(phase==='try'||phase==='count'||phase==='permission')prepare();
  };
  $('pitch-open').onclick=pitchDialog;
  $('tune-down').onclick=()=>updateTune(tuning-1,true);
  $('tune-up').onclick=()=>updateTune(tuning+1,true);
  $('tune-hear').onclick=()=>updateTune(tuning,true);
  $('tune-select').onchange=()=>updateTune(Number($('tune-select').value),true);
  $('tune-capture').onclick=calibrate;
  $('tune-done').onclick=()=>{
    if(!range.personal){
      range.low=Math.min(range.low,tuning);
      range.high=Math.max(range.high,tuning+Number(step===3));
      set('range-label',name(range.low)+' ~ '+name(range.high));
    }
    base=tuning;range.lessonNote=tuning;save();dialog.close();lessonStep(step);
  };
  dialog.onclose=()=>{serial++;endTune();stopAudio();};
  $('learn-anatomy').onclick=()=>{inside=!inside;press($('learn-anatomy'),inside);draw();};
  $('learn-reset').onclick=()=>setLook('auto');
  for(const button of document.querySelectorAll('button[data-look]'))button.onclick=()=>setLook(button.dataset.look);
  $('jaw-detail').onclick=()=>setLook('face');
  for(const vowel of vowels)$('learn-vowel').add(new Option(vowel.ko,vowel.id));
  $('learn-vowel').onchange=()=>{
    v=vowels.find(item=>item.id===$('learn-vowel').value);
    lessonStep(step);
  };
  $('record-hear').onclick=listenSinger;
  return {
    open(vowel){
      v=vowel;base=clamp(savedPitch(range),range.low,range.high);
      lessonStep(step);
    },
    close(){suspend();measure=false;},
    suspend,toggle
  };
}
