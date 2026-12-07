import {vowels, regions, sources, tractDiagram} from './guide.js';
import {icon} from './icons.js';
import {enableAudio, silence, sound} from './sound.js';
import {getVoiceCues, voiceSources} from './voice-cues.js';
import {effortCues} from './effort-cues.js';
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
let viewer,phase='sound',running=false,frame=0,startTime=0,lastRender=-1,previewEnd=0,layers=true,region='diaphragm';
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
  cancel();state[id]=n;
  if(id!=='note')state.personal=true;
  $(id).value=String(n);save();render();
}
$('down').onclick=()=>setNote('note',state.note-1);
$('up').onclick=()=>setNote('note',state.note+1);
$('vowels').innerHTML=['a','eo','o','u','eu','i','e'].map(k=>'<button type="button" data-vowel="'+k+'">'+voiceById[k].ko+'</button>').join('');
function chooseText(text){
  cancel();state.text=text;save();$('syllable').value=text;$('syllable-error').textContent='';$('syllable').removeAttribute('aria-invalid');render();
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
  if(focus){viewer?.focusRegion(id);viewDirection('');}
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
  viewer?.setVoiceContext({vowel:vowel.id,band,phase,progress:progress??poses[phase],noteLabel:name(state.note)});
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
  setContext(progress);
  if(openedCue)showCue(openedCue);
}
function render(){
  const {vowel,band,syllable,valid}=readSelection();
  $('low').setAttribute('aria-invalid',String(!valid));$('high').setAttribute('aria-invalid',String(!valid));
  $('range-hint').textContent=!valid?'높은 음을 낮은 음보다 높게 골라 주세요.':state.personal?'입력한 음역을 이 기기에 저장했어요.':'예시 음역이에요. 평소 편한 두 음을 고르세요.';
  $('range-hint').classList.toggle('warning',!valid);
  $('band').textContent=!valid?'음역을 입력하면 위치가 표시돼요.':band==='outside'?'고른 음역 밖이에요. 기준음으로 들어 보세요.':(state.personal?'내 음역':'예시 음역')+'의 '+bandNames[band];
  $('band').classList.toggle('warning',valid&&band==='outside');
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
  showPhase(phase);
}
function silencePreview(){
  clearTimeout(previewEnd);previewEnd=0;press($('hear'),false);silence();
}
function cancel(){
  running=false;cancelAnimationFrame(frame);frame=0;lastRender=-1;
  silencePreview();$('play').innerHTML=icon('play')+'<span>동작 재생</span>';press($('play'),false);
  document.querySelector('.timeline div').style.width='0%';
}
function tick(now){
  if(!running)return;
  const t=(now-startTime)/1000;
  if(t>=8){cancel();showPhase('rest');document.querySelector('.timeline div').style.width='100%';return;}
  const next=t<2?'inhale':t<6?'sound':'rest';
  const p=next==='inhale'?t/2:next==='sound'?(t-2)/4:(t-6)/2;
  if(phase!==next||lastRender<0){
    showPhase(next,p);
    if(next==='sound')sound(readSelection().vowel,6-t,hz(state.note));
    if(next==='rest')silence();
  }
  if(now-lastRender>40||lastRender<0){
    if(!motion.matches)viewer?.setPhase(phase,p);
    document.querySelector('.timeline div').style.width=(t/8*100)+'%';lastRender=now;
  }
  frame=requestAnimationFrame(tick);
}
$('play').onclick=()=>{
  if(running){cancel();showPhase(phase);return;}
  cancel();enableAudio();running=true;startTime=performance.now();lastRender=-1;
  $('play').innerHTML=icon('stop')+'<span>재생 중지</span>';press($('play'),true);tick(startTime);
};
buttons('.phase-tabs button').forEach(b=>b.onclick=()=>{cancel();showPhase(b.dataset.phase);});
$('hear').onclick=()=>{
  const previously=previewEnd!==0;cancel();
  if(previously)return;
  enableAudio();showPhase('sound');sound(readSelection().vowel,1.35,hz(state.note));
  press($('hear'),true);previewEnd=setTimeout(silencePreview,1400);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel();showPhase(phase);}});
function viewDirection(id){buttons('[data-view]').forEach(b=>press(b,b.dataset.view===id));}
buttons('[data-view]').forEach(b=>b.onclick=()=>{viewer?.setView(b.dataset.view);viewDirection(b.dataset.view);});
$('zoom-in').onclick=()=>viewer?.zoom(1.2);$('zoom-out').onclick=()=>viewer?.zoom(1/1.2);
function resetView(){viewer?.reset();viewer?.setView('front');viewDirection('front');}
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
  const {createViewer}=await import('./viewer.js');
  viewer=createViewer(viewport,id=>showDetail(id,false,true),()=>viewport.dataset.ready='true',key=>showCue(key===openedCue?null:key));
  viewer.setView('front');viewer.selectRegion(region);setContext();
}catch(error){
  const status=document.createElement('p');status.className='atlas-status';status.textContent='3D 모형을 열지 못했어요. 새로고침해 다시 시도하세요.';viewport.append(status);console.error(error);
}
