import {createDetector} from './studio-pitch.js?v=learn1';

// The input is connected only between mark() and finish(). The output stays
// silent so the microphone never plays back through the speakers as we record.
const recorder = `
  class TakeInput extends AudioWorkletProcessor {
    process(inputs) {
      const channel = inputs[0][0];
      if (channel) {
        const samples = channel.slice();
        this.port.postMessage({frame: currentFrame, samples}, [samples.buffer]);
      }
      return true;
    }
  }
  registerProcessor('take-input', TakeInput);
`;

const Audio = window.AudioContext || window.webkitAudioContext;
const messages = {
  NotAllowedError: '마이크가 차단됐어요. 사이트 설정에서 마이크를 허용해 주세요.',
  NotFoundError: '마이크를 찾지 못했어요. 기기 연결을 확인해 주세요.',
  NotReadableError: '마이크를 열 수 없어요. 다른 앱에서 사용 중인지 확인해 주세요.'
};
const unavailable = '이 브라우저에서는 녹음할 수 없어요. 녹음 없이 따라 해 보세요.';
const disconnected = '마이크가 꺼졌어요. 연결을 확인하고 다시 시도해 주세요.';
const quiet = () => ({hz: null, rms: 0});

function closeStream(stream) {
  for (const track of stream.getTracks()) track.stop();
}

function median(values) {
  if (!values.length) return null;
  values.sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  return values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
}

// Analyse regular windows from the same PCM that will be replayed. The 3D
// frame rate and how often the UI calls read() cannot bias the pitch median.
function capture(context) {
  const rate = context.sampleRate;
  const markedFrame = Math.round(context.currentTime * rate);
  const hop = Math.round(rate * .04);
  const pitches = [], levels = [];
  let pcm = new Float32Array(rate * 4);
  let startFrame, boundary, length = 0, cursor = 0, reading = quiet();
  const analysis = {
    getFloatTimeDomainData(buffer) {
      buffer.set(pcm.subarray(cursor - buffer.length, cursor));
    }
  };
  const detect = createDetector(analysis, rate);
  cursor = analysis.fftSize;
  function append({frame, samples}) {
    if (frame < markedFrame) return;
    startFrame ??= frame;
    const offset = frame - startFrame;
    length = offset + samples.length;
    if (length > pcm.length) {
      const larger = new Float32Array(Math.max(length, pcm.length * 2));
      larger.set(pcm);
      pcm = larger;
    }
    pcm.set(samples, offset);
    while (cursor <= length) {
      let power = 0;
      for (let i = cursor - hop; i < cursor; i++) power += pcm[i] ** 2;
      const rms = Math.sqrt(power / hop);
      levels.push(rms);
      const pitch = rms >= .003 ? detect() : null;
      // Cover the selectable keyboard (A0 to C8) including detuning.
      const hz = pitch && pitch >= 25 && pitch < 4400 ? pitch : null;
      reading = {hz, rms};
      // Discard windows overlapping the hum or the initial mouth transition.
      const sinceVowel = cursor + startFrame - (boundary ?? startFrame);
      if (hz && sinceVowel >= analysis.fftSize + hop) pitches.push(hz);
      cursor += hop;
    }
  }
  function vowel() {
    boundary = Math.round(context.currentTime * rate);
    pitches.length = 0;
  }
  function finish() {
    const offset = boundary === undefined || startFrame === undefined ? 0 : Math.max(0, boundary - startFrame);
    const count = pitches.length;
    const voiced = count >= 3 && length > offset;
    const firstVowel = Math.max(0, Math.round((offset - analysis.fftSize) / hop));
    const result = {hz: median(pitches), count, duration: length / rate, voiced,
      levels: voiced ? levels.slice(firstVowel) : []};
    const take = voiced ? {samples: pcm.slice(0, length), rate, offset} : null;
    return {result, take};
  }
  return {append, vowel, finish, read: () => ({...reading,levels})};
}

