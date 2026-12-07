import {vowels} from './guide.js';
import {effortCues} from './effort-cues.js?v=first-lesson';
import {enableAudio,silence,sound} from './sound.js?v=muscle';
import {createPitchPractice} from './pitch-practice.js?v=flank';
import {createTrace} from './pair-illustrations.js';
import {createEaseComparison} from './ease-comparison.js';

export function pitchBand(note,low,high){
  if(low>=high||note<low||note>high)return 'outside';
  const position=(note-low)/(high-low);
  return position<1/3?'low':position>2/3?'high':'mid';
}

const notesAbout={
  voice:'음이 올라가면 후두 안 근육이 성대의 길이와 장력을 조절해요. 목 바깥은 편하게 두고 두 음을 비슷한 크기로 내 보세요.',
  mouth:'같은 모음을 말하듯 시작해 보세요. 주황색 부위를 움직이면서 어금니와 목 주변이 편한지 살펴보세요.',
  torso:'아랫갈비 양옆에 손을 얹고 두 음을 같은 크기로 내 보세요. 음높이만으로 배에 필요한 힘의 크기를 정할 수는 없어요.'
};
function bodyCues(vowel,band,phase,area,freq){
  const cues=effortCues(vowel.id,band,phase);
  const get=key=>cues.find(c=>c.anchor===key);
  if(phase==='inhale')return area==='voice'?[get('folds'),get('shoulder'),get('ribs')]:
    area==='mouth'?[get('jaw'),get('folds')]:[get('ribs'),get('shoulder')];
  const breath={...get('abdomen'),kind:'engage',action:band==='high'?'숨을 밀지 말고 잇기':band==='low'?'첫숨 조금씩 보내기':'날숨 고르게 보내기',
    detail:band==='high'?'높은 음을 시작할 때 배가 갑자기 굳거나 바람이 훅 빠지면 음량을 줄여 보세요. 옆구리에 손을 얹고 날숨이 서서히 이어지는지 느껴 보세요.':get('abdomen').detail};
  if(area==='voice')return [
    {...get('folds'),action:'초당 약 '+Math.round(freq)+'번 진동',
      detail:'윤상갑상근을 비롯한 후두 안 근육이 성대의 길이와 장력을 조절해요. 이 음에서는 성대가 1초에 약 '+Math.round(freq)+'번 떨려요. 바깥 목을 손으로 누를 필요는 없어요.'},
    {...get('neck'),action:band==='low'?'고개 숙이지 않기':band==='high'?'턱 밑 조임 풀기':'목의 조임 풀기'},breath
  ];
  if(area==='mouth')return [cues[0],{...get('neck'),
    action:band==='high'?'턱끝 들지 않기':band==='low'?'턱 뒤로 당기지 않기':'턱 밑 편하게 두기',
    detail:get('neck').detail+' ‘'+vowel.ko+'’ 모양을 잡은 뒤 어금니가 맞물리거나 턱 밑이 굳는지 살펴보세요.'}];
  return [
    breath,
    {anchor:'shoulder',kind:'release',place:'어깨',action:'올라간 어깨 풀기',detail:'양쪽 어깨가 귀 쪽으로 올라왔다면 가볍게 놓아요. 아래로 세게 누를 필요는 없어요.'}
  ];
}

