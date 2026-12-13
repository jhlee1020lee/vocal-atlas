import * as T from './vendor/three.module.min.js';
import {createSoftwareRenderer} from './viewer-software.js?v=relax1';

const oral={a:1,eo:.79,o:.48,u:.25,eu:.18,i:.16,e:.51};
const unit=x=>Math.min(1,Math.max(0,x));
export const aperture=s=>s.open*oral[s.vowel.id]*s.jawScale;

// Bend the chin around the mandibular hinge. Model the opening with curved
// bands instead of a flat stamp: every row follows the dental arch in depth.
// Both the main view and the close-up use this same set of vertices.
export function bindJaw(head,body,base,skins,canvas,material){
  // The atlas splits the skin across the chin. Rotate both copies of the seam.
  const patch=[];
  for(const part of [head,body]){
    const pos=part.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      if(z<-.01||y>1.579||y<1.47)continue;
      const jaw=unit((1.562-y)/.012)*unit((y-1.47)/.04)*unit((z+.01)/.066);
      const lip=unit(1-(x/.034)**2-((y-1.556)/.018)**2)*unit((z-.064)/.02);
      patch.push({i,x,y,z,lip,jaw,pos});
    }
  }
  const face=[body,head],N=48;
  function band(name,color,rows){
    const g=new T.BufferGeometry(),idx=[];
    const p=new T.Float32BufferAttribute(new Float32Array(3*(N+1)*rows),3);
    for(let i=0;i<N;i++)for(let j=1;j<rows;j++){
      const k=i*rows+j;
      idx.push(k,k-1,k+rows,k+rows,k-1,k+rows-1);
    }
    g.setAttribute('position',p);g.setIndex(idx);
    const m=new T.Mesh(g,material(color));
    m.name=name;m.renderOrder=2;m.frustumCulled=false;
    skins.push(m);face.push(m);base.add(m);
    return (i,x,curve)=>{
      for(let j=0;j<rows;j++)p.setXYZ(i*rows+j,x,curve[j][0],curve[j][1]);
      if(i===N){p.needsUpdate=true;g.computeVertexNormals();}
    };
  }
  const upper=band('upper lip',0xc78394,5),lower=band('lower lip',0xe39bad,5);
  const inside=band('mouth',0x261526,2),teeth=band('upper incisors',0xffeed7,3),tongue=band('tongue',0xb35571,3);
  const lens=createSoftwareRenderer(canvas);
  lens.setSize(164,164);
  const ctx=canvas.getContext('2d');
  const camera=new T.OrthographicCamera(-.036,.036,.036,-.036,.01,3);
  camera.position.set(-.105,1.542,1);
  camera.lookAt(0,1.548,.093);
  let last='',seen='',backdrop;
  function pose(s){
    const gap=aperture(s),round=s.open*Number(['o','u'].includes(s.vowel.id));
    const slack=s.jawSlack||0;
    const key=gap.toFixed(3)+'/'+round.toFixed(3)+'/'+slack.toFixed(3);
    if(last===key)return;
    last=key;
    for(const v of patch){
      const angle=.156*(gap+.2*slack*(1-v.lip))*v.jaw,cs=Math.cos(angle),sn=Math.sin(angle);
      const y=v.y-1.578,z=v.z+.012;
      v.pos.setXYZ(v.i,v.x*(1-.27*round*v.lip),1.578+cs*y-sn*z,
        -.012+sn*y+cs*z+(.007*round-.006)*v.lip);
    }
    for(const part of [head,body]){
      part.geometry.attributes.position.needsUpdate=true;
      part.geometry.computeVertexNormals();
    }
    for(let i=0;i<=N;i++){
      const u=2*i/N-1,r=Math.sqrt(1-u*u),x=(.023-.012*round-.0015*gap)*u;
      const arch=1.5565-.005*gap*u*u;
      const top=arch+r*(.00005+.002*gap);
      const bottom=arch-r*(.00005+.016*gap);
      const z=.098+.007*round-.012*u*u*(1-.6*round);
      const zl=z-.006*gap;
      const bow=.0056*r*(1-.25*Math.exp(-u*u*30));
      upper(i,x,[[top,z],[top+.22*bow,z+.002*r],[top+.63*bow,z+.003*r],[top+bow,z+.001*r],[top+1.33*bow,z-.005*r]]);
      lower(i,x,[[bottom-.008*r,zl-.007*r],[bottom-.006*r,zl],[bottom-.004*r,zl+.002*r],[bottom-.002*r,zl+.002*r],[bottom,zl]]);
      inside(i,x,[[bottom,zl-.0001],[top,z-.0001]]);
      const span=unit((.87-Math.abs(u))*3);
      const depth=Math.min(.0035,gap*.006)*span;
      teeth(i,x,[[top-depth,z],[top-depth*.79,z+.0005],[top,z+.0001]]);
      const h=span*r*.005*gap;
      tongue(i,x,[[bottom,zl+.0001],[bottom+h*.7,zl+.0012*gap],[bottom+h,zl+.001*gap]]);
    }
  }
  function magnify(s){
    const nasal=s.hum&&s.flow;
    if((!nasal&&seen===last)||!canvas.offsetWidth)return;
    if(nasal&&backdrop&&!s.open)ctx.putImageData(backdrop,0,0);
    else lens.render(face,[],camera);
    if(nasal&&!backdrop)backdrop=ctx.getImageData(0,0,canvas.width,canvas.height);
    if(!nasal||s.open>0)backdrop=null;
    seen=last;
    if(!nasal)return;
    // Project two streams from the nostrils while the lips stay together.
    seen='';
    ctx.save();
    ctx.scale(canvas.width,canvas.height);
    ctx.lineCap='round';ctx.lineWidth=.022;
    for(const side of [-1,1])for(let j=0;j<3;j++){
      const t=(s.seconds*1.6+j/3)%1;
      const offset=.125*side;
      ctx.strokeStyle='rgba(134,255,236,'+(1-t*t)+')';
      const at=f=>[.5+offset+side*.255*f*f,.098+.35*f];
      ctx.beginPath();ctx.moveTo(...at(Math.max(0,t-.13)));ctx.lineTo(...at(t));ctx.stroke();
    }
    ctx.restore();
  }
  return {pose,magnify};
}
