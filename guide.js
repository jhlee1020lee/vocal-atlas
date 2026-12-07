// The formant values are synthesis presets in Hz for the listening examples.
// They are not measurements, targets for a singer, or estimates of muscle effort.
export const vowels = [
  {
    id: 'a', ko: '아', ipa: 'a', label: '입을 여는 모음', example: '아이',
    title: '턱을 열고 혀를 낮춰요',
    description: '‘아이’의 첫소리를 늘여 보세요. 아래턱이 열리고 혀와 입천장 사이가 넓어져요.',
    tongue: '혀를 낮고 넓게 둬요. 혀끝으로 아랫니를 밀 필요는 없어요.',
    jaw: '아래턱을 편하게 내려 위아래 어금니 사이에 틈을 만들어요.',
    lips: '입술을 편안하게 벌려요. 입꼬리를 양옆으로 당기지 않아도 돼요.',
    cue: '말하듯 짧게 ‘아’ 한 뒤, 같은 높이와 크기로 그 소리만 조금 늘여 보세요.',
    formants: [760, 1280, 2680],
  },
  {
    id: 'i', ko: '이', ipa: 'i', label: '혀 앞쪽을 높이는 모음', example: '이름',
    title: '혀 앞쪽을 입천장 가까이 올려요',
    description: '‘이름’의 첫소리를 길게 내 보세요. ‘아’에서 ‘이’로 옮기면 혀 앞쪽이 높아져요.',
    tongue: '혀끝 바로 뒤의 넓은 부분을 앞쪽 입천장 가까이에 둬요. 공기가 지날 틈은 남겨요.',
    jaw: '‘아’보다 턱을 조금 닫아요. 위아래 이를 꽉 맞물리지 않아요.',
    lips: '입술을 둥글게 모으지 않고 가볍게 벌려요. 일부러 활짝 웃을 필요는 없어요.',
    cue: '같은 음에서 ‘아’에서 ‘이’로 천천히 옮겨 보세요. 턱을 물지 않고도 소리가 바뀌는지 들어 보세요.',
    formants: [300, 2290, 3000],
  },
  {
    id: 'u', ko: '우', ipa: 'u', label: '입술을 모으는 모음', example: '우유',
    title: '입술 가운데에 둥근 틈을 남겨요',
    description: '‘우유’의 첫소리를 늘여 보세요. 입술이 모이고 혀의 가운데에서 뒤쪽까지 둥글게 올라와요.',
    tongue: '혀끝은 아랫니 쪽에 가볍게 두고 혀의 몸통을 둥글게 올려요.',
    jaw: '입을 작게 벌려요. 턱끝을 앞으로 밀지 않아도 돼요.',
    lips: '입술을 살짝 내밀고 가운데에 작은 틈을 남겨요. 입술끼리 붙으면 소리가 막혀요.',
    cue: '‘우’를 말한 입 모양으로 한 음을 길게 내 보세요. 입술이 떨릴 만큼 세게 오므렸다면 조금 풀어요.',
    formants: [340, 850, 2300],
  },
  {
    id: 'e', ko: '에', ipa: 'e', label: '혀 앞쪽을 쓰는 모음', example: '에어컨',
    title: '‘이’에서 턱을 조금 더 열어요',
    description: '‘에어컨’의 첫소리를 늘여 보세요. ‘이’보다 혀와 입천장 사이에 여유가 생겨요.',
    tongue: '혀의 몸통을 앞쪽에 두고, ‘이’를 낼 때보다 조금 낮춰요.',
    jaw: '‘이’에서 아래턱을 조금 열어 보세요. 편하게 말할 때의 ‘에’가 기준이에요.',
    lips: '입술을 둥글게 모으지 않고 자연스럽게 열어요.',
    cue: '한 음으로 ‘이’에서 ‘에’로 옮겨 보세요. 첫소리보다 턱이 조금 내려가는지 거울로 확인해요.',
    formants: [480, 2000, 2750],
  },
  {
    id: 'o', ko: '오', ipa: 'o', label: '입술을 둥글게 여는 모음', example: '오리',
    title: '입술을 둥글게 열고 소리를 이어요',
    description: '‘오리’의 첫소리를 늘여 보세요. 거울로 보면 ‘아’를 낼 때보다 양쪽 입꼬리가 가까워져요.',
    tongue: '혀 몸통의 뒤쪽을 둥글게 들어요. 혀뿌리를 목으로 당기지 않아요.',
    jaw: '‘아’보다 조금 닫고, 평소 ‘오’라고 말할 때 편한 간격을 유지해요.',
    lips: '양쪽 입꼬리를 모아 둥근 입구를 만들어요. 볼을 부풀릴 필요는 없어요.',
    cue: '‘아, 오’를 같은 높이로 번갈아 내며 거울로 입술을 보세요. ‘오’가 됐을 때 그 모양으로 한 음을 이어요.',
    formants: [420, 780, 2450],
  },
  {
    id: 'eo', ko: '어', ipa: 'ʌ', label: '입술을 편안히 여는 모음', example: '어디',
    title: '입술을 풀고 평소의 ‘어’를 이어요',
    description: '‘어디’의 첫소리를 편하게 내 보세요. 입술을 둥글게 모은 ‘오’와 소리를 비교해 보세요.',
    tongue: '혀끝은 편하게 두고 혀의 몸통을 입안 가운데에서 뒤쪽에 둬요.',
    jaw: '‘어’라고 대답할 때처럼 아래턱을 열어요. 턱을 뒤로 당기지 않아요.',
    lips: '입술을 앞으로 내밀지 않고 벌려요. 둥글게 모았던 입꼬리를 풀어 보세요.',
    cue: '‘오’에서 입술을 풀며 ‘어’로 바꿔 보세요. 평소 ‘어?’ 하고 대답할 때 나는 모음과 비교해요.',
    formants: [570, 1100, 2550],
  },
  {
    id: 'eu', ko: '으', ipa: 'ɯ', label: '입술을 펴고 혀를 높이는 모음', example: '으뜸',
    title: '입술을 펴고 혀 가운데를 올려요',
    description: '‘으뜸’의 첫소리를 길게 내 보세요. ‘우’와 달리 입술을 앞으로 모으지 않아요.',
    tongue: '혀의 몸통 가운데를 높게 둬요. 혀 전체를 뒤로 당겨 고정하지 않아요.',
    jaw: '턱은 ‘아’보다 닫되 위아래 어금니를 살짝 떼요.',
    lips: '앞으로 모았던 입술을 풀어요. 입꼬리를 옆으로 세게 당기지 않아요.',
    cue: '‘우, 으’를 같은 음으로 번갈아 보세요. 거울로 두 모음에서 입술의 둥근 정도가 어떻게 달라지는지 확인해요.',
    formants: [380, 1480, 2500],
  },
];

