const notes=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
function noteName(hz){
  const midi=Math.round(69+12*Math.log2(hz/440));
  return notes[midi%12]+(Math.floor(midi/12)-1);
}

// YIN (de Cheveigné & Kawahara, 2002). Find a periodic minimum without
// biasing the estimated pitch towards the note the learner selected.
export function createDetector(analyser,rate){
  const longest=Math.ceil(rate/24),shortest=Math.floor(rate/4600);
  analyser.fftSize=2**Math.ceil(Math.log2(2*longest+2));
  const buffer=new Float32Array(analyser.fftSize);
  const difference=new Float64Array(longest+2);
  const stride=Math.max(1,Math.round(rate/24000));
  const end=buffer.length-longest-1;
  return ()=>{
    analyser.getFloatTimeDomainData(buffer);
    let power=0;
    for(let i=end;i<buffer.length;i++)power+=buffer[i]*buffer[i];
    if(power/(buffer.length-end)<.000009)return null;
    let sum=0,previous=1;
    for(let lag=1;lag<=longest+1;lag++){
      let error=0;
      for(let i=end-longest;i<end;i+=stride){
        const delta=buffer[i]-buffer[i+lag];
        error+=delta*delta;
      }
      difference[lag]=error;
      sum+=error;
      const score=sum>0?error*lag/sum:1;
      if(lag>shortest && previous<.13 && score>=previous){
        const a=difference[lag-2],b=difference[lag-1],c=error;
        const curvature=a-2*b+c;
        const offset=curvature>0?(a-c)/(2*curvature):0;
        const period=lag-1+Math.max(-.5,Math.min(.5,offset));
        return rate/period;
      }
      previous=score;
    }
    return null;
  };
}

