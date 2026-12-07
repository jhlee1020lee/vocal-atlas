// These are practice cues for a chosen range and vowel. They do not estimate exertion.
const mouthByVowel = {
  a: '아래턱을 편하게 열고 혀를 낮게 두어 ‘아’를 이어요.',
  i: '혀 앞쪽을 입천장 가까이 올려 ‘이’를 내요. 어금니 사이에는 작은 틈을 남겨요.',
  u: '혀 몸통을 둥글게 올리고 입술 가운데 작은 틈을 남겨 ‘우’를 이어요.',
  e: '‘이’에서 턱을 조금 더 열고 혀 앞쪽을 살짝 낮춰 ‘에’를 내요.',
  o: '혀 몸통 뒤쪽을 둥글게 들고 입술을 모아 ‘오’를 이어요.',
  eo: '‘어디’의 첫소리처럼 입술을 편안히 벌리고 턱을 열어 ‘어’를 내요.',
  eu: '‘우’에서 입술을 풀고 혀 가운데를 높여 ‘으’를 내요.',
};

const highMouthByVowel = {
  a: '‘아’를 낼 때 아래턱이 편하게 열릴 여유를 둬요. 입을 크게 벌리려다 턱이 굳으면 낮은 음에서 다시 시작해요.',
  i: '혀 앞쪽으로 ‘이’ 소리를 만들고 어금니 사이에 여유를 둬요. 입꼬리를 더 당길 필요는 없어요.',
  u: '입술 가운데에 ‘우’의 둥근 틈을 남겨요. 소리가 막히면 입술의 틈을 조금 넓혀 보세요.',
  e: '혀 앞쪽으로 ‘에’를 만들고 턱이 움직일 여유를 둬요. 높은 음에서 모음이 어떻게 들리는지 들어 보세요.',
  o: '‘오’의 둥근 입 모양으로 시작해요. 입술이 굳으면 둥근 틈을 조금 넓혀 보세요.',
  eo: '‘어’를 말할 때의 입술 모양으로 시작해요. 음이 올라가도 혀뿌리나 턱을 뒤로 당기지 않아요.',
  eu: '‘으’의 입술 모양을 유지하고 어금니 사이는 살짝 열어 둬요. 입술을 옆으로 세게 당길 필요는 없어요.',
};

const soundByBand = {
  low: {
    breath: '아랫갈비뼈와 배가 움직이면서 숨이 나가요. 첫 순간에 숨이 한꺼번에 빠지면 편한 크기로 음을 짧게 내 봐요.',
    larynx: '높은 음을 낼 때보다 성대가 천천히 떨려요. 낮게 들리게 하려고 후두를 억지로 내리지 않아요.',
    release: '낮은 음을 따라 고개까지 숙이지 않게 시선을 정면에 둬요.',
  },
  mid: {
    breath: '한 음을 잇는 동안 갈비뼈와 배의 근육이 날숨을 조절해요. 아랫갈비뼈 옆에 손을 가볍게 대고 움직임을 느껴 보세요.',
    larynx: '후두 안 근육이 성대를 가까이 모으면 폐에서 올라온 공기에 성대가 떨려요. 편한 높이에서 말하듯 첫소리를 내 보세요.',
    release: '두 발에 체중을 나눠 싣고 어깨를 편하게 둬요. 앉아 있다면 엉덩이가 의자에 편안히 닿게 해요.',
  },
  high: {
    breath: '배와 옆구리의 근육이 날숨을 조절해요. 높은 음에서도 배를 갑자기 조여 숨을 밀어내지 말고 편한 크기로 짧게 내 보세요.',
    larynx: '높은 음에서는 성대가 더 빠르게 떨려요. 후두 안의 윤상갑상근은 성대의 길이와 장력을 조절하는 데 관여해요.',
    release: '높은 음을 좇아 턱끝이나 어깨가 들리는지 살펴봐요. 목이 조이면 편하게 낼 수 있는 낮은 음으로 옮겨요.',
  },
};

