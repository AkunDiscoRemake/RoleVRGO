import {Quaternion,Matrix4} from 'three';
import tracks from './idle.json';

// Novo Projeto 6.glb: rotation deltas in model space for bones 6 and 8.
// Translation and scale channels are constant. Keep the player's tracked pose.
const q=new Quaternion(),end=new Quaternion(),matrix=new Matrix4();
export function idlePose(u,time,weight){
 const phase=time%tracks[0][tracks[0].length-1][0];
 for(let i=0;i<2;i++){
   const out=i?u.idleTail.value:u.idleHead.value;
   if(!weight){out.identity();continue;}
   const keys=tracks[i];
   let lo=0,hi=keys.length-1;
   while(hi-lo>1){const mid=(lo+hi)>>1;if(keys[mid][0]<=phase)lo=mid;else hi=mid;}
   const a=keys[lo],b=keys[hi];
   q.fromArray(a,1).slerp(end.fromArray(b,1),(phase-a[0])/(b[0]-a[0]));
   q.slerp(end.identity(),1-weight);
   out.setFromMatrix4(matrix.makeRotationFromQuaternion(q));
 }
}
