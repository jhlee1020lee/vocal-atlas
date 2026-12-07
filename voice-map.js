import {vowels, regions, sources, tractDiagram} from './guide.js';
import {icon} from './icons.js';
import {enableAudio, silence, sound} from './sound.js';
import {getVoiceCues, voiceSources} from './voice-cues.js';
import {effortCues} from './effort-cues.js?v=motion1';
import {sensation} from './sensation.js';
import {readSyllable} from './korean-syllable.js';

const $=id=>document.getElementById(id);
const buttons=selector=>Array.from(document.querySelectorAll(selector));
const noteNames=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const solfege=['도','도♯','레','레♯','미','파','파♯','솔','솔♯','라','라♯','시'];
const name=m=>noteNames[m%12]+(Math.floor(m/12)-1);
const hz=m=>440*2**((m-69)/12);
const validNote=n=>Number.isInteger(n)&&n>=21&&n<=108;
const voiceById=Object.fromEntries(vowels.map(v=>[v.id,v]));
const savedKey='vocal-atlas.voice-map.v1';
const state={low:48,high:72,note:60,text:'아',personal:false};
try {
  const s=JSON.parse(localStorage.getItem(savedKey));
  if (s&&validNote(s.low)&&validNote(s.high)&&s.low<s.high&&validNote(s.note)&&typeof s.text==='string'&&readSyllable(s.text)) {
    Object.assign(state,{low:s.low,high:s.high,note:s.note,text:s.text.trim().normalize('NFC'),personal:s.personal===true});
  }
} catch {}
function save(){
  if (state.low>=state.high) return;
  try {localStorage.setItem(savedKey,JSON.stringify(state));} catch {}
}
let viewer,phase='sound',running=false,frame=0,previewEnd=0,layers=true,region='diaphragm';
let cursor=3.6, lastTime=0, speed=1, sectionEnd=null, selectedFrame='torso', audible=false;
const startAt={inhale:0,sound:2,rest:6};
const duration={inhale:2,sound:4,rest:2};
const poses={inhale:.78,sound:.42,rest:0};
const stageNames={inhale:'숨을 들이쉴 때',sound:'소리를 낼 때',rest:'쉴 때'};
const phaseLabels={inhale:'들숨',sound:'발성',rest:'쉬기'};
const stageCaption={
  inhale:'공기가 입에서 폐로 들어가고 횡격막이 내려가요.',
  sound:'폐에서 나온 공기가 성대 사이를 지나 입 밖으로 흘러요.',
  rest:'소리를 멈추고 평소 호흡으로 돌아와요.'
};
const bandNames={low:'낮은 쪽',mid:'가운데',high:'높은 쪽',outside:'음역 밖'};
const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
function readSelection(){
  const syllable=readSyllable(state.text);
  const vowel=voiceById[syllable.vowelId];
  const valid=state.low<state.high;
  const pos=(state.note-state.low)/(state.high-state.low);
  const band=!valid||pos<0||pos>1?'outside':pos<1/3?'low':pos>2/3?'high':'mid';
  return {syllable,vowel,band,valid};
}
function press(el,on){el.setAttribute('aria-pressed',String(on));}
function replaceIcons(root=document){root.querySelectorAll('[data-icon]').forEach(el=>{el.outerHTML=icon(el.dataset.icon);});}
replaceIcons();
for (const id of ['low','high','note']){
  const sel=$(id);
  for(let midi=21;midi<=108;midi++){
    const opt=new Option(name(midi)+' '+solfege[midi%12],String(midi));
    sel.add(opt);
  }
  sel.value=String(state[id]);
  sel.addEventListener('change',()=>setNote(id,Number(sel.value)));
}
function setNote(id,n){
  if (!validNote(n)) return;
  stopPlayback();state[id]=n;
  if(id!=='note')state.personal=true;
  $(id).value=String(n);save();selectionPreview();
}
$('down').onclick=()=>setNote('note',state.note-1);
$('up').onclick=()=>setNote('note',state.note+1);
$('vowels').innerHTML=['a','eo','o','u','eu','i','e'].map(k=>'<button type="button" data-vowel="'+k+'">'+voiceById[k].ko+'</button>').join('');
function chooseText(text){
  stopPlayback();state.text=text;save();$('syllable').value=text;$('syllable-error').textContent='';$('syllable').removeAttribute('aria-invalid');selectionPreview();
}
buttons('#vowels button').forEach(b=>b.onclick=()=>chooseText(voiceById[b.dataset.vowel].ko));
$('syllable-form').onsubmit=e=>{
  e.preventDefault();
  const next=readSyllable($('syllable').value);
  if (!next){$('syllable-error').textContent='‘미’, ‘강’처럼 완성된 한글 한 글자를 입력하세요.';$('syllable').setAttribute('aria-invalid','true');return;}
  chooseText(next.text);
};
$('syllable').value=state.text;

