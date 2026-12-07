import {Vector3} from './vendor/three.module.min.js';
import {ribWidth,ribLift,diaphragmDrop} from './breath-motion.js';
import {createFoldLens} from './pair-illustrations.js';

// Positions use the viewer's normalized 1.74 m anatomy space.
const landmarks={
  jaw:[.0491,1.5724,.0318],tongue:[-.0015,1.5525,.0825],lips:[-.0003,1.568,.0978],
  folds:[.0025,1.5014,.019],neck:[.0393,1.508,.0219],shoulder:[.0793,1.4655,-.0451],
  ribs:[.1324,1.2575,.0455],diaphragm:[-.0603,1.2847,.0353],abdomen:[.1283,1.0888,.0193]
};
const kinds={engage:'해 볼 동작',release:'힘 빼기',motion:'몸의 움직임'};
const preferredLeft=new Set(['tongue','lips','folds','diaphragm']);
const svgNS='http://www.w3.org/2000/svg';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const oral=new Set(['jaw','tongue','lips']);
export function createEffortOverlay(container,svg,onSelect,detailId='effort-insight',pairSide) {
  const marks=new Map();
  const vector=new Vector3();
  let openAnchor=null;
  function symbol(tag,style){
    const el=document.createElementNS(svgNS,tag);el.setAttribute('class',style);svg.append(el);return el;
  }
  function build(key) {
    const line=symbol('polyline','effort-wire');
    const ring=symbol('circle','effort-ring');ring.setAttribute('r','6');
    const dot=symbol('circle','effort-dot');dot.setAttribute('r','2.4');
    const button=document.createElement('button');button.type='button';button.className='effort-tag';button.dataset.anchor=key;
    const head=document.createElement('span');head.className='effort-head';
    const glyph=document.createElement('i');glyph.setAttribute('aria-hidden','true');
    const place=document.createElement('b'),type=document.createElement('span');head.append(glyph,place,type);
    const action=document.createElement('span');action.className='effort-action';
    button.append(head,action);container.append(button);
    button.setAttribute('aria-controls',detailId);
    button.onclick=()=>onSelect(key);
    const drawLens=key==='folds'&&pairSide?createFoldLens(button,pairSide):null;
    if(pairSide&&!drawLens){
      const short=document.createElement('span');short.className='cue-short';short.setAttribute('aria-hidden','true');
      short.textContent={neck:'목 힘 풀기',shoulder:'어깨 힘 풀기',ribs:'옆구리 넓어짐',abdomen:'옆구리 서서히 좁아짐'}[key]||'';
      if(key==='neck'||key==='shoulder'){
        const lock=document.createElementNS(svgNS,'svg');lock.setAttribute('viewBox','0 0 20 20');
        lock.innerHTML='<path d="M8 9V6a4 4 0 0 1 8 0M5 9h9v8H5z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>';
        short.prepend(lock);
      }
      button.append(short);
    }
    return {line,ring,dot,button,place,type,action,drawLens};
  }
  function setOpen(anchor){
    openAnchor=anchor;
    for(const [key,m] of marks)m.button.setAttribute('aria-expanded',String(openAnchor===key));
  }
  function update(cues,noteLabel){
    const active=new Set(cues.map(c=>c.anchor));
    for(const [key,m] of marks)if(!active.has(key)){
      for(const el of [m.line,m.ring,m.dot,m.button])el.remove();
      marks.delete(key);
    }
    for(const cue of cues){
      const mark=marks.get(cue.anchor)??build(cue.anchor);
      marks.set(cue.anchor,mark);
      mark.cue=cue;
      for(const el of [mark.button,mark.line,mark.ring,mark.dot])el.dataset.kind=cue.kind;
      const place=cue.anchor==='folds'&&noteLabel?cue.place+' '+noteLabel:cue.place;
      mark.place.textContent=place;mark.action.textContent=cue.action;
      mark.type.textContent=cue.kind==='engage'?'해 볼 동작':cue.kind==='release'?'힘 빼기':'움직임';
      mark.button.setAttribute('aria-label',[place,kinds[cue.kind],cue.action,'자세히 보기'].join(', '));
      mark.button.setAttribute('aria-expanded',String(openAnchor===cue.anchor));
    }
  }
  function draw(camera,width,height,breath,blend,pose,lensPose){
    if(container.hidden)return;
    const columns=[[],[]];
    const compact=width<285&&container.parentElement.hasAttribute('data-pair');
    for(const [key,m] of marks){
      const jawOpen=key==='jaw'&&m.cue.kind==='engage';
      const middleTongue=key==='tongue'&&m.cue.place==='혀 가운데';
      vector.fromArray(jawOpen?[.0395,1.555,.0426]:middleTongue?[.003,1.5661,.0508]:landmarks[key]);
      if(key==='diaphragm')vector.y-=breath*diaphragmDrop(vector.x,vector.y,vector.z);
      if(key==='ribs'){vector.x*=ribWidth(breath);vector.y+=ribLift(breath);vector.z*=1+.055*breath;}
      if(key==='abdomen'){vector.x*=1+.041*breath;vector.z*=1+.076*breath;}
      if(key==='jaw')vector.y-=.007*(.28+(pose.opening-.28)*blend);
      if(key==='lips'&&pose.round)vector.z+=.006*blend;
      vector.project(camera);
      const x=(1+vector.x)*width/2,y=(1-vector.y)*height/2;
      const outside=x<0||x>width||y<0||y>height;
      for(const e of [m.button,m.dot,m.ring,m.line])e.style.visibility=outside?'hidden':'visible';
      if(outside)continue;
      if(pairSide&&container.parentElement.dataset.frame==='voice'){
        const lens=Boolean(m.drawLens);
        if(lens)m.drawLens(lensPose.phase,lensPose.gap,lensPose.stretch);
        const w=m.button.offsetWidth,h=m.button.offsetHeight;
        const pad=width<240?4:12;
        const left=lens?pad:width-w-pad;
        const top=lens?pad:clamp(y+(key==='abdomen'||key==='ribs'?12:width<285?6:-h-8),4,height-h-6);
        const guideX=lens?left+w*.75:left+4,guideY=lens?top+h*.57:top+h*.58;
        m.button.style.left=left+'px';m.button.style.top=top+'px';
        m.line.setAttribute('points',x+','+y+' '+guideX+','+guideY);
        for(const circle of [m.ring,m.dot]){circle.setAttribute('cx',x);circle.setAttribute('cy',y);}
        continue;
      }
      if(compact){
        const centerLabel=marks.size===3&&key==='neck';
        const lowLabel=key==='abdomen'||(key==='ribs'&&marks.has('shoulder'))||
          (key==='shoulder'&&marks.has('folds'))||(key==='neck'&&!centerLabel)||(key==='folds'&&marks.has('jaw'));
        const top=lowLabel?height-m.button.offsetHeight-4:centerLabel?height*.49:4;
        const left=centerLabel?4:(width-m.button.offsetWidth)/2;
        const edge=top<y?top+m.button.offsetHeight:top;
        m.button.style.left=left+'px';m.button.style.top=top+'px';
        m.line.setAttribute('points',x+','+y+' '+(left+m.button.offsetWidth*.5)+','+edge);
        for(const circle of [m.ring,m.dot]){circle.setAttribute('cx',x);circle.setAttribute('cy',y);}
        continue;
      }
      const left=preferredLeft.has(key)||(key==='jaw'&&m.cue.kind==='engage')||(key==='shoulder'&&marks.has('neck'));
      const frame=container.parentElement.dataset.frame;
      let labelY=y;
      if(width<500&&frame==='torso'&&['diaphragm','ribs'].includes(key))labelY+=62;
      if(width<500&&frame==='mouth'&&oral.has(key))labelY-=44;
      columns[left?0:1].push({m,x,y,labelY,h:m.button.offsetHeight,w:m.button.offsetWidth,oral:oral.has(key)});
    }
    for(const [side,items] of columns.entries()){
      items.sort((a,b)=>a.labelY-b.labelY||Number(b.oral)-Number(a.oral));
      let end=3;
      for(const v of items){
        v.top=Math.max(end,v.labelY-v.h/2);end=v.top+v.h+5;
      }
      end=height-3;
      for(const v of items.slice().reverse()){
        v.top=Math.max(3,Math.min(v.top,end-v.h));end=v.top-5;
        const gap=clamp(width*.16,50,115);
        const left=side===0?clamp(Math.min(v.x-18-v.w,width/2-gap-v.w),4,width/2-v.w-3):
          clamp(Math.max(v.x+18,width/2+gap),width/2+3,width-4-v.w);
        const middle=v.top+v.h/2, edge=side===0?left+v.w:left;
        v.m.button.style.left=left+'px';v.m.button.style.top=v.top+'px';
        v.m.line.setAttribute('points',[v.x+','+v.y,(edge+(side===0?10:-10))+','+middle,edge+','+middle].join(' '));
        for(const circle of [v.m.ring,v.m.dot]){circle.setAttribute('cx',v.x);circle.setAttribute('cy',v.y);}
      }
    }
  }
  return {update,draw,setOpen};
}
