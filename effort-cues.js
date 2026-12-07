// "engage" describes a voluntary task. "motion" describes physiology and is not
// an instruction to contract the highlighted muscle or an estimate of effort.
const mouthCues = {
  a: {
    anchor: 'jaw', kind: 'engage', place: '아래턱', action: '턱 편하게 열기',
    detail: '‘아이’의 첫소리처럼 턱을 열고 혀를 낮게 둬요. 턱이 뻐근해질 만큼 크게 벌릴 필요는 없어요.',
  },
  i: {
    anchor: 'tongue', kind: 'engage', place: '혀 앞쪽', action: '앞쪽 살짝 올리기',
    detail: '혀끝 바로 뒤의 넓은 부분을 앞쪽 입천장 가까이 가져가 ‘이’를 내요. 어금니는 살짝 떼요.',
  },
  u: {
    anchor: 'lips', kind: 'engage', place: '입술', action: '둥글게 모으기',
    detail: '‘우유’의 첫소리처럼 입술을 가볍게 모아 가운데 틈을 남겨요. 혀의 몸통도 둥글게 올라와요.',
  },
  e: {
    anchor: 'tongue', kind: 'engage', place: '혀 앞쪽', action: '‘이’보다 낮추기',
    detail: '‘이’에서 시작해 혀 앞쪽을 조금 낮추고 턱을 열어 ‘에’를 내요. 입꼬리는 편안히 둬요.',
  },
  o: {
    anchor: 'lips', kind: 'engage', place: '입술', action: '둥근 틈 남기기',
    detail: '‘오리’의 첫소리처럼 입술을 둥글게 열어요. 양쪽 입꼬리는 가까워지고 혀 몸통 뒤쪽은 둥글게 올라와요.',
  },
  eo: {
    anchor: 'jaw', kind: 'engage', place: '아래턱', action: '말하듯 가볍게 열기',
    detail: '‘어디’의 첫소리처럼 입술을 앞으로 모으지 않고 턱을 열어요. 턱을 뒤로 당기지 않아요.',
  },
  eu: {
    anchor: 'tongue', kind: 'engage', place: '혀 가운데', action: '가운데 살짝 올리기',
    detail: '‘우’라고 말할 때 모았던 입술을 풀고 혀 몸통의 가운데를 높여 ‘으’를 내요.',
  },
};

const shoulderRelease = {
  anchor: 'shoulder', kind: 'release', place: '양어깨', action: '으쓱한 어깨 풀기',
  detail: '어깨가 귀 쪽으로 올라갔다면 편하게 놓아요. 아래로 꾹 누를 필요는 없어요.',
};
const jawRelease = {
  anchor: 'jaw', kind: 'release', place: '아래턱', action: '어금니 살짝 떼기',
  detail: '이를 악물고 있다면 살짝 떼어 턱이 움직일 여유를 둬요.',
};

