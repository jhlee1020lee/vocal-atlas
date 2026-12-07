import * as T from './vendor/three.module.min.js';
import { loadAtlas } from './viewer-model.js';
import {createEffortOverlay} from './effort-overlay.js?v=body-lens';
import {createBodyGestures} from './pair-illustrations.js';
import {splitEffortMuscles,splitPracticeParts} from './effort-meshes.js?v=muscle';
import {bindPracticeDeformation,createLarynxWindow,larynxColors} from './practice-anatomy.js?v=ease';
import {createEaseCutaway,bindOuterTension} from './ease-anatomy.js';
import {bindSkinMotion} from './skin-motion.js';
import {effortCues} from './effort-cues.js?v=first-lesson';
import {expansion,ribWidth,ribLift,diaphragmDrop,oralBlend,createMotionArrows,createFoldInset,foldGap} from './breath-motion.js?v=body-lens';

const coordinates = {
  mouth: [.02, 1.557, .08], larynx: [0, 1.50, .032], ribs: [-.113, 1.29, .045],
  diaphragm: [.06, 1.23, .082], abdomen: [-.054, 1.064, .121], posture: [.10, .60, .05]
};
const names = { mouth:'혀와 턱', larynx:'후두', ribs:'갈비사이근', diaphragm:'횡격막', abdomen:'복벽', posture:'등과 다리' };
const categoryToRegion = { tongue:'mouth', jaw:'mouth', lips:'mouth', mouth:'mouth', larynx:'larynx', ribs:'ribs', diaphragm:'diaphragm', abdomen:'abdomen', posture:'posture' };
const classes = ['diaphragm','abdomen','larynx','tongue','lips','jaw','ribs','bone','skin','muscle','mouth','posture'];
const defaultYaw = -.16;
const initialPitch = .065;
const bounded = (n,a,b) => Math.max(a,Math.min(b,n));
const svgNS = 'http://www.w3.org/2000/svg';
const cueRegions={jaw:'mouth',tongue:'mouth',lips:'mouth',folds:'larynx',neck:'larynx',shoulder:'posture',ribs:'ribs',diaphragm:'diaphragm',abdomen:'abdomen'};
const oralPoses = {
  a:  {opening:1,   height:-.009, forward:0,     arch:.46, round:false, focus:'jaw'},
  i:  {opening:.15, height:.009,  forward:.005,  arch:.68, round:false, focus:'tongue'},
  u:  {opening:.24, height:.007,  forward:-.003, arch:.33, round:true,  focus:'lips'},
  e:  {opening:.50, height:.004,  forward:.003,  arch:.64, round:false, focus:'tongue'},
  o:  {opening:.42, height:.002,  forward:-.003, arch:.40, round:true,  focus:'lips'},
  eo: {opening:.78, height:-.004, forward:-.002, arch:.37, round:false, focus:'jaw'},
  eu: {opening:.22, height:.006,  forward:0,     arch:.47, round:false, focus:'tongue'}
};
const quietMouth={opening:.28,height:0,forward:0,arch:.5,round:false};