const roles=[
  {key:'breath',title:'횡격막과 갈비뼈',region:'diaphragm',symbol:'diaphragm'},
  {key:'larynx',title:'후두와 성대',region:'larynx',symbol:'larynx'},
  {key:'mouth',title:'혀와 턱, 입술',region:'mouth',symbol:'mouth'}
];
$('body-cues').innerHTML=roles.map(r=>'<div class="cue-row"><span class="cue-icon">'+icon(r.symbol)+'</span><div><button class="cue-label" data-focus="'+r.region+'" title="모형에서 확대">'+r.title+'</button><p id="cue-'+r.key+'"></p></div></div>').join('');
function detail(id,focus=false){
  if(!regions[id])return;
  region=id;
  const part=regions[id];
  $('part-name').textContent=part.name;$('part-action').textContent=part.action;$('part-practice').textContent=part.practice;
  buttons('[data-part]').forEach(b=>press(b,b.dataset.part===id));
  if(focus){viewer?.focusRegion(id);selectedFrame='detail';markFrame();viewDirection('');updateFeel();}
  else viewer?.selectRegion(id);
}
function showDetail(id,focus,fromModel=false){
  $('anatomy-detail').open=true;detail(id,focus);
  if(matchMedia('(max-width:720px)').matches){
    (fromModel?$('anatomy-detail'):document.querySelector('.model-panel')).scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'});
  }
}
buttons('[data-focus]').forEach(b=>b.onclick=()=>showDetail(b.dataset.focus,true));
$('parts').innerHTML=Object.entries(regions).map(([id,r])=>'<button data-part="'+id+'">'+r.name+'</button>').join('');
buttons('[data-part]').forEach(b=>b.onclick=()=>detail(b.dataset.part,true));
$('look-at').onclick=()=>showDetail(region,true);

