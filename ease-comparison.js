const duration=6,clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const cues={
  body:['첫소리에 턱과 목 옆 근육이 두드러지는 예','턱과 목 바깥을 편하게 두고 시작'],
  throat:['위쪽 두 주름이 안으로 모여요','위쪽 두 주름 사이에 여유가 있어요'],
  flank:['첫소리에 옆구리를 확 조인 예','숨을 쓰면서 옆구리가 서서히 돌아와요']
};
const responses={
  neck:'일단 소리를 멈추고 이를 가볍게 떼세요. 편한 높이에서 말하듯 작은 ‘아’를 낸 뒤, 턱을 들거나 목으로 밀어야 하는지 다시 느껴 보세요.',
  flank:'아랫갈비 양옆에 손바닥을 얹고 한 번 조용히 숨 쉬세요. 다음 ‘아’에서 손 아래가 처음부터 확 굳는지 느껴 보세요. 손으로 안쪽을 밀 필요는 없어요.',
  easy:'같은 편한 크기로 한 번 더 내 보세요. 첫소리가 쉽게 나오고 끝에서도 목을 억지로 풀 필요가 없는지 확인하세요.',
  unsure:'높은 음을 잠시 내려놓고 평소 말하는 높이에서 ‘아’를 짧게 내 보세요. 그때와 비교해 높은 음에서 턱을 악물거나 목이 더 빨리 피곤해지는지 살펴보세요.'
};
export function createEaseComparison({frame,apply,captions,hear,quiet}){
  const $=id=>document.getElementById(id);
  const play=$('ease-play'),bar=$('ease-time');
  let focus='body',time=3,first=true,raf=0,start=0,active=false,lastCue='';
  function render(){
    if(!active)return;
    const inhale=time<1.5,release=time>=5;
    const step=inhale?'들숨':release?'소리 놓기':time<2.3?'첫소리':'음 유지';
    const t=inhale?time/1.5:release?time-5:(time-1.5)/3.5;
    const tension=inhale?0:release?1-smooth(t):smooth((time-1.5)/.38);
    const relaxed=inhale?smooth(t):release?0:1-smooth(t);
    // One example with a braced abdominal onset. This is independent of the
    // laryngeal model and is not a diagnostic relationship.
    const braced=inhale||release?relaxed:relaxed*(1-.65*smooth(t/.20));
    apply(inhale?'inhale':release?'rest':'sound',t,tension,braced,relaxed);
    bar.value=String(time);bar.setAttribute('aria-valuetext',step+' '+time.toFixed(1)+'초');
    $('ease-phase').textContent=step;
    const key=step+'/'+focus;
    if(key!==lastCue){
      lastCue=key;
      captions(...(inhale?['조용히 들숨','조용히 들숨']:release?['소리를 놓고 힘이 가라앉아요','편한 숨으로 돌아와요']:cues[focus]));
      for(const b of document.querySelectorAll('[data-ease-step]'))b.setAttribute('aria-pressed',String(b.textContent===step));
    }
  }
  function setFocus(next){
    focus=next;
    $('ease-guide').textContent={
      body:'턱 아래와 목 옆을 보세요. 목에 손을 대거나 누를 필요는 없어요.',
      throat:'목 안을 위에서 내려다본 모식도예요. 분홍색은 성대 위 주름, 그 아래 밝은색은 진동하는 성대예요.',
      flank:'양쪽 모두 같은 음이에요. 이 예시에서는 첫소리에 옆구리가 좁아지는 속도가 달라요.'
    }[focus];
    for(const b of document.querySelectorAll('button[data-ease-focus]'))b.setAttribute('aria-pressed',String(b.dataset.easeFocus===focus));
    frame('ease-'+focus);render();
  }
  function stop(){
    cancelAnimationFrame(raf);raf=0;
    play.setAttribute('aria-pressed','false');play.textContent=time>=duration?'다시 재생':'비교 재생';
  }
  function tick(now){time=Math.min(duration,(now-start)/1000);render();if(time>=duration)stop();else raf=requestAnimationFrame(tick);}
  play.onclick=()=>{
    if(raf){stop();return;}
    if(first||time>=duration-.01)time=0;
    first=false;start=performance.now()-time*1000;
    play.setAttribute('aria-pressed','true');play.textContent='멈춤';raf=requestAnimationFrame(tick);
  };
  function seek(t){first=false;time=t;stop();render();}
  bar.oninput=e=>seek(Number(e.target.value));
  for(const b of document.querySelectorAll('[data-ease-step]'))b.onclick=()=>seek(Number(b.dataset.easeStep));
  for(const b of document.querySelectorAll('[data-ease-focus]'))b.onclick=()=>setFocus(b.dataset.easeFocus);
  $('ease-hear').onclick=hear;
  for(const b of document.querySelectorAll('[data-sensation]'))b.onclick=()=>{
    for(const item of document.querySelectorAll('[data-sensation]'))item.setAttribute('aria-pressed',String(item===b));
    $('ease-response').textContent=responses[b.dataset.sensation];
  };
  return {show(){if(!active){active=true;lastCue='';setFocus(focus);}else render();},
    hide(){if(active){stop();quiet();}active=false;},stop,zoom:()=>setFocus('throat'),reframe:()=>setFocus(focus)};
}
