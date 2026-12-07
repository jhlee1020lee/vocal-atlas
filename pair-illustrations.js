const ns='http://www.w3.org/2000/svg';
function svgElement(tag,group,style){
  const el=document.createElementNS(ns,tag);
  el.setAttribute('class',style);group.append(el);return el;
}

// Both columns use one time window. Spacing encodes frequency, never loudness.
export function createTrace(host){
  host.innerHTML='<div class="trace-title"><b>성대 진동</b><span></span></div><svg viewBox="0 0 240 34" preserveAspectRatio="none" aria-hidden="true"><path class="trace-grid" d="M1 1V33 M60 1V33 M120 1V33 M180 1V33 M239 1V33 M0 29H240"/><path class="trace-wave"/></svg>';
  const line=host.querySelector('.trace-wave'),caption=host.querySelector('span');
  let previous='';
  return (phase,frequency,windowMs)=>{
    const id=[phase,frequency,windowMs].join('/');
    if(id===previous)return;previous=id;
    const voice=phase==='sound',cycles=frequency*windowMs/1000;
    const points=[];
    for(let x=0;x<=240;x++){
      const y=voice?29-24*(.5-.5*Math.cos(2*Math.PI*cycles*x/240)):29;
      points.push((x?'L':'M')+x+' '+y.toFixed(2));
    }
    line.setAttribute('d',points.join(' '));
    caption.textContent=voice?windowMs+' ms 동안':'들숨';
    host.setAttribute('aria-label',voice?windowMs+'밀리초 동안 성대가 약 '+cycles.toFixed(1)+'번 여닫히는 모식도':'들숨에는 발성 진동이 멈춥니다.');
    host.setAttribute('role','img');
  };
}

export function createFoldLens(button,id){
  const lens=document.createElement('span');lens.className='fold-lens';lens.setAttribute('aria-hidden','true');
  lens.innerHTML=`<svg viewBox="0 0 100 100"><defs>
    <radialGradient id="tissue-${id}"><stop stop-color="#251c2b"/><stop offset=".58" stop-color="#714859"/><stop offset=".85" stop-color="#b97a85"/><stop offset="1" stop-color="#613f52"/></radialGradient>
    <linearGradient id="edge-${id}"><stop stop-color="#aa8092"/><stop offset=".52" stop-color="#ffdfcf"/><stop offset="1" stop-color="#bc91a2"/></linearGradient></defs>
    <circle cx="50" cy="50" r="48" fill="#171923" stroke="#d8c5ff" stroke-width="2"/>
    <circle cx="50" cy="50" r="43" fill="url(#tissue-${id})"/>
    <path fill="#322632" d="M50 12C43 12 25 32 27 54C28 73 31 82 41 85Q50 78 59 85C69 82 72 70 73 54C75 32 57 12 50 12Z"/>
    <g fill="none" stroke="#e5a3a4" opacity=".6" stroke-linecap="round"><path d="M33 25Q15 46 26 66 M70 28Q84 47 75 66 M34 76Q36 82 42 81 M66 76Q64 82 58 81"/></g>
    <g class="lens-bed" fill="#805466" stroke="#a97785" stroke-width=".8"><path/><path/></g>
    <g class="lens-folds" fill="url(#edge-${id})" stroke="#fff1dd" stroke-width="1.2"><path/><path/></g>
    <path class="lens-span" fill="none" stroke="#f0d9ff" stroke-width="1.5" stroke-linecap="round"/>
    </svg><span>성대 확대</span>`;
  button.append(lens);
  const folds=lens.querySelectorAll('.lens-folds path'),beds=lens.querySelectorAll('.lens-bed path'),span=lens.querySelector('.lens-span');
  let previous='';
  return (phase,gap,stretch)=>{
    const inhale=phase==='inhale';
    const len=inhale?49:51+12*stretch;
    const halfGap=inhale?12:gap*9;
    const key=len.toFixed(2)+'/'+halfGap.toFixed(2)+'/'+inhale;
    if(previous===key)return;previous=key;
    const top=49-len*.52,end=top+len;
    span.setAttribute('d',inhale?'':`M22 ${top}h4m-2 0V${end}m-2 0h4`);
    folds.forEach((fold,i)=>{
      const s=i?1:-1,x=d=>50+s*d;
      const back=inhale?halfGap:1.2;
      beds[i].setAttribute('d',`M50 ${top} Q${x(9)} ${top+4} ${x(19)} ${top+len*.32} Q${x(26)} ${top+len*.64} ${x(23)} ${end} Q${x(15)} ${end+8} ${x(back+2)} ${end}Z`);
      fold.setAttribute('d',`M50 ${top} Q${x(halfGap*.84)} ${top+len*.28} ${x(halfGap)} ${top+len*.58} Q${x(halfGap)} ${top+len*.84} ${x(back)} ${end} Q${x(back+8)} ${end+5} ${x(back+11)} ${end-3} Q${x(halfGap+14)} ${top+len*.45} 50 ${top}Z`);
    });
  };
}