function setContext(progress){
  const {vowel,band}=readSelection();
  viewer?.setVoiceContext({vowel:vowel.id,band,phase,progress:progress??poses[phase],noteLabel:name(state.note),pitchHz:hz(state.note)});
}
let openedCue=null;
function showCue(anchor){
  const {syllable,vowel,band}=readSelection();
  const cue=effortCues(vowel.id,band,phase).find(c=>c.anchor===anchor);
  openedCue=cue?.anchor??null;
  viewer?.setOpenCue(openedCue);
  const box=$('effort-insight');box.hidden=!cue;
  if(!cue)return;
  box.dataset.kind=cue.kind;
  $('insight-title').textContent=cue.place+' / '+cue.action;
  let explanation=cue.detail;
  if(phase==='sound'&&band!=='outside'){
    if(anchor==='folds')explanation+=' '+name(state.note)+'의 기준 주파수는 '+Math.round(hz(state.note))+' Hz예요.';
    if(['jaw','tongue','lips'].includes(anchor)&&cue.kind==='engage'&&syllable.text!==vowel.ko)explanation+=' ‘'+syllable.text+'’에서 길게 이을 모음은 ‘'+vowel.ko+'’예요. '+syllable.steps.join(' ');
  }
  $('insight-text').textContent=explanation;
}
$('dismiss-cue').onclick=()=>{
  const previous=openedCue;showCue(null);
  document.querySelector('.effort-tag[data-anchor="'+previous+'"]')?.focus({preventScroll:true});
};
function updateFeel(){
  const {vowel,band}=readSelection();
  const sense=sensation(vowel.id,band,phase);
  $('sense-main').textContent=sense.main;$('sense-check').textContent=sense.check;
  $('sense-mouth').textContent=sense.mouth;$('sense-mouth').hidden=!sense.mouth;
  $('feel-now').textContent=phase==='sound'&&selectedFrame==='mouth'&&sense.mouth?sense.mouth:sense.main;
}
function showPhase(next,progress){
  phase=next;
  const {vowel,band,valid}=readSelection();
  const c=getVoiceCues(vowel,band,phase);
  roles.forEach(r=>$('cue-'+r.key).textContent=c[r.key]);
  $('release').textContent=c.release;
  buttons('.phase-tabs button').forEach(b=>press(b,b.dataset.phase===phase));
  $('model-note').textContent=name(state.note)+'  ‘'+state.text+'’';
  const held=state.text!==vowel.ko&&phase==='sound'?' / ‘'+vowel.ko+'’ 유지':'';
  $('model-phase').textContent=band==='outside'?'듣기만':phaseLabels[phase]+held;
  $('phase-caption').textContent=band==='outside'?'기준음을 듣고 편한 음역 안에서 다시 골라 보세요.':stageNames[phase]+'  /  '+stageCaption[phase];
  $('summary').textContent=stageNames[phase]+(valid?'  /  '+(state.personal?'내 음역':'예시 음역')+' '+bandNames[band]:'  /  음역을 확인하세요');
  updateFeel();setContext(progress);
  if(openedCue)showCue(openedCue);
}
function render(){
  const {vowel,band,syllable,valid}=readSelection();
  $('low').setAttribute('aria-invalid',String(!valid));$('high').setAttribute('aria-invalid',String(!valid));
  $('range-hint').textContent=!valid?'높은 음을 낮은 음보다 높게 골라 주세요.':state.personal?'입력한 음역을 이 기기에 저장했어요.':'예시 음역이에요. 평소 편한 두 음을 고르세요.';
  $('range-hint').classList.toggle('warning',!valid);
  $('band').textContent=!valid?'음역을 입력하면 위치가 표시돼요.':band==='outside'?'고른 음역 밖이에요. 기준음으로 들어 보세요.':(state.personal?'내 음역':'예시 음역')+'의 '+bandNames[band];
  $('band').classList.toggle('warning',valid&&band==='outside');
  for(const control of [$('play'),$('slow'),$('scrub'),...buttons('.phase-tabs button')])control.disabled=band==='outside';
  $('down').disabled=state.note===21;$('up').disabled=state.note===108;
  buttons('#vowels button').forEach(b=>press(b,state.text===voiceById[b.dataset.vowel].ko));
  $('selection').textContent=name(state.note)+'로 ‘'+state.text+'’';
  const f=hz(state.note);
  $('frequency').textContent=f.toLocaleString('ko-KR',{maximumFractionDigits:1})+' Hz';
  $('hear').title='선택한 '+name(state.note)+'의 ‘'+vowel.ko+'’ 모음 듣기';$('hear').setAttribute('aria-label',$('hear').title);
  $('tract-title').textContent='‘'+vowel.ko+'’의 입 안 단면';
  $('tract').innerHTML=tractDiagram(vowel.id);
  $('oral-title').textContent=vowel.title;
  $('oral-notes').textContent=vowel.tongue+' '+vowel.lips;
  const custom=state.text!==vowel.ko;
  $('syllable-cue').hidden=!custom;
  $('syllable-cue').textContent=custom?'‘'+state.text+'’에서 길게 부르는 ‘'+vowel.ko+'’ 부분을 모형과 소리로 보여줘요. '+syllable.steps.join(' '):'';
  showPhase(phase,positionAt(cursor).p);
}
function silencePreview(){
  clearTimeout(previewEnd);previewEnd=0;press($('hear'),false);silence();
}
function positionAt(seconds){
  const stage=seconds<2?'inhale':seconds<6?'sound':'rest';
  return {stage,p:Math.max(0,Math.min(1,(seconds-startAt[stage])/duration[stage]))};
}
function paintClock(force=false){
  const {stage,p}=positionAt(cursor);
  if(force||stage!==phase){
    showPhase(stage,p);
    if(running&&audible&&stage==='sound'&&readSelection().band!=='outside')sound(readSelection().vowel,(6-cursor)/speed,hz(state.note));
    else if(stage!=='sound')silencePreview();
  }else viewer?.setPhase(stage,p);
  $('scrub').value=cursor.toFixed(2);
  $('scrub').setAttribute('aria-valuetext',phaseLabels[stage]+' '+(p*duration[stage]).toFixed(1)+'초');
  $('clock').textContent=cursor.toFixed(1)+'초';
}
function transportState(){
  $('play').innerHTML=icon(running?'stop':'play')+'<span>'+(running?'멈춤':'반복 재생')+'</span>';
  press($('play'),running);
}
function stopPlayback(){
  running=false;cancelAnimationFrame(frame);frame=0;lastTime=0;sectionEnd=null;audible=false;
  silencePreview();transportState();
}
function tick(now){
  if(!running)return;
  if(now-lastTime>=42){
    cursor+=(now-lastTime)*speed/1000;lastTime=now;
    if(sectionEnd!==null&&cursor>=sectionEnd){
      cursor=sectionEnd-.001;paintClock();stopPlayback();return;
    }
    cursor%=8;paintClock();
  }
  frame=requestAnimationFrame(tick);
}
function playFrom(seconds,end=null,withSound=false){
  stopPlayback();cursor=seconds;sectionEnd=end;
  if(readSelection().band==='outside'){paintClock(true);return;}
  running=true;lastTime=performance.now();audible=withSound;
  if(withSound)enableAudio();
  transportState();paintClock(true);frame=requestAnimationFrame(tick);
}
function selectionPreview(){
  cursor=2.001;phase='sound';render();
  if(viewer&&!motion.matches)playFrom(cursor,6);
  else {cursor=3.6;paintClock(true);}
}
$('play').onclick=()=>{
  if(running){stopPlayback();return;}
  playFrom(cursor>=7.98?0:cursor,null,true);
};
$('slow').onclick=()=>{
  speed=speed===1?.5:1;press($('slow'),speed===.5);
  if(running){lastTime=performance.now();paintClock(true);}
};
$('scrub').oninput=e=>{stopPlayback();cursor=Number(e.target.value);paintClock(true);};
buttons('.phase-tabs button').forEach(b=>b.onclick=()=>{
  const id=b.dataset.phase;
  if(motion.matches){stopPlayback();cursor=startAt[id]+duration[id]*poses[id];paintClock(true);}
  else playFrom(startAt[id],startAt[id]+duration[id]);
});
$('hear').onclick=()=>{
  const previously=previewEnd!==0;stopPlayback();
  if(previously)return;
  cursor=3.6;paintClock(true);enableAudio();sound(readSelection().vowel,1.35,hz(state.note));
  press($('hear'),true);previewEnd=setTimeout(silencePreview,1400);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPlayback();});
