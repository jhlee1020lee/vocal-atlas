const initials = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const medials = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
const finals = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
// The atlas depicts seven sustained vowel shapes. Glides are explained separately.
const nuclei = ['a','e','a','e','eo','e','eo','e','o','a','e','e','o','u','eo','e','i','u','eu','i','i'];
const glides = {
  'ㅑ':'이','ㅒ':'이','ㅕ':'이','ㅖ':'이','ㅛ':'이','ㅠ':'이',
  'ㅘ':'우','ㅙ':'우','ㅚ':'우','ㅝ':'우','ㅞ':'우','ㅟ':'우','ㅢ':'으'
};
function startCue(initial) {
  if ('ㅂㅃㅍㅁ'.includes(initial)) return '두 입술을 가볍게 붙였다가 열어요.';
  if ('ㄴㄷㄸㅌㄹ'.includes(initial)) return '혀끝을 윗니 뒤쪽에 잠깐 댔다가 떼요.';
  if ('ㄱㄲㅋ'.includes(initial)) return '혀 뒤쪽이 여린입천장에 잠깐 닿았다 떨어져요.';
  if ('ㅅㅆ'.includes(initial)) return '혀 앞쪽으로 공기가 지나갈 좁은 틈을 만들어요.';
  if ('ㅈㅉㅊ'.includes(initial)) return '혀 앞쪽을 입천장에 댔다가 좁은 틈으로 풀어요.';
  if (initial === 'ㅎ') return '숨이 가볍게 빠져나오면서 모음으로 이어져요.';
  return '';
}
export function readSyllable(input) {
  const text=input.trim().normalize('NFC');
  if (!/^[가-힣]$/.test(text)) return null;
  const code=text.charCodeAt(0)-0xac00;
  const initial=initials[Math.floor(code/588)];
  const middle=Math.floor(code/28)%21;
  const vowelId=nuclei[middle];
  const medial=medials[middle], final=finals[code%28];
  const plainI=medial==='ㅢ' && initial!=='ㅇ';
  const plainEo=medial==='ㅕ' && 'ㅈㅉㅊ'.includes(initial);
  const glide=plainI||plainEo ? '' : glides[medial];
  const steps=[];
  if (initial!=='ㅇ') steps.push('첫소리 ‘'+initial+'’에서는 '+startCue(initial));
  if (glide) steps.push('‘'+glide+'’에 가까운 입 모양에서 짧게 옮겨 가요.');
  if (final) steps.push('모음을 이은 뒤 끝에서 받침 ‘'+final+'’로 마쳐요.');
  if (medial==='ㅐ'||medial==='ㅒ'||medial==='ㅙ') steps.push('여기서는 ‘애’와 ‘에’를 비슷하게 내는 발음을 예로 들어요.');
  if (medial==='ㅚ'||medial==='ㅟ') steps.push('두 모음이 이어지는 발음을 예로 들어요.');
  return {text,vowelId,steps};
}
