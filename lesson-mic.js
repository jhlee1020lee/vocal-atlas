import {createDetector} from './studio-pitch.js?v=learn1';

const sampleMs = 40;
const errors = {
  NotAllowedError: '마이크 사용이 차단됐어요. 브라우저의 사이트 설정에서 마이크를 허용해 주세요.',
  NotFoundError: '마이크를 찾지 못했어요. 기기 연결을 확인해 주세요.',
  NotReadableError: '마이크를 열 수 없어요. 다른 앱에서 사용 중인지 확인해 주세요.'
};

function median(samples) {
  if (!samples.length) return null;
  const sorted = samples.map(point => point.hz).sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function release(stream) {
  for (const track of stream.getTracks()) track.stop();
}

export function createLessonMic() {
  const samples = [];
  let session = null, error = '', count = 0;

  function reset() {
    samples.length = 0;
    count = 0;
    // Do not let a preceding demonstration leak out of the analyser's buffer.
    if (session?.analyser) {
      const {context, analyser} = session;
      session.warmUntil = context.currentTime + analyser.fftSize / context.sampleRate;
    }
  }

  function stop() {
    const current = session;
    if (!current) return;
    session = null;
    current.cancel();
    clearInterval(current.timer);
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('pagehide', leave);
    if (current.track) current.track.onended = null;
    current.source?.disconnect();
    if (current.stream) release(current.stream);
    current.context?.close().catch(() => {});
  }

  function interrupt(message) {
    error = message;
    stop();
  }

  function leave() {
    interrupt('화면을 벗어나 마이크를 껐어요.');
  }

  function visibility() {
    if (document.hidden) leave();
  }

  async function connect(current, Audio) {
    try {
      const context = current.context = new Audio();
      const resumed = context.resume().then(() => true, () => false);
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      // A browser permission dialog can outlive either stop() or a retry.
      if (session !== current) {
        release(stream);
        return false;
      }
      current.stream = stream;
      const track = current.track = stream.getAudioTracks()[0];
      if (!track) {
        interrupt(errors.NotFoundError);
        return false;
      }
      track.onended = () => {
        if (session === current) interrupt('마이크 연결이 끊겼어요. 다시 연결해 주세요.');
      };
      const ready = await resumed;
      if (session !== current) return false;
      if (!ready || track.readyState === 'ended' || !stream.active) {
        interrupt('마이크를 시작할 수 없어요. 연결을 확인해 주세요.');
        return false;
      }
      const analyser = current.analyser = context.createAnalyser();
      current.source = context.createMediaStreamSource(stream);
      current.source.connect(analyser);
      const detect = createDetector(analyser, context.sampleRate);
      reset();
      current.timer = setInterval(() => {
        if (session !== current) return;
        // MediaStreamTrack.stop() itself does not emit an ended event.
        if (track.readyState === 'ended' || !stream.active || context.state === 'closed') {
          interrupt('마이크 연결이 끊겼어요. 다시 연결해 주세요.');
          return;
        }
        if (track.muted || context.state !== 'running' || context.currentTime < current.warmUntil) return;
        const hz = detect();
        // Allow sub-Hz interpolation error at the edges of the practice range.
        if (hz && Math.round(hz) >= 70 && Math.round(hz) <= 900) {
          count++;
          samples.push({hz, time: performance.now()});
          // Keep about a second of voiced frames. Silence does not erase the result.
          if (samples.length > 1000 / sampleMs) samples.shift();
        }
      }, sampleMs);
      return true;
    } catch (cause) {
      if (session === current) interrupt(errors[cause.name] || '마이크를 켤 수 없어요. 연결과 권한을 확인해 주세요.');
      return false;
    }
  }

  function start() {
    if (session) return session.pending;
    reset();
    error = '';
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!navigator.mediaDevices?.getUserMedia || !Audio || document.hidden) {
      error = document.hidden ? '화면으로 돌아와 다시 시작하세요.' : '마이크를 사용하려면 브라우저에서 HTTPS 주소를 열어 주세요.';
      return Promise.resolve(false);
    }
    const current = session = {};
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', leave);
    const cancelled = new Promise(resolve => { current.cancel = () => resolve(false); });
    current.pending = Promise.race([connect(current, Audio), cancelled]);
    return current.pending;
  }

  function read() {
    const now = performance.now();
    const recent = session?.timer ? samples.filter(point => now - point.time < 150) : [];
    return {hz: median(recent), count};
  }

  return {
    start, stop, reset, read,
    result: () => ({hz: median(samples), count}),
    get active() { return Boolean(session?.timer); },
    get error() { return error; }
  };
}