export const regions = {
  mouth: {
    name: '혀와 입', category: '모음 만들기',
    action: '혀 안팎의 근육이 혀의 모양과 위치를 바꾸고, 입둘레근은 입술을 모아요. 턱이 열리는 정도도 모음 소리에 영향을 줘요.',
    practice: '‘아, 이, 우’를 같은 음으로 천천히 이어요. 거울로 턱과 입술을 보고, 혀의 어느 부분이 입천장에 가까워지는지 느껴 보세요.',
  },
  larynx: {
    name: '후두와 성대', category: '소리 내기',
    action: '숨을 들이쉴 때는 성대가 벌어져요. 소리를 내면 후두 안의 근육들이 성대를 가까이 모으고, 폐에서 올라오는 공기에 성대가 떨려요. 윤상갑상근은 성대를 늘여 음높이를 조절하는 데 관여해요.',
    practice: '편하게 말하는 높이에서 작게 ‘음’ 한 뒤 원하는 모음으로 이어요. 목을 누르거나 숨을 참지 말고, 목이 아프거나 소리가 쉬면 쉬어요.',
  },
  ribs: {
    name: '갈비사이근', category: '갈비뼈 움직임',
    action: '들숨에 바깥갈비사이근이 갈비뼈를 들어 가슴을 넓혀요. 한 음을 이어 갈 때는 갈비뼈와 배의 움직임이 함께 숨이 나가는 속도를 조절해요.',
    practice: '두 손을 아랫갈비뼈 양옆에 가볍게 대요. 숨을 들이쉴 때 손 사이가 넓어지는지, 소리를 이을 때 어떻게 돌아오는지 느껴 보세요.',
  },
  diaphragm: {
    name: '횡격막', category: '들숨과 날숨',
    action: '폐 아래의 둥근 근육이에요. 들숨에는 수축해 아래로 내려가고, 숨을 내보내며 한 음을 길게 부르면 대체로 서서히 올라와요.',
    practice: '편하게 숨을 들이쉬고 가벼운 소리로 한 음을 이어요. 횡격막을 억지로 밀어 내리려 하지 말고, 옆구리와 배가 움직일 여유를 둬요.',
  },
  abdomen: {
    name: '배와 옆구리', category: '날숨 조절',
    action: '배가로근과 배빗근을 비롯한 배 근육은 날숨에 필요한 압력을 조절해요. 쓰이는 정도는 음의 크기와 길이, 남은 숨에 따라 달라져요.',
    practice: '손바닥을 배 옆에 얹고, 짧은 ‘스’ 뒤에 편한 모음을 내 보세요. 손 아래의 변화를 느끼되 배를 시작부터 단단히 조이지 않아요.',
  },
  posture: {
    name: '등과 다리', category: '서 있는 자세',
    action: '척추세움근과 엉덩이, 다리의 근육이 몸통과 골반을 지탱해요. 한 모음에서 다른 모음으로 바뀔 때마다 이 부위에 더 힘을 줄 필요는 없어요.',
    practice: '두 발에 체중을 나눠 싣고 무릎을 편하게 둬요. 시선을 앞으로 향한 채 숨을 들이쉬고, 소리를 낼 때 턱이나 어깨가 들리는지 살펴보세요.',
  },
};

