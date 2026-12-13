import * as T from './vendor/three.module.min.js';
import {loadAtlas} from './viewer-model.js';
import {createSoftwareRenderer} from './viewer-software.js?v=relax1';
import {splitEffortMuscles, splitPracticeParts} from './effort-meshes.js?v=muscle';
import {bindSkinMotion} from './skin-motion.js';
import {bindPracticeDeformation} from './practice-anatomy.js?v=ease';
import {bindOuterTension, createEaseCutaway} from './ease-anatomy.js';
import {diaphragmDrop} from './breath-motion.js?v=body-lens';
import {bindHands} from './studio-hands.js?v=learn1';
import {bindJaw,aperture} from './studio-jaw.js?v=relax1';
import {bindShoulders} from './studio-shoulders.js?v=relax1';
import {bindTouch} from './studio-touch.js?v=relax1';

const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
const xyz = ([x,y,z]) => new T.Vector3(x,y,z);
const airRoutes = [
  [[0,1.565,.202],[0,1.558,.093],[0,1.563,.048],[0,1.55,-.004],[0,1.505,.015],[0,1.44,.002],[0,1.38,-.014]],
  ...[-1,1].flatMap(side=>[1,0,-1].map((branch)=>[
    [0,1.38,-.014],[.043*side,1.348,-.019],[.07*side,1.321+.037*branch,-.023],
    [.094*side,1.31+.082*branch,-.026]
  ]))
].map(points => new T.CatmullRomCurve3(points.map(xyz)).getSpacedPoints(70));
const nasalRoute=new T.CatmullRomCurve3([
  [0,1.563,.245],[0,1.578,.111],[0,1.602,.052],[0,1.581,.002],[0,1.55,-.004],
  [0,1.505,.015],[0,1.44,.002],[0,1.38,-.014]
].map(xyz)).getSpacedPoints(70);

// Positions are in the shared, Y-up BodyParts3D frame. Extract only the
// structures used in this scene. A second body gets its own deformable buffers.
let source;
// One subdivision of the decimated reference surfaces. Keep the open cut at
// the neck fixed so the head and torso meet even after the jaw moves.
function soften(geometry){
  const src=geometry.attributes.position;
  const vertices=Array.from(src.array),faces=[],edges=new Map();
  const neighbors=Array.from({length:src.count},()=>new Set());
  function edge(a,b,opposite){
    const key=Math.min(a,b)*src.count+Math.max(a,b);
    let item=edges.get(key);
    if(!item){
      item={id:vertices.length/3,a,b,opposite};
      neighbors[a].add(b);neighbors[b].add(a);
      for(let j=0;j<3;j++)vertices.push((vertices[3*a+j]+vertices[3*b+j])/2);
      edges.set(key,item);
    }else{
      item.closed=true;
      for(let j=0;j<3;j++)vertices[item.id*3+j]=.75*vertices[item.id*3+j]+.125*(vertices[3*opposite+j]+vertices[3*item.opposite+j]);
    }
    return item.id;
  }
  const index=geometry.index.array;
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2];
    const u=edge(a,b,c),v=edge(b,c,a),w=edge(c,a,b);
    faces.push(a,u,w,b,v,u,c,w,v,u,v,w);
  }
  for(const {a,b,closed} of edges.values())if(!closed){neighbors[a].clear();neighbors[b].clear();}
  neighbors.forEach((list,i)=>{
    if(!list.size)return;
    for(let d=0;d<3;d++){
      let sum=0;
      for(const j of list)sum+=src.array[j*3+d];
      vertices[i*3+d]=.68*vertices[i*3+d]+.32*sum/list.size;
    }
  });
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.deleteAttribute('normal');geometry.setIndex(faces);geometry.computeVertexNormals();
}
async function atlasParts(){
  const roots=await Promise.all(['anatomy','respiration'].map(file=>loadAtlas(new URL('./assets/'+file+'.glb',import.meta.url))));
  const shapes=new Map();
  for(const root of roots)root.traverse(part=>{
    if(!part.isMesh)return;
    for(const {geometry,anchor} of splitEffortMuscles(part))shapes.set('effort-'+anchor,geometry);
    for(const {geometry,name} of splitPracticeParts(part))shapes.set(name,geometry);
    shapes.set(part.name,part.geometry);
  });
  return shapes;
}

