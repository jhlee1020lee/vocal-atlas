export function lessonCopy(step, vowel, syllable, frame, valid, band) {
  if (band==='outside') return {
    label:'연습할 음', title:valid?'편하게 낼 수 있는 음을 골라요':'내 음역을 확인해요',
    action:valid?'고른 음이 설정한 음역 밖에 있어요. 음을 바꾸거나 예시 소리만 들어 보세요.':'높은 음을 낮은 음보다 높게 고르면 연습을 시작할 수 있어요.',
    check:'', marker:'음과 발음 설정', next:'음 설정 열기'
  };
  if (step==='prepare') return {
    label:'1 / 3　손 놓기', title:'갈비뼈 양옆에 손을 대세요',
    action:'가슴 아래쪽에서 단단한 갈비뼈가 만져지는 곳을 찾아요. 그림처럼 양옆에 손바닥을 가볍게 얹으세요.',
    check:'', marker:'양손을 댈 곳', next:'숨 들이쉬기'
  };
  if (step==='inhale') return {
    label:'2 / 3　들숨', title:'조용히 숨을 들이쉬세요',
    action:'두 손은 갈비뼈에 그대로 얹고, 어깨는 편하게 두세요. 화살표는 숨이 들어올 때 갈비뼈와 횡격막이 움직이는 방향이에요.',
    check:'손 사이가 조금 벌어지나요? 다음 버튼을 누를 때까지 평소처럼 숨 쉬어도 돼요.',
    marker:'파란 점은 들어오는 공기', next:'‘'+vowel.ko+'’ 소리 내기'
  };
  if (step==='done') return {
    label:'연습 마무리', title:'손을 내려놓고 잠깐 쉬세요',
    action:'평소처럼 숨을 쉬면서 턱과 어깨에 남은 힘을 풀어요.',
    check:'', marker:'편하게 쉬기', next:'처음부터 다시 하기'
  };
  const ko=vowel.ko;
  const short=syllable.text===ko?'편한 높이로 ‘'+ko+'’를 짧게 내세요':'‘'+syllable.text+'’에서 ‘'+ko+'’를 짧게 이어 보세요';
  const torso=frame==='torso';
  let action=torso?'아랫갈비 양옆에 손을 다시 얹고 작은 소리로 모음을 내세요.':vowel.title+'.';
  if(!torso&&ko==='아')action='‘아이’의 첫소리처럼 아래턱을 편하게 내려요.';
  if(!torso&&ko==='이')action='혀끝 바로 뒤의 넓은 부분을 앞쪽 입천장 가까이 올려요.';
  const check=torso?'손 아래 옆구리가 서서히 돌아오나요? 배가 처음부터 딱딱하게 굳으면 소리를 조금 줄여 보세요.':
    ko==='아'?'어금니 사이가 편하게 열리나요? 턱은 크게 벌리지 않아도 돼요.':
    ko==='이'?'혀 앞쪽은 올라가고 어금니 사이는 살짝 떠 있나요?':vowel.jaw;
  return {label:'3 / 3　소리 내기',title:short,action,check,marker:torso?'노란 점은 나가는 공기':'주황색은 움직여 볼 부위',next:'연습 마치기'};
}