function createGraph(canvas){
  const ctx=canvas.getContext('2d');
  const history=[];
  function render(now){
    const width=canvas.clientWidth;
    if(!width)return;
    const height=canvas.clientHeight,mid=height/2-8,half=mid-13;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){
      canvas.width=Math.round(width*dpr);
      canvas.height=Math.round(height*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    const left=47,right=width-12;
    const x=time=>right-(now-time)/5000*(right-left);
    let span=100;
    for(const point of history)span=Math.max(span,Math.ceil(Math.abs(point.cents)/100)*100);
    const y=cents=>mid-cents/span*half;
    ctx.font='12px system-ui, sans-serif';
    ctx.textBaseline='middle';
    ctx.strokeStyle='#30364a';
    ctx.beginPath();
    for(let second=0;second<=5;second++){
      const pos=x(now-second*1000);
      ctx.moveTo(pos,mid-half);ctx.lineTo(pos,mid+half);
    }
    for(const offset of [-span,span]){
      ctx.moveTo(left,y(offset));ctx.lineTo(right,y(offset));
    }
    ctx.lineWidth=1;ctx.stroke();
    ctx.textAlign='right';
    ctx.fillStyle='#b7bbce';
    ctx.fillText('+'+span,left-8,mid-half);
    ctx.fillText('−'+span,left-8,mid+half);
    ctx.fillText('지금',right,height-10);
    ctx.fillText('5초 전',left+3,height-10);
    ctx.fillStyle=ctx.strokeStyle='#c7b6ff';
    ctx.fillText('목표',left-8,mid);
    ctx.beginPath();ctx.moveTo(left,mid);ctx.lineTo(right,mid);ctx.stroke();
    ctx.strokeStyle=ctx.fillStyle='#70efd4';
    ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.lineCap='round';
    ctx.beginPath();
    let previous;
    for(const point of history){
      if(previous && point.time-previous.time<110)ctx.lineTo(x(point.time),y(point.cents));
      else ctx.moveTo(x(point.time),y(point.cents));
      previous=point;
    }
    ctx.stroke();
    if(previous && now-previous.time<90){
      ctx.beginPath();ctx.arc(x(previous.time),y(previous.cents),4,0,Math.PI*2);ctx.fill();
    }
  }
  return {
    add(time,cents){
      if(cents!==null)history.push({time,cents});
      while(history.length && history[0].time<time-5000)history.shift();
      render(time);
    },
    clear(){history.length=0;render(performance.now());}
  };
}

export function createPitchMonitor(container){
  const panel=document.createElement('div');
  panel.className='studio-pitch';
  panel.innerHTML=`
    <style>
      .studio-pitch{color:#f7f8ff;line-height:1.55;font-size:14px;word-break:keep-all;font-variant-numeric:tabular-nums}
      .studio-pitch .readings{display:grid;grid-template-columns:1fr 1fr 1.24fr;gap:4px}
      .studio-pitch .readings span{font-size:13px;color:#bcc2d4}
      .studio-pitch .readings b{display:block;font-size:21px;letter-spacing:-.02em;white-space:nowrap;color:#f7f8ff}
      .studio-pitch .readings .goal{color:#cabaff}
      .studio-pitch .readings .detected{color:#70efd4}
      .studio-pitch canvas{display:block;width:100%;height:164px;background:#10131f;border-radius:12px;margin:12px 0}
      .studio-pitch [role=status]{color:#f7f8ff;min-height:1.55em}
      .studio-pitch button{padding:8px 14px;border:1px solid #c7b6ff;background:transparent;color:#e2d9ff;border-radius:9px;margin-top:8px;font:inherit;cursor:pointer}
      .studio-pitch button[hidden]{display:none}
      .studio-pitch small{display:block;margin-top:10px;color:#b0b8cd;font-size:12px}
    </style>
    <div class="readings">
      <span>목표 음<b class="goal"></b></span>
      <span>내 음<b class="detected"></b></span>
      <span>차이 (센트)<b class="cents"></b></span>
    </div>
    <canvas role="img" aria-label="최근 5초 동안 목표 음과 내 음의 차이. 보라색 선이 목표 음이고 민트색 선이 내 음이에요."></canvas>
    <div role="status"></div>
    <button type="button" hidden>다시 시작</button>
    <small>100센트가 반음이에요. 주변 소리도 잡힐 수 있어요. 목소리는 이 기기에서 실시간으로만 분석해요.</small>`;
  container.append(panel);
  const get=selector=>panel.querySelector(selector);
  const detected=get('.detected'),deviation=get('.cents'),message=get('[role=status]'),retry=get('button');
  const graph=createGraph(get('canvas'));
  let session=null,goalHz=440,disposed=false;

  function clearReadings(){
    detected.textContent=deviation.textContent='…';
    graph.clear();
  }
  function target(hz){
    if(!Number.isFinite(hz)||hz<=0)return;
    if(goalHz!==hz)clearReadings();
    goalHz=hz;get('.goal').textContent=noteName(hz);
  }
  function stop(){
    const current=session;
    session=null;
    if(current){
      cancelAnimationFrame(current.frame);
      current.stream?.getTracks().forEach(track=>track.stop());
      current.context?.close().catch(()=>{});
    }
    clearReadings();
    message.textContent='마이크가 꺼졌어요.';
    retry.hidden=true;
  }
  function interrupt(text){
    stop();message.textContent=text;retry.hidden=false;
  }
  function listen(current){
    const analyser=current.context.createAnalyser();
    current.context.createMediaStreamSource(current.stream).connect(analyser);
    const detect=createDetector(analyser,current.context.sampleRate);
    let last=-Infinity;
    function tick(now){
      if(current!==session)return;
      current.frame=requestAnimationFrame(tick);
      if(now-last<40)return;
      last=now;
      const hz=detect();
      const cents=hz?Math.round(1200*Math.log2(hz/goalHz)):null;
      graph.add(now,cents);
      detected.textContent=hz?noteName(hz):'…';
      deviation.textContent=hz?(cents>0?'+':'')+cents:'…';
      const hint=hz?'민트색 선이 보라색 선보다 위에 있으면 목표보다 높아요.':'편한 크기로 한 음을 가볍게 이어 보세요.';
      if(message.textContent!==hint)message.textContent=hint;
    }
    current.frame=requestAnimationFrame(tick);
  }
  async function start(hz){
    if(disposed)return;
    stop();target(hz);
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!navigator.mediaDevices?.getUserMedia||!Audio){
      message.textContent='이 화면에서는 마이크를 쓸 수 없어요. HTTPS 주소를 브라우저에서 열어 주세요.';
      return;
    }
    if(document.hidden){interrupt('화면으로 돌아와 다시 시작하세요.');return;}
    const current={};
    session=current;
    message.textContent='음높이를 보려면 마이크 사용을 허용해 주세요.';
    try{
      current.context=new Audio();
      // Request both during the user gesture. A late stream belongs only to
      // the session that requested it, even if a new dialog has since opened.
      const resume=current.context.resume().catch(()=>false);
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(session!==current){stream.getTracks().forEach(track=>track.stop());return;}
      current.stream=stream;
      const track=stream.getAudioTracks()[0];
      track.onended=()=>{if(session===current)interrupt('마이크 연결이 끊겼어요. 다시 연결해 주세요.');};
      const ready=await resume;
      if(session!==current)return;
      if(ready===false||track.readyState==='ended'){interrupt('마이크를 시작할 수 없어요. 연결을 확인해 주세요.');return;}
      listen(current);
    }catch(error){
      if(session!==current)return;
      const messages={
        NotAllowedError:'마이크가 차단됐어요. 브라우저의 사이트 설정에서 마이크를 허용해 주세요.',
        NotFoundError:'마이크를 찾지 못했어요. 연결을 확인해 주세요.',
        NotReadableError:'다른 앱이 마이크를 사용 중인지 확인해 주세요.'
      };
      interrupt(messages[error.name]||'마이크를 켤 수 없어요. 연결과 브라우저 설정을 확인해 주세요.');
    }
  }
  function suspend(){
    if(session)interrupt('화면을 벗어나 마이크를 껐어요.');
  }
  function visibility(){if(document.hidden)suspend();}
  function destroy(){
    disposed=true;stop();
    document.removeEventListener('visibilitychange',visibility);
    window.removeEventListener('pagehide',suspend);
    panel.remove();
  }
  retry.onclick=()=>start(goalHz);
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',suspend);
  target(goalHz);stop();
  return {start,stop,target,destroy};
}
