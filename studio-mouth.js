// Mid-sagittal teaching model, facing right. The coordinates illustrate relative
// vowel postures, not measured distances or targets for a particular singer.
// Korean tongue ultrasound: Hwang & Ha (2026), doi:10.16876/klrc.2026.67.24.1.
const positions = {
  rest: { jaw: 0,  gap: 1,  round: 0,  root: 90, x: 147, y: 99 },
  air:  { jaw: 11, gap: 15, round: 1,  root: 90, x: 145, y: 112 },
  a:    { jaw: 33, gap: 38, round: 0,  root: 79, x: 141, y: 128 },
  eo:   { jaw: 23, gap: 26, round: 2,  root: 77, x: 117, y: 117 },
  e:    { jaw: 13, gap: 18, round: 0,  root: 94, x: 161, y: 99 },
  i:    { jaw: 3,  gap: 9,  round: -2, root: 99, x: 166, y: 84 },
  o:    { jaw: 15, gap: 18, round: 16, root: 79, x: 113, y: 97 },
  u:    { jaw: 6,  gap: 7,  round: 22, root: 85, x: 125, y: 91 },
  eu:   { jaw: 4,  gap: 10, round: 0,  root: 90, x: 142, y: 88 }
};

let nextId = 0;
function interpolate(a, b, t) {
  const result = {};
  for (const key of Object.keys(a)) result[key] = a[key] + (b[key] - a[key]) * t;
  return result;
}