// Lighting is evaluated in view space so the anatomical layers remain legible
// from the back and sides. The final color is expressed in display sRGB.
function tissue(color,opacity,edge,striation,software){
  if(software)return new T.MeshBasicMaterial({color,opacity});
  const material=new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(color).convertLinearToSRGB()},alpha:{value:opacity},
      edge:{value:edge},fiber:{value:striation}},
    transparent:true,depthWrite:true,
    vertexShader:`
      varying vec3 n;
      varying vec3 p;
      #ifdef TOUCH
        attribute vec2 touchMask;
        varying vec2 region;
      #endif
      void main(){
        #ifdef TOUCH
          region=touchMask;
        #endif
        n=normalMatrix*normal;
        p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 n;
      varying vec3 p;
      #ifdef TOUCH
        varying vec2 region;
        uniform float reach;
        uniform vec3 shoulder;
      #endif
      uniform vec3 tint;
      uniform float alpha,edge,fiber;
      void main(){
        vec3 N=normalize(n);
        float rim=pow(1.-max(N.z,0.),2.1);
        float key=max(dot(N,normalize(vec3(-.6,.74,.6))),0.);
        float fill=max(dot(N,normalize(vec3(.8,.25,.45))),0.);
        float spec=pow(max(dot(N,normalize(vec3(-.45,.6,1.))),0.),20.);
        float lines=sin(1160.*(abs(p.x)-.85*p.y+.18*p.z)+1.6*sin(p.y*92.));
        vec3 color=tint;
        #ifdef TOUCH
          color=mix(color,vec3(.76,.77,1.),region.x*reach);
          color=mix(color,shoulder,region.y*reach);
        #endif
        vec3 c=color*(.45+.55*key+.23*fill+fiber*.055*lines);
        c+=edge*(vec3(.22,.46,.67)*rim+vec3(.10,.12,.16)*spec);
        c+=edge*vec3(.12,.1,.25)*pow(max(0.,N.x),4.);
        gl_FragColor=vec4(c,alpha);
      }`
  });
  material.color=new T.Color(color);
  material.opacity=opacity;
  return material;
}
const layers=[
  ['skin_body',0x39476e,1,1.0],['skin_head',0x53648b,1,1.05],
  ['lung',0x307c9e,.84,.65],['trachea',0x80dbe3,.95,.5],['bronchi',0x97fce2,1,.35],
  ['rib_bones',0xadc8f0,.38,.65],['abdomen',0x704761,.77,.48,1],
  ['external-oblique',0xff927a,.79,.47,1],['effort-neck',0x63ebd5,.95,.42,1],
  ['effort-jaw',0x72ddcf,.76,.42,1],['thyroid',0x94a2d6,.94,.4],
  ['cricoid',0xd7d5fd,.94,.42],['cricothyroid',0xff959c,1,.45,1],
  ['folds',0xffedcf,1,.26],
  ['diaphragm',0xb79aff,.86,.47]
];
const frames={
  body:[1.342,.86,.64],whole:[.875,1.9,.81],neck:[1.501,.38,.39],
  flank:[1.215,.58,.5],mouth:[1.588,.35,.32],larynx:[1.504,.073,.073]
};
export const defaultPose=focus=>({yaw:{body:-.32,whole:-.22,neck:-.38,mouth:-1.12,flank:-.59,larynx:-1.08}[focus],pitch:focus==='larynx'?.28:.045,zoom:1,pan:0});

function makeRenderer(canvas){
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!context)return {cpu:createSoftwareRenderer(canvas)};
  const gl=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  gl.setClearColor(0,0);
  gl.setPixelRatio(Math.min(devicePixelRatio,2));
  gl.autoClear=false;
  return {gl};
}

