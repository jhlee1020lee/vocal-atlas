import {enableAudio,silence,sound} from './sound.js?v=muscle';

const duration=6.5,inhaleEnd=2,slideStart=3.1,slideEnd=5;
const clamp=v=>Math.max(0,Math.min(1,v));

function posture(time){
  const inhale=time<inhaleEnd;
  return {phase:inhale?'inhale':'sound',t:inhale?time/inhaleEnd:(time-inhaleEnd)/(duration-inhaleEnd),
    slide:clamp((time-slideStart)/(slideEnd-slideStart)),
    step:inhale?0:time<slideStart?1:time<slideEnd?2:3};
}

export function createPitchPractice({selection,apply,frame,cardAction,closer,beforePlay}){
  const get=id=>document.getElementById(id);
  const play=get('practice-play'),soundButton=get('practice-audio'),bar=get('practice-time');
  let active=false,focus='body',time=4.5,intro=true,raf=0,start=0,withSound=true,tone=false,lastCaption='';
  const buttons=document.querySelectorAll('[data-practice-focus]');
  function chooseFocus(next){
    focus=next;for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.practiceFocus===focus));
    get('practice-observe').textContent={
      body:'목 안은 확대창에서, 아랫갈비와 옆구리는 몸에서 보세요.',
      neck:'오른쪽에서 음을 올릴 때 살구색 근육(윤상갑상근)이 짧아지고 푸른 연골(갑상연골)이 기우는 모습을 보세요.',
      flank:'살구색은 옆구리 근육인 외복사근이에요. 들숨에 아랫갈비와 함께 넓어졌다가 소리를 이어 갈 때 서서히 돌아와요.'
    }[focus];
    frame('practice-'+focus);
  }
  buttons.forEach(b=>b.onclick=()=>chooseFocus(b.dataset.practiceFocus));
  function cutAudio(){if(tone)silence();tone=false;}
  function stop(){
    cancelAnimationFrame(raf);raf=0;cutAudio();play.setAttribute('aria-pressed','false');
    play.textContent=intro?'따라 하기':time>=duration?'다시 따라 하기':time>0?'이어서 따라 하기':'따라 하기';
  }
  function render(){
    if(!active)return;
    const {pair,vowel,hz,name}=selection();if(pair.length!==2)return;
    const p=posture(time),interval=pair[1]-pair[0],syllable='‘'+vowel.ko+'’';
    const low=hz(pair[0]),high=hz(pair[1]);
    const actions=[
      ['숨 들이쉬기','양손을 아랫갈비 양옆에 가볍게 얹으세요. 조용히 숨을 들이쉬며 두 손이 조금 벌어지는지 느껴 보세요.'],
      ['작은 소리로 시작하기','두 모형 모두 '+name(pair[0])+'에서 시작해요. 말할 때처럼 편한 크기로 '+syllable+'를 내세요.'],
      ['한숨에 음 올리기','오른쪽 예시음을 따라 '+syllable+'를 끊지 말고 올리세요. 턱끝은 그대로 두고, 옆구리가 갑자기 꺼지지 않는지 손으로 느껴 보세요.'],
      ['높은 음 짧게 유지하기','도착한 음을 같은 크기로 잠깐 이으세요. 목이 조이거나 소리가 커지면 음 간격을 줄여 다시 해 보세요.']
    ];
    const caption=[p.step,vowel.id,...pair].join('/');
    if(caption!==lastCaption){
      lastCaption=caption;
      get('practice-step').textContent=actions[p.step][0];get('practice-cue').textContent=actions[p.step][1];
      const left=p.step===0?'조용히 들숨':name(pair[0])+' 그대로';
      const right=[left,name(pair[0])+'에서 시작',name(pair[0])+' → '+name(pair[1]),name(pair[1])+' 잠깐 유지'][p.step];
      cardAction(left,right);
      get('practice-closer').disabled=interval<=2;
      get('practice-closer').textContent=interval>2?'높은 음을 '+name(pair[0]+2)+'로 낮추기':'두 음이 가까워요';
      for(const b of document.querySelectorAll('[data-practice-step]'))b.setAttribute('aria-pressed',String(Number(b.dataset.practiceStep)===p.step));
    }
    bar.value=String(time);bar.setAttribute('aria-valuetext',actions[p.step][0]+' '+time.toFixed(1)+'초');
    get('practice-clock').textContent=time.toFixed(1)+'초';
    const onset=p.phase==='inhale'?0:.12*clamp((time-inhaleEnd)/.4);
    apply(p.phase,p.t,onset,onset+p.slide*.88*Math.tanh(interval/7));
    if(raf&&withSound&&!tone&&p.phase==='sound'&&duration-time>.12){
      const pitch=low*(high/low)**p.slide;
      tone=true;sound(vowel,duration-time,pitch,{wait:Math.max(0,slideStart-time),end:Math.max(0,slideEnd-time),target:high});
    }
  }
  function tick(now){
    time=Math.min(duration,(now-start)/1000);
    render();
    if(time>=duration){stop();return;}
    raf=requestAnimationFrame(tick);
  }
  play.onclick=()=>{
    if(raf){stop();return;}
    if(intro||time>=duration-.08)time=0;
    intro=false;
    beforePlay();if(withSound)enableAudio();
    start=performance.now()-time*1000;
    play.textContent='잠깐 멈춤';play.setAttribute('aria-pressed','true');
    raf=requestAnimationFrame(tick);
  };
  soundButton.onclick=()=>{
    withSound=!withSound;cutAudio();if(withSound)enableAudio();
    soundButton.setAttribute('aria-pressed',String(withSound));soundButton.textContent='예시음 '+(withSound?'켜짐':'꺼짐');render();
  };
  function seek(value){intro=false;time=value;stop();render();}
  bar.oninput=e=>seek(Number(e.target.value));
  for(const b of document.querySelectorAll('[data-practice-step]'))b.onclick=()=>seek([.9,2.55,4.15,5.7][Number(b.dataset.practiceStep)]);
  get('practice-closer').onclick=()=>{seek(0);closer();};
  return {
    show(){if(!active){active=true;chooseFocus(focus);}render();},
    hide(){if(active)stop();active=false;},
    reset(){intro=false;time=0;stop();lastCaption='';render();},
    stop,render,chooseFocus,
    reframe(){chooseFocus(focus);}
  };
}
