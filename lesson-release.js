import {clamp,poseAt} from './studio-motion.js?v=relax1';

// A silent movement between two attempts. The two voices have the same
// target. We never assume the learner was tense in the first attempt.
export const relaxTime=14.5;
const shrug=[2.88,4.1,4.72,5.67];
export function shrugFrame(raising,level){
  const [start,high,drop,low]=shrug;
  return raising?start+(high-start)*level:drop+(low-drop)*(1-level);
}
export const relaxCues=[
  [0,'손 얹기','한 손을 반대쪽 어깨에 얹어요','목에서 멀리, 어깨 끝에 살짝 대세요.'],
  [2.7,'들기','어깨를 살짝 올려요','소리는 쉬고, 손바닥이 올라오는 걸 느껴요.'],
  [4.65,'놓기','어깨를 툭 놓아요','손도 따라 내려와요. 손으로 누르지 마세요.'],
  [7.1,'하품','작은 하품을 하듯 입을 열어요','손은 내리고, 턱은 편한 만큼만 열어요.'],
  [9.55,'날숨','소리 없이 한숨을 내쉬어요','목 안이 넓어지는 듯한 느낌을 살펴보세요.'],
  [12.1,'입술','입술만 살짝 붙여요','어금니 사이는 조금 띄워 두세요.']
];
const ease=(t,a,b)=>{
  const f=clamp((t-a)/(b-a),0,1);
  return f*f*(3-2*f);
};
export function releasePose(t,vowel,note,range){
  const body=poseAt(0,note,range,vowel,false,false,160);
  const fingers=ease(t,.25,2.15)*(1-ease(t,6.55,8.12));
  const [start,high,drop,low]=shrug;
  const lift=ease(t,start,high)*(1-ease(t,drop,low));
  const yawn=ease(t,7.72,9.51)*(1-ease(t,11.83,13.36));
  const slack=ease(t,7.7,9.7)*(1-yawn);
  const out=t>=9.55;
  const breath=ease(t,7.56,9.55)*(1-ease(t,9.55,12.45));
  return Object.assign(body,{
    lesson:'release',hands:false,reach:0,touch:fingers,lift,
    labels:false,inside:false,load:0,strain:false,hum:false,breath,
    open:.6*yawn,jawSlack:slack,phase:out?'rest':'inhale',
    flow:true,movingAir:t>=8.1&&t<12.15,
    travel:out?(t-9.55)*.69:(t-7.56)*.8
  });
}
export function releaseCamera(t,reduced){
  const close=reduced?0:ease(t,7.12,9.45);
  return {yaw:-.09-.43*close,pitch:.02,zoom:1,pan:0,frame:[
    1.494+.056*close,.591-.097*close,.62-.19*close,.06*close
  ]};
}
