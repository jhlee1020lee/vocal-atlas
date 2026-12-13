import {Matrix4,Quaternion,Vector3,BufferAttribute} from './vendor/three.module.min.js';
import {shoulderOffset} from './studio-shoulders.js?v=relax1';

const vec=(x,y,z)=>new Vector3(x,y,z);
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};

// The resting scan looks toward +Z. Its right hand is on the -X side.
const shoulder=vec(-.183,1.405,-.012), elbow=vec(-.230,1.107,-.040), wrist=vec(-.265,.894,.008);
const wristEnd=vec(.076,1.422,.090);
const arm=elbow.clone().sub(shoulder),fore=wrist.clone().sub(elbow);
const upperLength=arm.length(),lowerLength=fore.length();
const upperDir=arm.clone().normalize(),lowerDir=fore.clone().normalize();
const upperSlope=arm.clone().divideScalar(arm.y),lowerSlope=fore.clone().divideScalar(fore.y);
const downHand=vec(-.10,-.905,.414).normalize();
const acrossHand=vec(1,0,0).addScaledVector(downHand,-downHand.x).normalize();
const palmNormal=downHand.clone().cross(acrossHand).normalize();
const handAxis=vec(.68,.29,-.72).normalize();
const palmFacing=vec(0,-1,-.20);
palmFacing.addScaledVector(handAxis,-palmFacing.dot(handAxis)).normalize();
const acrossTarget=palmFacing.clone().cross(handAxis).normalize();
const handRotation=new Quaternion().setFromRotationMatrix(
  new Matrix4().makeBasis(acrossTarget,palmFacing,handAxis)
    .multiply(new Matrix4().makeBasis(acrossHand,palmNormal,downHand).transpose())
);
const restAxis=wrist.clone().sub(shoulder).normalize();
const restPole=arm.clone().addScaledVector(restAxis,-arm.dot(restAxis)).normalize();
const sidePole=vec(-.85,-.22,.48).normalize(),endPole=vec(-.26,-.63,.82).normalize();

// Just below the armpit the arm and trunk are two separate surfaces even
// where their X coordinates overlap. Above that slice, smooth the attachment
// along connected skin edges to carry the pectoral and deltoid continuously.
function armWeights(geometry){
  const p=geometry.attributes.position,idx=geometry.index.array;
  const neighbors=Array.from({length:p.count},()=>new Set());
  for(let k=0;k<idx.length;k+=3){
    const a=idx[k],b=idx[k+1],c=idx[k+2];
    neighbors[a].add(b).add(c);neighbors[b].add(a).add(c);neighbors[c].add(a).add(b);
  }
  let weights=new Float32Array(p.count),next=new Float32Array(p.count);
  const stack=[],transition=[];
  for(let i=0;i<p.count;i++){
    const x=-p.getX(i),y=p.getY(i);
    if(y<1.198&&y>.71&&x>.225){weights[i]=1;stack.push(i);}
  }
  while(stack.length){
    const i=stack.pop();
    for(const j of neighbors[i])if(!weights[j]&&p.getY(j)<1.198){weights[j]=1;stack.push(j);}
  }
  for(let i=0;i<p.count;i++){
    const x=-p.getX(i),y=p.getY(i);
    if(y<1.198||y>1.493||x<.095)continue;
    if(y<1.30&&x>.209){weights[i]=1;continue;}
    weights[i]=smooth((x-.105)/.102)*smooth((1.495-y)/.10);
    transition.push(i);
  }
  next.set(weights);
  for(let iter=0;iter<44;iter++){
    for(const i of transition){
      let sum=0;
      for(const j of neighbors[i])sum+=weights[j];
      next[i]=neighbors[i].size ? .28*weights[i]+.72*sum/neighbors[i].size : weights[i];
    }
    [weights,next]=[next,weights];
  }
  return weights;
}

