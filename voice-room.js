import {vowels} from './guide.js';
import {name,sol,hz,clamp} from './studio-motion.js?v=relax1';
import {createBody,createFolds} from './studio-body.js?v=sing1';
import {createVoice} from './studio-sound.js?v=lift1';
import {icon} from './studio-icons.js';
import {createTakes} from './voice-takes.js?v=sing1';
import {example,lead,finishAt,fromHz} from './voice-contrast.js?v=sing1';

const $=key=>document.getElementById('vr-'+key);
const set=(key,value)=>{if($(key).textContent!==value)$(key).textContent=value;};
const press=(key,on)=>$(key).setAttribute('aria-pressed',String(on));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const home=()=>({yaw:.12,pitch:.03,zoom:1,pan:0,frame:[1.549,.478,.55,.034]});
const pitchName=f=>name(clamp(Math.round(fromHz(f)),0,127));

// The strip shows input level, not vocal effort. Use the same scale for both clips.
function drawLevel(canvas,levels,count){
  if(!levels)return;
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle='#677b9e';ctx.fillRect(0,h/2-1,w,2);
  ctx.fillStyle='#87e6d6';
  const width=w/count;
  levels.slice(0,count).forEach((value,i)=>{
    const size=h*clamp((20*Math.log10(Math.max(value,.00001))+54)/52,0,1);
    ctx.fillRect(i*width,(h-size)/2,Math.max(1,width-2),size);
  });
}

