import {Vector3} from './vendor/three.module.min.js';

// Smooth illustrative excursion, not a measurement of a singer.
export function expansion(phase, t) {
  const smooth=t*t*(3-2*t);
  return phase==='inhale'?smooth:phase==='sound'?1-smooth:0;
}
export const ribWidth=b=>1+.085*b;
export const ribLift=b=>.013*b;
export function diaphragmDrop(x,y,z) {
  // Keep the lower attachments relatively still while the dome flattens.
  const top=Math.max(0,Math.min(1,(y-1.16)/.105));
  const core=Math.max(0,1-(x/.149)**2-((z-.019)/.151)**2);
  return .041*top*(.26+.74*core);
}
export function oralBlend(phase,t) {
  if(phase==='sound')return Math.min(1,.55+t*8);
  if(phase==='inhale')return .55*Math.max(0,(t-.83)/.17);
  if(phase==='rest')return Math.max(0,1-t*5);
  return 1;
}

const NS='http://www.w3.org/2000/svg';
const cap=[[-.121,1.238,.03],[-.10,1.269,.03],[-.06,1.285,.03],[0,1.273,.03],[.06,1.265,.03],[.103,1.25,.03],[.121,1.225,.03]];
function element(tag,css,parent){
  const el=document.createElementNS(NS,tag);el.setAttribute('class',css);parent.append(el);return el;
}
export function foldGap(phase,t,frequency,slowBy=300){
  if(phase==='inhale')return 1;
  if(phase==='sound')return .3*(1-Math.cos(2*Math.PI*(4*t)*frequency/slowBy));
  return .5;
}
export function createFoldInset(container){
  const card=document.createElement('div');card.className='fold-inset';card.hidden=true;
  const label=document.createElement('strong');label.textContent='위에서 본 성대';
  const svg=element('svg','fold-figure',card);svg.setAttribute('viewBox','0 0 92 70');
  svg.setAttribute('aria-hidden','true');
  const folds=[element('path','fold-edge',svg),element('path','fold-edge',svg)];
  const caption=document.createElement('span');card.prepend(label);card.append(caption);container.append(card);
  let previous='';
  return function draw(phase,t,visible,frequency){
    card.hidden=!visible;if(!visible)return;
    const gap=foldGap(phase,t,frequency)*15;
    const shape=[phase,gap.toFixed(1)].join('/');
    if(previous===shape)return;previous=shape;
    folds.forEach((p,i)=>{
      const side=i?1:-1;
      p.setAttribute('d',`M46 8 Q${46+side*(gap*.45)} 31 ${46+side*gap} 57 Q${46+side*(gap+5)} 65 ${46+side*(gap+11)} 56 Q${46+side*(gap+14)} 38 46 8Z`);
    });
    caption.textContent=phase==='sound'?'진동을 1/300 속도로':phase==='inhale'?'숨길이 열려요':'편안한 숨길';
  };
}
export function createMotionArrows(svg){
  const group=element('g','motion-vectors',svg);
  const reference=element('path','dome-rest',group);
  const moving=element('path','dome-now',group);
  const touches=[-1,1].map(()=>{
    const g=element('g','touch-zone',group);
    const pad=element('ellipse','touch-pad',g);
    pad.setAttribute('rx','10');pad.setAttribute('ry','15');
    const print=element('path','touch-print',g);
    print.setAttribute('d','M-6 2 Q-7 -8 0 -9 Q8 -8 6 3 M-3 5 Q-5 -5 0 -6 Q5 -6 3 2 Q2 6 4 8 M0 7 Q-2 1 0 -2');
    const palm=element('path','lesson-palm',g);
    palm.setAttribute('d','M-7 2 L-8 -8 Q-8 -11 -6 -10 L-4 -3 L-5 -12 Q-5 -15 -2 -14 L0 -4 L0 -14 Q1 -17 3 -14 L4 -4 L5 -11 Q6 -14 8 -11 L8 0 L11 -3 Q14 -4 14 -1 L11 6 Q9 14 2 15 Q-3 16 -6 10 L-11 4 Q-12 1 -10 1 Z');
    return g;
  });
  const labels=['rib-left','rib-right','dome','oral'];
  const arrows=labels.map(label=>{
    const el=element('g','motion-vector',group);el.dataset.structure=label;
    return {el,shaft:element('path','vector-line',el),head:element('path','vector-head',el)};
  });
  const tmp=new Vector3();
  function at(xyz,camera,w,h){tmp.fromArray(xyz).project(camera);return [(tmp.x+1)*w/2,(1-tmp.y)*h/2];}
  function drawArrow(arrow,from,to,cam,w,h){
    const [x,y]=at(from,cam,w,h),[u,v]=at(to,cam,w,h);
    const length=Math.hypot(u-x,v-y);
    arrow.el.style.display=length<3?'none':'';
    if(length<3)return;
    const dx=(u-x)/length,dy=(v-y)/length;
    const size=Math.min(8,length*.48);
    arrow.shaft.setAttribute('d','M'+x+' '+y+'L'+u+' '+v);
    arrow.head.setAttribute('d','M'+(u-size*dx+size*.6*dy)+' '+(v-size*dy-size*.6*dx)+'L'+u+' '+v+'L'+(u-size*dx-size*.6*dy)+' '+(v-size*dy+size*.6*dx));
  }
  return function draw(camera,w,h,phase,t,band,vowel,enabled,framing){
    const active=enabled&&band!=='outside'&&(phase==='inhale'||phase==='sound');
    group.style.display=active?'':'none';
    if(!active)return;
    const b=expansion(phase,t), inhale=phase==='inhale';
    const lateral=camera.matrixWorld.elements[8];
    touches.forEach((g,i)=>{
      const side=i?1:-1;
      g.style.display=framing==='torso'&&side*lateral>-.68?'':'none';
      const [x,y]=at([side*.146*ribWidth(b),1.22+ribLift(b),.042],camera,w,h);
      g.setAttribute('transform',`translate(${x} ${y}) rotate(${side*10}) scale(${-side} 1)`);
    });
    const curve=factor=>{
      const p=cap.map(([x,y,z])=>at([x,y-factor*diaphragmDrop(x,y,z),z],camera,w,h));
      let d='M'+p[0].join(' ');
      for(let i=1;i<p.length-1;i++)d+='Q'+p[i].join(' ')+' '+[(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2].join(' ');
      return d+'T'+p.at(-1).join(' ');
    };
    reference.setAttribute('d',curve(inhale?0:1));moving.setAttribute('d',curve(b));
    // Arrows indicate directions. Their lengths are enlarged for readability.
    [-1,1].forEach((side,i)=>{
      const x=side*(.155+.014*b),y=1.269+ribLift(b);
      const near=[x,y,.038],far=[x+side*.055,y+.021,.038];
      drawArrow(arrows[i],inhale?near:far,inhale?far:near,camera,w,h);
    });
    const y=1.27-b*.035;
    drawArrow(arrows[2],[0,y,.068],[0,y+(inhale?-.049:.049),.068],camera,w,h);
    if(!inhale){
      const delta={a:[0,-.035,.009],eo:[0,-.024,.008],i:[0,.026,.019],e:[0,.017,.014],eu:[0,.022,0],u:[0,0,.036],o:[0,0,.029]}[vowel];
      const base=['o','u'].includes(vowel)?[0,1.565,.098]:['a','eo'].includes(vowel)?[.032,1.552,.067]:[.008,1.555,.066];
      drawArrow(arrows[3],base,base.map((v,i)=>v+delta[i]),camera,w,h);
    }else arrows[3].el.style.display='none';
  };
}
