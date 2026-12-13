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
  const moved=[],front=new Set();
  for(let i=0;i<pos.count;i++){
    const sign=Math.sign(pos.getX(i)),x=Math.abs(pos.getX(i)),y=pos.getY(i),z=pos.getZ(i);
    if(x<.15||y<.695||y>1.49)continue;
    if(y<1.13&&x<.174+.03*blend((1.06-y)/.15))continue;
    const w=Math.max(blend((x-.15)/.052),blend((1.19-y)/.07))*blend((1.484-y)/.094);
    if(w<.001)continue;
    const source=point(x,y,z);
    const joint=blend((1.17-y)/.137);
    const twist=blend((1.095-y)/.173);
    const bone=upper.clone().slerp(turn,joint).slerp(palmTurn,twist);
    const target=source.clone().sub(elbow).applyQuaternion(bone).add(targetElbow)
      .addScaledVector(delta,-twist);
    const distal=.908*(.894-y)+.418*(z-.008);
    const radial=.908*(z-.008)-.418*(.894-y);
    const arc=distal/.17-.14;
    const palm=point(
      (.17-radial)*Math.cos(arc),
      contact.y+(x-.265)*.89-.017*arc,
      (.136-radial)*Math.sin(arc)
    );
    const correction=palm.sub(target).multiplyScalar(blend((.953-y)/.086)).addScaledVector(delta,-twist);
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