export function createMouth(container) {
  // Each instance needs its own paint servers, including in side-by-side views.
  const id = 'tract-' + ++nextId + '-';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 304 248');
  svg.setAttribute('role', 'img');
  svg.style.cssText = 'display:block;width:100%;height:100%;overflow:hidden';
  svg.innerHTML = `
    <defs>
      <radialGradient id="${id}field" cx=".53" cy=".45" r=".62">
        <stop stop-color="#1c3545"/><stop offset="1" stop-color="#0b1625"/>
      </radialGradient>
      <linearGradient id="${id}tissue" x1="0" x2="1" y1=".4" y2=".6">
        <stop stop-color="#20334a"/><stop offset=".62" stop-color="#40556b"/><stop offset="1" stop-color="#697687"/>
      </linearGradient>
      <linearGradient id="${id}air">
        <stop stop-color="#22555e"/><stop offset=".48" stop-color="#3b898e"/><stop offset=".8" stop-color="#66c6b8"/>
        <stop offset="1" stop-color="#65c6b8" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="${id}bone" x1=".35" x2=".5" y1="0" y2="1">
        <stop stop-color="#ffedd3"/><stop offset=".8" stop-color="#b59e8c"/><stop offset="1" stop-color="#937c73"/>
      </linearGradient>
      <linearGradient id="${id}enamel" x1="0" x2="1" y1="0" y2=".3">
        <stop stop-color="#c2bcb2"/><stop offset=".58" stop-color="#fff9e7"/><stop offset="1" stop-color="#eadcc7"/>
      </linearGradient>
      <linearGradient id="${id}coral" x1=".45" x2=".55" y1="0" y2="1">
        <stop stop-color="#ffb391"/><stop offset=".22" stop-color="#f67f75"/><stop offset=".67" stop-color="#bf515d"/><stop offset="1" stop-color="#743847"/>
      </linearGradient>
      <linearGradient id="${id}lip" x1=".15" x2=".74" y1="1" y2="0">
        <stop stop-color="#a74154"/><stop offset=".6" stop-color="#ea6966"/><stop offset="1" stop-color="#ffa68b"/>
      </linearGradient>
      <clipPath id="${id}clip"><path data-part="clip"/></clipPath>
    </defs>
    <rect x="-1" y="-1" width="306" height="250" fill="url(#${id}field)"/>
    <g stroke-linejoin="round" stroke-linecap="round">
      <path data-part="face" fill="url(#${id}tissue)" stroke="#8ea3b4" stroke-width="2"/>
      <path d="M45 250 Q39 203 43 147 C47 98 33 52 65 23 Q86 5 125 5 L175 5 Q202 8 214 32 L232 53 L197 66 L81 65 Q68 92 76 130 L88 194 L91 250Z" fill="#101f30"/>
      <path d="M44 249 C37 196 43 165 44 126 C45 97 39 72 52 51" fill="none" stroke="#90abb4" stroke-width="3"/>
      <path d="M52 65 Q55 36 89 25 Q137 9 176 21 Q195 27 210 44 L224 57 Q190 48 161 48 Q101 47 72 66 Q59 84 59 109Z" fill="#29465b"/>
      <path d="M68 47 C92 17 143 19 172 29 C177 31 175 35 169 35 Q109 27 68 47 M68 60 Q98 37 155 42 Q168 45 160 48 C129 47 94 49 68 60" fill="#576d80" stroke="#78909c" stroke-width="1.2"/>
      <path d="M195 28 Q215 30 236 53 Q225 44 214 47" fill="none" stroke="#a5b1bb" stroke-width="2" opacity=".65"/>
      <path d="M218 61 Q231 49 248 56 Q242 65 228 65Z" fill="#172839"/>
      <path d="M228 56 Q236 52 246 55" fill="none" stroke="#c2c0bd" stroke-width="1.6"/>
      <path data-part="lumen" fill="url(#${id}air)"/>
      <path data-part="velum" fill="#be7880" stroke="#fcafa0" stroke-width="1.8"/>
      <path d="M96 68 C130 55 173 51 200 62 Q215 66 219 77 L218 90 L202 88 Q193 81 184 76 C155 63 119 73 96 77Z" fill="url(#${id}bone)" stroke="#e5cab4" stroke-width="1.5"/>
      <path d="M102 77 C134 68 169 61 194 82 Q201 88 207 88" fill="none" stroke="#93555a" stroke-width="6"/>
      <path d="M102 79 C134 70 169 63 194 84 Q202 90 208 90" fill="none" stroke="#ffc1a7" stroke-width="2.2"/>
      <path d="M206 71 Q211 66 215 74 L221 98 Q222 105 215 105 Q208 105 208 102 L204 92Z" fill="url(#${id}enamel)" stroke="#71635c" stroke-width="1.5"/>
      <path d="M199 85 Q205 87 211 83 Q218 79 223 83 L224 89 Q217 85 211 89 Q204 92 199 90Z" fill="#d98983"/>
      <path data-part="floor" fill="#754658" stroke="#a9767c" stroke-width="1.5"/>
      <g data-part="mandible">
        <path d="M193 135 Q195 128 203 126 L216 126 Q217 137 222 143 Q229 155 219 164 Q213 169 205 169 Q187 167 166 166 Q194 162 194 155Z" fill="url(#${id}bone)" stroke="#ecd4bf" stroke-width="1.5"/>
        <path d="M201 114 Q203 110 209 111 Q215 111 215 115 L210 141 Q209 144 206 141Z" fill="url(#${id}enamel)" stroke="#685f59" stroke-width="1.5"/>
        <path d="M194 129 Q199 125 203 126 Q213 129 218 124 L219 130 Q214 135 203 133 Q197 132 194 136Z" fill="#e28e83"/>
        <path d="M202 152 Q205 161 219 154" fill="none" stroke="#f4dcc3" stroke-width="1.8"/>
      </g>
      <path data-part="tongue" fill="url(#${id}coral)" stroke="#ffa996" stroke-width="2.1"/>
      <g clip-path="url(#${id}clip)" fill="none">
        <path data-part="fibres" stroke="#803745" stroke-width="2.2" opacity=".32"/>
        <path data-part="surface" stroke="#ffd0aa" stroke-width="2.8"/>
        <path data-part="layer" stroke="#ffd0aa" stroke-width="1.5" opacity=".55" transform="translate(2 6)"/>
      </g>
      <path data-part="top" fill="url(#${id}lip)" stroke="#ffaf9a" stroke-width="1.8"/>
      <path data-part="bottom" fill="url(#${id}lip)" stroke="#ffaf9a" stroke-width="1.8"/>
      <path data-part="shine" fill="none" stroke="#ffe3c4" stroke-width="2.1" opacity=".65"/>
      <path d="M119 228 Q118 203 111 192 Q118 189 125 194 Q134 217 127 245" fill="#607c8b" stroke="#90aebb" stroke-width="1.6"/>
      <path d="M93 187 C77 183 74 169 72 171 C67 176 74 191 83 199 Q89 207 88 216" fill="#b57670" stroke="#efa496" stroke-width="1.7"/>
    </g>`;
  const parts = Object.fromEntries([...svg.querySelectorAll('[data-part]')].map(el => [el.dataset.part, el]));
  const path = (part, d) => parts[part].setAttribute('d', d);
  container.append(svg);

  function draw(pose, seal) {
    const {jaw, gap, round, root, x, y, contact} = pose;
    const retreat = jaw * .42;
    const tip = 199 - retreat;
    const tipY = 117 + jaw;
    const crest = 246 + round;
    const lower = crest - 4 - retreat * .5;
    const lipY = 108 + gap;
    const chin = 232 - retreat;
    const palate = 71 - 28 * seal;
    // In a hum the inner edge of the lower lip follows the upper lip. Keep
    // the teeth apart and stop the oral airway at their shared lip contour.
    const lipEnd = lower - 5 + contact * (crest - lower + 3);
    const lipHeight = lipY + contact * (107 - lipY);
    const meet = lower - 17 + contact * (240 - lower);
    const meetY = lipY + 3 + contact * (98 - lipY);
    const curve = lower - 10 + contact * (crest + 2 - lower);
    const curveY = lipY + contact * (109 - lipY);
    const exit = crest + 16 - contact * 37;

    // The fixed maxilla frames the mobile lower incisor, chin and lower lip.
    path('face', `M18 -5 H200 C214 14 237 32 261 43 Q275 54 261 62 Q255 65 239 66 Q231 70 232 82 L232 96 L215 98 L${tip+10} ${tipY+9} L${lower-6} ${lipY+9} Q${chin-9} ${lipY+17} ${chin} ${142+jaw} C${chin+13} ${162+jaw} ${chin-1} ${179+jaw} ${chin-19} ${180+jaw} Q147 ${180+jaw} 137 208 Q128 221 132 252 H21 C15 209 14 174 9 136 Q-1 58 18 -5Z`);
    parts.mandible.setAttribute('transform', `translate(${-retreat} ${jaw}) rotate(${jaw*.32} 208 113)`);
    path('floor', `M94 174 Q95 193 112 191 Q155 ${180+jaw*.4} ${tip-3} ${153+jaw} L${tip+9} ${tipY+11} L${tip-4} ${tipY+4} Q143 ${y+14} 104 159Z`);
    path('lumen', `M45 252 Q39 194 45 128 Q45 102 43 73 Q54 87 89 73 L158 60 L209 83 L222 99 L${exit} 105 L${exit} ${lipHeight+3} Q${curve} ${curveY+1} ${meet} ${meetY+1} Q${tip+19} ${tipY+3} ${tip+15} ${tipY+6} L${tip} ${tipY+6} L108 161 L84 184 Q92 213 92 252Z`);
    path('velum', `M116 65 C82 61 ${palate} ${73-16*seal} ${palate} ${92-23*seal} Q${palate} ${100-20*seal} ${palate+6} ${106-17*seal} Q${palate+11} ${112-14*seal} ${palate+15} ${103-16*seal} C${palate+20} ${91-13*seal} 92 81 112 77Z`);

    const blade = (tip - x) * .45;
    const contour = `M89 180 C${root-5} 153 ${root-3} ${y} ${x} ${y} C${x+blade} ${y} ${tip-18} ${tipY+1} ${tip-5} ${tipY}`;
    const shape = contour + ` Q${tip+3} ${tipY} ${tip-1} ${tipY+8} Q${tip-5} ${tipY+17} ${tip-26} ${tipY+16} C141 ${tipY+14} 128 177 104 187 Q94 191 89 180Z`;
    path('tongue', shape);
    path('clip', shape);
    path('surface', contour);
    path('layer', contour);
    let fibres = '';
    for (let i = 0; i < 8; i++) {
      const rx = root + 7 + i * (tip - root - 13) / 7;
      fibres += `M${tip-12-i*1.3} ${153+jaw*.8} Q${rx+7} ${y+42} ${rx} ${y+11+i*1.5}`;
    }
    path('fibres', fibres);
    path('top', `M225 82 Q233 78 ${crest-7} 88 C${crest-2} 92 ${crest+5} 104 ${crest-2} 107 Q${crest-8} 109 223 101Z`);
    path('bottom', `M${tip+15} ${tipY+5} Q${tip+19} ${tipY+2} ${meet} ${meetY} Q${curve} ${curveY} ${lipEnd} ${lipHeight} C${lipEnd+10} ${lipHeight} ${lower+3} ${lipY+11} ${lower-8} ${lipY+14} Q${lower-18} ${lipY+18} ${tip+18} ${tipY+16}Z`);
    path('shine', `M${lipEnd-5} ${lipHeight+4} Q${lipEnd-1} ${lipHeight+3} ${lipEnd+2} ${lipHeight+4} M${crest-8} 93 L${crest-5} 98`);
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, current, lastKey = '', transition;
  function update(vowel, amount = 1, breath = 'sound', jawScale = 1, slack = 0) {
    const id = vowel?.id || 'a';
    const t = breath === 'hum' ? 0 : Math.max(0, Math.min(1, amount));
    const scale = Math.max(.70, Math.min(1.35, jawScale));
    const key = id + '/' + breath + '/' + t.toFixed(3) + '/' + scale.toFixed(3) + '/' + slack.toFixed(2);
    if (key === lastKey) return;
    const base = breath === 'inhale' ? positions.air : positions.rest;
    const target = positions[id] || positions.a;
    const next = interpolate(base, target, t);
    // Only scale the voiced opening. The tip follows the lower incisor, while
    // the body of the tongue moves less so the vowel remains recognizable.
    const adjustment = t * target.jaw * (scale - 1);
    next.jaw += adjustment + 9*slack;
    next.gap += adjustment;
    next.y += .58 * adjustment + 5*slack;
    next.contact = breath === 'hum' || breath === 'sound' ? Math.max(0, 1 - t * 4) : 0;
    next.seal = t;
    const switched = lastKey && !lastKey.startsWith(id + '/');
    if (!lastKey || switched) {
      svg.setAttribute('aria-label', `${vowel?.ko || '아'} 모음의 입 안 단면. 오른쪽이 입술이에요.`);
    }
    lastKey = key;
    if (switched && !reduced.matches) transition = {from: current, start: performance.now()};
    if (frame) cancelAnimationFrame(frame);
    function paint(now) {
      const f = transition ? Math.min(1, Math.max(0, (now - transition.start) / 180)) : 1;
      current = f < 1 ? interpolate(transition.from, next, f * f * (3 - 2 * f)) : next;
      draw(current, current.seal);
      if (f < 1) frame = requestAnimationFrame(paint);
      else { frame = 0; transition = null; }
    }
    paint(performance.now());
  }
  return {update, destroy() { cancelAnimationFrame(frame); svg.remove(); }};
}