const bandCues = {
  low: {
    folds: {
      anchor: 'folds', kind: 'motion', place: '성대', action: '천천히 떨려요',
      detail: '더 높은 음을 낼 때에 비해 성대의 진동 횟수가 줄어요. 후두를 손으로 누르거나 아래로 끌어내리지 않아요.',
    },
    breath: {
      anchor: 'abdomen', kind: 'engage', place: '배와 옆구리', action: '첫숨 조금씩 보내기',
      detail: '배와 갈비뼈 주변 근육이 날숨을 조절해요. 낮은 음의 첫소리에 숨이 몰리면 편한 크기로 짧게 내 봐요.',
    },
    release: {
      anchor: 'neck', kind: 'release', place: '목 바깥', action: '고개 숙이지 않기',
      detail: '낮은 음을 따라 고개를 숙이면 목 앞이 접힐 수 있어요. 시선을 정면에 두고 낮은 소리를 들어 봐요.',
    },
  },
  mid: {
    folds: {
      anchor: 'folds', kind: 'motion', place: '성대', action: '날숨에 떨려요',
      detail: '소리를 시작하면 후두 안 근육이 성대를 가까이 모으고, 폐에서 올라오는 공기에 성대가 떨려요.',
    },
    breath: {
      anchor: 'abdomen', kind: 'motion', place: '배와 옆구리', action: '옆구리가 천천히 돌아와요',
      detail: '갈비뼈 주변과 배의 근육이 함께 날숨을 조절해요. 옆구리에 손을 가볍게 얹고 한 음을 이을 때 어떻게 움직이는지 느껴 보세요.',
    },
    release: {
      anchor: 'neck', kind: 'release', place: '목 바깥', action: '목에 준 힘 풀기',
      detail: '편한 크기로 모음을 내 보세요. 말할 때보다 목 주변이 뻣뻣해지면 잠깐 쉬었다가 짧게 시작해요.',
    },
  },
  high: {
    folds: {
      anchor: 'folds', kind: 'motion', place: '성대', action: '더 빠르게 떨려요',
      detail: '성대의 길이와 장력을 조절하는 후두 안 근육이 음높이 변화에 관여해요. 높은 음일수록 성대는 1초에 더 많이 떨려요.',
    },
    breath: {
      anchor: 'abdomen', kind: 'engage', place: '배와 옆구리', action: '숨 고르게 이어가기',
      detail: '배와 갈비뼈 주변 근육이 날숨을 조절해요. 높은 음이라고 배를 갑자기 조여 숨을 세게 밀어낼 필요는 없어요.',
    },
    release: {
      anchor: 'neck', kind: 'release', place: '목 바깥', action: '턱끝 치켜들지 않기',
      detail: '높은 음을 좇아 턱끝이 들리면 시선을 다시 정면에 둬요. 목이 조이면 편한 음으로 내려와요.',
    },
  },
};

const inhaleCues = [
  {
    anchor: 'ribs', kind: 'motion', place: '아랫갈비', action: '숨을 쉬면 옆으로 벌어져요',
    detail: '양손을 아랫갈비뼈 옆에 가볍게 대고 숨을 들이쉬어요. 갈비뼈를 억지로 벌리지 않아도 손 사이가 조금 넓어져요.',
  },
  {
    anchor: 'diaphragm', kind: 'motion', place: '횡격막', action: '수축해 내려가요',
    detail: '들숨에 폐 아래의 횡격막이 수축해 내려가면서 가슴 안 공간이 넓어져요.',
  },
  {
    anchor: 'folds', kind: 'motion', place: '성대', action: '사이가 벌어져요',
    detail: '조용히 숨을 들이쉴 때 성대 사이가 벌어져 공기가 들어와요.',
  },
  shoulderRelease,
  jawRelease,
];

const restCues = [
  {
    anchor: 'ribs', kind: 'motion', place: '갈비뼈', action: '평소처럼 움직여요',
    detail: '소리가 끝나면 가슴이 평소 호흡의 리듬으로 돌아와요. 다음 숨이 들어올 때까지 편하게 쉬어요.',
  },
  jawRelease,
  shoulderRelease,
];

const listenOnlyCues = [
  {
    anchor: 'folds', kind: 'motion', place: '성대', action: '숨길이 열려요',
    detail: '선택한 음역 밖이니 기준음만 들어요. 소리 내지 않고 조용히 숨 쉴 때 성대 사이가 열려요.',
  },
  jawRelease,
  shoulderRelease,
];

export function effortCues(vowel, band, phase) {
  if (band === 'outside') return listenOnlyCues;
  if (phase === 'rest') return restCues;
  if (phase === 'inhale') return inhaleCues;

  const mouth = mouthCues[vowel];
  const { folds, breath, release } = bandCues[band];
  const dome={anchor:'diaphragm',kind:'motion',place:'횡격막',action:'서서히 올라와요',
    detail:'한 음을 잇는 동안 갈비뼈와 배의 움직임이 날숨의 속도를 조절해요. 횡격막은 차츰 둥근 모양으로 돌아와요. 손으로는 옆구리의 변화를 느껴 보세요.'};
  const cues = [mouth, folds, breath, release, dome];
  if (phase === 'sound') {
    cues.push(mouth.anchor === 'jaw' || band === 'high' ? shoulderRelease : jawRelease);
  }
  return cues;
}
