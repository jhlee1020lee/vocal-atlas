import assert from 'node:assert/strict';
import {vowels} from '../guide.js';
import {hz} from '../studio-motion.js?v=relax1';
import {example,finishAt,lead,fromHz,vowelSeconds} from '../voice-contrast.js';

const range={low:45,high:76};
for(const v of vowels){
  for(const n of [range.low,55,65,range.high]){
    for(const slot of [0,1]){
      const frame=t=>example(t,slot,n,v,range);
      assert.equal(Math.round(fromHz(hz(n))),n);
      assert.ok(Math.abs(finishAt(slot)-lead(slot)-vowelSeconds)<1e-12);
      assert.equal(frame(-1).phase,'inhale');
      assert.equal(frame(.4).hum,Boolean(slot));
      assert.equal(frame(.4).open,slot?0:1);
      assert.equal(frame(finishAt(slot)+.1).phase,'rest');
      for(let t=0;t<finishAt(slot)-.001;t+=.01){
        const s=frame(t);
        assert.equal(s.phase,'sound');
        assert.equal(s.hz,hz(n));
        assert.equal(s.note,n);
        assert.equal(s.vowel.id,v.id);
        assert.equal(s.strain,false);
        assert.equal(s.load,0);
        assert.equal(s.hands,false);
        assert.equal(s.hum,t<lead(slot));
        assert.ok(s.open>=0&&s.open<=1);
        if(t>=lead(slot)+.25)assert.equal(s.open,1);
      }
    }
    // Only the separate illustration may show constriction.
    const onset=example(.7,0,n,v,range,true);
    assert.equal(onset.hz,hz(n));
    assert.equal(onset.load,1);
  }
}
console.log('Verified direct and sustained hum-to-vowel onsets at matching pitches for all 7 vowels.');
