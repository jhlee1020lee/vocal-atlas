// Run with node tests/lesson-motion.mjs from the repository root.
import assert from 'node:assert/strict';
import {vowels} from '../guide.js';
import {hz} from '../studio-motion.js?v=lift1';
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
console.log('Verified all four lessons for '+vowels.length+' vowels.');
