import {DoubleSide,Mesh,SphereGeometry,TorusGeometry,MeshStandardMaterial} from './vendor/three.module.min.js';

// Teaching cutaway in atlas coordinates. The mucosal surfaces are schematic:
// their separation conveys one possible supraglottic posture, not a pressure.
export function createEaseCutaway(){
  const material=color=>new MeshStandardMaterial({color,roughness:.72,side:DoubleSide});
  const outer=material(0xcb8990),inner=material(0xffe8cf);
  const ring=new Mesh(new TorusGeometry(1,.16,12,72),material(0x654251));
  ring.name='rim';ring.rotation.x=Math.PI/2;ring.position.set(0,1.504,.02);ring.scale.set(.012,.016,.009);
  const bed=new Mesh(new SphereGeometry(1,32,16),material(0x37262e));
  bed.position.set(0,1.494,.020);bed.scale.set(.012,.0015,.016);
  function fold(side,upper){
    const mesh=new Mesh(new SphereGeometry(1,30,20),upper?outer:inner);
    mesh.name=upper?'vestibular':'true-fold';
    const geometry=mesh.geometry,pos=geometry.attributes.position;
    const base=new Float32Array(pos.count),abduction=new Float32Array(pos.count),wave=new Float32Array(pos.count);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),u=(z+1)/2,middle=1-z*z;
      const radius=Math.sqrt(Math.max(0,middle));
      // Superior view: the true folds meet anteriorly and part posteriorly
      // for breathing. The overlying folds have a broad lateral attachment.
      const edge=upper?.0037+.0027*(1-u):.0001;
      const width=upper?.0049:.0027;
      base[i]=side*(edge+width*(radius+x));
      abduction[i]=side*(upper?-.0037*middle:.0045*(1-u));
      wave[i]=side*.0022*middle;
      pos.setXYZ(i,base[i],(upper?1.505:1.4995)+y*(upper?.0038:.00165),.020+z*(upper?.0148:.013));
    }
    if(side<0){
      const triangles=geometry.index.array;
      for(let i=0;i<triangles.length;i+=3){const b=triangles[i+1];triangles[i+1]=triangles[i+2];triangles[i+2]=b;}
    }
    geometry.computeVertexNormals();geometry.computeBoundingSphere();
    let previous='';
    function update(load,opening,gap){
      const key=upper?load.toFixed(3):opening.toFixed(3)+'/'+gap.toFixed(2);
      if(previous===key)return;previous=key;
      for(let i=0;i<pos.count;i++)pos.setX(i,base[i]+abduction[i]*(upper?load:opening)+(upper?0:wave[i]*gap));
      pos.needsUpdate=true;geometry.computeVertexNormals();
    }
    return {mesh,update};
  }
  const folds=[fold(-1,false),fold(1,false),fold(-1,true),fold(1,true)];
  const parts=[bed,ring,...folds.map(f=>f.mesh)];
  function pose(load,opening,gap){
    for(const fold of folds)fold.update(load,opening,gap);
  }
  pose(0,1,0);
  return {parts,pose};
}

// An illustrative visible recruitment of neck and jaw muscles. Keep the two
// attachments and the left/right midline separate as the belly becomes prominent.
export function bindOuterTension(name,geometry){
  if(name!=='effort-neck'&&name!=='effort-jaw')return null;
  const pos=geometry.attributes.position,rest=pos.array.slice();
  geometry.computeBoundingBox();
  const min=geometry.boundingBox.min.y,max=geometry.boundingBox.max.y;
  let previous=0;
  return load=>{
    if(load===previous)return;previous=load;
    for(let i=0;i<pos.count;i++){
      const x=rest[3*i],y=rest[3*i+1],z=rest[3*i+2];
      const mid=Math.sin(Math.PI*(y-min)/(max-min));
      const bulge=mid*mid*load*(name==='effort-neck'?.007:.004);
      pos.setXYZ(i,x+Math.sign(x)*bulge,y,z+bulge*.75);
    }
    pos.needsUpdate=true;geometry.computeVertexNormals();
  };
}
