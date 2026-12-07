import {Vector3} from './vendor/three.module.min.js';

// Positions use the viewer's normalized 1.74 m anatomy space.
const landmarks={
  jaw:[.0491,1.5724,.0318],tongue:[-.0015,1.5525,.0825],lips:[-.0003,1.568,.0978],
  folds:[.0025,1.5014,.019],neck:[.0393,1.508,.0219],shoulder:[.0793,1.4655,-.0451],
  ribs:[.1324,1.2575,.0455],diaphragm:[-.0603,1.2847,.0353],abdomen:[.1283,1.0888,.0193]
};
const kinds={engage:'가볍게 쓰기',release:'힘 빼기',motion:'몸의 움직임'};
const preferredLeft=new Set(['tongue','lips','folds','diaphragm']);
const svgNS='http://www.w3.org/2000/svg';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const oral=new Set(['jaw','tongue','lips']);
export function createEffortOverlay(container,svg,onSelect) {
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
    button.setAttribute('aria-controls','effort-insight');
    button.onclick=()=>onSelect(key);
    return {line,ring,dot,button,place,type,action};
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
      mark.type.textContent=cue.kind==='engage'?'쓰기':cue.kind==='release'?'힘 빼기':'움직임';
      mark.button.setAttribute('aria-label',[place,kinds[cue.kind],cue.action,'자세히 보기'].join(', '));
      mark.button.setAttribute('aria-expanded',String(openAnchor===cue.anchor));
    }
  }
  function draw(camera,width,height,breath){
    if(container.hidden)return;
    const columns=[[],[]];
    for(const [key,m] of marks){
      const jawOpen=key==='jaw'&&m.cue.kind==='engage';
      const middleTongue=key==='tongue'&&m.cue.place==='혀 가운데';
      vector.fromArray(jawOpen?[.0395,1.555,.0426]:middleTongue?[.003,1.5661,.0508]:landmarks[key]);
      if(key==='diaphragm')vector.y-=.014*breath;
      if(key==='ribs')vector.x*=1+.018*breath;
      vector.project(camera);
      const x=(1+vector.x)*width/2,y=(1-vector.y)*height/2;
      const outside=x<0||x>width||y<0||y>height;
      for(const e of [m.button,m.dot,m.ring,m.line])e.style.visibility=outside?'hidden':'visible';
      if(outside)continue;
      const left=preferredLeft.has(key)||(key==='jaw'&&m.cue.kind==='engage')||(key==='shoulder'&&marks.has('neck'));
      columns[left?0:1].push({m,x,y,h:m.button.offsetHeight,w:m.button.offsetWidth,oral:oral.has(key)});
    }
    for(const [side,items] of columns.entries()){
      items.sort((a,b)=>a.y-b.y||Number(b.oral)-Number(a.oral));
      let end=3;
      for(const v of items){
        v.top=Math.max(end,v.y-v.h/2);end=v.top+v.h+5;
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