export const sources = [
  { label: '한국어 모음을 낼 때의 혀 모양', url: 'https://jslhd.org/_common/do.php?a=full&aidx=16931&bidx=1307',
    detail: '한국어 화자의 ‘아, 이, 우’를 초음파로 관찰한 연구예요. 같은 모음에서도 혀의 모양은 사람마다 조금씩 달랐어요.' },
  { label: '한국어 단모음 7개의 조음 차이', url: 'https://kiss.kstudy.com/Detail/Ar?key=4255139',
    detail: '황영과 하영우가 3차원 초음파로 혀의 앞, 가운데, 뒤를 비교했어요. 단면 그림은 모음끼리 비교하기 위해 단순화했어요.' },
  { label: '노래할 때 갈비뼈와 배의 움직임', url: 'https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0155084',
    detail: 'Salomoni 연구진이 성악가와 비전공자의 호흡을 측정했어요. 들숨과 노래하는 동안 몸통을 쓰는 방식에는 개인차가 있었어요.' },
  { label: '성대의 진동과 목소리 관리', url: 'https://www.nidcd.nih.gov/health/taking-care-your-voice',
    detail: '미국 국립 청각 및 의사소통 장애 연구소가 성대의 움직임, 편한 음역과 목소리 휴식을 설명해요.' },
  { label: '음높이와 후두 안의 움직임', url: 'https://pubmed.ncbi.nlm.nih.gov/27882556/',
    detail: '노래의 음높이가 달라질 때 후두의 연골이 움직이고 성대가 늘어나는 과정을 3차원 영상으로 관찰했어요.' },
  { label: '입과 혀를 움직이는 근육', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/11-3-axial-muscles-of-the-head-neck-and-back',
    detail: 'OpenStax 해부생리학 교재에서 혀 안팎의 근육과 입술, 턱, 등의 근육이 맡는 일을 확인할 수 있어요.' },
  { label: '횡격막과 갈비사이근의 작용', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/22-3-the-process-of-breathing',
    detail: '들숨과 날숨 때 가슴의 부피가 달라지는 과정과 호흡에 관여하는 근육을 설명해요.' },
];

// Schematic outlines, viewed from the side. Anterior is to the right.
// Tongue curves show a relative pattern, not a speaker's measured contour.
const outlines = {
  a:  { tongue: 'C109 103 119 92 134 89 S166 85 184 88 Q194 90 201 88', tip: 88, gap: 17, reach: 1,  anchor: [150, 93] },
  i:  { tongue: 'C112 99 128 84 143 71 S170 54 180 62 Q191 73 201 76', tip: 76, gap: 4,  reach: 0,  anchor: [165, 73] },
  u:  { tongue: 'C108 99 115 79 129 68 S151 65 165 73 Q185 83 200 78', tip: 78, gap: 6,  reach: 12, anchor: [138, 77] },
  e:  { tongue: 'C111 101 124 88 141 78 S166 66 181 72 Q191 80 201 79', tip: 79, gap: 8,  reach: 1,  anchor: [161, 79] },
  o:  { tongue: 'C107 101 112 83 125 71 S147 70 161 76 Q182 87 200 81', tip: 81, gap: 9,  reach: 8,  anchor: [132, 80] },
  eo: { tongue: 'C107 101 116 87 131 82 S155 80 173 85 Q189 90 201 85', tip: 85, gap: 14, reach: 2,  anchor: [140, 88] },
  eu: { tongue: 'C110 100 119 83 137 71 S159 63 173 71 Q189 82 201 77', tip: 77, gap: 5,  reach: 0,  anchor: [150, 75] },
};

