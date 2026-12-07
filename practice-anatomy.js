import {Mesh,MeshBasicMaterial,OrthographicCamera,Vector3} from './vendor/three.module.min.js';
import {createSoftwareRenderer} from './viewer-software.js';

const clamp=v=>Math.max(0,Math.min(1,v));
export const larynxColors={thyroid:0x99b9c3,cricoid:0xe5d5bc,cricothyroid:0xe88069,folds:0xf6dfd7};

// Qualitative motion about the cricothyroid joint in normalized atlas space.
// The inferior muscle attachment and the pelvic end of the obliques stay put.
export function bindPracticeDeformation(name,geometry){
  if(!['thyroid','cricothyroid','external-oblique'].includes(name))return null;
  const pos=geometry.attributes.position,rest=pos.array.slice();
  let previous=0;
  return (rise,breath)=>{
    const amount=name==='external-oblique'?breath:rise;
    if(amount===previous)return;previous=amount;
    for(let i=0;i<pos.count;i++){
      const x=rest[i*3],y=rest[i*3+1],z=rest[i*3+2];
      if(name==='external-oblique'){
        const height=clamp((y-.916)/.34),lateral=clamp(Math.abs(x)/.12);
        const b=amount*height;
        pos.setXYZ(i,x*(1+.17*b*lateral),y+.021*b,z*(1+.096*b));
      }else{
        const mobile=name==='thyroid'?1:clamp((y-1.485)/.010);
        const angle=.31*amount*mobile,dy=y-1.489,dz=z-.008;
        pos.setXYZ(i,x,1.489+Math.cos(angle)*dy-Math.sin(angle)*dz,.008+Math.sin(angle)*dy+Math.cos(angle)*dz);
      }
    }
    pos.needsUpdate=true;geometry.computeVertexNormals();
  };
}

// Use the very same posed 3D meshes in the magnifier, also on devices without WebGL.
export function createLarynxWindow(surface,onZoom,cutaway){
  const button=document.createElement('button');button.type='button';button.className='muscle-inset';button.hidden=true;
  button.setAttribute('aria-label','목 안 근육 확대');
  const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');
  const label=document.createElement('span');label.textContent='목 안 확대';button.append(canvas,label);surface.append(button);
  button.onclick=onZoom;
  const renderer=createSoftwareRenderer(canvas);
  renderer.setSize(160,130);
  const camera=new OrthographicCamera(-.029,.029,.0236,-.0236,.01,2);
  const center=new Vector3(0,1.504,.017);
  const tissues=[];
  const insetFolds=cutaway.parts.map(part=>part.clone());
  let last='';
  function add(part){
    if(!Object.hasOwn(larynxColors,part.name))return;
    const mesh=new Mesh(part.geometry,new MeshBasicMaterial({color:larynxColors[part.name]}));
    tissues.push({part,mesh});
  }
  const meshes=()=>tissues.map(t=>t.mesh);
  function draw(visible,yaw,pitch,rise,phase,t,ease=false,load=0){
    button.hidden=!visible;if(!visible)return;
    const key=[ease,yaw,pitch,rise.toFixed(3),load.toFixed(2),phase,Math.round(t*(ease?80:18))].join('/');
    if(key===last)return;last=key;
    const heading=ease?yaw:yaw+.44,elevation=ease?1.34:pitch-.18;
    center.set(0,ease?1.502:1.504,ease?.020:.017);
    camera.zoom=ease?1.23:1;
    camera.position.set(Math.sin(heading)*Math.cos(elevation),Math.sin(elevation),Math.cos(heading)*Math.cos(elevation)).add(center);
    camera.lookAt(center);camera.updateProjectionMatrix();
    if(ease){
      insetFolds.forEach((m,i)=>{m.visible=true;m.matrixWorld.copy(cutaway.parts[i].matrixWorld);});
      renderer.render(insetFolds,[],camera);return;
    }
    for(const {part,mesh} of tissues){
      mesh.position.copy(part.position);mesh.scale.copy(part.scale);mesh.updateMatrixWorld(true);
    }
    renderer.render(meshes(),[],camera);
  }
  return {add,draw};
}
