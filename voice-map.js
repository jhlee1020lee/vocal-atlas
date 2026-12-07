import {vowels, regions, sources, tractDiagram} from './guide.js';
import {icon} from './icons.js';
import {enableAudio, silence, sound} from './sound.js?v=muscle';
import {getVoiceCues, voiceSources} from './voice-cues.js?v=ease';
import {effortCues} from './effort-cues.js?v=first-lesson';
import {lessonCopy} from './lesson.js';
import {sensation} from './sensation.js';
import {readSyllable} from './korean-syllable.js';
import {createPitchComparison,pitchBand} from './pitch-compare.js?v=ease';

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
    if(Array.isArray(s.pair)&&s.pair.length===2&&s.pair.every(validNote)&&s.pair[0]<s.pair[1])state.pair=s.pair;
    if(validNote(s.easeNote))state.easeNote=s.easeNote;
  }
} catch {}
function save(){
  if (state.low>=state.high) return;
  try {localStorage.setItem(savedKey,JSON.stringify(state));} catch {}
}
let viewer,phase='inhale',running=false,frame=0,previewEnd=0,layers=true,region='diaphragm';
let primaryRequested=false;
let cursor=0, lastTime=0, speed=1, sectionEnd=null, selectedFrame='torso', audible=false;
const lessonSteps=['prepare','inhale','sound','done'];
let lessonStep='prepare';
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
  const band=pitchBand(state.note,state.low,state.high);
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
  if(id==='note')delete state.pair;
  if(id!=='note')state.personal=true;
  $(id).value=String(n);save();selectionPreview(false);
}
$('down').onclick=()=>setNote('note',state.note-1);
$('up').onclick=()=>setNote('note',state.note+1);
for(const row of [$('vowels'),$('lesson-vowels')]){
  row.innerHTML=['a','eo','o','u','eu','i','e'].map(k=>'<button type="button" data-vowel="'+k+'">'+voiceById[k].ko+'</button>').join('');
}
function chooseText(text){
  stopPlayback();state.text=text;save();$('syllable').value=text;$('syllable-error').textContent='';$('syllable').removeAttribute('aria-invalid');selectionPreview(true);
}
buttons('button[data-vowel]').forEach(b=>b.onclick=()=>chooseText(voiceById[b.dataset.vowel].ko));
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
  $('range-hint').textContent=!valid?'높은 음을 낮은 음보다 높게 골라 주세요.':state.personal?'입력한 음역을 이 기기에 저장했어요.':'내 음역을 몰라도 예시로 시작할 수 있어요.';
  $('range-hint').classList.toggle('warning',!valid);
  $('band').textContent=!valid?'음역을 입력하면 위치가 표시돼요.':band==='outside'?'고른 음역 밖이에요. 기준음으로 들어 보세요.':(state.personal?'내 음역':'예시 음역')+'의 '+bandNames[band];
  $('band').classList.toggle('warning',valid&&band==='outside');
  for(const control of [$('play'),$('slow'),$('scrub'),...buttons('.phase-tabs button')])control.disabled=band==='outside';
  $('down').disabled=state.note===21;$('up').disabled=state.note===108;
  buttons('button[data-vowel]').forEach(b=>press(b,state.text===voiceById[b.dataset.vowel].ko));
  $('settings-value').textContent=name(state.note)+'  ‘'+state.text+'’';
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
  clearTimeout(previewEnd);previewEnd=0;press($('hear'),false);press($('lesson-tone'),false);silence();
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
function selectionPreview(vowelChanged){
  if($('atlas').dataset.mode==='compare'){
    comparison.interrupt();render();comparison.refresh();return;
  }
  if(lessonStep){
    render();
    if(vowelChanged&&readSelection().band!=='outside'){
      const fromSettings=$('settings').open;
      $('settings').open=false;
      enterLesson('sound');
      if(fromSettings)$('lesson-next').focus({preventScroll:true});
    }else enterLesson(lessonStep,false);
    return;
  }
  if(vowelChanged)frameView('mouth');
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
function hearSelection(){
  const previously=previewEnd!==0;stopPlayback();
  if(previously)return;
  if(!lessonStep){cursor=3.6;paintClock(true);}
  enableAudio();sound(readSelection().vowel,1.35,hz(state.note));
  press($('hear'),true);press($('lesson-tone'),true);previewEnd=setTimeout(silencePreview,1400);
}
$('hear').onclick=hearSelection;
$('lesson-tone').onclick=hearSelection;
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPlayback();});
motion.addEventListener('change',()=>{if(motion.matches)stopPlayback();});
function markFrame(){buttons('button[data-frame]').forEach(b=>press(b,b.dataset.frame===selectedFrame));}
function frameView(mode){
  selectedFrame=mode;markFrame();viewer?.frameBody(mode);
  viewDirection('');showCue(null);updateFeel();
}
function renderLesson(){
  const {vowel,syllable,valid,band}=readSelection();
  const copy=lessonCopy(lessonStep,vowel,syllable,selectedFrame,valid,band);
  const stepIndex=lessonSteps.indexOf(lessonStep),outside=band==='outside';
  const oral=lessonStep==='sound'&&!outside;
  $('atlas').dataset.step=lessonStep;
  $('lesson-step').textContent=copy.label;$('lesson-title').textContent=copy.title;
  $('lesson-action').textContent=copy.action;$('lesson-check').textContent=copy.check;
  $('lesson-marker').textContent=copy.marker;$('lesson-next').textContent=copy.next;
  $('lesson-views').hidden=!oral;$('lesson-compare').hidden=!oral;
  const cutaway=oral&&selectedFrame==='mouth';
  $('lesson-cutaway').hidden=!cutaway;
  moveTract(cutaway);
  $('lesson-tone').hidden=!(oral||outside);
  $('lesson-again').hidden=outside||!['inhale','sound'].includes(lessonStep);
  $('lesson-back').hidden=outside||stepIndex===0;
  buttons('.lesson-progress i').forEach((bar,i)=>bar.classList.toggle('is-current',!outside&&i<=stepIndex));
  buttons('[data-lesson-view]').forEach(b=>press(b,b.dataset.lessonView===selectedFrame));
}
function moveTract(toLesson){
  const target=toLesson?$('lesson-cutaway'):document.querySelector('.tract-contents');
  const tract=$('tract');
  if(tract.parentElement!==target){
    if(toLesson)target.append(tract);else target.prepend(tract);
  }
  tract.firstElementChild?.setAttribute('viewBox',toLesson?'67 18 170 114':'0 0 300 156');
}
function enterLesson(step,animate=true,frameMode=step==='sound'?'mouth':'torso'){
  stopPlayback();lessonStep=step;
  viewer?.setLessonStep(step);
  frameView(frameMode);
  const phaseId=step==='done'?'rest':step==='sound'?'sound':'inhale';
  const start=startAt[phaseId],length=duration[phaseId];
  if(animate&&!motion.matches&&['inhale','sound'].includes(step)&&readSelection().band!=='outside'){
    playFrom(start,start+length);
  }else{
    cursor=start+(step==='prepare'||step==='done'?0:length*poses[phaseId]);paintClock(true);
  }
  renderLesson();
}
const comparison=createPitchComparison({state,readSelection,noteName:name,solfege,hz,chooseText,save});
function switchMode(mode){
  if($('atlas').dataset.mode===mode)return;
  stopPlayback();showCue(null);
  comparison.leave();
  $('atlas').dataset.mode=mode;
  for(const key of ['lesson','explore','compare'])press($('mode-'+key),key===mode);
  $('settings').open=mode==='explore';
  if(mode==='compare'||location.hash==='#compare'){
    const url=new URL(location.href);url.hash=mode==='compare'?'compare':'';
    if(mode!=='compare')url.searchParams.delete('mode');
    history.replaceState(null,'',url);
  }
  $('settings-value').textContent=name(state.note)+'  ‘'+state.text+'’';
  if(mode!=='compare')ensurePrimaryViewer();
  if(mode==='lesson'){
    layers=true;press($('show-layers'),true);viewer?.setLayers(true);
    enterLesson('prepare');
  }else{
    lessonStep=null;viewer?.setLessonStep(null);
    $('lesson-cutaway').hidden=true;moveTract(false);
    if(mode==='compare'){comparison.open();}
    else {frameView('torso');cursor=0;paintClock(true);}
  }
}
for(const mode of ['lesson','explore','compare'])$('mode-'+mode).onclick=()=>switchMode(mode);
window.addEventListener('hashchange',()=>switchMode(location.hash==='#compare'?'compare':'lesson'));
$('lesson-next').onclick=()=>{
  if(readSelection().band==='outside'){
    $('settings').open=true;$(readSelection().valid?'note':'high').focus();return;
  }
  enterLesson(lessonSteps[(lessonSteps.indexOf(lessonStep)+1)%lessonSteps.length]);
};
$('lesson-back').onclick=()=>{
  enterLesson(lessonSteps[Math.max(0,lessonSteps.indexOf(lessonStep)-1)],false);
  if($('lesson-back').hidden)$('lesson-next').focus();
};
$('lesson-again').onclick=()=>enterLesson(lessonStep,true,selectedFrame);
buttons('[data-lesson-view]').forEach(b=>b.onclick=()=>enterLesson('sound',true,b.dataset.lessonView));
buttons('button[data-frame]').forEach(b=>b.onclick=()=>frameView(b.dataset.frame));
function viewDirection(id){buttons('[data-view]').forEach(b=>press(b,b.dataset.view===id));}
buttons('[data-view]').forEach(b=>b.onclick=()=>{viewer?.setView(b.dataset.view);viewDirection(b.dataset.view);});
$('zoom-in').onclick=()=>viewer?.zoom(1.2);$('zoom-out').onclick=()=>viewer?.zoom(1/1.2);
function resetView(){if(lessonStep){frameView(selectedFrame);return;}frameView('body');viewer?.setView('front');viewDirection('front');}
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
detail(region);render();enterLesson('prepare',false);
if(location.hash==='#compare'||['practice','ease'].includes(new URLSearchParams(location.search).get('mode')))switchMode('compare');
else ensurePrimaryViewer();
async function ensurePrimaryViewer(){
  if(primaryRequested)return;
  primaryRequested=true;
  try{
    const {createViewer}=await import('./viewer.js?v=ease');
    viewer=createViewer(viewport,id=>showDetail(id,false,true),()=>{
      viewport.dataset.ready='true';
      if($('atlas').dataset.mode!=='compare')paintClock(true);
    },key=>showCue(key===openedCue?null:key));
    viewer.selectRegion(region);viewer.setLessonStep(lessonStep);viewer.frameBody(selectedFrame);viewer.setLayers(layers);setContext(positionAt(cursor).p);
  }catch(error){
    const status=document.createElement('p');status.className='atlas-status';status.textContent='3D 모형을 열지 못했어요. 새로고침해 다시 시도하세요.';viewport.append(status);console.error(error);
  }
}
