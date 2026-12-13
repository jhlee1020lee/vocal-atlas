import {poseAt,oralCues,clamp,hz} from './studio-motion.js?v=lift1';

export const end=6, startSound=1.6, endSound=4.9, openAt=1.34;
export const stepNames=['숨 쉬기','허밍','음~아','반음 올리기'];
const ease=x=>{const a=clamp(x,0,1);return a*a*(3-2*a);};

// Label, follow-along cue and sensation all use the same clock as the mesh.
export function plan(step,v){
  const syllable='‘'+v.ko+'’';
  const breath=[0,'들이쉬기','조용히 숨을 들이쉬어요','어깨는 편하게 두세요.'];
  const rest=[endSound,'쉬기','힘을 풀고 쉬어요','남은 숨을 다 짜내지 않아도 돼요.'];
  const vowel=[startSound+openAt,v.ko+'~',syllable+'로 열어요',oralCues[v.id]+'. 높이는 그대로예요.'];
  const lists=[
    {
      title:'손으로 숨을 느껴요',
      goal:'아랫갈비 양옆에 손을 가볍게 얹어 보세요. 지금은 소리를 내지 않아요.',
      watch:'옆구리를 손으로 누르지 마세요.',
      prompts:['양손이 조금 벌어지는지 느껴요.','숨이 나가며 손이 천천히 돌아와요.'],
      cues:[[0,'손 얹기','아랫갈비 양옆에 손을 얹어요','손끝은 앞쪽으로, 엄지는 등 쪽으로 둬요.'],
        [.95,'들숨','숨을 가볍게 들이쉬어요','손바닥 사이가 조금 벌어지나요?'],
        [2.5,'날숨','입으로 천천히 내쉬어요','손은 옆구리가 움직이는 대로 따라가요.'],rest],
      question:'손바닥 아래가 움직였나요?',yes:'조금 벌어졌다가 돌아왔어요',
      choices:[['press','배에 힘을 꽉 줬어요'],['unsure','잘 모르겠어요']]
    },
    {
      title:'작게 ‘음~’ 해 보세요',
      goal:'‘음, 그래’ 하고 대답할 때처럼 편한 높이로 시작해요. 예시음이 높으면 내 음으로 해도 돼요.',
      watch:'입술은 가볍게 닿고 어금니 사이는 살짝 떨어져요.',
      prompts:['코로 가볍게 숨을 들이쉬어요.','입술만 살짝 붙인 채 ‘음~’ 해요.'],
      cues:[[0,'들숨','입술을 붙이고 숨을 들이쉬어요','코로 편하게 들이쉬세요. 이를 물지 않아요.'],
        [startSound,'음~','음~~~~','입술 주변이 가볍게 울리는지 느껴 보세요.'],rest],
      question:'작은 ‘음’이 편하게 이어졌나요?',yes:'편하게 이어졌어요',
      choices:[['tight','목이나 턱에 힘이 들어갔어요'],['unsure','잘 모르겠어요']]
    },
    {
      title:'같은 높이로 ‘음~'+v.ko+'’',
      goal:'‘음’을 내다가 입을 열어 보세요. 높이와 소리 크기를 그대로 유지해요.',
      watch:v.id==='a'?'고개를 들지 말고 아래턱을 편한 만큼 내려요.':v.lips,
      prompts:['‘음’을 작게 이어 가요.',oralCues[v.id]+'. 소리는 끊지 않아요.'],
      cues:[breath,[startSound,'음~','음~~~','입술만 살짝 붙여요.'],vowel,rest],
      question:syllable+'로 열 때 어땠나요?',yes:'편하게 이어졌어요',
      choices:[['break','소리가 끊겼어요'],['tight','목이나 턱에 힘이 들어갔어요'],['unsure','잘 모르겠어요']]
    },
    {
      title:'‘음’으로 반음만 올려요',
      goal:'이번엔 ‘음’을 내면서 건반 한 칸만 올라가요. 도착한 높이에서 '+syllable+'로 열어요.',
      watch:'소리를 키우거나 배를 더 조이지 않아도 돼요.',
      prompts:['고개를 그대로 두고 ‘음’을 조금 높여요.','그 높이에서 '+syllable+'를 이어 가요.'],
      cues:[breath,[startSound,'음~','‘음’을 살짝 높여요','크기는 그대로, 높이만 조금 올려요.'],vowel,rest],
      question:'반음 올렸을 때도 편했나요?',yes:'편하게 이어졌어요',
      choices:[['tight','힘을 줘야 올라갔어요'],['break','입을 열 때 소리가 끊겼어요'],['unsure','차이를 잘 모르겠어요']]
    }
  ];
  return lists[step];
}

export const cueAt=(cues,t)=>cues.reduce((idx,c,i)=>t>=c[0]?i:idx,0);
export function lessonPose(t,step,v,note,range,inside){
  const body=poseAt(t,note,range,v,false,false,160);
  const silence=step===0,opening=step>=2;
  const elapsed=t-startSound,release=1-ease((t-endSound)/.54);
  const glide=step===3?clamp((elapsed/openAt-.15/.85)/(.7/.85),0,1):0;
  const sounding=t>=startSound&&t<endSound;
  const jaw=opening?ease((elapsed-openAt+.16)/.32):0;
  const closeBefore=step>=2?.22*ease(t/.45)*(1-ease((t-1.12)/.46)):0;
  Object.assign(body,{
    inside,labels:false,flow:true,lesson:silence?'breathing':step===3?'together':'voice',
    hands:silence||step===3,reach:silence?ease(t/.85)*release:1,
    open:closeBefore+jaw*release,jawScale:step===3?1.12:1,
    hz:hz(note+glide),rise:(.24+.17*glide)*ease(elapsed/.25)*release,
    hum:(step===1&&t<endSound)||(sounding&&opening&&elapsed<openAt),
    movingAir:t<endSound
  });
  if(silence){
    body.breath=ease((t-.95)/1.55)*(1-ease((t-2.5)/(endSound-2.5)));
    body.phase=t<2.5?'inhale':t<endSound?'sound':'rest';
    body.open=.2*ease((t-.95)/.26)*release;
    body.travel=t<2.5?(t-.95)*.82:(t-2.5)*.7;
    body.movingAir=t>=.95&&t<endSound;
    body.opening=1;body.rise=0;
  }
  return body;
}

export function lessonCamera(step,look,t,reduced){
  // Interpolate the framing in model space. The head stays level.
  const zoom=reduced?1:ease((t-.62)/1.05)*(1-ease((t-4.86)/1.04));
  const face=look==='face'?1:look==='side'||step===0||step===3?0:.36+.5*zoom;
  const flank=look==='side'?1:0;
  const yaw=look==='side'?-.79:look==='face'?-.75:step===0?-.14-.24*zoom:step===3?-.22:-.32-.21*zoom;
  return {zoom:1,pitch:.028,yaw,pan:0,frame:[
    1.36+.212*face-.15*flank,.88-.455*face-.38*flank,.83-.43*face-.23*flank,.065*face
  ]};
}
