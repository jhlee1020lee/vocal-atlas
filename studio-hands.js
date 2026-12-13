import {Vector3, Quaternion, Matrix4, BufferGeometry} from './vendor/three.module.min.js';

const unit=x=>Math.min(1,Math.max(0,x));
const blend=x=>unit(x)**2*(3-2*unit(x));
const point=(x,y,z)=>new Vector3(x,y,z);

// Bend the reference mesh at the shoulders and elbows. The two hands follow
// the lower rib cage, with the fingertips curving towards the front.
function bone(start,end,from,to){
  const axis=end.clone().sub(start).normalize();
  const rotation=new Quaternion().setFromUnitVectors(axis,to.clone().sub(from).normalize());
  const matrix=new Matrix4().makeRotationFromQuaternion(rotation);
  matrix.setPosition(from.clone().sub(start.clone().applyMatrix4(matrix)));
  return matrix;
}

export function bindHands(geometry){
  const pos=geometry.attributes.position, skin=pos.array.slice();
  const shoulder=point(.183,1.405,-.012),elbow=point(.23,1.107,-.04),wrist=point(.265,.894,.008);
  const bent=point(.366,1.184,-.131),contact=point(.168,1.167,0);
  const upper=bone(shoulder,elbow,shoulder,bent);
  const forearm=contact.clone().sub(bent).normalize();
  const upright=point(0,1,0);
  const normal=forearm.clone().cross(upright).normalize();
  const thumb=normal.clone().cross(forearm).normalize();
  const lower=new Matrix4().makeBasis(thumb,forearm.clone().negate(),normal);
  lower.setPosition(contact.clone().sub(wrist.clone().applyMatrix4(lower)));
  const moved=[],front=new Set();
  for(let i=0;i<pos.count;i++){
    const sign=Math.sign(pos.getX(i)),x=Math.abs(pos.getX(i)),y=pos.getY(i),z=pos.getZ(i);
    if(x<.15||y<.695||y>1.49)continue;
    if(y<1.13&&x<.174+.03*blend((1.06-y)/.15))continue;
    const w=Math.max(blend((x-.15)/.052),blend((1.19-y)/.07))*blend((1.484-y)/.094);
    if(w<.001)continue;
    const source=point(x,y,z);
    const forearmPoint=source.clone().applyMatrix4(lower);
    const target=source.clone().applyMatrix4(upper).lerp(forearmPoint,blend((1.16-y)/.114));
    const distal=.908*(.894-y)+.418*(z-.008);
    const radial=.908*(z-.008)-.418*(.894-y);
    const arc=distal/.151;
    const palm=point(
      (.168-radial)*Math.cos(arc),
      contact.y+(x-.265)*.89-.017*arc,
      (.136-radial)*Math.sin(arc)
    );
    target.lerp(palm,blend((.955-y)/.088));
    source.lerp(target,w);
    if(y<.93)front.add(i);
    moved.push({i,sign,x:source.x,y:source.y,z:source.z,follow:blend((1.068-y)/.21)});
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
  let last=-1;
  function pose(on,b){
    const key=on?b:-1;
    if(key===last)return;
    last=key;
    for(const v of moved){
      const offset=v.i*3,f=v.follow*b;
      if(on)pos.setXYZ(v.i,v.sign*v.x*(1+.115*f),v.y+.016*f,v.z*(1+.07*f));
      else pos.setXYZ(v.i,skin[offset],skin[offset+1],skin[offset+2]);
    }
    pos.needsUpdate=true;geometry.computeVertexNormals();
  }
  return {surface,pose};
}
