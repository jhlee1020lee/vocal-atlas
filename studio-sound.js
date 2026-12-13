// Parallel formant synthesis. The centres come from the selected vowel.
// Relative strengths for the upper two resonances are listening presets.
const colour = {
  a: [.55, .11], i: [.14, .095], u: [.17, .025], e: [.25, .13],
  o: [.34, .055], eo: [.40, .085], eu: [.19, .07]
};

function vowelWave(ctx, hz, vowel) {
  const [first, second, third] = vowel.formants;
  const [middle, top] = colour[vowel.id];
  const resonances = [
    [Math.max(first, hz), 55 + hz * .13, 1],
    [second, 78 + hz * .16, middle],
    [third, 125 + hz * .18, top],
    [3550, 200, .035]
  ];
  const overtones = Math.floor(Math.min(7400, ctx.sampleRate * .46) / hz);
  const real = new Float32Array(overtones + 1);
  const imag = new Float32Array(overtones + 1);
  let energy = 0;
  for (let h = 1; h <= overtones; h++) {
    const frequency = h * hz;
    // A little direct tone keeps the pitch clear between widely spaced harmonics.
    imag[h] = .46 / h ** 1.55;
    for (const [centre, width, strength] of resonances) {
      const offset = (frequency - centre) / width;
      const response = strength / (1 + offset * offset) ** 1.25;
      imag[h] += response;
      real[h] -= response * offset;
    }
    energy += real[h] ** 2 + imag[h] ** 2;
  }
  // Match sustained RMS rather than the tallest peak of each vowel.
  const scale = .11 / Math.sqrt(energy);
  for (let h = 1; h <= overtones; h++) {
    real[h] *= scale;
    imag[h] *= scale;
  }
  return ctx.createPeriodicWave(real, imag, {disableNormalization: true});
}

export function createVoice() {
  let ctx, noise, current;
  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    try {
      ctx ??= new Audio();
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
      return true;
    } catch { return false; }
  }

  function stop() {
    if (!current) return;
    const {gate, sources, start} = current;
    current = null;
    const now = ctx.currentTime;
    // A future cue must never sound. Fade a cue already in flight to avoid a click.
    gate.gain.setTargetAtTime(0, now, .005);
    const end = now < start ? now : now + .03;
    for (const source of sources) source.stop(end);
  }

  function play({hz, vowel, duration = 1.5, delay = 0, humFrom, humDuration = .85, humElapsed = 0}) {
    stop();
    if (!Number.isFinite(hz) || hz < 20 || hz > 4500 || !colour[vowel?.id] ||
        !Number.isFinite(duration) || duration <= 0 || !Number.isFinite(delay) || !unlock()) return false;
    const tone = ctx.createOscillator();
    tone.setPeriodicWave(vowelWave(ctx, hz, vowel));
    tone.frequency.value = hz;
    const air = ctx.createBufferSource();
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;
    }
    air.buffer = noise;
    air.loop = true;
    const resonance = ctx.createBiquadFilter();
    resonance.type = 'bandpass';
    resonance.frequency.value = vowel.formants[1];
    resonance.Q.value = 2;
    const breath = ctx.createGain(), level = ctx.createGain(), gate = ctx.createGain();
    air.connect(resonance).connect(breath).connect(level);
    level.connect(gate).connect(ctx.destination);

    const start = ctx.currentTime + Math.max(0, delay), end = start + duration;
    const sources = [tone, air];
    const glide = Number.isFinite(humFrom) && humFrom >= 20 && humFrom <= 4500
      && Number.isFinite(humDuration) && humDuration > 0;
    // All cue times are in playback seconds. Seeking clips the existing ramps
    // at the playhead, preserving both the pitch and the mix at that instant.
    const step = glide ? humDuration / .85 : 0;
    const elapsed = glide && Number.isFinite(humElapsed) ? Math.max(0, humElapsed) : 0;
    const onset = .95 * step - elapsed;
    if (onset > 0) {
      const hum = ctx.createOscillator();
      // Closed lips: emphasize the fundamental and leave a quiet second harmonic.
      hum.setPeriodicWave(ctx.createPeriodicWave([0, 0, 0, 0], [0, .10, .018, .006],
        {disableNormalization: true}));
      const humLevel = ctx.createGain(), vowelLevel = ctx.createGain();
      hum.connect(humLevel).connect(level);
      tone.connect(vowelLevel).connect(level);
      sources.push(hum);
      const rise = Math.max(0, .15 * step - elapsed);
      const progress = Math.min(1, Math.max(0, (elapsed / step - .15) / .70));
      const pitch = humFrom * (hz / humFrom) ** progress;
      for (const osc of [tone, hum]) {
        osc.frequency.setValueAtTime(pitch, start);
        if (rise > 0) osc.frequency.setValueAtTime(humFrom, start + rise);
        if (elapsed < humDuration) osc.frequency.exponentialRampToValueAtTime(hz, start + humDuration - elapsed);
      }
      const fade = Math.max(0, .75 * step - elapsed);
      const mix = Math.max(0, (elapsed / step - .75) / .20);
      humLevel.gain.setValueAtTime(1 - mix, start);
      vowelLevel.gain.setValueAtTime(mix, start);
      if (fade > 0) {
        humLevel.gain.setValueAtTime(1, start + fade);
        vowelLevel.gain.setValueAtTime(0, start + fade);
      }
      humLevel.gain.linearRampToValueAtTime(0, start + onset);
      vowelLevel.gain.linearRampToValueAtTime(1, start + onset);
    } else {
      tone.connect(level);
    }
    const attack = Math.min(elapsed > 0 ? .012 : .09, duration * .24), release = Math.min(.16, duration * .28);
    breath.gain.setValueAtTime(elapsed > 0 ? .006 : .038, start);
    breath.gain.exponentialRampToValueAtTime(.006, start + attack * 1.5);
    breath.gain.linearRampToValueAtTime(.012, end);
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(.24, start + attack * .35);
    level.gain.linearRampToValueAtTime(1, start + attack);
    level.gain.linearRampToValueAtTime(.94, end - release);
    level.gain.linearRampToValueAtTime(.18, end - release * .35);
    level.gain.linearRampToValueAtTime(0, end);
    // Keep the reference centred as a small vibrato gradually appears.
    for (let t = Math.max(0, -onset); t < duration - onset; t += .012) {
      const depth = 5 * Math.min(1, Math.max(0, (t - .17) / .36));
      const cents = depth * Math.sin(31 * t + .18 * Math.sin(7 * t));
      tone.detune.linearRampToValueAtTime(glide ? cents : cents - 6 * Math.exp(-35 * t), start + (onset + t));
    }
    current = {gate, sources, start};
    tone.onended = () => {
      gate.disconnect();
      if (current?.gate === gate) current = null;
    };
    for (const source of sources) {
      source.start(start);
      source.stop(end);
    }
    return true;
  }

  function dispose() {
    stop();
    ctx?.close().catch(() => {});
    ctx = noise = null;
  }
  return {unlock, play, stop, dispose};
}