export function createTakes() {
  const slots = [null, null];
  let recording = null, playback = null, error = '';

  function leave() {
    if (recording) error = '화면을 벗어나 녹음을 중단했어요.';
    stop();
  }
  function visibility() {
    if (document.hidden) leave();
  }
  function watch() {
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', leave);
  }
  function stop() {
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('pagehide', leave);
    if (recording) {
      const current = recording;
      recording = null;
      current.cancel();
      clearInterval(current.check);
      if (current.track) current.track.onended = null;
      if (current.node) {
        current.node.port.onmessage = null;
        current.node.onprocessorerror = null;
        current.node.port.close();
        current.node.disconnect();
      }
      current.data = null;
      current.source?.disconnect();
      if (current.stream) closeStream(current.stream);
      current.context?.close().catch(() => {});
    }
    if (playback) {
      const {source, context} = playback;
      playback = null;
      source.onended = null;
      source.stop();
      source.disconnect();
      context.close().catch(() => {});
    }
  }

  function fail(current, message) {
    if (recording !== current) return;
    error = message;
    stop();
  }
  async function prepare(current) {
    try {
      const context = current.context = new Audio();
      const running = context.resume().then(() => true, () => false);
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      if (recording !== current) {
        closeStream(stream);
        return false;
      }
      current.stream = stream;
      const track = current.track = stream.getAudioTracks()[0];
      if (!track) {
        fail(current, messages.NotFoundError);
        return false;
      }
      track.onended = () => fail(current, disconnected);
      current.check = setInterval(() => {
        if (!stream.active || track.readyState === 'ended') fail(current, disconnected);
      }, 100);
      const url = URL.createObjectURL(new Blob([recorder], {type: 'text/javascript'}));
      try {
        await context.audioWorklet.addModule(url);
      } finally {
        URL.revokeObjectURL(url);
      }
      const ready = await running;
      if (recording !== current) return false;
      if (!ready || !stream.active || track.readyState === 'ended') {
        fail(current, disconnected);
        return false;
      }
      current.node = new AudioWorkletNode(context, 'take-input', {channelCount: 1, channelCountMode: 'explicit'});
      current.node.onprocessorerror = () => fail(current, '녹음이 중단됐어요. 다시 시도해 주세요.');
      return true;
    } catch (cause) {
      fail(current, messages[cause.name] || unavailable);
      return false;
    }
  }
  function start() {
    if (recording && !recording.data) return recording.pending;
    stop();
    error = '';
    if (!Audio || !window.AudioWorkletNode || !navigator.mediaDevices?.getUserMedia || document.hidden) {
      error = unavailable;
      return Promise.resolve(false);
    }
    watch();
    const current = recording = {};
    const cancelled = new Promise(resolve => { current.cancel = () => resolve(false); });
    current.pending = Promise.race([prepare(current), cancelled]);
    return current.pending;
  }
  function mark() {
    const current = recording;
    if (!current?.node || current.data) return;
    try {
      current.data = capture(current.context);
      current.node.port.onmessage = event => {
        if (recording === current) current.data.append(event.data);
      };
      current.source = current.context.createMediaStreamSource(current.stream);
      current.source.connect(current.node).connect(current.context.destination);
    } catch {
      fail(current, disconnected);
    }
  }
  function finish(slot) {
    const saved = recording?.data?.finish();
    stop();
    slots[slot] = saved?.take ?? null;
    return saved?.result ?? {hz: null, count: 0, duration: 0, voiced: false};
  }
  function play(slot, onend, vowelOnly = true) {
    stop();
    error = '';
    const take = slots[slot];
    if (!take || document.hidden) return false;
    let context;
    try {
      context = new Audio();
      const offset = vowelOnly ? take.offset : 0;
      const buffer = context.createBuffer(1, take.samples.length - offset, take.rate);
      buffer.copyToChannel(take.samples.subarray(offset), 0);
      const source = context.createBufferSource();
      source.buffer = buffer;
      const gain = context.createGain();
      source.connect(gain).connect(context.destination);
      const now = context.currentTime;
      const fade = Math.min(.008, buffer.duration / 2);
      gain.gain.setValueAtTime(0, now).linearRampToValueAtTime(1, now + fade);
      gain.gain.setValueAtTime(1, now + buffer.duration - fade).linearRampToValueAtTime(0, now + buffer.duration);
      source.onended = () => {
        if (playback?.source !== source) return;
        stop();
        onend?.();
      };
      source.start();
      playback = {context, source};
      watch();
      context.resume().catch(() => {
        if (playback?.source !== source) return;
        error = '녹음한 소리를 재생하지 못했어요.';
        stop();
        onend?.();
      });
      return true;
    } catch {
      context?.close().catch(() => {});
      error = '녹음한 소리를 재생하지 못했어요.';
      return false;
    }
  }

  return {
    start, mark, finish, stop, play,
    vowel: () => recording?.data?.vowel(),
    read: () => recording?.data?.read() ?? quiet(),
    clear() { stop(); slots.fill(null); error = ''; },
    get error() { return error; }
  };
}
