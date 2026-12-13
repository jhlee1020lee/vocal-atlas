import {Vector3, Quaternion, Matrix4, BufferGeometry} from './vendor/three.module.min.js';

const unit=x=>Math.min(1,Math.max(0,x));
const blend=x=>unit(x)**2*(3-2*unit(x));
const point=(x,y,z)=>new Vector3(x,y,z);

// Bend the reference mesh at the shoulders and elbows. The two hands follow
// the lower rib cage, with the fingertips curving towards the front.
function basis(axis,up){
  const inward=axis.clone().cross(up).normalize();
  return new Matrix4().makeBasis(inward.clone().cross(axis),axis.clone().negate(),inward);
}

export function bindHands(geometry){
  const pos=geometry.attributes.position;
  const shoulder=point(.183,1.405,-.012),elbow=point(.23,1.107,-.04),wrist=point(.265,.894,.008);
  const bent=point(.346,1.164,-.128),contact=point(.17,1.176,-.019);
  const arm=elbow.clone().sub(shoulder),fore=wrist.clone().sub(elbow);
  const upper=new Quaternion().setFromUnitVectors(arm.clone().normalize(),bent.clone().sub(shoulder).normalize());
  const axis=contact.clone().sub(bent).normalize();
  const rest=fore.clone().normalize();
  const turn=new Quaternion().setFromUnitVectors(rest,axis);
  const palmTurn=new Quaternion().setFromRotationMatrix(
    basis(axis,point(0,1,0)).multiply(basis(rest,point(1,0,0)).transpose()));
  const targetElbow=arm.clone().applyQuaternion(upper).add(shoulder);
  const delta=fore.clone().applyQuaternion(turn).add(targetElbow).sub(contact);
  // Sweep the skin around a rounded centreline, rather than rotating every
  // cross-section about a single point on the inside of the flexed elbow.
  const upperSlope=arm.clone().divideScalar(arm.y);
  const lowerSlope=fore.clone().divideScalar(fore.y);
  const bentUpper=upperSlope.clone().applyQuaternion(upper);
  const bentLower=lowerSlope.clone().applyQuaternion(turn);
  const moved=[],front=new Set();
  for(let i=0;i<pos.count;i++){
    const sign=Math.sign(pos.getX(i)),x=Math.abs(pos.getX(i)),y=pos.getY(i),z=pos.getZ(i);
    if(x<.15||y<.695||y>1.49)continue;
    if(y<1.18&&x<.167+.03*blend((1.06-y)/.15))continue;
    const inner=blend((x-.162)/.015)*blend((1.24-y)/.077);
    const w=Math.max(blend((x-.15)/.052),inner)*blend((1.484-y)/.094);
    if(w<.001)continue;
    const source=point(x,y,z);
    const distance=y-elbow.y;
    const radius=.103;
    const joint=unit(.5-distance/(2*radius));
    const twist=blend((1.095-y)/.173);
    const bone=upper.clone().slerp(turn,joint).slerp(palmTurn,twist);
    const axisOffset=(distance>0?upperSlope:lowerSlope).clone().multiplyScalar(distance);
    const outward=source.clone().sub(elbow).sub(axisOffset).normalize();
    const above=Math.max(distance-radius,0)+radius*(1-joint)**2;
    const center=bentUpper.clone().multiplyScalar(above).addScaledVector(bentLower,distance-above);
    const correction=center.sub(axisOffset.applyQuaternion(bone)).addScaledVector(delta,-twist);
    const target=source.clone().sub(elbow).applyQuaternion(bone).add(targetElbow).add(correction);
    const distal=.908*(.894-y)+.418*(z-.008);
    const radial=.908*(z-.008)-.418*(.894-y);
    const arc=distal/.17-.14;
    const palm=point(
      (.17-radial)*Math.cos(arc),
      contact.y+(x-.265)*.89-.017*arc,
      (.136-radial)*Math.sin(arc)
    );
    correction.addScaledVector(palm.sub(target),blend((.966-y)/.111));
    // The scan includes both sides of a thin skin layer. Keep the inward
    // surface below the visible one when the arm twists around its axis.
    const normal=new Vector3().fromBufferAttribute(geometry.attributes.normal,i);
    normal.x*=sign;
    if(normal.dot(outward)<0){
      const inset=.009*blend((y-.879)/.055)*blend((1.32-y)/.11);
      correction.addScaledVector(outward.applyQuaternion(bone),-inset);
    }
    if(y<.93)front.add(i);
    moved.push({i,sign,source,bone,correction,offset:source.clone().sub(elbow),w,follow:blend((1.068-y)/.21)});
  }
  const handIndices=[],indices=geometry.index.array;
  for(let i=0;i<indices.length;i+=3){
    if(front.has(indices[i])&&front.has(indices[i+1])&&front.has(indices[i+2])){
      handIndices.push(indices[i],indices[i+1],indices[i+2]);
    }
  }
  const surface=new BufferGeometry();
  surface.setAttribute('position',pos);
  surface.setAttribute('normal',geometry.attributes.normal);
  surface.setIndex(handIndices);
  let last='0';
  function pose(reach,b){
    const key=reach?reach+'/'+b:'0';
    if(key===last)return;
    last=key;
    const q=new Quaternion(),p=new Vector3();
    const hinge=arm.clone().applyQuaternion(q.slerp(upper,reach)).add(shoulder);
    for(const v of moved){
      const f=v.follow*b;
      q.identity().slerp(v.bone,reach);
      p.copy(v.offset).applyQuaternion(q).add(hinge).addScaledVector(v.correction,reach);
      p.lerp(v.source,1-v.w);
      pos.setXYZ(v.i,v.sign*p.x*(1+.115*f),p.y+.016*f,p.z*(1+.07*f));
    }
    pos.needsUpdate=true;geometry.computeVertexNormals();
  }
  return {surface,pose};
}