// The paths are a schematic centerline in normalized atlas coordinates: the
// oral cavity, pharynx, larynx, trachea, then the two main bronchial branches.
const airwayFork=[0,1.38,-.014];
const branchR=[-.048,1.347,-.021],branchL=[.056,1.346,-.023];
const airwayPaths=[
  [[0,1.583,.212],[0,1.568,.154],[0,1.56,.104],[0,1.565,.061],[0,1.568,.029],[0,1.559,-.001],[0,1.54,-.005],[0,1.519,.006],[0,1.501,.016],[0,1.467,.006],[0,1.423,-.003],airwayFork],
  [airwayFork,[-.021,1.36,-.017],branchR], [airwayFork,[.029,1.361,-.018],branchL],
  [branchR,[-.074,1.329,-.025],[-.085,1.288,-.040],[-.101,1.24,-.051]],
  [branchL,[.075,1.323,-.027],[.084,1.284,-.04],[.10,1.24,-.05]],
  [branchR,[-.074,1.364,-.012],[-.087,1.391,-.012]],
  [branchL,[.073,1.366,-.013],[.086,1.389,-.015]]
];
function svgElement(tag,className) {
  const element=document.createElementNS(svgNS,tag);
  element.setAttribute('class',className);return element;
}
function createAirway() {
  const svg=svgElement('svg','atlas-airway');svg.setAttribute('aria-hidden','true');
  const paths=airwayPaths.map((points,index)=>{
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'centripetal');
    const samples=curve.getSpacedPoints(index===0?32:14);
    const halo=svgElement('polyline','atlas-air-halo'),line=svgElement('polyline','atlas-air-line');
    const arrow=svgElement('polyline','atlas-air-arrow');
    const dots=Array.from({length:index===0?5:index<3?1:2},()=>{
      const dot=svgElement('circle','atlas-air-dot');dot.setAttribute('r',index===0?'3.25':'2.4');return dot;
    });
    const branch=svgElement('g','airway-branch');branch.dataset.branch=index;
    branch.append(halo,line,arrow,...dots);svg.append(branch);
    return {curve,samples,halo,line,arrow,dots};
  });
  svg.style.display='none';
  const projection=new T.Vector3(), scratch=new T.Vector3();
  function screen(world,camera,width,height) {
    projection.copy(world).project(camera);
    return [(projection.x+1)*width*.5,(1-projection.y)*height*.5];
  }
  function render(camera,width,height,phase,progress,enabled) {
    const on=enabled && (phase==='inhale'||phase==='sound');
    if(!on){svg.style.display='none';return;}
    svg.style.display='block';svg.dataset.direction=phase==='inhale'?'in':'out';
    for(const [index,seg] of paths.entries()) {
      const coords=seg.samples.map(p=>screen(p,camera,width,height).map(v=>v.toFixed(2)).join(',')).join(' ');
      seg.line.setAttribute('points',coords);seg.halo.setAttribute('points',coords);
      const direction=phase==='inhale'?1:-1, at=index===0?.71:.61;
      const [x,y]=screen(seg.curve.getPointAt(at,scratch),camera,width,height);
      const [x1,y1]=screen(seg.curve.getPointAt(at-.055*direction,scratch),camera,width,height);
      const len=Math.hypot(x-x1,y-y1)||1,dx=(x-x1)/len,dy=(y-y1)/len;
      const s=index===0?8:index<3?4:5.7;
      seg.arrow.setAttribute('points',[[x-dx*s-dy*s*.58,y-dy*s+dx*s*.58],[x,y],[x-dx*s+dy*s*.58,y-dy*s-dx*s*.58]].map(a=>a.map(v=>v.toFixed(2)).join(',')).join(' '));
      seg.dots.forEach((dot,i)=>{
        const travel=(progress*(phase==='inhale'?1.8:2.7)+(i+.3)/seg.dots.length)%1;
        const p=screen(seg.curve.getPointAt(direction>0?travel:1-travel,scratch),camera,width,height);
        dot.setAttribute('cx',p[0]);dot.setAttribute('cy',p[1]);
      });
    }
  }
  return {svg,render};
}

function classify(part) {
  const options = [part.userData.part,part.name,part.userData.region,part.userData.category];
  for (const candidate of options) {
    if (typeof candidate !== 'string') continue;
    const normalized = candidate.toLowerCase();
    const match = classes.find(key=>normalized===key || normalized.startsWith(key + '_') || normalized.startsWith(key + '-'));
    if (match) return match;
  }
  return 'muscle';
}