export function createBody(host,onMove,onFocus){
  const canvas=host.querySelector('.body-mesh'),ink=host.querySelector('.projection');
  const ctx=ink.getContext('2d');
  const {gl,cpu}=makeRenderer(canvas);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.01,12);
  const base=new T.Scene(),organs=new T.Scene(),skins=[],internals=[],parts={},moves=[];
  const shoulders=[];
  let touch;
  const projected=new T.Vector3();
  let jaw,width=0,height=0,ready=false,queued=false;
  let pose=defaultPose('body'),focus='body',state,previousColor='';
  const focusButtons=Array.from(host.querySelectorAll('[data-spot]'));
  for(const b of focusButtons)b.onclick=()=>onFocus(b.dataset.spot);
  function add(shapes,[name,color,opacity,edge,fiber=0],index){
    const geometry=shapes.get(name).clone();
    if(['skin_head','external-oblique','effort-neck','effort-jaw','rib_bones','diaphragm','abdomen'].includes(name))soften(geometry);
    if(host.id==='tutor'){
      const shrug=bindShoulders(name,geometry);
      if(shrug)shoulders.push(shrug);
      if(name==='skin_body')touch=bindTouch(geometry);
    }
    const mesh=new T.Mesh(geometry,tissue(color,opacity,edge,fiber,cpu));
    if(gl&&geometry.attributes.touchMask){
      mesh.material.defines.TOUCH=1;
      Object.assign(mesh.material.uniforms,{reach:{value:0},shoulder:{value:new T.Color()}});
    }
    mesh.name=name;mesh.renderOrder=index;parts[name]=mesh;
    if(name==='diaphragm'||name==='bronchi'||name==='folds'){
      mesh.onBeforeRender=renderer=>renderer.clearDepth();
      mesh.userData.separateDepth=true;
    }
    if(name.startsWith('skin')){
      skins.push(mesh);base.add(mesh);
      if(name==='skin_head'){
        jaw=bindJaw(mesh,parts.skin_body,base,skins,host.querySelector('.jaw-zoom'),color=>tissue(color,1,.32,0,cpu));
        moves.push(jaw.pose);
      }else{
        const shift=bindSkinMotion(name,geometry.attributes.position);
        const hands=bindHands(geometry);
        const palm=new T.Mesh(hands.surface,tissue(0xb4b9e7,.88,.6,0,cpu));
        palm.name='hands';palm.userData.separateDepth=true;palm.renderOrder=24;
        palm.onBeforeRender=renderer=>renderer.clearDepth();
        organs.add(palm);parts.hands=palm;
        moves.push(s=>{
          shift(s.breath,0,0);
          hands.pose(s.hands?s.reach:0,s.breath);
        });
      }
    }else{
      internals.push(mesh);organs.add(mesh);
      const breathe=bindPracticeDeformation(name==='abdomen'?'external-oblique':name,geometry);
      if(breathe)moves.push(s=>breathe(s.rise,s.breath));
      const tense=bindOuterTension(name,geometry);
      if(tense)moves.push(s=>tense(s.load));
      if(name==='effort-jaw')moves.push(s=>{
        const angle=.103*(aperture(s)+.2*(s.jawSlack||0));
        mesh.rotation.x=angle;
        mesh.position.set(0,1.578*(1-Math.cos(angle))-.012*Math.sin(angle),
          -.012*(1-Math.cos(angle))-1.578*Math.sin(angle));
      });
      if(name==='folds'){
        const pos=geometry.attributes.position,rest=pos.array.slice();
        moves.push(s=>{
          if(focus!=='larynx')return;
          const angle=.31*s.rise,dy=.012,dz=.015;
          const forward=Math.sin(angle)*dy+(Math.cos(angle)-1)*dz;
          const lift=(Math.cos(angle)-1)*dy-Math.sin(angle)*dz;
          const cycle=s.phase==='sound'?Math.sin(s.seconds*s.hz*Math.PI/s.slowBy)**2:0;
          for(let i=0;i<pos.count;i++){
            const x=rest[i*3],y=rest[i*3+1],z=rest[i*3+2];
            const along=clamp((z-.009)/.014,0,1);
            const gap=s.opening*(1-along)*.003+cycle*Math.sin(Math.PI*along)*.0016;
            pos.setXYZ(i,x*(1-.64*along)+Math.sign(x)*gap,y+along*lift,z+along*forward);
          }
          pos.needsUpdate=true;
        });
      }
    }
  }
  function bindBreath(){
    const a=parts.diaphragm.geometry.attributes.position,rest=a.array.slice();
    const drops=Float32Array.from({length:a.count},(_,i)=>diaphragmDrop(a.getX(i),a.getY(i),a.getZ(i)));
    let last=-1;
    moves.push(s=>{
      const b=s.breath;
      if(b===last)return;
      last=b;
      for(let i=0;i<a.count;i++){
        a.setXYZ(i,rest[i*3]*(1+.09*b),rest[i*3+1]-drops[i]*b,rest[i*3+2]*(1+.06*b));
      }
      a.needsUpdate=true;
      parts.diaphragm.geometry.computeVertexNormals();
      for(const name of ['lung','rib_bones','bronchi']){
        const mesh=parts[name];
        const extension=name==='rib_bones'?0:.15*b;
        mesh.scale.set(1+.09*b,1+extension,1+.076*b);
        mesh.position.y=.013*b-1.453*extension;
      }
    });
  }
  function position(){
    const [center,span,minWidth]=pose.frame||frames[focus];
    const half=Math.max(span,minWidth*height/width)*.5/pose.zoom;
    const wide=half*width/height;
    const aim=new T.Vector3(0,center+pose.pan,pose.frame?pose.frame[3]:focus==='mouth'?.04:focus==='larynx'?.013:0);
    camera.position.set(3*Math.sin(pose.yaw)*Math.cos(pose.pitch),3*Math.sin(pose.pitch),3*Math.cos(pose.yaw)*Math.cos(pose.pitch)).add(aim);
    camera.lookAt(aim);
    Object.assign(camera,{left:-wide,right:wide,top:half,bottom:-half});
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
  }
  function project(point){
    projected.copy(point).project(camera);
    return [(1+projected.x)*width*.5,(1-projected.y)*height*.5];
  }
  function air(){
    if(!state.flow||!state.movingAir||focus==='larynx'||focus==='whole'&&width<250)return;
    const direction=state.phase==='inhale'?1:-1;
    const ratio=clamp(height/570,.65,1.6)*(focus==='whole'?.65:1);
    ctx.save();ctx.lineCap='round';ctx.globalCompositeOperation='lighter';
    for(const [i,route] of airRoutes.entries()){
      if(state.lesson&&!state.inside&&i)continue;
      const screen=(!i&&state.hum?nasalRoute:route).map((v,k)=>{
        if(i||state.hum||k>20)return project(v);
        return project(v.clone().add(new T.Vector3(0,-.008*aperture(state)*Math.min(1,(20-k)/6),0)));
      });
      const count=i?3:state.hum?12:8;
      for(let j=0;j<count;j++){
        const step=(state.travel*(i?1.65:1)+j/count)%1;
        const tip=direction===1?step:1-step;
        const k=clamp(Math.round(tip*70),0,70);
        if(state.lesson&&!state.inside&&k>24)continue;
        const [x,y]=screen[k], [a,b]=screen[clamp(k-direction*(i?10:5),0,70)];
        const gradient=ctx.createLinearGradient(a,b,x,y);
        gradient.addColorStop(0,'rgba(72,244,241,0)');gradient.addColorStop(1,'rgba(117,255,235,.93)');
        ctx.strokeStyle=gradient;ctx.lineWidth=(i?1.75:state.hum?4:2.4)*ratio;
        ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(x,y);ctx.stroke();
        ctx.shadowColor='#39f1dd';ctx.shadowBlur=9;
        ctx.fillStyle='#b3fff5';ctx.beginPath();ctx.arc(x,y,(i?1.25:2.15)*ratio,0,2*Math.PI);ctx.fill();
        ctx.shadowBlur=0;
      }
    }
    ctx.restore();
  }
  function annotate(){
    ctx.clearRect(0,0,width,height);
    air();
    if(!state.labels)return;
    const box=host.getBoundingClientRect(),b=state.breath;
    const points={
      mouth:[0,1.557-.007*aperture(state),.096],neck:[-.008,1.502,.032],
      flank:[.124*(1+.13*b),1.169+.016*b,.056],
      diaphragm:[-.064,1.256-.027*b,.084],outer:[.042,1.488,.019],
      larynx:[-.009,1.49-.001*state.rise,.013]
    };
    if(focus==='larynx')points.neck=[0,1.501-.002*state.rise,.016];
    for(const button of focusButtons){
      if(!button.offsetWidth||getComputedStyle(button).visibility==='hidden')continue;
      const spot=button.dataset.spot;
      const [x,y]=project(xyz(points[spot]));
      const bounds=button.getBoundingClientRect();
      const isLeft=bounds.left+bounds.width/2<box.left+box.width/2;
      const start=(isLeft?bounds.right:bounds.left)-box.left;
      const endY=bounds.top-box.top+Math.min(bounds.width/2,bounds.height/2);
      const tone=getComputedStyle(button).getPropertyValue('--accent').trim();
      if(x<0||x>width||y<0||y>height)continue;
      ctx.save();ctx.strokeStyle=tone;ctx.fillStyle=tone;
      ctx.globalAlpha=.65;ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(start,endY);ctx.lineTo(start+(x-start)*.38,endY);ctx.lineTo(x,y);ctx.stroke();
      if(spot!=='mouth'){
        ctx.globalAlpha=.98;ctx.beginPath();ctx.arc(x,y,3.4,0,Math.PI*2);ctx.fill();
        ctx.globalAlpha=.56;ctx.beginPath();ctx.arc(x,y,6.8,0,Math.PI*2);ctx.stroke();
      }
      ctx.restore();
    }
  }
  function render(){
    queued=false;
    if(!ready||!width||!height||!state||!host.offsetWidth)return;
    position();
    const colorKey=[state.load.toFixed(2),state.breath.toFixed(2),focus,state.inside,state.lesson,state.neutral].join('/');
    if(previousColor!==colorKey){
      previousColor=colorKey;
      for(const skin of skins)skin.visible=focus!=='larynx';
      for(const mesh of internals){
        const isNeck=['thyroid','cricoid','cricothyroid'].includes(mesh.name);
        if(focus==='larynx')mesh.visible=isNeck||mesh.name==='folds';
        else if(isNeck)mesh.visible=focus==='neck';
        else if(mesh.name==='folds')mesh.visible=false;
        else mesh.visible=(state.inside&&focus!=='mouth')||['effort-jaw','effort-neck','external-oblique'].includes(mesh.name);
        if(mesh.name==='thyroid'){
          mesh.material.opacity=focus==='larynx'?.54:.94;
          if(gl)mesh.material.uniforms.alpha.value=mesh.material.opacity;
        }
        if(['effort-neck','effort-jaw','external-oblique'].includes(mesh.name)){
          const side=mesh.name==='external-oblique';
          const color=mesh.material.color;
          color.set(side?0xff976e:0x59e4ce).lerp(new T.Color(side?0xff657a:0xff626f),state.load);
          if(state.neutral&&!side)color.set(0xc1b9ff);
          if(gl)mesh.material.uniforms.tint.value.copy(color).convertLinearToSRGB();
        }
        if(!state.inside&&mesh.name==='external-oblique'&&focus==='neck')mesh.visible=false;
        if(state.lesson){
          const ribs=mesh.name==='rib_bones',side=mesh.name==='external-oblique';
          // Keep the back of the jaw from projecting over the singer's lips.
          if(state.lesson==='contrast')mesh.visible=isNeck||mesh.name==='effort-neck';
          else if(!state.inside)mesh.visible=['breathing','together'].includes(state.lesson)&&(side||ribs);
          if(ribs||side){
            const clear=state.inside;
            const intensity=state.lesson==='together'?.62:1;
            const alpha=clear?(ribs?.38:.79):intensity*((ribs?.37:.42)+.32*state.breath);
            mesh.material.color.set(clear?(ribs?0xadc8f0:0xff976e):(ribs?0xa1dbee:0x49d9c8));
            mesh.material.opacity=alpha;
            if(gl){
              mesh.material.uniforms.tint.value.copy(mesh.material.color).convertLinearToSRGB();
              mesh.material.uniforms.alpha.value=alpha;
            }
          }
        }
      }
    }
    // The skin is shared by all poses. Unwind the last frame in reverse
    // order before running the cached breath, jaw and arm updates again.
    touch?.reset();
    for(const shrug of shoulders)shrug.reset();
    for(const move of moves)move(state);
    if(state.lift)for(const shrug of shoulders)shrug(state.lift);
    if(state.touch)touch(state.touch,state.lift);
    if(touch){
      const skin=parts.skin_body,reach=state.shoulderCue||Math.min((state.touch||0)*2,1);
      const lift=state.lift||0,r=.31+.69*lift,g=.85-.22*lift,b=.76-.31*lift;
      if(gl){
        skin.material.uniforms.reach.value=reach;
        skin.material.uniforms.shoulder.value.setRGB(r,g,b);
      }else skin.userData.touch=reach?{reach,r,g,b}:null;
    }
    parts.hands.visible=state.hands&&state.reach>.7&&Math.cos(pose.yaw)>-.24;
    base.updateMatrixWorld();organs.updateMatrixWorld();
    if(gl){
      gl.clear();gl.render(base,camera);
      gl.clearDepth();gl.render(organs,camera);
    }else cpu.render(skins,[...internals,parts.hands].filter(m=>m.visible),camera);
    jaw.magnify(state);annotate();
  }
  function schedule(){
    if(!queued){queued=true;requestAnimationFrame(render);}
  }
  function resize(){
    width=host.clientWidth;height=host.clientHeight;
    if(!width||!height)return;
    if(gl)gl.setSize(width,height,false);
    else cpu.setSize(width,height);
    const dpr=Math.min(devicePixelRatio,2);
    ink.width=width*dpr;ink.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
    schedule();
  }
  function zoom(by){onMove({...pose,zoom:clamp(pose.zoom*by,.66,3.5)});}
  const pointers=new Map();
  const distance=()=>{
    const [p,q]=Array.from(pointers.values());
    return Math.hypot(p.x-q.x,p.y-q.y);
  };
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  };
  canvas.onpointermove=e=>{
    const last=pointers.get(e.pointerId);
    if(!last)return;
    const before=pointers.size===2?distance():0;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(before>0){zoom(distance()/before);return;}
    const dx=e.clientX-last.x,dy=e.clientY-last.y;
    onMove({...pose,yaw:pose.yaw-dx*.009,pitch:clamp(pose.pitch+dy*.006,-.8,.8)});
  };
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>pointers.delete(e.pointerId);
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-300,300)*.0016));};
  canvas.onkeydown=e=>{
    if(e.key==='Home')onMove(defaultPose(focus));
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight')onMove({...pose,yaw:pose.yaw+(e.key==='ArrowLeft'?-1:1)*.26});
    else if(['+','=','-'].includes(e.key))zoom(e.key==='-'?.8:1.25);
    else return;
    e.preventDefault();
  };
  const observer=new ResizeObserver(resize);observer.observe(host);
  source??=atlasParts();
  source.then(shapes=>{
    layers.forEach((spec,i)=>add(shapes,spec,i));
    bindBreath();ready=true;resize();
    host.dataset.ready=cpu?'cpu':'webgl';
  }).catch(error=>{
    console.error(error);source=null;
    host.querySelector('.loading').textContent='모형을 불러오지 못했어요. 새로고침해 주세요.';
  });
  return {
    update(next,newFocus,view){
      state=next;focus=newFocus;pose=view;schedule();
    },
    zoom,resize
  };
}

