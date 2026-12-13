import * as T from 'three';
import { S } from './state.js';
import { net } from './net.js';
import { chime, play } from './assets.js';
import { emit, rng } from './util.js';

export const games=[
  ['Rali das luzes','Passe por 10 discos dourados em até 55 segundos.'],
  ['Sino de Mimi','Memorize a sequência e pise nos discos de 1 a 6.'],
  ['Caça às cores','Pegue 8 cristais verdes. Vermelhos custam 3 segundos.']
];
export const dayKey=()=>Math.floor(net.now()/86400000);
const pads=[[-4,-6],[0,-6],[4,-6],[-4,-10],[0,-10],[4,-10]];
const hues=[0xfd6187,0x4ebeff,0xffb544,0xbd7fff,0x54dbab,0xfe95c8];

export function openFestival(G,id){
  if(G.pending || !games[id])return;
  if(G.mapId!=='village'){
    G.festivalRequest=id;
    G.travel('village');
    return;
  }
  const f=G.festival;
  if(!f)return;
  const random=rng(dayKey()*97+id);
  const order=[];
  for(let i=0;i<[10,5,8][id];i++){
    const prev=order[i-1];
    let next=Math.floor(random()*6);
    if(next===prev)next=(next+1)%6;
    order.push(next);
  }
  Object.assign(f,{id,order,next:0,inside:-1,elapsed:0,preview:id===1?6:0,limit:[55,50,45][id]});
  f.beat=-1;f.labels.visible=id===1;
  f.discs.visible=f.stars.visible=true;
  G.player.teleport(0,.12,-3.6,0);
  G.modeLabel=games[id][0];
  S.toast(games[id][1],'#ffebad');
}

export function setupFestival(G,add){
  const inst=geo=>{
    const m=add(new T.InstancedMesh(geo,new T.MeshBasicMaterial(),6));
    m.visible=false;m.frustumCulled=false;return m;
  };
  const labels=numberedPads(add,pads);
  labels.visible=false;
  G.festival={labels,id:-1,discs:inst(new T.CylinderGeometry(.91,1,.07,20)),
    stars:inst(new T.OctahedronGeometry(.24)),pose:new T.Object3D(),color:new T.Color()};
  if(G.festivalRequest!=null){
    const request=G.festivalRequest;G.festivalRequest=null;
    openFestival(G,request);
  }
}
export function cancelFestival(G){
  const f=G.festival;
  if(!f||f.id<0)return;
  f.labels.visible=f.discs.visible=f.stars.visible=false;f.id=-1;G.modeLabel='';
}
function finish(G,won){
  const f=G.festival,id=f.id;
  cancelFestival(G);
  if(!won){emit('banner','Fim do tempo! Tente de novo no Festival.',3);return;}
  const scores=S.d.festival||(S.d.festival={});
  const score=scores[id]||(scores[id]={});
  const record=!score.best||score.best>f.elapsed;
  const daily=score.day!==dayKey();
  if(record)score.best=f.elapsed;
  score.day=dayKey();
  S.stat('fest'+id,null,1);
  if(daily){S.addCoins(30);S.addXp(45);}
  if(games.every((_,i)=>scores[i]?.day===dayKey()))S.setStat('festTrio',1);
  S.touch();
  play('win',.55);
  emit('banner',(record?'Recorde! ':'Vitória! ')+f.elapsed.toFixed(1)+' s'+(daily?' · +30 moedas · +45 XP':''),4);
}
export function festivalTick(G,dt){
  const f=G.festival;
  if(!f||f.id<0||G.pending)return;
  const {id,order,pose,color,stars,discs}=f;
  const p=G.player.pos;
  if(Math.hypot(p.x,p.z+8)>15){cancelFestival(G);return;}
  if(f.preview>0){
    const beat=Math.floor(6-f.preview);
    f.preview=Math.max(0,f.preview-dt);
    if(beat<5 && beat!==f.beat){chime(order[beat],.32);f.beat=beat;}
    G.modeLabel='Memorize  '+order.map(x=>x+1).join('   ·   ');
  }else{
    f.elapsed+=dt;
    if(f.elapsed>=f.limit){finish(G,false);return;}
    const hit=p.y<1.1?pads.findIndex(([x,z])=>Math.hypot(p.x-x,p.z-z)<.94):-1;
    if(hit>=0&&hit!==f.inside){
      if(hit===order[f.next]){
        f.next++;chime(hit,.35);G.player.pulse(.2,42);
        G.fx.burst(p.x,.65,p.z,0xffdf76,12,2,1);
        if(f.next===order.length){finish(G,true);return;}
      }else if(id===1){
        f.next=0;f.preview=6;f.beat=-1;S.toast('Ouça de novo e repita a sequência.');
      }else if(id===2){f.elapsed+=3;S.toast('Cristal vermelho · −3 s','#ff9891');}
    }
    f.inside=hit;
    G.modeLabel=games[id][0]+' · '+f.next+'/'+order.length+' · '+Math.max(0,Math.ceil(f.limit-f.elapsed))+' s';
  }
  for(let i=0;i<6;i++){
    const [x,z]=pads[i];
    const lit=id===1?f.preview>0&&order[Math.floor(6-f.preview)]===i:order[f.next]===i;
    color.setHex(lit?(id===2?0x27ff9d:0xffd043):id===2?0xf73460:hues[i]);
    if(!lit&&id===0)color.multiplyScalar(.38);
    pose.position.set(x,.041,z);pose.rotation.set(0,0,0);pose.scale.setScalar(1);pose.updateMatrix();
    discs.setMatrixAt(i,pose.matrix);discs.setColorAt(i,color);
    pose.position.y=.48+.1*Math.sin(G.time*3+i);pose.rotation.y=G.time*2;
    pose.scale.setScalar(lit?1.45:id===0?0:.62);pose.updateMatrix();
    stars.setMatrixAt(i,pose.matrix);stars.setColorAt(i,color);
  }
  for(const mesh of [discs,stars])mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
}

export function numberedPads(add,pads){
  // Um atlas e uma malha para os seis números, sem objetos de texto por quadro.
  const sheet=document.createElement('canvas');sheet.width=768;sheet.height=128;
  const ctx=sheet.getContext('2d'),pos=[],uv=[],indices=[];
  ctx.font='bold 86px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  pads.forEach(([x,z],i)=>{
    ctx.fillStyle='#35214f';ctx.beginPath();ctx.arc(64+i*128,64,56,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff';ctx.fillText(String(i+1),64+i*128,68);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      pos.push(x+(u-.5)*.9,1.1+v*.9,z);uv.push((i+u)/6,v);
    }
    for(const j of [0,1,2,2,3,0])indices.push(i*4+j);
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
  const labels=add(new T.Mesh(geo,new T.MeshBasicMaterial({map:new T.CanvasTexture(sheet),alphaTest:.45,side:T.DoubleSide})));
  return labels;
}
