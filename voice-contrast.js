import {hz,poseAt,clamp} from './studio-motion.js?v=relax1';

// Both trials use the same vowel window and target. A hum here has no pitch glide.
export const vowelSeconds=2.1;
export const humSeconds=1.35;
export const lead=slot=>slot?humSeconds:0;
export const finishAt=slot=>lead(slot)+vowelSeconds;
export const fromHz=f=>69+12*Math.log2(f/440);
const ease=n=>{const u=clamp(n,0,1);return u*u*(3-2*u);};

// t is relative to onset. Tightening is an illustration that is available
// only outside practice. Microphone data never changes the anatomy.
export function example(t,slot,note,vowel,range,tight=false){
  const length=finishAt(slot);
  const time=t<0?clamp(1.6+t,0,1.6):t<length?1.6+3.3*t/length:4.9+t-length;
  const s=poseAt(time,note,range,vowel,tight,false,Math.max(160,Math.ceil(hz(note)/100)*50));
  const mix=ease((t-lead(slot)+.14)/.28);
  s.hum=!!slot&&t<lead(slot);
  s.open=slot?mix*(1-ease((t-length)/.35)):s.open;
  s.jawSlack=slot?1-mix:0;
  s.seconds=Math.max(0,t);
  s.hz=hz(note);
  s.travel=t<0?(t+1.6)*.85:t*.8;
  s.lesson='contrast';s.hands=false;s.flow=true;s.labels=true;s.inside=false;
  return s;
}