export function createPitchComparison({state,readSelection,noteName,solfege,hz,chooseText,save}){
  const $=id=>document.getElementById(id);
  const press=(el,on)=>el.setAttribute('aria-pressed',String(on));
  const region=$('pitch-compare'),views=[],sides=['lower','higher'],card=[];
  const requested=new URLSearchParams(location.search).get('mode');
  let active=false,area=requested==='ease'?'ease':'practice',phase='sound',progress=.35,raf=0,lastTick=null,opened=null;
  let easePitch=null;
  const ah=vowels.find(v=>v.id==='a');
  let viewerPromise,pair=[],rangeKey='',audioTimer=0,previewPending=true;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  for(const [i,id] of sides.entries()){
    const label=i?'높은 음':'낮은 음';
    const el=document.createElement('article');el.className='pitch-card';el.setAttribute('aria-label',label+' 모형');
    el.innerHTML=`<header><label for="pair-${id}">${label}</label><select id="pair-${id}"></select><button class="pair-hear" aria-label="${label} 예시 듣기" aria-pressed="false">듣기</button><small class="pair-meta"></small></header><div class="pair-stage" tabindex="0" aria-label="${label} 3D 모형. 좌우 방향키로 두 모형을 함께 돌릴 수 있어요."></div><div class="pair-fold"></div><p id="pair-detail-${id}" class="pair-detail" hidden></p>`;
    $('compare-pair').append(el);
    const find=sel=>el.querySelector(sel);
    card.push({el,select:find('select'),hear:find('button'),meta:find('small'),stage:find('.pair-stage'),trace:createTrace(find('.pair-fold')),detail:find('.pair-detail'),cues:[]});
    const cue=document.createElement('p');cue.className='practice-card-action';el.querySelector('header').after(cue);card[i].action=cue;
    const title=document.createElement('strong');title.className='ease-name';title.textContent=i?'편하게 낸 예':'목을 조인 예';el.querySelector('header').prepend(title);
    card[i].select.onchange=e=>{
      if(i)delete state.easeNote;
      pair[i]=Number(e.target.value);state.pair=[...pair];save();stop();practice.reset();quiet();refresh();
    };
    card[i].hear.onclick=()=>{
      if(area==='practice')practice.stop();
      const was=card[i].hear.getAttribute('aria-pressed')==='true';quiet();if(was)return;
      enableAudio();sound(readSelection().vowel,1.35,hz(pair[i]));press(card[i].hear,true);
      audioTimer=setTimeout(quiet,1450);
    };
    card[i].stage.onkeydown=e=>{
      if(e.target!==card[i].stage)return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();views[i]?.orbit((e.key==='ArrowLeft'?-1:1)*Math.PI/12);}
      else if(['+','=','-'].includes(e.key)){e.preventDefault();views[i]?.zoom(e.key==='-'?1/1.2:1.2);}
      else if(e.key==='Home'){e.preventDefault();frameBoth();}
    };
  }
  const practice=createPitchPractice({
    beforePlay:quiet,
    selection:()=>({pair,vowel:readSelection().vowel,hz,name:noteName}),
    apply:(p,t,low,high)=>views.forEach((v,i)=>v.setPracticePose(p,t,i?high:low)),
    frame:mode=>{region.dataset.practiceFocus=mode.slice(9);views.forEach(v=>v.frameBody(mode));},
    cardAction:(left,right)=>{card[0].action.textContent=left;card[1].action.textContent=right;},
    closer:()=>{state.pair=[pair[0],Math.min(pair[0]+2,pair[1])];save();refresh();}
  });
  const ease=createEaseComparison({
    frame:mode=>{region.dataset.easeFocus=mode.slice(5);views.forEach(v=>v.frameBody(mode));},
    apply:(p,t,load,braced,relaxed)=>views.forEach((v,i)=>v.setEasePose(p,t,i?0:load,i?relaxed:braced)),
    captions:(left,right)=>{card[0].action.textContent=left;card[1].action.textContent=right;},
    hear:()=>{
      const playing=$('ease-hear').getAttribute('aria-pressed')==='true';quiet();if(playing)return;
      enableAudio();sound(ah,1.4,hz(easePitch));press($('ease-hear'),true);audioTimer=setTimeout(quiet,1500);
    },quiet
  });
  $('ease-note').onchange=e=>{quiet();state.easeNote=Number(e.target.value);save();refresh();};
  for(const v of vowels)$('compare-vowel').add(new Option(v.ko,v.ko));
  $('compare-vowel').onchange=e=>chooseText(e.target.value);
  function quiet(){clearTimeout(audioTimer);audioTimer=0;silence();press($('ease-hear'),false);card.forEach(c=>press(c.hear,false));}
  function frameBoth(){if(area==='ease')ease.reframe();else if(area==='practice')practice.reframe();else views.forEach(v=>v.frameBody(area));}
  function stop(){cancelAnimationFrame(raf);raf=0;lastTick=null;press($('compare-play'),false);$('compare-play').textContent='동작 재생';}
  function setTime(t){
    progress=t;$('compare-time').value=String(t);
    $('compare-time').setAttribute('aria-valuetext',(phase==='sound'?'발성 ':'들숨 ')+Math.round(t*100)+'%');
    views.forEach(v=>v.setPhase(phase,t));
  }
  function tick(now){
    if(lastTick!==null)setTime(Math.min(1,progress+(now-lastTick)/(phase==='inhale'?2000:4000)));
    lastTick=now;if(progress>=1){stop();return;}raf=requestAnimationFrame(tick);
  }
  function play(){
    if(progress>=.995)setTime(0);
    press($('compare-play'),true);$('compare-play').textContent='멈춤';raf=requestAnimationFrame(tick);
  }
  $('compare-play').onclick=()=>{previewPending=false;if(raf)stop();else play();};
  $('compare-time').oninput=e=>{stop();setTime(Number(e.target.value));};
  $('compare-reset').onclick=frameBoth;
  function details(key){
    opened=key;
    card.forEach((c,i)=>{
      const cue=c.cues.find(cue=>cue.anchor===key);
      c.detail.hidden=!cue;c.detail.textContent=cue?cue.place+' / '+cue.detail:'';
      views[i]?.setOpenCue(cue?key:null);
    });
  }
  region.querySelectorAll('[data-area]').forEach(b=>b.onclick=()=>{
    stop();quiet();practice.hide();ease.hide();area=b.dataset.area;opened=null;frameBoth();refresh();
    const url=new URL(location.href);
    if(area==='ease'||area==='practice')url.searchParams.set('mode',area);
    else url.searchParams.delete('mode');
    history.replaceState(null,'',url);
  });
  region.querySelectorAll('[data-pair-phase]').forEach(b=>b.onclick=()=>{
    stop();phase=b.dataset.pairPhase;progress=phase==='inhale'?.78:.35;opened=null;refresh();setTime(progress);
  });
  function ensureViewers(){
    if(!viewerPromise)viewerPromise=import('./viewer.js?v=ease').then(({createViewer})=>{
      card.forEach((c,i)=>{
        views[i]=createViewer(c.stage,null,()=>{
          c.stage.dataset.ready='true';
          if(previewPending&&card.every(item=>item.stage.dataset.ready==='true')){
            previewPending=false;
            if(active&&area!=='practice'&&area!=='ease'&&!reduced.matches&&!document.hidden&&readSelection().valid&&!raf){setTime(0);play();}
          }
        },key=>details(opened===key?null:key),{
          pair:sides[i],detailId:c.detail.id,onCamera:pose=>views[1-i]?.setCamera(pose),onNeckZoom:()=>area==='ease'?ease.zoom():practice.chooseFocus('neck')
        });
      });
      frameBoth();if(active)refresh();
    }).catch(()=>{viewerPromise=null;$('compare-error').hidden=false;$('compare-error').textContent='비교 모형을 불러오지 못했어요. 새로고침해 다시 시도하세요.';});
  }
  function refresh(){
    if(!active)return;
    const selected=readSelection(),{valid}=selected,{low,high}=state,same=area==='ease',vowel=same?ah:selected.vowel;
    region.dataset.area=area;
    $('compare-title').textContent=same?'같은 ‘아’, 목에 드는 힘 비교':'‘'+vowel.ko+'’로 두 음 비교';
    $('compare-vowel').value=vowel.ko;
    $('settings-value').textContent=noteName(low)+' ~ '+noteName(high)+'　‘'+(same?'아':state.text)+'’';
    $('compare-error').hidden=valid;
    $('compare-error').textContent=valid?'':'위의 음과 발음 설정에서 높은 음을 낮은 음보다 높게 고르세요.';
    region.classList.toggle('invalid',!valid);
    if(!valid){stop();quiet();practice.hide();ease.hide();return;}
    const key=low+'/'+high;
    if(rangeKey!==key){
      card.forEach(c=>{
        c.select.replaceChildren();
        for(let n=low;n<=high;n++)c.select.add(new Option(noteName(n)+' '+solfege[n%12],String(n)));
      });
      $('ease-note').replaceChildren(...Array.from(card[1].select.options,o=>new Option(o.text,o.value)));
      rangeKey=key;
    }
    const hasSelectedPair=state.pair?.length===2&&state.pair.every(n=>Number.isInteger(n)&&n>=low&&n<=high)&&state.pair[0]<state.pair[1];
    if(hasSelectedPair){
      pair=[...state.pair];
    }else{
      const n=Math.max(low,Math.min(high,state.note));
      pair=n<=(low+high)/2?[n,Math.min(high,n+4)]:[Math.max(low,n-4),n];
    }
    region.dataset.area=area;region.dataset.phase=phase;
    $('compare-help').textContent=phase==='sound'?(notesAbout[area]||''):'두 음을 준비할 때 모두 조용히 숨을 들이쉬세요. 소리를 시작하기 전에는 성대 사이가 열려 있어요.';
    region.querySelectorAll('[data-area]').forEach(b=>press(b,b.dataset.area===area));
    region.querySelectorAll('[data-pair-phase]').forEach(b=>press(b,b.dataset.pairPhase===phase));
    const windowMs=Math.max(1,Math.round(Math.min(3/hz(pair[0]),9/hz(pair[1]))*1000));
    const span=Math.tanh((pair[1]-pair[0])/14);
    const slowing=Math.max(300,Math.ceil(hz(pair[1])/100)*50);
    const upperNote=hasSelectedPair?pair[1]:Math.max(pair[1],low+Math.round(.8*(high-low)));
    easePitch=Number.isInteger(state.easeNote)&&state.easeNote>=low&&state.easeNote<=high?state.easeNote:upperNote;
    $('ease-note').value=String(easePitch);
    $('compare-speed').textContent='1/'+slowing;
    card.forEach((c,i)=>{
      const n=same?easePitch:pair[i],freq=hz(n),band=pitchBand(n,low,high);
      c.select.value=String(pair[i]);
      const label=same?(i?'편하게 낸 예':'목을 조인 예'):(i?'높은 음':'낮은 음');
      c.el.setAttribute('aria-label',label+' 모형');c.stage.setAttribute('aria-label',label+' 3D 모형. 좌우 방향키로 함께 회전');
      for(const opt of c.select.options)opt.disabled=i?Number(opt.value)<=pair[0]:Number(opt.value)>=pair[1];
      c.meta.textContent=freq.toFixed(1)+' Hz / '+(state.personal?'내':'예시')+' 음역 '+{low:'낮은 쪽',mid:'가운데',high:'높은 쪽'}[band];
      if(same)c.meta.textContent=noteName(n)+'  /  '+freq.toFixed(1)+' Hz  /  아';
      c.cues=area==='practice'||same?[]:bodyCues(vowel,band,phase,area,freq);
      c.trace(phase,freq,windowMs);
      views[i]?.setVoiceContext({vowel:vowel.id,band,phase,progress,noteLabel:noteName(n),pitchHz:freq,stretch:same?0:i?span:-span,slowing:same?Math.max(300,Math.ceil(freq/100)*50):slowing});
      views[i]?.setPairCues(c.cues);
    });
    details(opened);if(same)ease.show();else if(area==='practice')practice.show();else setTime(progress);
  }
  function open(){active=true;region.hidden=false;refresh();ensureViewers();}
  function leave(){if(active){stop();quiet();practice.hide();ease.hide();}active=false;region.hidden=true;}
  region.addEventListener('pointerdown',()=>{previewPending=false;},{capture:true});
  region.addEventListener('keydown',()=>{previewPending=false;},{capture:true});
  document.addEventListener('visibilitychange',()=>{if(active&&document.hidden){stop();practice.stop();ease.stop();quiet();}});
  reduced.addEventListener('change',()=>{if(reduced.matches){stop();practice.stop();ease.stop();}});
  return {open,leave,refresh,interrupt(){stop();practice.reset();ease.stop();quiet();}};
}