export function createVoiceRoom(){
  const dialog=document.getElementById('voice-room');
  const voice=createVoice(),takes=createTakes();
  const model=createBody($('body'),pose=>{camera=pose;paint();},()=>{});
  const folds=createFolds($('folds'));
  const steps=Array.from($('steps').children);
  let range,note,v,slot=0,phase='idle',camera=home(),tight=false;
  let raf,timeout,serial=0,clips=[],listening=-1,poseTime=.7,withMic=false;
  const phrase=()=>slot?'음~'+v.ko:v.ko;
  const title=()=>name(note)+'  ‘'+v.ko+'’';
  const busy=()=>['demo','wait','count','sing','between'].includes(phase);
  for(const item of vowels)$('vowel').add(new Option(item.ko,item.id));
  function info(text=''){
    set('info',text);$('info').hidden=!text;
  }
  function cue(kind,text,sense){
    set('kind',kind);set('now',text);set('sense',sense);
  }
  function paint(){
    if(!dialog.open)return;
    const s=example(poseTime,slot,note,v,range,tight);
    s.movingAir=phase==='demo'||phase==='sing'||phase==='count';
    // User audio does not tell us the posture of the larynx.
    s.neutral=phase==='sing'||phase==='count'||listening!==-1;
    model.update(s,'neck',camera);
    folds(s);
  }
  function halt(){
    ++serial;cancelAnimationFrame(raf);clearTimeout(timeout);
    voice.stop();takes.stop();listening=-1;
    $('meter').hidden=true;
    for(const id of ['first','next','both','whole','hear'])press(id,false);
  }
  function erase(){
    halt();takes.clear();clips=[];$('clips').hidden=true;
    $('first').replaceChildren();$('next').replaceChildren();
    drawLevel($('wave'),[],1);set('live-note','');
  }
  function adjust(){
    const on=busy();
    dialog.dataset.phase=phase;
    dialog.dataset.example=tight?'tight':'easy';
    $('note').value=String(note);$('vowel').value=v.id;
    for(const key of ['note','vowel','down','up','hear'])$(key).disabled=on;
    $('down').disabled=on||note<=range.low;
    $('up').disabled=on||note>=range.high;
    $('options').hidden=phase!=='idle';
    $('models').hidden=on||phase==='break';
    $('badge').hidden=!$('models').hidden;
    const label={break:'쉬는 중',demo:'시범 듣기',count:'내 차례 준비',wait:'녹음 준비',sing:'내 차례',between:'쉬는 중'};
    set('badge',title()+'  /  '+(label[phase]||'3D 시범'));
    $('other').hidden=on;
    $('less').hidden=on||phase==='break'||note<=range.low;
    $('link').hidden=!on&&phase!=='done'&&phase!=='break';
    if(on)set('link',phase==='wait'?'녹음 없이 계속':'처음부터 준비');
    press('squeeze',tight);press('free',!tight);
    for(const [i,el] of steps.entries()){
      el.classList.toggle('current',on&&slot===i);
      el.classList.toggle('past',phase==='done'||on&&slot>i);
      el.lastElementChild.textContent=i?'음~'+v.ko+'로 이어서':'바로 '+v.ko;
    }
    $('start').innerHTML='<i>'+icon(on?'pause':phase==='idle'?'play':'reset')+'</i><span></span>';
    $('start').lastElementChild.textContent=on?'멈추고 쉬기':phase==='break'?'다시 준비하기':
      phase==='done'?'같은 음으로 다시 준비':'시범 듣고 두 번 따라 하기';
    $('rest').disabled=phase==='break';
    $('clips').hidden=phase!=='done'||!clips.some(c=>c?.voiced);
    $('steps').hidden=phase==='break';
  }
  function showExample(squeeze=false){
    halt();tight=squeeze;slot=0;
    adjust();
    if(tight){
      cue('따라 하지 말고 보기만 해요','목으로 밀어낸 예','소리가 막혔다가 툭 터지거나 목 안이 눌리는 느낌');
    }else{
      cue('3D 예시  /  '+title(),'편하게 시작한 예','목을 더 밀지 않아도 첫소리가 바로 이어지는 느낌');
    }
    const start=performance.now();
    const demo=now=>{
      const elapsed=(now-start)/1000;
      poseTime=reduced.matches?.85:Math.min(1.25,elapsed-.46);
      paint();
      if(!reduced.matches&&elapsed<1.72)raf=requestAnimationFrame(demo);
    };
    demo(start);
  }
  function idle(){
    erase();phase='idle';camera=home();slot=0;tight=false;
    set('title',title()+' 첫소리 비교');
    set('guide','평소처럼 짧게 한 번 내고, 다음에는 작은 ‘음’에서 이어 보세요. 두 번 다 ‘'+v.ko+'’가 시작될 때 목 안이 잠깐 막혔다가 소리가 터지는지 느껴 보세요.');
    info();showExample();
    if(note===range.high)info('음역의 맨 위 음이에요. 가볍게 나오지 않으면 편한 높이로 낮추세요.');
  }
  function rest(interrupted=false){
    erase();phase='break';slot=0;tight=false;poseTime=3;
    adjust();paint();info();
    cue('소리 내지 않고 쉬어요',interrupted?'연습을 멈췄어요':'목을 편하게 쉬어요','숨을 평소처럼 자연스럽게 쉬세요.');
    set('title','지금은 힘으로 밀지 마세요');
    set('guide','목이 아프거나 목소리가 쉬었다면 오늘 연습은 여기서 마쳐요. 불편함이 사라진 뒤 편한 음으로 다시 시작하세요.');
    set('link','연습 닫기');
  }
  function start(){
    erase();info();voice.unlock();
    withMic=$('record').checked;
    slot=0;tight=false;camera=home();dialog.scrollTop=0;
    beginDemo();
  }
  function beginDemo(){
    halt();phase='demo';adjust();
    set('title',slot?'‘음’을 끊지 않고 입만 열어요':'고른 음을 짧고 가볍게 내요');
    set('guide',slot?
      '입술이 가볍게 울리면 그 소리 그대로 ‘'+v.ko+'’로 열어요. 높이와 크기는 처음처럼 유지해요. 목으로 다시 밀어야 한다면 멈추세요.':
      '목 안에 잠깐 걸렸다가 툭 나오는지, 힘을 더 쓰지 않아도 소리가 바로 나오는지 느껴 보세요. 일부러 조이지 마세요.');
    const ok=voice.play({hz:hz(note),vowel:v,duration:finishAt(slot),delay:.45,
      humFrom:slot?hz(note):undefined,humDuration:lead(slot)});
    if(!ok)info('예시음을 재생할 수 없어요. 편하게 낼 수 있는 음에서만 따라 해 보세요.');
    run(-.45,finishAt(slot)+.37,t=>{
      const syllable=t<0?phrase():t<lead(slot)?'음':v.ko;
      cue('먼저 듣기  /  '+name(note),syllable+'~',slot?'허밍과 모음은 같은 높이예요.':'지금은 듣기만 하세요. 곧 내 차례예요.');
    },prepare);
  }
  // A single animation clock drives the text, the lips, the cutaway and the
  // actual start of each stored vowel. No synthesis runs on the user's turn.
  function run(from,to,onFrame,onEnd){
    const start=performance.now(),id=serial;
    const frame=now=>{
      if(id!==serial||!dialog.open)return;
      const t=from+Math.max(0,now-start)/1000;
      if(t>=to){onEnd();return;}
      poseTime=t;onFrame(t);paint();
      raf=requestAnimationFrame(frame);
    };
    frame(start);
  }
  async function prepare(){
    halt();
    if(withMic){
      const id=serial;
      phase='wait';adjust();poseTime=-1.55;paint();
      cue('녹음 준비','마이크 연결 중','허용하지 않아도 연습할 수 있어요.');
      const ok=await takes.start();
      if(id!==serial||!dialog.open)return;
      if(!ok){
        withMic=false;$('record').checked=false;
        info((takes.error||'마이크를 켜지 못했어요.')+' 녹음 없이 계속해요.');
      }
    }
    count();
  }
  function count(){
    phase='count';adjust();
    run(-3,0,t=>{
      cue((slot?'두 번째':'첫 번째')+'  /  내 차례',String(Math.ceil(-t)),
        slot?'‘음’부터 작게 시작해요.':'가볍게 숨을 들이쉬고 ‘'+v.ko+'’로 시작해요.');
      poseTime=Math.max(-1.6,t);
    },sing);
  }
  function sing(){
    phase='sing';adjust();
    let switched=false;
    if(withMic)takes.mark();
    $('meter').hidden=!withMic;
    if(withMic)drawLevel($('wave'),[],1);
    run(0,finishAt(slot)+.18,t=>{
      if(!switched&&t>=lead(slot)){
        switched=true;if(withMic)takes.vowel();
      }
      cue('내 차례  /  '+name(note),switched?v.ko+'~':'음~',
        !switched?'입술만 살짝 붙여요. 곧 열어요.':'목 안이 잠깐 막혔다가 소리가 터졌나요?');
      if(withMic){
        const {hz:f,levels}=takes.read();
        drawLevel($('wave'),levels,Math.ceil(finishAt(slot)/.04));
        set('live-note',f?'내 음 '+pitchName(f)+'   /   목표 '+name(note):'내 소리를 기다리고 있어요');
      }
    },completeTake);
  }
  function completeTake(){
    if(withMic){
      clips[slot]=takes.finish(slot);
      if(takes.error)info(takes.error);
    }
    halt();
    if(slot){finish();return;}
    phase='between';adjust();poseTime=3;paint();
    cue('두 소리 사이에 쉬어요','소리를 잠깐 쉬어요','방금 첫소리가 나왔을 때 목 안의 느낌을 기억하세요.');
    set('title','다음은 같은 높이로 ‘음~'+v.ko+'’');
    set('guide','방금 목 안이 조였다면 여기서 멈추세요. 편했다면 작은 ‘음’이 이어지는 동안 입술을 열어 봐요.');
    timeout=setTimeout(()=>{slot=1;beginDemo();},4100);
  }
  function finish(){
    phase='done';slot=0;tight=false;
    adjust();poseTime=.85;paint();
    cue('두 번의 첫소리  /  '+title(),'입을 열던 순간을 떠올려요','모형은 예시예요. 내 목 안을 측정한 화면이 아니에요.');
    set('title','‘'+v.ko+'’가 시작될 때 어땠나요?');
    set('guide','목 안이 막히지 않고 ‘'+v.ko+'’가 바로 이어진 쪽을 떠올려요. 두 번 다 편해도 괜찮아요. 목이 조였다면 쉬세요.');
    set('link','차이가 잘 안 느껴질 때');
    if(withMic){
      const both=clips.every(c=>c?.voiced);
      for(const [i,key] of ['first','next'].entries()){
        const c=clips[i];
        $(key).disabled=!c?.voiced;
        $(key).innerHTML=c?.voiced?'<span><i>'+icon('play')+'</i>'+(i+1)+'번 '+v.ko+'  '+pitchName(c.hz)+'</span><canvas width="340" height="42" aria-label="녹음한 소리 크기"></canvas>':(i+1)+'번  소리 부족';
        if(c?.voiced)drawLevel($(key).querySelector('canvas'),c.levels,55);
      }
      $('whole').disabled=!clips[1]?.voiced;
      $('both').disabled=!both;
      set('both','연달아 듣기');
      let msg=both?'‘'+v.ko+'’ 신호부터 들어요. 그래프는 소리 크기예요. 목 조임은 측정할 수 없어요.':'음이 잡히지 않은 구간은 저장하지 않았어요. 무리해서 크게 내지 마세요.';
      if(both&&Math.abs(fromHz(clips[0].hz)-fromHz(clips[1].hz))>=1)
        msg='두 모음의 높이가 반음 이상 달랐어요. 무리하지 말고 편한 음에서 비교하세요.';
      info(msg);
    }
    dialog.scrollTop=0;
  }
  function listen(key){
    const id=['first','next','both','whole'].indexOf(key);
    const stopOnly=listening===id;
    halt();
    if(stopOnly){slot=0;poseTime=2.8;paint();cue('녹음 멈춤',title(),'다른 녹음도 들어 보세요.');return;}
    listening=id;tight=false;adjust();press(key,true);
    const play=i=>{
      press(i?'next':'first',true);
      slot=id===3?1:0;
      const onset=performance.now();
      const follow=now=>{
        if(listening!==id)return;
        poseTime=Math.max(0,(now-onset)/1000);
        paint();
        raf=requestAnimationFrame(follow);
      };
      follow(onset);
      cue('내 녹음  /  '+(i+1)+'번',i?'‘음’에서 이은 ‘'+v.ko+'’':'바로 낸 ‘'+v.ko+'’',id===3?'허밍에서 모음으로 이어지는 순간을 들어요.':'화면에 모음이 뜬 순간부터 들어요.');
      const ok=takes.play(i,()=>{
        cancelAnimationFrame(raf);poseTime=finishAt(slot)+.48;paint();
        press(i?'next':'first',false);
        if(id===2&&!i)timeout=setTimeout(()=>play(1),450);
        else {listening=-1;press(key,false);if(takes.error)info(takes.error);}
      },id!==3);
      if(!ok){halt();info('재생할 수 있는 소리가 없어요.');}
    };
    play(id===1||id===3?1:0);
  }
  function lower(){if(note>range.low){note--;idle();}}
  $('less').onclick=$('down').onclick=lower;
  $('up').onclick=()=>{if(note<range.high){note++;idle();}};
  $('note').onchange=()=>{note=Number($('note').value);idle();};
  $('vowel').onchange=()=>{v=vowels.find(item=>item.id===$('vowel').value);idle();};
  $('hear').onclick=()=>{
    halt();press('hear',true);
    voice.play({hz:hz(note),vowel:v,duration:1.25});
    timeout=setTimeout(()=>press('hear',false),1280);
  };
  $('reset').onclick=()=>{camera=home();paint();};
  $('free').onclick=()=>showExample(false);
  $('squeeze').onclick=()=>showExample(true);
  $('start').onclick=()=>{
    if(busy()){rest();return;}
    if(phase==='idle')start();else idle();
  };
  $('rest').onclick=()=>rest();
  $('link').onclick=()=>{
    if(phase==='wait'){
      halt();withMic=false;$('record').checked=false;
      info('녹음 없이 계속해요.');count();
    }else if(phase==='done'){
      showExample(false);
      set('title','입술이 열리는 순간을 들어 봐요');
      set('guide','입술이 열릴 때 소리가 끊겼다가 다시 나왔는지 들어 보세요. 목으로 밀어야 했다면 오늘은 쉬세요. 소리가 끊긴 것만으로 목 조임을 알 수는 없어요.');
      set('link','‘음~'+v.ko+'’ 시범 다시 듣기');
      voice.play({hz:hz(note),humFrom:hz(note),humDuration:lead(1),duration:finishAt(1),vowel:v});
      cancelAnimationFrame(raf);slot=1;
      run(0,finishAt(1),t=>cue('듣기만 해요',t<lead(1)?'음~':v.ko+'~','입을 열어도 소리가 끊기지 않아요.'),()=>{
        slot=0;poseTime=.8;paint();
      });
    }else if(phase==='break')dialog.close();
    else idle();
  };
  for(const key of ['first','next','both','whole'])$(key).onclick=()=>listen(key);
  $('clear').onclick=()=>{
    erase();slot=0;poseTime=2.8;paint();info('녹음을 지웠어요.');
    cue('비교 마침',title(),'소리를 잠깐 쉬어도 좋아요.');
  };
  function hide(){
    if(!dialog.open)return;
    if(busy())rest(true);
    else halt();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();});
  window.addEventListener('pagehide',()=>{if(dialog.open)rest(true);});
  dialog.addEventListener('close',()=>{
    erase();phase='closed';$('record').checked=false;
    const url=new URL(location.href);
    if(url.searchParams.has('sing')){
      url.searchParams.delete('sing');history.replaceState(null,'',url);
    }
  });
  return {
    open(bounds,n,vowel){
      range={low:bounds.low,high:bounds.high};
      note=clamp(n,range.low,range.high);v=vowel;
      $('note').replaceChildren();
      for(let i=range.low;i<=range.high;i++)$('note').add(new Option(name(i)+' '+sol(i),i));
      $('record').checked=false;dialog.scrollTop=0;idle();model.resize();
    }
  };
}