export function createViewer(container, onSelect, onReady, onCue, options={}) {
  const surface = document.createElement('div');
  surface.className = 'atlas-surface';
  const floor = document.createElement('div');
  floor.className = 'atlas-floor'; floor.setAttribute('aria-hidden','true');
  let canvas = document.createElement('canvas');
  canvas.className = 'atlas-canvas';
  canvas.setAttribute('aria-label','마우스 또는 손가락으로 돌려 보는 전신 근육 모형');
  const markers = document.createElement('div');
  markers.className = 'atlas-markers';
  const wires = document.createElementNS(svgNS,'svg');
  wires.setAttribute('aria-hidden','true');
  markers.append(wires);
  const status = document.createElement('div');
  status.className = 'atlas-status'; status.setAttribute('role','status'); status.textContent = '인체 모형을 불러오는 중';
  const airway=createAirway();
  const drawMotion=createMotionArrows(airway.svg);
  surface.append(floor,canvas,airway.svg,markers,status); container.append(surface);
  const drawFoldInset=options.pair?null:createFoldInset(surface);
  const drawGestures=options.pair?createBodyGestures(wires,new T.Vector3()):null;
  const cutaway=options.pair?createEaseCutaway():null;
  const muscleInset=cutaway?createLarynxWindow(surface,()=>options.onNeckZoom?.(),cutaway):null;
  if(options.pair)surface.dataset.pair=options.pair;
  let webgl, software, failed = false;
  try {
    webgl = new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
    webgl.setClearColor(0x000000,0);
    webgl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    webgl.autoClear = false;
    webgl.outputColorSpace = T.SRGBColorSpace;
  } catch {
    const fresh = canvas.cloneNode();
    canvas.replaceWith(fresh); canvas = fresh;
  }

  const scene = new T.Scene(), overlay = new T.Scene();
  if(cutaway)for(const part of cutaway.parts){part.visible=false;scene.add(part);}
  for (const layer of [scene, overlay]) {
    layer.add(new T.HemisphereLight(0xe4edeb,0x3b3837,.98));
    const key = new T.DirectionalLight(0xfff6eb,2.65); key.position.set(-3.4,4,2.9); layer.add(key);
    const fill = new T.DirectionalLight(0xb1c8d3,.55); fill.position.set(2,1.2,1.8); layer.add(fill);
    const rim = new T.DirectionalLight(0xc3ddd2,1.45); rim.position.set(1.7,2,-2.9); layer.add(rim);
  }
  const material = (hex) => new T.MeshStandardMaterial({ color:hex, metalness:.035, roughness:.66 });
  const materials={muscle:material(0xa5a8a3),bone:material(0xbcb9ab),skin:material(0xaaa9a1)};
  const cueMaterials={};
  for(const [key,color] of Object.entries({engage:0xffad75,release:0x7be7bd,motion:0xc4b4ff})){
    const solid=material(color);
    const ghost=solid.clone();ghost.transparent=true;ghost.opacity=.65;ghost.depthWrite=false;
    cueMaterials[key]={solid,ghost};
  }
  const shell=material(0x708382), lungTint=material(0x479dba), airwayTint=material(0xa6ccdb);
  const lungGlass=lungTint.clone();lungGlass.transparent=true;lungGlass.opacity=.45;lungGlass.depthWrite=false;
  const airGlass=airwayTint.clone();airGlass.transparent=true;airGlass.opacity=.55;airGlass.depthWrite=false;
  const ribGlass=material(0x96bbc2);ribGlass.transparent=true;ribGlass.opacity=.24;ribGlass.depthWrite=false;
  const camera = new T.OrthographicCamera(-1,1,1,-1,.01,15);
  const projected = new T.Vector3(), camAim = new T.Vector3(), ray = new T.Raycaster(), mouse = new T.Vector2();
  const parts = [], overlays = new Map(), overlayList = [];
  const skinMotions=[];
  const muscleMotions=[];
  const tissueMaterials=Object.fromEntries(Object.entries({...larynxColors,'external-oblique':0xcd8365,'effort-neck':0xa3bbb3}).map(([key,color])=>[key,material(color)]));
  let practiceRise=0;
  const outerMotions=[];
  const outerMaterial=material(0xabbbb0),flankMaterial=material(0xc98569);
  let easeLoad=0,easeBreath=0;
  const isEase=()=>framing.startsWith('ease-');
  const isPractice=()=>framing.startsWith('practice-');
  const anchors = Object.fromEntries(Object.entries(coordinates).map(([id,xyz])=>[id,new T.Vector3(...xyz)]));
  let ready=false, selected='diaphragm', layers=true, vowel='a', band='mid', phase='idle', progress=0;
  let lastAppearance='',lastTongueVowel='',lastSoftwareView='',lastSoftwareFrame=0;
  let tongueRest=null,foldRest=null,lastFoldPose='',diaphragmRest=null,framing='torso';
  let yaw=defaultYaw,pitch=initialPitch,magnify=1,panY=0,width=1,height=1,frame=0;
  let bodyHeight=1.74, pickedTarget=.87;

  let activeCues=new Map(),noteLabel='',frequency=261.6256,lessonStep=null;
  let pairCues=[],pairStretch=0,slowBy=300;
  const effortOverlay=createEffortOverlay(markers,wires,key=>onCue?.(key),options.detailId,options.pair);
  markers.hidden=true;

  function choose(id) {
    if (!(id in names)) return;
    selectRegion(id);
    onSelect?.(id);
  }
  function cueFor(part){
    const name=part.name;
    if(name==='mandible'||name==='effort-jawOpen')return activeCues.get('jaw')?.kind==='engage'?'jaw':null;
    if(name==='effort-jaw')return activeCues.get('jaw')?.kind==='release'?'jaw':null;
    if(name==='cricothyroid')return band==='high'&&phase==='sound'?'folds':null;
    return part.userData.effortAnchor;
  }
  function setAppearance() {
    const key=[selected,layers,vowel,phase,band,noteLabel,framing,lessonStep].join('|');
    if(!ready || key===lastAppearance)return;
    lastAppearance=key;
    surface.dataset.band=band;surface.dataset.phase=phase;surface.dataset.vowel=vowel;surface.dataset.frame=framing;
    surface.dataset.lesson=lessonStep||'';
    let cues=options.pair?pairCues:effortCues(vowel,band,phase);
    if(lessonStep){
      if(band==='outside'||lessonStep==='prepare'||lessonStep==='done')cues=[];
      else if(lessonStep==='inhale')cues=cues.filter(c=>c.anchor==='ribs'||c.anchor==='diaphragm');
      else if(framing==='mouth')cues=cues.filter(c=>c.kind==='engage'&&['jaw','lips','tongue'].includes(c.anchor));
      else cues=cues.filter(c=>['abdomen','diaphragm'].includes(c.anchor));
    }
    activeCues=new Map(cues.map(c=>[c.anchor,c]));
    let visibleCues=cues;
    if(framing==='torso'&&band!=='outside'&&phase!=='rest'){
      const anchors=phase==='inhale'?['ribs','diaphragm','shoulder']:['abdomen','diaphragm','neck'];
      visibleCues=cues.filter(c=>anchors.includes(c.anchor));
    }else if(framing==='mouth')visibleCues=cues.filter(c=>['jaw','lips','tongue','folds','neck'].includes(c.anchor));
    effortOverlay.update(options.pair?cues:visibleCues,!options.pair&&phase==='sound'&&band!=='outside'?noteLabel:'');
    overlayList.length=0;
    if(cutaway)for(const item of cutaway.parts)item.visible=framing==='ease-throat';
    for(const part of parts){
      const kind=part.userData.kind,anchor=cueFor(part);
      if(isEase()){
        const throat=framing==='ease-throat',copy=overlays.get(part);
        part.visible=!throat&&kind==='skin';part.material=materials.skin;
        if(copy){
          const tint=throat?null:part.name==='external-oblique'?flankMaterial:
            ['effort-neck','effort-jaw'].includes(part.name)?outerMaterial:part.name==='rib_bones'?ribGlass:null;
          copy.visible=Boolean(tint);if(tint){copy.material=tint;overlayList.push(copy);}
        }
        part.userData.cueHit=null;continue;
      }
      if(isPractice()){
        const neck=framing==='practice-neck',color=tissueMaterials[part.name];
        part.visible=neck?Object.hasOwn(larynxColors,part.name):kind==='skin';
        part.material=color||materials.skin;
        const copy=overlays.get(part);
        if(copy){
          const tint=neck?null:color||(part.name==='rib_bones'?ribGlass:null);
          copy.visible=Boolean(tint);
          if(tint){copy.material=tint;overlayList.push(copy);}
        }
        part.userData.cueHit=null;
        continue;
      }
      const cue=layers&&activeCues.get(anchor), tone=cue&&cueMaterials[cue.kind];
      part.userData.cueHit=cue?anchor:null;
      const isBone=kind==='bone'||part.name==='mandible';
      const showBreath=layers&&band!=='outside'&&phase!=='rest'&&lessonStep!=='prepare'&&!(lessonStep&&framing==='mouth')&&(!options.pair||framing==='torso');
      const internal=['lung','trachea','bronchi'].includes(kind);
      const breathMat=showBreath?(kind==='diaphragm'?cueMaterials.motion.ghost:kind==='lung'?lungGlass:
        kind==='trachea'||kind==='bronchi'?airGlass:part.name==='rib_bones'?ribGlass:null):null;
      part.visible=lessonStep||options.pair?kind==='skin':!internal&&part.name!=='skin_body';
      part.material=tone?tone.solid:kind==='diaphragm'&&showBreath?cueMaterials.motion.solid:isBone?materials.bone:kind==='skin'?materials.skin:framing==='torso'?shell:materials.muscle;
      const copy=overlays.get(part);
      if(copy){
        const tint=breathMat||(tone&&tone.ghost);
        copy.visible=Boolean(tint);
        if(tint){copy.material=tint;overlayList.push(copy);}
      }
    }
    overlayList.sort((a,b)=>a.renderOrder-b.renderOrder);
    markers.hidden=!layers||isPractice()||isEase();
    canvas.setAttribute('aria-label',lessonStep==='prepare'&&band!=='outside'?'양손을 댈 아랫갈비 양옆에 손바닥 표시가 있는 3D 인체':'회전 가능한 3D 전신 모형. '+(layers?cues.map(c=>c.place+' '+c.action).join('. '):''));
    schedule();
  }
  function placeCamera() {
    const aspect=width/height;
    const baseline=Math.max(bodyHeight*1.115,.78/aspect);
    const compactOverview=options.pair&&framing==='voice'&&width<285;
    const half=framing==='ease-throat'?Math.max(.023,.022/aspect)*18/magnify:framing==='practice-neck'?Math.max(.029,.029/aspect)*18/magnify:baseline/(2*magnify)*(compactOverview?1.15:1);
    const shift=options.pair&&['voice','practice-body','ease-body'].includes(framing)?half*aspect*(width<285?.16:.12):0;
    camera.left=-half*aspect-shift; camera.right=half*aspect-shift; camera.top=half; camera.bottom=-half;
    const focusWeight=bounded((magnify-1)/.85,0,1);
    camAim.set(0,bodyHeight*.50+(pickedTarget-bodyHeight*.50+(compactOverview?.045:0))*focusWeight+panY,framing==='mouth'?.042:0);
    if(framing==='practice-neck')camAim.set(0,1.504+panY,.017);
    if(framing==='ease-throat')camAim.set(0,1.502+panY,.02);
    camera.position.set(Math.sin(yaw)*Math.cos(pitch)*4,Math.sin(pitch)*4,Math.cos(yaw)*Math.cos(pitch)*4).add(camAim);
    camera.lookAt(camAim); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    projected.set(0,.003,0).project(camera);
    floor.style.left=(projected.x+1)*width*.5+'px'; floor.style.top=(1-projected.y)*height*.5+'px';
    const floorWidth=.73*height/(half*2);
    floor.style.width=floorWidth+'px'; floor.style.height=Math.max(5,floorWidth*Math.abs(Math.sin(pitch))*.84)+'px';
  }
  function render() {
    frame=0; if (failed) return;
    placeCamera();
    scene.updateMatrixWorld(true); overlay.updateMatrixWorld(true);
    if (webgl) {
      webgl.clear(); webgl.render(scene,camera);
      if (overlayList.length) { webgl.clearDepth(); webgl.render(overlay,camera); }
    } else if(software && width>1 && height>1) {
      // During playback the inexpensive projected flow can move between CPU
      // mesh frames. Camera moves and selections always refresh immediately.
      const view=[yaw,pitch,magnify,panY,pickedTarget,width,height,lastAppearance].join('|'),now=performance.now();
      if(view!==lastSoftwareView || now-lastSoftwareFrame>75 || progress===0 || progress===1) {
        software.render(framing==='ease-throat'?cutaway.parts:parts,overlayList,camera);lastSoftwareView=view;lastSoftwareFrame=now;
      }
    }
    muscleInset?.draw(ready&&['practice-body','ease-body'].includes(framing),yaw,pitch,practiceRise,phase,progress,isEase(),easeLoad);
    airway.render(camera,width,height,phase,progress,ready&&layers&&!isPractice()&&!isEase()&&band!=='outside');
    drawMotion(camera,width,height,phase,progress,band,vowel,ready&&layers,framing);
    drawFoldInset?.(phase,progress,ready&&layers&&!lessonStep&&band!=='outside'&&framing==='mouth',frequency);
    drawGestures?.(camera,width,height,phase,progress,ready&&layers&&framing==='voice'&&band!=='outside');
    const excursion=band==='outside'?0:expansion(phase,progress);
    effortOverlay.draw(camera,width,height,excursion,band==='outside'?0:oralBlend(phase,progress),oralPoses[vowel],
      options.pair?{phase,gap:foldGap(phase,progress,frequency,slowBy),stretch:pairStretch}:null);
  }
  function schedule() { if (!frame) frame=requestAnimationFrame(render); }
  function resize() {
    const rect=surface.getBoundingClientRect();
    width=Math.max(1,Math.round(rect.width)); height=Math.max(1,Math.round(rect.height));
    webgl?.setSize(width,height,false); software?.setSize(width,height); schedule();
  }
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(container);
  function shapeTongue(pose,poseName) {
    if(!tongueRest || poseName===lastTongueVowel)return;
    lastTongueVowel=poseName;
    const {geometry,positions,bounds}=tongueRest,attr=geometry.attributes.position;
    for(let i=0;i<attr.count;i++) {
      const k=3*i,x=positions[k],y=positions[k+1],z=positions[k+2];
      const longitudinal=bounded((z-bounds.min.z)/(bounds.max.z-bounds.min.z),0,1);
      const upper=bounded((y-bounds.min.y)/(bounds.max.y-bounds.min.y),0,1);
      const dorsum=Math.exp(-((longitudinal-pose.arch)**2)/.12)*Math.sin(Math.PI*longitudinal)*(.26+.74*upper);
      attr.setXYZ(i,x,y+pose.height*dorsum,z+pose.forward*dorsum);
    }
    attr.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
  }
  function shapeFolds() {
    const pose=band==='outside'?'rest':phase;
    const aperture=pose==='sound'&&framing!=='mouth'&&framing!=='voice'?0:.003*foldGap(pose,progress,frequency,slowBy);
    if (!foldRest || lastFoldPose===aperture) return;
    lastFoldPose=aperture;
    const {geometry,original,side,bounds}=foldRest;
    const attr=geometry.attributes.position, depth=bounds.max.z-bounds.min.z;
    // The two vocalis meshes separate posteriorly for inhalation. Distances
    // illustrate the direction of the movement in this particular atlas.
    for(let i=0;i<attr.count;i++) {
      const posterior=bounded((bounds.max.z-original[3*i+2])/depth,0,1);
      attr.setX(i,original[3*i]+aperture*side[i]*posterior);
    }
    attr.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
  }
  function updatePose() {
    const ease=isEase();
    const breath=band==='outside'?0:ease?easeBreath:expansion(phase,progress);
    const practice=isPractice();
    for(const move of muscleMotions)move(practice?practiceRise:0,practice||ease?breath:0);
    for(const move of outerMotions)move(ease?easeLoad:0);
    if(ease){
      const opening=phase==='inhale'?1:phase==='rest'?progress:0;
      cutaway.pose(easeLoad,opening,phase==='sound'?foldGap(phase,progress,frequency,slowBy):0);
      outerMaterial.color.setHex(0xa7bcaf).lerp(cueMaterials.engage.solid.color,easeLoad);
    }
    const blend=band==='outside'?0:Math.round(oralBlend(phase,progress)*24)/24;
    const v=oralPoses[vowel];
    const pose={...v,height:v.height*blend,forward:v.forward*blend,opening:quietMouth.opening+(v.opening-quietMouth.opening)*blend};
    shapeTongue(pose,vowel+blend);shapeFolds();
    for(const deform of skinMotions){
      const skinVisible=lessonStep||options.pair;
      deform(skinVisible?breath*(practice||ease?1.4:1):0,skinVisible?pose.opening-quietMouth.opening:0,skinVisible&&pose.round?blend:0);
    }
    if(diaphragmRest&&diaphragmRest.breath!==breath){
      const {attr,ys,drops}=diaphragmRest;
      for(let i=0;i<ys.length;i++)attr.setY(i,ys[i]-drops[i]*breath);
      attr.needsUpdate=true;diaphragmRest.breath=breath;
    }
    for (const part of parts) {
      const kind=part.userData.kind;
      let y=0,z=0,sx=1,sy=1,sz=1;
      if (kind==='ribs'||part.name==='rib_bones') { sx=ribWidth(breath); sz=1+.055*breath; y=ribLift(breath); }
      if (kind==='lung') { sx=1+.07*breath;sy=1+.13*breath;sz=1+.06*breath;y=1.448*(1-sy); }
      if (kind==='abdomen') { sx=1+.041*breath; sz=1+.076*breath; }
      if((practice||ease)&&part.name==='external-oblique'){sx=1;sz=1;}
      if (kind==='jaw') y=-.007*pose.opening;
      if (kind==='lips'&&pose.round) { z=.006*blend;sx=1-.16*blend; }
      if (part.name==='folds') {
        // Qualitative elongation about the anterior attachment; outside the
        // learner's stated range we keep the neutral model. No strength values
        // are inferred from pitch, loudness, or a recording.
        sz=phase==='sound'?(options.pair?1+.14*pairStretch:band==='high'?1.13:band==='low'?.955:1):1;
        z=.024*(1-sz);
        if(practice){sz=1+.19*practiceRise;z=.0124*(1-sz);}
      }
      part.position.set(0,y,z); part.scale.set(sx,sy,sz);
      const duplicate=overlays.get(part);
      if (duplicate) { duplicate.position.copy(part.position);duplicate.scale.copy(part.scale); }
    }
    schedule();
  }
  function setVoice(v,b,p,t) {
    const nextV=Object.hasOwn(oralPoses,v)?v:vowel;
    const nextB=['low','mid','high','outside'].includes(b)?b:band;
    const nextP=['idle','inhale','sound','rest'].includes(p)?p:phase;
    const nextT=Number.isFinite(t)?bounded(t,0,1):nextP===phase?progress:.5;
    if(nextV===vowel&&nextB===band&&nextP===phase&&nextT===progress)return;
    const changed=nextV!==vowel||nextB!==band||nextP!==phase;
    vowel=nextV;band=nextB;phase=nextP;progress=nextT;
    if(changed)setAppearance();
    updatePose();
  }
  function selectRegion(id) {
    if (!(id in names)) return;
    selected=id;
    if(framing==='detail'){pickedTarget=anchors[id].y;panY=0;}
    setAppearance();
  }
  function focusRegion(id) {
    if (!(id in names)) return;
    framing='detail';
    selectRegion(id);
    const preset = {
      mouth:[.77,4.3,1.575], larynx:[.38,4.0,1.49], ribs:[-.67,2.45,1.285],
      diaphragm:[.36,2.55,1.21], abdomen:[-.38,2.25,1.066], posture:[Math.PI-.2,1.17,.82]
    }[id];
    yaw=preset[0];magnify=preset[1];pickedTarget=preset[2];pitch=.055;panY=0;updatePose();
  }
  function frameBody(mode){
    framing=mode;
    const preset=mode==='ease-throat'?[0,18,1.502]:mode==='practice-neck'?[.55,18,1.504]:['practice-flank','ease-flank'].includes(mode)?[.69,4,1.15]:['practice-body','ease-body'].includes(mode)?[.22,2.12,1.29]:mode==='voice'?[-.32,2.4,1.355]:mode==='mouth'?[lessonStep||options.pair?-.98:.98,5.9,1.535]:mode==='body'?[defaultYaw,1,.87]:options.pair?[.46,3,1.26]:[.46,2.48,1.34];
    [yaw,magnify,pickedTarget]=preset;panY=0;pitch=mode==='ease-throat'?1.32:.055;
    setAppearance();updatePose();schedule();
  }
  function pick(event) {
    if (!ready) return;
    const rect=canvas.getBoundingClientRect();
    mouse.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    ray.setFromCamera(mouse,camera);
    const frontHits=ray.intersectObjects(overlayList,false);
    const first=frontHits[0] || ray.intersectObjects(parts.filter(part=>part.visible),false)[0];
    if (!first) return;
    const anchor=first.object.userData.cueHit;
    if(layers&&anchor&&activeCues.has(anchor)&&onCue){onCue(anchor);return;}
    if(lessonStep||options.pair)return;
    let loc=first.object.userData.location;
    if (!loc) {
      const rel=first.point.y/bodyHeight;
      if (rel>.89) loc='mouth'; else if (rel>.823) loc='larynx';
      else if (rel>.66) loc='ribs'; else if (rel>.61) loc='diaphragm'; else if (rel>.50) loc='abdomen'; else loc='posture';
      if (Math.abs(first.point.x)>.20 && rel<.79) loc='posture';
    }
    choose(loc);
  }
  function syncCamera(){options.onCamera?.({yaw,pitch,magnify,panY,pickedTarget});}
  function zoom(factor) { magnify=['practice-neck','ease-throat'].includes(framing)?bounded(magnify*factor,6,40):bounded(magnify*factor,.78,8);syncCamera();schedule(); }
  const pointers=new Map();
  let gesture=null;
  canvas.addEventListener('contextmenu',event=>event.preventDefault());
  canvas.addEventListener('pointerdown',event=>{
    if (event.button!==0 && event.button!==2 && event.button!==1) return;
    canvas.setPointerCapture(event.pointerId);pointers.set(event.pointerId,[event.clientX,event.clientY]);
    if (pointers.size===1) gesture={startX:event.clientX,startY:event.clientY,moved:false,pan:event.button!==0 || event.shiftKey};
    if (pointers.size===2) { gesture.moved=true; const [a,b]=[...pointers.values()]; gesture.span=Math.hypot(a[0]-b[0],a[1]-b[1]); }
    canvas.classList.add('is-moving');
  });
  canvas.addEventListener('pointermove',event=>{
    const prev=pointers.get(event.pointerId); if (!prev || !gesture) return;
    const dx=event.clientX-prev[0],dy=event.clientY-prev[1];
    pointers.set(event.pointerId,[event.clientX,event.clientY]);
    if (pointers.size>=2) {
      const [a,b]=[...pointers.values()];const span=Math.hypot(a[0]-b[0],a[1]-b[1]);
      if (gesture.span>0 && span>0) zoom(span/gesture.span);
      gesture.span=span;
    } else {
      if (Math.hypot(event.clientX-gesture.startX,event.clientY-gesture.startY)>4) gesture.moved=true;
      if (!gesture.moved) return;
      if (gesture.pan) panY=bounded(panY+dy*bodyHeight/(height*magnify),-.85,.85);
      else { yaw-=dx*.009; pitch=bounded(pitch+dy*.006,-.55,framing==='ease-throat'?1.5:.78); }
      syncCamera();
    }
    schedule();
  });
  function release(event,cancelled=false) {
    if (!pointers.has(event.pointerId)) return;
    if (!cancelled && gesture && !gesture.moved && pointers.size===1) pick(event);
    pointers.delete(event.pointerId);
    if (!pointers.size) { gesture=null;canvas.classList.remove('is-moving'); }
  }
  canvas.addEventListener('pointerup',event=>release(event));
  canvas.addEventListener('pointercancel',event=>release(event,true));
  canvas.addEventListener('wheel',event=>{
    event.preventDefault();const unit=event.deltaMode===1?16:event.deltaMode===2?height:1;
    zoom(Math.exp(-bounded(event.deltaY*unit,-500,500)*.0016));
  },{passive:false});

  async function start() {
    const atlasPromise=Promise.all(['anatomy','respiration'].map(file=>loadAtlas(new URL('./assets/'+file+'.glb',import.meta.url))));
    if (!webgl) {
      const {createSoftwareRenderer}=await import('./viewer-software.js');
      software=createSoftwareRenderer(canvas);resize();
    }
    const [atlas,respiratory]=await atlasPromise;
    const bounds=new T.Box3().setFromObject(atlas);
    atlas.add(respiratory);
    const scale=1.74/(bounds.max.y-bounds.min.y);
    const center=bounds.getCenter(new T.Vector3());
    const normalize=new T.Matrix4().makeScale(scale,scale,scale).multiply(new T.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z));
    const identity = new T.Matrix4(), identityValues = identity.elements;
    function addPart(geometry,kind,region,name,anchor=null) {
      const item=new T.Mesh(geometry,materials.muscle);
      if(kind==='skin')skinMotions.push(bindSkinMotion(name,geometry.attributes.position));
      item.name=name; item.userData.kind=kind; item.userData.location=categoryToRegion[kind] || categoryToRegion[region];
      if(options.pair){
        const move=bindPracticeDeformation(name,geometry);if(move)muscleMotions.push(move);
        const tense=bindOuterTension(name,geometry);if(tense)outerMotions.push(tense);
        muscleInset.add(item);
      }
      item.userData.effortAnchor=anchor || (Object.hasOwn(cueRegions,name)?name:null);
      if(name==='jaw')item.userData.effortAnchor=null;
      geometry.computeBoundingSphere(); scene.add(item);parts.push(item);
      if(kind==='tongue') {
        geometry.computeBoundingBox();
        tongueRest={geometry,positions:geometry.attributes.position.array.slice(),bounds:geometry.boundingBox.clone()};
      }
      if(kind==='diaphragm'){
        const attr=geometry.attributes.position,ys=new Float32Array(attr.count),drops=new Float32Array(attr.count);
        for(let i=0;i<attr.count;i++){ys[i]=attr.getY(i);drops[i]=diaphragmDrop(attr.getX(i),ys[i],attr.getZ(i));}
        diaphragmRest={attr,ys,drops,breath:-1};
      }
      if (anchor || name==='rib_bones'||['lung','trachea','bronchi','tongue','lips','jaw','larynx','diaphragm','abdomen','ribs'].includes(kind)) {
        const copy=new T.Mesh(geometry,materials.muscle);copy.visible=false;copy.userData=item.userData;
        copy.renderOrder=name==='lung'?1:name==='rib_bones'?2:kind==='diaphragm'?4:3;
        overlays.set(item,copy);overlay.add(copy);
      }
    }
    atlas.traverse(part=>{
      if (!part.isMesh) return;
      const kind=['lung','trachea','bronchi'].includes(part.name)?part.name:classify(part);
      const transform=normalize.clone().multiply(part.matrixWorld);
      if (transform.elements.some((v,i)=>Math.abs(v-identityValues[i])>1e-7)) part.geometry.applyMatrix4(transform);
      if (part.name==='folds' && part.geometry.index && part.userData.components?.length===2) {
        const g=part.geometry,pos=g.attributes.position,indices=g.index.array;
        g.computeBoundingBox();
        const groups=part.userData.components.map(([, ,start,count])=>new Set(indices.subarray(start*3,(start+count)*3)));
        const center=group=>Array.from(group).reduce((sum,i)=>sum+pos.getX(i),0)/group.size;
        const left=center(groups[0])<center(groups[1])?0:1;
        const side=new Int8Array(pos.count);
        groups.forEach((group,index)=>group.forEach(i=>{side[i]=index===left?-1:1;}));
        foldRest={geometry:g,original:pos.array.slice(),side,bounds:g.boundingBox.clone()};
      }
      for(const {anchor,geometry} of splitEffortMuscles(part)){
        if(anchor==='posture')addPart(geometry,'posture','posture','postural_support');
        else addPart(geometry,'muscle',anchor==='jawOpen'?'mouth':cueRegions[anchor],'effort-'+anchor,anchor);
      }
      if(options.pair){
        for(const piece of splitPracticeParts(part))addPart(piece.geometry,kind,part.userData.region,piece.name,piece.name==='external-oblique'?'abdomen':null);
      }else if (part.name==='larynx' && part.userData.components?.length && part.geometry.index) {
        const original=part.geometry.index.array, subset=[], ordinary=[];
        const match=/cricothyroid/i;
        for (const [,name,start,count] of part.userData.components) {
          const target = match.test(name) ? subset : ordinary;
          for (let i=3*start; i<3*(start+count); i++) target.push(original[i]);
        }
        if (subset.length && ordinary.length && subset.length+ordinary.length===original.length) {
          const regionGeometry=new T.BufferGeometry();
          regionGeometry.setAttribute('position',part.geometry.attributes.position);
          regionGeometry.setAttribute('normal',part.geometry.attributes.normal);
          regionGeometry.setIndex(subset);part.geometry.setIndex(ordinary);
          addPart(regionGeometry,'larynx','larynx','cricothyroid');
        }
      }
      addPart(part.geometry,kind,part.userData.region,part.name);
    });
    if (!parts.length) throw new Error('Empty anatomy atlas');
    ready=true;status.hidden=true;setAppearance();updatePose();resize();render();onReady?.();
  }
  start().catch(error=>{
    failed=true;status.hidden=false;status.textContent='인체 모형을 불러오지 못했습니다.';
    console.error('3D atlas:',error);
  });
  resize();
  return {
    selectRegion,
    focusRegion,
    frameBody,
    setCamera(pose){({yaw,pitch,magnify,panY,pickedTarget}=pose);schedule();},
    setPairCues(cues){pairCues=cues;lastAppearance='';setAppearance();},
    setLessonStep(step){lessonStep=step;setAppearance();schedule();},
    setOpenCue:effortOverlay.setOpen,
    setEasePose(p,t,load,breath){
      easeLoad=load;easeBreath=breath;
      const changed=phase!==p||progress!==t;
      setVoice(undefined,undefined,p,t);
      if(!changed)updatePose();
    },
    setPracticePose(p,t,rise){
      const changed=phase!==p||progress!==t;
      practiceRise=rise;
      setVoice(undefined,undefined,p,t);
      if(!changed)updatePose();
    },
    setVoiceContext({vowel:v,band:b,phase:p,progress:t,noteLabel:n,pitchHz,stretch,slowing}={}){
      if(n!==undefined)noteLabel=n;
      if(Number.isFinite(slowing)&&slowBy!==slowing){slowBy=slowing;updatePose();}
      if(Number.isFinite(stretch)&&pairStretch!==stretch){pairStretch=stretch;updatePose();}
      if(Number.isFinite(pitchHz)&&frequency!==pitchHz){frequency=pitchHz;lastFoldPose='';updatePose();}
      setVoice(v,b,p,t);setAppearance();
    },
    setVowel(id) {setVoice(id);},
    setView(id) { yaw=id==='side'?Math.PI/2:id==='back'?Math.PI:0; pitch=initialPitch;panY=0;schedule(); },
    zoom,
    reset() { yaw=defaultYaw;pitch=initialPitch;magnify=1;panY=0;schedule(); },
    orbit(radians) { yaw+=radians;syncCamera();schedule(); },
    setPhase(id,t=0) {setVoice(undefined,undefined,id,t);},
    setLayers(enabled) { if(layers!==!!enabled){layers=!!enabled;setAppearance();} }
  };
}