export function tractDiagram(vowelId) {
  const vowel = vowels.find(item => item.id === vowelId) || vowels[0];
  const { tongue, tip, gap, reach, anchor } = outlines[vowel.id];
  const lip = 222 + reach;
  const lipY = 68 + gap;
  const toothY = lipY + 3;
  const suffix = vowel.id;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 156" role="img" aria-label="${vowel.ko} 모음의 옆 단면. 얼굴은 오른쪽을 향해요. ${vowel.title}." style="display:block;width:100%;height:auto;max-height:100%">
    <title>${vowel.ko} 모음의 혀와 입술</title>
    <defs>
      <linearGradient id="tongue-fill-${suffix}" x1="0" x2=".25" y1="0" y2="1" gradientUnits="objectBoundingBox">
        <stop stop-color="#81ccbf"/><stop offset="1" stop-color="#355657"/>
      </linearGradient>
    </defs>
    <g stroke-linecap="round" stroke-linejoin="round">
      <path d="M80 147 C79 119 68 109 64 86 C57 48 80 15 119 8 C142 4 167 5 182 9 C194 13 197 22 201 29 Q205 32 211 42 L225 48 Q228 53 216 55 L212 59" fill="none" stroke="#747e8a" stroke-width="1.6"/>
      <path d="M202 31 Q196 30 193 32 M214 51 Q217 49 221 51" fill="none" stroke="#737e88" stroke-width="1.2"/>
      <path d="M95 106 C97 90 95 70 102 58 C115 34 151 29 181 34 C199 38 203 47 214 50 M115 53 C132 39 156 40 180 45" fill="none" stroke="#53606a" stroke-width="1.5"/>
      <path d="M95 147 Q91 129 92 108 L92 83 Q93 72 98 64" fill="none" stroke="#a1abb3" stroke-width="1.7"/>
      <path d="M103 65 Q104 75 99 82 Q101 86 105 83 Q111 74 116 66 C124 50 152 45 172 48 Q194 50 204 61 L205 66" fill="none" stroke="#abb1b5" stroke-width="2"/>
      <path d="M199 59 Q204 59 209 62 L209 70 Q205 71 203 68Z" fill="#bbc1c5" stroke="#3a4049" stroke-width="1.1"/>
      <path d="M212 59 Q${lip - 4} 59 ${lip} 64 Q${lip + 4} 68 ${lip - 1} 69 Q${lip - 7} 69 211 67" fill="#9a889a" stroke="#c5abbe" stroke-width="1.3"/>
      <path d="M107 146 Q109 134 109 123 ${tongue} Q199 ${tip + 9} 183 ${tip + 14} C158 ${tip + 23} 137 105 129 122 Q121 134 119 146Z" fill="url(#tongue-fill-${suffix})" stroke="#8ed9cb" stroke-width="1.7"/>
      <path d="M128 116 Q141 98 158 ${tip + 8} M135 113 Q152 101 168 ${tip + 8} M144 110 Q159 102 177 ${tip + 7}" fill="none" stroke="#b6ece1" opacity=".32" stroke-width="1"/>
      <path d="M203 ${toothY + 3} L204 ${toothY - 4} Q207 ${toothY - 6} 211 ${toothY - 4} L210 ${toothY + 4}Z" fill="#a6afb5" stroke="#3a4049" stroke-width="1.1"/>
      <path d="M211 ${lipY + 3} Q${lip - 5} ${lipY} ${lip + 1} ${lipY} Q${lip + 5} ${lipY + 3} ${lip - 2} ${lipY + 6} Q${lip - 7} ${lipY + 8} 214 ${lipY + 7}" fill="#9a889a" stroke="#c5abbe" stroke-width="1.3"/>
      <path d="M214 ${lipY + 7} Q211 ${lipY + 10} 215 ${lipY + 12} Q220 ${lipY + 22} 208 ${lipY + 26} C190 ${lipY + 32} 166 118 150 128 Q141 135 139 147" fill="none" stroke="#a2acb4" stroke-width="1.8"/>
      <path d="M207 ${toothY + 6} Q184 ${toothY + 15} 157 ${toothY + 18}" fill="none" stroke="#68737e" stroke-width="1.3"/>
      <g fill="none" stroke="#7d8a95" stroke-width="1">
        <path d="M39 45 H67 L83 34 L140 49" stroke-dasharray="2 3"/>
        <path d="M38 106 H68 L88 98 L${anchor[0]} ${anchor[1]}" stroke-dasharray="2 3"/>
        <path d="M262 57 H249 L${lip} 67" stroke-dasharray="2 3"/>
      </g>
      <circle cx="140" cy="49" r="2" fill="#abb1b5"/>
      <circle cx="${anchor[0]}" cy="${anchor[1]}" r="2.6" fill="#bbf4e6"/>
      <circle cx="${lip}" cy="67" r="2.2" fill="#dfc4d7"/>
    </g>
    <g font-family="system-ui,sans-serif" font-size="11" font-weight="550">
      <text x="5" y="49" fill="#b5bdc5">입천장</text>
      <text x="20" y="110" fill="#a5e3d6">혀</text>
      <text x="265" y="61" fill="#d9c6d4">입술</text>
    </g>
  </svg>`;
}
