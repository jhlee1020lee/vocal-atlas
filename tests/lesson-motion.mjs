// Run with node tests/lesson-motion.mjs from the repository root.
import assert from 'node:assert/strict';
import {vowels} from '../guide.js';
import {hz} from '../studio-motion.js?v=relax1';
import {relaxTime,relaxCues,releasePose,releaseCamera,shrugFrame} from '../lesson-release.js';
import {shoulderOffset} from '../studio-shoulders.js';
import {plan,lessonPose,cueAt,end,startSound,endSound,openAt} from '../lesson-plan.js';

const range={low:60,high:61};
for(const vowel of vowels){
  for(let step=0;step<4;step++){
    const {cues}=plan(step,vowel);
    const pose=t=>lessonPose(t,step,vowel,60,range,false);
    assert.equal(cues[0][0],0);
    assert.equal(cues.at(-1)[0],endSound);
    for(let i=0;i<cues.length;i++)assert.equal(cueAt(cues,cues[i][0]),i);
    const peak=step===0?2.5:startSound;
    for(let i=0;i<=end*100;i++){
      const time=i/100,frame=pose(time);
      for(const key of ['reach','open','breath']){
        assert.ok(frame[key]>=0&&frame[key]<=1,key);
      }
      assert.equal(frame.load,0);
      assert.ok(frame.hz>=hz(60)&&frame.hz<=hz(61));
      if(step!==3)assert.equal(frame.hz,hz(60));
      if(time>peak)assert.ok(frame.breath<=pose((i-1)/100).breath);
    }
    assert.equal(pose(peak).breath,1);
    assert.equal(pose(end).breath,0);
    assert.equal(pose(end).movingAir,false);
    if(step===0){
      assert.equal(pose(0).reach,0);
      assert.equal(pose(peak).reach,1);
    }else{
      assert.equal(pose(startSound).open,0);
      assert.equal(pose(startSound).hum,true);
      assert.equal(pose(startSound).hz,hz(60));
      const target=pose(startSound+openAt+.25);
      assert.equal(target.open,step===1?0:1);
      assert.equal(target.hum,step===1);
      assert.equal(target.hz,hz(step===3?61:60));
    }
  }
}
const silent=t=>releasePose(t,vowels[0],60,range);
for(let i=0;i<=relaxTime*100;i++){
  const t=i/100,p=silent(t);
  assert.equal(p.strain,false);
  assert.equal(p.load,0);
  assert.equal(p.hum,false);
  assert.notEqual(p.phase,'sound');
  for(const k of ['touch','lift','jawSlack','open','breath'])assert.ok(p[k]>=0&&p[k]<=1,k);
  if(p.lift>0)assert.equal(p.touch,1);
  if(p.movingAir)assert.ok(p.open>0);
  assert.deepEqual(releaseCamera(t,true),releaseCamera(0,true));
}
for(const [i,[at]] of relaxCues.entries())assert.equal(cueAt(relaxCues,at),i);
for(let i=0;i<=100;i++){
  const up=silent(shrugFrame(true,i/100)),down=silent(shrugFrame(false,i/100));
  assert.ok(Math.abs(up.lift-down.lift)<1e-10);
  assert.equal(up.touch,1);
  assert.equal(down.touch,1);
}
assert.equal(silent(0).touch,0);
assert.equal(silent(2.5).touch,1);
assert.equal(silent(4.1).lift,1);
assert.equal(silent(5.67).lift,0);
assert.equal(silent(6.35).touch,1);
assert.equal(silent(9.55).touch,0);
assert.ok(silent(9.55).open>.5);
assert.equal(silent(relaxTime).open,0);
assert.equal(silent(relaxTime).jawSlack,1);
assert.equal(silent(relaxTime).breath,0);
assert.equal(silent(relaxTime).movingAir,false);
assert.equal(shoulderOffset(.15,1.45,0)[1],shoulderOffset(-.15,1.45,0)[1]);
assert.ok(shoulderOffset(.15,1.45,0)[1]>0);
assert.deepEqual(shoulderOffset(.05,1.565,0),[0,0,0]);
console.log('Verified silent shoulder and jaw cues.');
console.log('Verified all four lessons for '+vowels.length+' vowels.');