motion.addEventListener('change',()=>{if(motion.matches)stopPlayback();});
function markFrame(){buttons('button[data-frame]').forEach(b=>press(b,b.dataset.frame===selectedFrame));}
function frameView(mode){
  selectedFrame=mode;markFrame();viewer?.frameBody(mode);
  viewDirection('');showCue(null);updateFeel();
}
buttons('button[data-frame]').forEach(b=>b.onclick=()=>frameView(b.dataset.frame));
function viewDirection(id){buttons('[data-view]').forEach(b=>press(b,b.dataset.view===id));}
buttons('[data-view]').forEach(b=>b.onclick=()=>{viewer?.setView(b.dataset.view);viewDirection(b.dataset.view);});
$('zoom-in').onclick=()=>viewer?.zoom(1.2);$('zoom-out').onclick=()=>viewer?.zoom(1/1.2);
function resetView(){frameView('body');viewer?.setView('front');viewDirection('front');}
$('reset').onclick=resetView;
$('show-layers').onclick=()=>{layers=!layers;press($('show-layers'),layers);viewer?.setLayers(layers);if(!layers)showCue(null);};
const viewport=$('viewport');
let startPoint;
viewport.addEventListener('pointerdown',e=>startPoint=[e.clientX,e.clientY]);
viewport.addEventListener('pointermove',e=>{if(startPoint&&Math.hypot(e.clientX-startPoint[0],e.clientY-startPoint[1])>5){viewDirection('');startPoint=null;}});
window.addEventListener('pointerup',()=>{startPoint=null;});
viewport.addEventListener('keydown',e=>{
  if(e.target!==viewport)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();viewer?.orbit((e.key==='ArrowLeft'?-1:1)*Math.PI/12);viewDirection('');}
  else if(['+','=','-','Home'].includes(e.key)){e.preventDefault();if(e.key==='Home')resetView();else viewer?.zoom(e.key==='-'?1/1.2:1.2);}
});
const links=[...voiceSources,...sources,{label:'국립국어원 표준 발음법',url:'https://www.korean.go.kr/kornorms/m/m_regltn.do?regltn_code=0002'},{label:'BodyParts3D 해부 모형과 가공본 라이선스',url:'./assets/ANATOMY-LICENSE.txt'}];
const used=new Set();
for(const s of links){if(used.has(s.url))continue;used.add(s.url);const li=document.createElement('li'),a=document.createElement('a');a.href=s.url;a.textContent=s.label;a.target='_blank';a.rel='noopener';li.append(a);$('source-list').append(li);}
$('source-open').onclick=()=>$('sources').showModal();
$('close').onclick=()=>$('sources').close();
detail(region);render();
try{
  const {createViewer}=await import('./viewer.js?v=motion1');
  viewer=createViewer(viewport,id=>showDetail(id,false,true),()=>{
    viewport.dataset.ready='true';
    if(!motion.matches&&!document.hidden&&readSelection().band!=='outside')playFrom(0);
    else paintClock(true);
  },key=>showCue(key===openedCue?null:key));
  viewer.selectRegion(region);frameView('torso');setContext(positionAt(cursor).p);
}catch(error){
  const status=document.createElement('p');status.className='atlas-status';status.textContent='3D 모형을 열지 못했어요. 새로고침해 다시 시도하세요.';viewport.append(status);console.error(error);
}