export function getVoiceCues(vowel, band, phase) {
  const vowelName = vowel.ko;

  if (phase === 'rest') {
    return {
      breath: '호흡이 평소 리듬으로 돌아오게 둬요. 다음 들숨을 서두르지 않아요.',
      larynx: '조용히 숨 쉴 때 성대 사이가 열려 공기가 드나들어요.',
      mouth: `‘${vowelName}’ 모양을 풀고 입술과 혀를 편하게 둬요.`,
      release: band === 'outside'
        ? '다음에는 선택한 음역 안에서 편히 낼 수 있는 음을 골라요.'
        : '턱과 어깨에 남은 긴장을 풀어요. 목소리가 쉬었거나 목이 아프면 연습을 마쳐요.',
    };
  }

  if (band === 'outside') {
    return {
      breath: phase === 'inhale'
        ? '지금은 평소처럼 편하게 숨을 들이쉬어요. 범위 밖 음에 맞추려고 숨을 가득 채울 필요는 없어요.'
        : '선택한 음역 밖의 음이에요. 기준음을 들으면서 평소처럼 숨을 쉬어요.',
      larynx: '이 음은 듣기로 확인하고, 따라 부를 때는 편한 음역 안의 음을 골라요.',
      mouth: `‘${vowelName}’의 혀와 입 모양은 소리 없이 살펴볼 수 있어요.`,
      release: '어깨와 턱을 편하게 두고 다음 음을 골라요.',
    };
  }

  if (phase === 'inhale') {
    return {
      breath: '횡격막이 수축해 내려가고 바깥갈비사이근이 갈비뼈를 들어 가슴이 넓어져요. 양손을 아랫갈비뼈 옆에 대고 조용히 숨을 들이쉬어요.',
      larynx: '성대 사이가 벌어져 공기가 들어와요. 숨을 참지 않고 다음 소리로 이어요.',
      mouth: `입술과 턱을 편하게 두고 숨을 들이쉰 뒤, 소리를 시작할 때 ‘${vowelName}’ 모양을 잡아요.`,
      release: band === 'high'
        ? '높은 음을 준비할 때도 어깨를 끌어 올리거나 턱을 내밀 필요는 없어요.'
        : '발바닥을 바닥에 두고 어깨가 귀 쪽으로 들리지 않는지 살펴봐요.',
    };
  }

  return {
    ...soundByBand[band],
    mouth: band === 'high' ? highMouthByVowel[vowel.id] : mouthByVowel[vowel.id],
  };
}

export const voiceSources = [
  { label: '존스홉킨스의 목 조임과 음성 피로 설명', url: 'https://www.hopkinsmedicine.org/health/conditions-and-diseases/muscle-tension-dysphonia' },
  { label: '건강한 가수에서 관찰한 성대 위쪽의 움직임', url: 'https://pubmed.ncbi.nlm.nih.gov/23877891/' },
  { label: '영국 프림리 헬스의 편한 음높이와 턱 이완 연습', url: 'https://www.fhft.nhs.uk/patients-and-visitors/patient-information-library/deconstriction-releasing-tension-throat-and-voice' },
  { label: '뉴사우스웨일스대 음성학 강의와 성대 진동 시연', url: 'https://newt.phys.unsw.edu.au/jw/voice.html' },
  { label: '미국 음성재단의 성대 진동과 음높이 해설', url: 'https://voicefoundation.org/health-science/voice-disorders/anatomy-physiology-of-voice-production/understanding-voice-production/' },
  { label: '들숨과 발성 때 성대의 움직임', url: 'https://www.nidcd.nih.gov/health/taking-care-your-voice' },
  { label: '성악가의 횡격막과 갈비뼈를 촬영한 MRI 연구', url: 'https://pubmed.ncbi.nlm.nih.gov/33382744/' },
  { label: '음높이에 따른 후두 연골의 움직임', url: 'https://pubmed.ncbi.nlm.nih.gov/27882556/' },
  { label: '소프라노의 모음과 음높이에 따른 입안 모양', url: 'https://pubmed.ncbi.nlm.nih.gov/21110548/' },
];
