let context;
let voice;
export function enableAudio(){
  const Audio = window.AudioContext || window.webkitAudioContext;
  if(!Audio) return;
  try { context ||= new Audio(); if(context.state==='suspended') context.resume().catch(()=>{}); } catch {}
}
export function silence(){
  if(!voice) return;
  const old=voice; voice=null;
  const now=context.currentTime;
  old.gain.gain.cancelScheduledValues(now);
  old.gain.gain.setTargetAtTime(0,now,.012);
  try{old.osc.stop(now+.06);}catch{}
}
export function sound(vowel, duration, pitch=147, glide=null){
  silence();
  if(!context || duration<=.1) return;
  const ctx=context, now=ctx.currentTime;
  const osc=ctx.createOscillator(), gain=ctx.createGain();
  const real=new Float32Array(100), imag=new Float32Array(100);
  for(let h=1;h<imag.length;h++){
    const freq=pitch*h;
    const peaks=vowel.formants.reduce((sum,f,k)=>sum+([1.5,.85,.35][k])/(1+((freq-f)/[85,120,185][k])**2),0);
    imag[h]=(.065+peaks)/Math.pow(h,.95);
  }
  osc.setPeriodicWave(ctx.createPeriodicWave(real,imag));osc.frequency.value=pitch;
  if(glide&&glide.end>0){
    osc.frequency.setValueAtTime(pitch,now+glide.wait);
    osc.frequency.exponentialRampToValueAtTime(glide.target,now+glide.end);
  }
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.15,now+.08);
  gain.gain.setValueAtTime(.15,now+duration-.08);gain.gain.linearRampToValueAtTime(0,now+duration);
  osc.connect(gain).connect(ctx.destination);voice={osc,gain};
  osc.onended=()=>{osc.disconnect();gain.disconnect();if(voice?.osc===osc)voice=null;};
  osc.start(now);osc.stop(now+duration+.02);
}
