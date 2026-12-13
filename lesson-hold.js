import {shrugFrame} from './lesson-release.js?v=relax1';

// A physical cue the learner can control with the free hand. Reuse the
// automatic shoulder trajectory, including the descent on every release.
export function shoulderControl(button,show){
  let frame=0,limit=0,level=0,held=false,manual=false;
  function cancel(){
    cancelAnimationFrame(frame);clearTimeout(limit);
    manual=held=false;level=0;button.setAttribute('aria-pressed','false');
  }
  function move(up){
    if(up===held)return;
    held=up;manual=true;
    clearTimeout(limit);cancelAnimationFrame(frame);
    button.setAttribute('aria-pressed',String(up));
    if(up)limit=setTimeout(()=>move(false),1800);
    const start=performance.now(),from=level;
    function animate(now){
      const elapsed=Math.max(0,now-start);
      level=up?Math.min(1,from+elapsed/730):Math.max(0,from-elapsed/550);
      show(shrugFrame(up,level));
      if(level!==(up?1:0))frame=requestAnimationFrame(animate);
    }
    animate(start);
  }
  function lower(){move(false);}
  button.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    button.setPointerCapture(e.pointerId);move(true);
  };
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{if(e.isPrimary)lower();};
  button.oncontextmenu=e=>e.preventDefault();
  button.onkeydown=e=>{
    if(!['Space','Enter'].includes(e.code))return;
    e.preventDefault();if(!e.repeat)move(true);
  };
  button.onkeyup=e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();lower();}};
  button.onclick=e=>{if(!e.detail&&!e.pointerType)move(true);};
  button.onblur=lower;
  window.addEventListener('blur',lower);
  return {cancel,get active(){return manual;},get held(){return held;}};
}