// A magnified superior view. The same slowed time base drives both sides.
// Fold elongation is illustrative and intentionally exaggerated for comparison.
export function createFolds(canvas){
  const renderer=createSoftwareRenderer(canvas);
  const {parts,pose}=createEaseCutaway();
  const camera=new T.OrthographicCamera(-.022,.022,.022,-.022,.01,4);
  camera.position.set(0,2.5,.028);camera.lookAt(0,1.502,.02);
  let last='',size=0;
  return s=>{
    const wanted=Math.min(405,Math.round(canvas.clientWidth*1.85));
    if(!wanted)return;
    const gap=s.phase==='sound'?(.5-.5*Math.cos(s.seconds*s.hz*2*Math.PI/s.slowBy)):.08;
    const key=[s.load,s.rise,s.opening,gap].map(x=>x.toFixed(3)).join('/');
    if(size!==wanted){size=wanted;renderer.setSize(size,size);}
    else if(key===last)return;
    last=key;
    pose(s.load,s.opening,gap);
    for(const part of parts){
      if(['vestibular','true-fold'].includes(part.name)){
        const stretch=.81+.39*s.rise;
        part.scale.z=stretch;part.position.z=.02*(1-stretch);
        if(part.name==='true-fold'){
          part.scale.x=1.18-.36*s.rise;
          part.material.color.set(0xfff4de);
        }else part.material.color.set(0xde798c);
      }
      part.updateMatrixWorld();
    }
    renderer.render(parts,[],camera);
  };
}