// Record the upper skin surface under the palm. The shoulder slopes away
// differently under the index and little fingers in this particular scan.
function shoulderSurface(geometry) {
  const pos=geometry.attributes.position.array,idx=geometry.index.array,triangles=[];
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
    if(Math.min(pos[a+1],pos[b+1],pos[c+1])<1.305 || Math.min(pos[a],pos[b],pos[c])<.054 ||
        Math.max(pos[a],pos[b],pos[c])>.252 || Math.max(pos[a+1],pos[b+1],pos[c+1])>1.515)continue;
    const ux=pos[b]-pos[a],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vz=pos[c+2]-pos[a+2];
    const det=ux*vz-uz*vx;
    if(Math.abs(det)>1e-9)triangles.push({x:pos[a],y:pos[a+1],z:pos[a+2],ux,uz,vx,vz,uy:pos[b+1]-pos[a+1],vy:pos[c+1]-pos[a+1],det});
  }
  return (x,z)=>{
    let height=-Infinity;
    for(const t of triangles){
      const px=x-t.x,pz=z-t.z,u=(px*t.vz-pz*t.vx)/t.det,v=(t.ux*pz-t.uz*px)/t.det;
      if(u>=-.0001 && v>=-.0001 && u+v<=1.0001)height=Math.max(height,t.y+u*t.uy+v*t.vy);
    }
    return height;
  };
}

