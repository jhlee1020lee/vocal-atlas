// The lesson's outer surface follows the illustrated rib and jaw motion.
// Keep the shoulders, nose and surrounding skin anchored at the patch edges.
export function bindSkinMotion(meshName, attr) {
  const body=meshName==='skin_body', vertices=[];
  const unit=value=>Math.max(0,Math.min(1,value));
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i);
    if(body){
      const weight=unit(1-((y-1.24)/.205)**2)*unit((.188-Math.abs(x))/.035);
      if(weight>0)vertices.push({i,x,y,z,weight});
    }else{
      const front=unit((z-.018)/.06)*unit((.087-Math.abs(x))/.035);
      const jaw=front*unit((1.569-y)/.018)*unit((y-1.488)/.033);
      const lips=unit(1-((y-1.562)/.013)**2-(x/.035)**2)*unit((z-.068)/.022);
      if(jaw||lips)vertices.push({i,x,y,z,jaw,lips});
    }
  }
  let lastBreath=0,lastJaw=0,lastRound=0;
  return (breath,jaw,round)=>{
    if(body?breath===lastBreath:jaw===lastJaw&&round===lastRound)return;
    lastBreath=breath;lastJaw=jaw;lastRound=round;
    for(const v of vertices){
      if(body){
        const b=breath*v.weight;
        attr.setXYZ(v.i,v.x*(1+.085*b),v.y+.013*b,v.z*(1+.055*b));
      }else{
        attr.setXYZ(v.i,v.x*(1-.16*round*v.lips),v.y-.010*jaw*v.jaw,v.z+.006*round*v.lips);
      }
    }
    attr.needsUpdate=true;
  };
}
