export const hz=note=>440*2**((note-69)/12);
export const name=note=>['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][note%12]+(Math.floor(note/12)-1);
export const sol=note=>['도','도♯','레','레♯','미','파','파♯','솔','솔♯','라','라♯','시'][note%12];
export const steps=['들숨','첫소리','음 유지','힘 풀기'];
export const duration=6,onset=1.6,release=4.9;
export const clamp=(value,low,high)=>Math.max(low,Math.min(high,value));
const unit=n=>clamp(n,0,1);
const smooth=x=>unit(x)**2*(3-2*unit(x));
export function band(note,range){
  const pos=(note-range.low)/(range.high-range.low);
  return pos<1/3?'낮은 쪽':pos>2/3?'높은 쪽':'가운데';
}
export const stepAt=t=>t<onset?0:t<2.6?1:t<release?2:3;
export const humNote=(note,low)=>Math.max(low,note-2);
export const oralCues={
  a:'턱을 가볍게 내려요',i:'혀 앞쪽을 높여요',u:'입술을 둥글게 모아요',
  o:'입술을 살짝 둥글려요',e:'혀 앞을 살짝 올려요',eo:'턱을 살짝 열어요',eu:'입술을 펴고 혀를 높여요'
};

// The two-note exercise contrasts two *examples*, not a conversion from
// pitch to force. Both singers release the breath continuously.
export function poseAt(t,note,range,vowel,strain,hum,slowBy,part='solo'){
  const step=stepAt(t),seconds=Math.max(0,t-onset);
  const phase=['inhale','sound','sound','rest'][step];
  const voicing=phase==='sound',opening=step===0?1-smooth((t-1.45)/.25):step===3?smooth((t-release)/.38):1-smooth((seconds+.15)/.25);
  const effort=step===3?1-smooth((t-release)/.54):smooth(seconds/.32);
  const upper=part==='upper',lower=part==='lower';
  const out=unit(seconds/(release-onset));
  const breath=step===0?smooth(t/onset):lower?1-out:1-smooth(out);
  const from=hum?humNote(note,range.low):note;
  const current=from+(note-from)*unit((seconds-.15)/.7);
  const pitch=hz(current);
  const inhaleGap=.34*smooth(t/.38);
  const open=step===3?1-smooth((t-release)/.45):
    hum?inhaleGap*(1-smooth((t-onset+.24)/.24))+smooth((seconds-.75)/.2):
    inhaleGap+.66*smooth((t-onset+.12)/.32);
  const wide={a:1,eo:.68,o:.33,e:.3}[vowel.id]??.14;
  const jawScale=1+(upper?.32:lower?-.28:0)*wide*smooth((t-onset+.14)/.28);
  const reach=upper?smooth(t/.74)*(1-smooth((t-release-.12)/.92)):1;
  return {
    note,step,phase,seconds,opening,open,jawScale,reach,vowel,slowBy,hz:pitch,hum:hum&&voicing&&seconds<.85,
    movingAir:step!==3,travel:step===0?t*.86:seconds*.69,
    rise:effort*(.12+.87*unit((current-range.low)/(range.high-range.low))),
    breath:strain?breath*(1-.68*smooth(seconds/.54)):breath,
    load:strain?effort:0,strain
  };
}

export function describe(s,mode,index,focus){
  const inhaling=s.step===0,resting=s.step===3,pair=mode==='practice';
  const tight=s.strain;
  let neck='가볍게 진동해요';
  if(pair)neck=index?'길게 늘어나요':'비교적 짧아요';
  if(mode==='ease')neck=tight?'위쪽 주름이 모여요':'위쪽에 여유가 있어요';
  const detail={
    larynx:inhaling||resting?'두 연골 사이에 있어요':s.rise>.62?'짧아져요':'조금씩 수축해요',
    neck:inhaling?'사이가 벌어져요':resting?'다시 벌어져요':neck,
    mouth:inhaling?'입을 살짝 열어요':resting?'턱을 편하게 둬요':s.hum?'입술을 가볍게 붙여요':oralCues[s.vowel.id],
    outer:tight&&!inhaling&&!resting?'턱 밑과 목이 굳어요':'턱 밑 힘을 풀어요',
    diaphragm:inhaling?'아래로 내려가요':resting?'돔 모양으로 돌아와요':'서서히 올라와요',
    flank:inhaling?'양옆으로 넓어져요':resting?'다시 편안하게':tight?'처음부터 확 조여요':'천천히 돌아와요'
  };
  if(pair&&!inhaling&&!resting&&!s.hum&&s.vowel.id==='a'){
    detail.mouth=index?'아래턱이 조금 더 내려가요':'말하듯 입을 열어요';
  }
  if(pair&&index&&s.hands)detail.flank=inhaling?'손 사이가 벌어져요':resting?'손을 내려요':'손 사이가 서서히 좁아져요';
  const captions={
    larynx:inhaling||resting?'아래쪽 분홍색 근육과 두 연골을 보세요.':
      pair?(index?'두 연골 앞쪽이 가까워져 성대가 늘어나요.':'연골 사이가 더 넓고 성대가 짧아요.'):'분홍색 근육이 수축하면 연골이 기울고 밝은색 성대가 늘어나요.',
    neck:inhaling?'밝은 두 성대 사이로 숨이 들어와요.':resting?'소리를 놓으면 성대 사이가 다시 열려요.':
      mode==='ease'?(tight?'성대 위의 분홍색 주름이 안으로 모여요.':'두 몸의 밝은 성대는 같은 속도로 떨려요.'):
      '흰 성대가 1초에 약 '+Math.round(s.hz)+'번 떨려요. 화면은 1/'+s.slowBy+' 속도예요.',
    mouth:(s.hum?'‘음’':inhaling||resting?'':'‘'+s.vowel.ko+'’')+' '+detail.mouth+'.',
    flank:inhaling?'아랫갈비가 벌어지고 보라색 횡격막이 내려가요.':resting?'한 번 편하게 쉬어 가세요.':
      tight?'첫소리에 옆구리가 빠르게 좁아지는 예예요.':'날숨을 쓰면서 옆구리가 천천히 돌아와요.'
  };
  let comparison=inhaling?'어깨를 편히 두고 숨을 들이쉬어요.':resting?'소리를 멈추고 턱을 편하게 둬요.':
    tight?'턱 밑이 굳고 옆구리가 확 좁아져요.':mode==='ease'?(s.step===1?'어금니를 떼고 가볍게 시작해요.':'목은 편하게, 옆구리는 천천히 돌아와요.'):
    index?'소리 크기는 그대로 두고 가볍게 올려요.':'말하듯 가볍게 시작해요.';
  if(pair){
    if(inhaling)comparison=index&&s.hands?'갈비뼈 양옆에 손을 얹어요.':'어깨를 편히 두고 숨을 쉬어요.';
    else if(resting)comparison='소리를 놓고 잠깐 쉬어요.';
    else if(!index)comparison='말하듯 가볍게 ‘'+s.vowel.ko+'’';
    else if(s.hum)comparison='입술을 붙이고 작게 ‘음~’';
    else comparison=s.vowel.id==='a'?'고개는 그대로, 아래턱은 편하게':'‘'+s.vowel.ko+'’ '+detail.mouth+'.';
  }
  if(captions[focus])comparison=captions[focus];
  return {detail,comparison,caption:captions[focus]||''};
}

export function coaching({step,focus,mode,vowel,high,low,hum,finished,highBand,active}){
  const syllable='‘'+vowel.ko+'’';
  if(finished)return ['힘 빼기 전후 비교','같은 음을 두 번 내 봐요','첫 번째는 평소처럼 소리 내요. 3D 몸을 따라 어깨와 턱을 푼 뒤 같은 소리를 한 번 더 내 봐요.'];
  if(step===0&&active===0)return ['들숨','어깨를 편안하게 두세요','가볍게 숨을 들이쉬고 말하듯 '+syllable+'를 낼 준비를 하세요.'];
  if(step===0)return ['들숨','아랫갈비 양옆에 손을 얹어요','어깨를 편히 두고 조용히 숨을 들이쉬세요. 양손 사이가 조금 벌어지는지 느껴 보세요.'];
  if(step===3)return ['힘 풀기','소리를 놓고 한 번 쉬어요','남은 숨을 끝까지 짜내지 않아도 돼요. 턱과 어깨에 힘이 남았는지 살펴보세요.'];
  if(mode==='ease')return ['오른쪽만 따라 하세요','첫소리를 작게 내요','왼쪽은 보기만 하세요. 오른쪽처럼 어금니를 떼고 '+syllable+'를 짧게 내요. 목을 조여야 소리가 이어지면 잠깐 쉬어요.'];
  if(mode==='practice'){
    if(active===0)return ['기준음',name(low)+'에서 말하듯 '+syllable,'턱 밑과 어깨가 얼마나 편한지 기억해 두세요. 높은 음에서도 소리를 키우지 않아도 돼요.'];
    if(hum&&step===1)return ['허밍','입술만 살짝 붙여 ‘음~’','작은 소리로 '+name(high)+'까지 부드럽게 올라가세요. 어금니는 살짝 떨어져 있어요.'];
    if(hum)return ['허밍에서 모음으로','소리를 잇고 '+syllable+'로 열어요','높이와 크기를 유지하면서 '+oralCues[vowel.id]+'. 손 사이가 천천히 좁아지도록 숨을 내보내세요.'];
    return ['높은 음 연습',vowel.id==='a'?'고개는 그대로 두고 아래턱을 내려요':oralCues[vowel.id],
      (vowel.id==='a'?'아래턱은 편한 만큼만 더 열어 보세요. ':vowel.cue+' ')+'양손으로 옆구리를 누르지 말고 천천히 돌아오는지만 느껴 보세요. 목이 조이면 멈추세요.'];
  }
  if(hum)return ['허밍으로 시작','‘음’에서 '+syllable+'로 열어요','입술을 살짝 붙이고 작은 ‘음’을 내세요. 편하게 음을 올린 뒤 소리를 끊지 않고 입을 열어요.'];
  if(focus==='mouth')return ['입 안 움직임',oralCues[vowel.id],vowel.tongue+' '+vowel.lips];
  if(focus==='larynx')return ['후두 근육','목 안에서 음높이가 바뀌어요','윤상갑상근은 위아래 연골을 잇는 작은 근육이에요. 음을 올릴 때 두 연골의 앞쪽이 가까워지는 예를 보여 줘요. 목 바깥은 편하게 두세요.'];
  if(focus==='neck')return ['목 안 움직임','목 바깥은 편하게 두세요','목 안의 작은 근육이 성대의 길이와 장력을 조절해요. 손으로 목을 누르지 말고, 이를 악물게 되는지 느껴 보세요.'];
  if(focus==='flank')return ['호흡 조절','숨이 한꺼번에 빠지나요?','양옆에 손을 댄 채 ‘스’ 하고 고르게 내쉬세요. 다음 숨에는 '+syllable+'를 내며 손 사이가 서서히 좁아지는지 느껴 보세요.'];
  if(highBand)return ['높은 음 연습','턱을 들지 않고 가볍게','작은 목소리로 '+syllable+'를 시작해요. 목으로 밀게 되면 허밍으로 조금 낮은 음에서 올라와 보세요.'];
  return [step===1?'첫소리':'소리 이어 가기',oralCues[vowel.id],vowel.cue+' 옆구리가 서서히 돌아오는지 느껴 보세요.'];
}