// Coaching marks follow the same camera as the surface meshes. Both pitches
// share the same breath movement and hand position at any given playhead.
export function createBodyGestures(svg,project){
  const group=svgElement('g',svg,'pair-gestures');
  const air=svgElement('g',group,'mouth-breath');
  const wind=svgElement('path',air,'breath-stream');
  wind.setAttribute('d','M0 0Q9 -3 20 0 M4 5Q12 4 16 6');
  const tip=svgElement('path',air,'breath-tip');
  const sides=[-1,1].map(side=>{
    const shoulder=svgElement('path',group,'neck-release');
    const hand=svgElement('g',group,'flank-hand');
    hand.innerHTML='<path d="M-7 3L-10-3Q-11-6-8-5L-5-2L-7-11Q-7-14-5-13L-2-5L-3-15Q-3-18 0-16L2-5L2-15Q3-18 5-15L6-5L7-11Q9-14 10-11L10 1Q11 9 5 14L0 16Q-5 12-7 3Z"/><path class="palm-line" d="M-3 4Q1 6 3 10"/>';
    const arrow=svgElement('path',group,'flank-arrow');
    return {side,shoulder,hand,arrow};
  });
  return (camera,w,h,phase,t,visible)=>{
    group.style.display=visible?'':'none';if(!visible)return;
    const at=(x,y,z)=>{project.set(x,y,z).project(camera);return [(project.x+1)*w/2,(1-project.y)*h/2];};
    const inhale=phase==='inhale',b=t*t*(3-2*t),full=inhale?b:1-b;
    const scale=Math.min(1.08,Math.max(.61,w/420));
    const [mouthX,mouthY]=at(0,1.565,.11),[noseX]=at(0,1.565,.19);
    const face=noseX>=mouthX?1:-1;
    air.style.display=camera.matrixWorld.elements[10]<-.25?'none':'';
    air.setAttribute('transform',`translate(${mouthX+face*5} ${mouthY-1}) scale(${face*scale} ${scale})`);
    tip.setAttribute('d',inhale?'M5 -5L0 0L6 3':'M15 -5L21 0L15 4');
    for(const {side:s,shoulder,hand,arrow} of sides){
      const far=s*camera.matrixWorld.elements[8]<-.76;
      const start=at(s*.042,1.534,.038),middle=at(s*.049,1.481,.044),end=at(s*.108,1.441,.04);
      shoulder.setAttribute('d','M'+start+' Q'+middle+' '+end);
      shoulder.style.opacity=far?'0':'.95';
      const [hx,hy]=at(s*(.153+.012*full),1.159+.009*full,.049);
      hand.setAttribute('transform',`translate(${hx} ${hy}) scale(${-s*scale} ${scale}) rotate(-20)`);
      hand.style.opacity=far?'0':'1';
      const close=at(s*.119,1.089,.070),wide=at(s*.181,1.093,.070);
      const [from,to]=inhale?[close,wide]:[wide,close];
      const dx=to[0]-from[0],dy=to[1]-from[1],length=Math.hypot(dx,dy);
      if(far||length<4){arrow.style.display='none';continue;}
      arrow.style.display='';
      const size=Math.min(length*.48,7),ux=dx/length,uy=dy/length;
      arrow.setAttribute('d',`M${from}L${to} M${to[0]-size*ux-size*.59*uy} ${to[1]-size*uy+size*.59*ux} L${to} L${to[0]-size*ux+size*.59*uy} ${to[1]-size*uy-size*.59*ux}`);
    }
  };
}