export function bindTouch(geometry) {
  const pos=geometry.attributes.position,normal=geometry.attributes.normal;
  const surface=shoulderSurface(geometry),weights=armWeights(geometry),vertices=[],sLift=shoulderOffset(shoulder.x,shoulder.y,shoulder.z);
  // Sample the ridge where it is continuous. The forward slope of the
  // closed scan folds back under itself and cannot serve as a height map.
  const ridgeIn=surface(.10,-.05),ridgeOut=surface(.20,-.05);
  // The mask follows the right hand and both shoulders as the skin moves.
  const marks=new Float32Array(pos.count*2);
  geometry.setAttribute('touchMask',new BufferAttribute(marks,2));
  const wLift=shoulderOffset(.15,1.465,-.035);
  for(let i=0;i<pos.count;i++){
    const weight=weights[i],x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    marks[i*2]=weight*smooth((1.028-y)/.16);
    marks[i*2+1]=smooth((y-1.315)/.115)*smooth((Math.abs(x)-.038)/.055)*smooth((1.51-y)/.043);
    // The scan also has an inward-facing pectoral surface. Set it back as the
    // arm draws the outer chest forward, including at the armpit crease.
    const inward=normal.getX(i)*x+normal.getZ(i)*(z+.035);
    const chestInset=.019*smooth((-inward-.025)/.063)*smooth((z-.016)/.041)*
      smooth((-.022-x)/.045)*smooth((x+.195)/.046)*smooth((y-1.18)/.062)*smooth((1.445-y)/.055);
    if(weight<.001&&!chestInset)continue;
    const source=vec(x,y,z),ey=y-elbow.y,axis=(ey>0?upperSlope:lowerSlope).clone().multiplyScalar(ey);
    const radial=source.clone().sub(elbow).sub(axis);
    const bendRadius=.077,joint=clamp(.5-ey/(2*bendRadius));
    const above=Math.max(ey-bendRadius,0)+bendRadius*(1-joint)**2;
    const rounding=upperSlope.clone().multiplyScalar(above).addScaledVector(lowerSlope,ey-above).sub(axis);
    const wristOffset=source.clone().sub(wrist),u=wristOffset.dot(downHand);
    const width=wristOffset.dot(acrossHand),thickness=wristOffset.dot(palmNormal);
    const finger=clamp(u/.185),handMix=smooth((.929-y)/.058);
    const target=wristEnd.clone();
    target.x+=.60*u+acrossTarget.x*width+palmFacing.x*thickness;
    target.z-=.79*u-acrossTarget.z*width-palmFacing.z*thickness;
    target.y+=.032*Math.sin(Math.PI*.83*finger)-.011*finger+acrossTarget.y*width+palmFacing.y*thickness;
    if(handMix>0&&Number.isFinite(ridgeIn)&&Number.isFinite(ridgeOut)){
      const ridge=ridgeIn+(ridgeOut-ridgeIn)*(target.x-.10)/.10;
      const height=ridge-10*(target.z+.045)**2-3*Math.max(0,target.x-.18)**2;
      // Account for the natural curl already present in the scan's knuckles.
      const pad=.012-.018*Math.exp(-((u-.13)**2)/.002);
      const delta=height+.002+pad-thickness-target.y;
      target.y+=Math.max(-.008,Math.min(.008,delta))*smooth((u-.03)/.065);
    }
    const palmCorrection=target.sub(wristEnd).sub(wristOffset.clone().applyQuaternion(handRotation));
    const follow=smooth((1.44-y)/.52);
    // Fingers share a single shoulder frame so that the thin webbing cannot
    // stretch between slightly different skin samples during the shrug.
    const lift=vec(...sLift).lerp(vec(...wLift),follow);
    const isInside=vec(normal.getX(i),normal.getY(i),normal.getZ(i)).dot(radial)<0;
    const inset=isInside?.009*smooth((y-.875)/.06)*smooth((1.38-y)/.13):0;
    vertices.push({i,source,weight,ey,radial,joint,above,rounding,twist:smooth((1.07-y)/.19),handMix,wristOffset,palmCorrection,lift,inset,chestInset});
  }
  const previous=new Float32Array(vertices.length*3),previousNormals=new Float32Array(normal.array.length);
  const way=new Vector3(),axis=new Vector3(),pole=new Vector3(),pivot=new Vector3(),upperNow=new Vector3(),lowerNow=new Vector3();
  const qb=new Quaternion(),qf=new Quaternion(),qp=new Quaternion(),q=new Quaternion();
  const aSlope=new Vector3(),fSlope=new Vector3(),p=new Vector3(),h=new Vector3(),base=new Vector3();
  let applied=false;
  function reset(){
    if(!applied)return;
    for(let j=0;j<vertices.length;j++)pos.setXYZ(vertices[j].i,previous[j*3],previous[j*3+1],previous[j*3+2]);
    normal.array.set(previousNormals);pos.needsUpdate=normal.needsUpdate=true;applied=false;
  }
  function touch(reach,lift=0){
    reset();
    if(!(reach>0))return;
    const t=clamp(reach),l=clamp(lift),arc=Math.sin(Math.PI*t);
    previousNormals.set(normal.array);
    // Bring the wrist forward before it crosses the chest. Solve both bone
    // lengths at each pose, keeping the elbow off the front of the rib cage.
    way.lerpVectors(wrist,wristEnd,t);way.z+=.122*arc;
    axis.subVectors(way,shoulder);const distance=axis.length();axis.divideScalar(distance);
    const along=(upperLength**2-lowerLength**2+distance**2)/(2*distance);
    const radius=Math.sqrt(Math.max(0,upperLength**2-along**2)),s=smooth(t*1.35);
    pole.copy(restPole).multiplyScalar((1-s)**2).addScaledVector(sidePole,2*s*(1-s)).addScaledVector(endPole,s*s);
    pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    pivot.copy(shoulder).addScaledVector(axis,along).addScaledVector(pole,radius);
    qb.setFromUnitVectors(upperDir,upperNow.subVectors(pivot,shoulder).normalize());
    qf.setFromUnitVectors(lowerDir,lowerNow.subVectors(way,pivot).normalize());
    qp.copy(qf).slerp(handRotation,smooth((t-.4)/.6));
    aSlope.copy(upperSlope).applyQuaternion(qb);fSlope.copy(lowerSlope).applyQuaternion(qf);
    for(let j=0;j<vertices.length;j++){
      const v=vertices[j];base.fromBufferAttribute(pos,v.i);
      previous[j*3]=base.x;previous[j*3+1]=base.y;previous[j*3+2]=base.z;
      q.copy(qb).slerp(qf,v.joint).slerp(qp,v.twist);
      p.copy(v.radial).applyQuaternion(q);
      if(v.inset)p.multiplyScalar(1-v.inset*t/Math.max(.014,p.length()));
      p.add(pivot).addScaledVector(aSlope,v.above).addScaledVector(fSlope,v.ey-v.above).addScaledVector(v.rounding,t-1);
      if(v.handMix){h.copy(v.wristOffset).applyQuaternion(qp).add(way).addScaledVector(v.palmCorrection,t);p.lerp(h,v.handMix);}
      p.addScaledVector(v.lift,t*l);
      // Preserve any skin motion written by the underlying breathing or shrug
      // pose at the anchored shoulder and while the hand leaves its rest pose.
      h.subVectors(base,v.source);p.addScaledVector(h,1-t);
      base.lerp(p,v.weight);pos.setXYZ(v.i,base.x,base.y,base.z-t*v.chestInset);
    }
    pos.needsUpdate=true;geometry.computeVertexNormals();applied=true;
  }
  touch.reset=reset;
  return touch;
}
