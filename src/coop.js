import * as T from 'three';
import {net} from './net.js';
import {S} from './state.js';
import {chime,play} from './assets.js';

const stations=[[28.8,0],[43.2,0],[36,-5]];
const colors=[0xffac35,0x78c9ff,0xff83bd];
export const ready=r=>r.repairs.every(x=>x===2);
export function consoleProps(put){
  for(const [i,[x,z]] of stations.entries()){
    const angle=i===0?Math.PI/2:i===1?-Math.PI/2:0;
    const piece=(key,u,y,v,w,h,d,c)=>put(key,x+u*Math.cos(angle)+v*Math.sin(angle),y,z+v*Math.cos(angle)-u*Math.sin(angle),[w,h,d],c,{ry:angle});
    piece('cushion',0,0,0,1.57,.21,1.23,0x56427d);
    piece('cushion',0,.16,0,1.29,1.15,.85,colors[i]);
    piece('cushion',0,.56,.414,1.04,.58,.12,0x202343);
    for(const side of [-1,1]){
      piece('pearl',side*.23,.76,.48,.085,.19,.055,0x9fffee);
      piece('cyl',side*.5,1.19,0,.059,.37,.059,0x514275);
      piece('pearl',side*.5,1.5,0,.16,.16,.16,colors[i]);
    }
    piece('cushion',0,.32,.46,.76,.104,.18,0xfff4cd);
  }
}

export function initSync(r){
  r.repairs=stations.map((_,i)=>Math.min(2,Math.max(0,S.d.echoes?.repairs?.[i]|0)));
  r.active=-1;r.delay=0;r.hunt=0;r.syncIn=0;r.peerHits=new Map();r.hitSeq=0;r.hitRun=Date.now();
}
function remember(r){
  S.d.echoes={level:r.level,mark:r.next,trial:!!r.trial,second:r.round===2,won:!!r.won,repairs:r.repairs.slice()};
  S.touch();
}
export function syncStory(r,dt){
  if(!net.online||net.status!=='online'||!net.peers.size)return;
  r.syncIn-=dt;
  if(r.syncIn>0)return;
  r.syncIn=.8;
  net.send('echoSync',{level:r.level,mark:r.next,won:!!r.won,repairs:r.repairs,
    step:r.trial&&!r.combat&&r.kind==='relay'?r.step:0,round:r.round||0,
    hp:r.mobs?.map(e=>Math.max(0,e.hp))||[]});
}
export function sendHit(G,e,amount){
  const r=G.world?.echoes;
  if(!e.story||!r?.mobs||!net.online||!net.peers.size)return;
  const i=r.mobs.indexOf(e);
  if(i>=0)net.send('echoHit',{level:r.level,i,amount,seq:++r.hitSeq,run:r.hitRun});
}
export function receiveStory(G,e){
  const r=G.world?.echoes;
  if(!r||r.level!==e.level||!net.peers.has(e.f)||G.pending)return;
  if(e.t==='echoHit'){
    const m=r.mobs?.[e.i];
    if(!m||m.state==='dead'||!Number.isInteger(e.seq)||!Number.isInteger(e.amount)||e.amount<1||e.amount>500)return;
    const last=r.peerHits.get(e.f);
    if(last?.run===e.run&&last.seq>=e.seq)return;
    r.peerHits.set(e.f,{run:e.run,seq:e.seq});
    G.storyHit(m,e.amount,true);return;
  }
  if(!Array.isArray(e.repairs)||e.repairs.length!==3||!Array.isArray(e.hp))return;
  let changed=false;
  if(Number.isInteger(e.mark)&&e.mark<=3&&e.mark>r.next){
    r.next=e.mark;r.message=3;changed=true;
  }
  if(e.won===true&&e.mark===3){
    r.teamWon=true;
    e.repairs.forEach((n,i)=>{
      if(Number.isInteger(n)&&n<=2&&n>r.repairs[i]){r.repairs[i]=n;changed=true;}
    });
  }
  if(r.trial&&!r.won){
    if(r.kind==='relay'&&Number.isInteger(e.step)&&e.step>r.step&&e.step<=3)r.step=e.step;
    if(r.combat&&e.round>=r.round){
      r.mobs.forEach((m,i)=>{
        const hp=e.hp[i];
        if(Number.isFinite(hp)&&hp>=0&&hp<m.hp&&m.state!=='dead'){
          if(!hp)G.storyHit(m,m.hp,true);else m.hp=hp;
        }
      });
    }
  }
  if(changed){remember(r);S.toast('Equipe · progresso compartilhado','#80ffdb');}
}
export function createLights(r,add){
  const mesh=r.lights=add(new T.InstancedMesh(new T.OctahedronGeometry(.26),new T.MeshBasicMaterial(),3));
  mesh.frustumCulled=false;mesh.visible=false;
}
function retire(r){
  r.hunt=0;if(!r.hunter)return;
  r.hunter.state='dead';r.hunter.respawn=Infinity;r.hunter.mesh.visible=false;
}
function hunt(G,r){
  const h=r.hunter||(r.hunter=G.spawnEnemy('ghost',36,2,false,5));
  h.story=true;h.pursuer=true;h.def={...h.def,hp:32,sp:3.15,dmg:5,n:'Mini Carmim'};
  Object.assign(h,{hp:32,state:'chase',st:.5,x:36,z:2,y:0,kx:0,kz:0});
  h.mesh.visible=true;r.hunt=12;
  S.toast('Alarme! Mini Carmim está atrás de você.','#ffad91');
}
export function machineTick(G,r,dt){
  const p=G.player.pos;
  r.lights.visible=true;
  if(r.hunter && r.hunter.state!=='dead' && ((r.hunt-=dt)<=0||ready(r)))retire(r);
  let active=-1;
  r.delay=Math.max(0,r.delay-dt);
  for(let i=0;i<3;i++){
    const [x,z]=stations[i],o=r.pose;
    o.position.set(x,1.84+.09*Math.sin(r.time*3+i),z);o.rotation.y=r.time;
    o.scale.setScalar(1);o.updateMatrix();r.lights.setMatrixAt(i,o.matrix);
    r.lights.setColorAt(i,r.color.setHex(r.repairs[i]===2?0x36ffad:colors[i]));
    if(r.repairs[i]<2&&Math.hypot(p.x-x,p.z-z)<2.15&&p.y<2)active=i;
  }
  r.lights.instanceMatrix.needsUpdate=r.lights.instanceColor.needsUpdate=true;
  if(r.hunter?.state==='dead')r.hunt=0;
  if(active!==r.active){r.active=active;r.sweep=0;}
  if(ready(r)){r.gate.visible=true;return;}
  r.gate.visible=false;
  const done=r.repairs.filter(n=>n===2).length;
  G.modeLabel='Máquinas '+done+'/3 · Aproxime-se dos losangos';
  if(active<0||G.uiOpen)return;
  r.sweep+=dt*(.78+.035*Math.min(8,r.level));
  r.cursor=1-Math.abs((r.sweep%2)-1);
  r.goal=[.35,.66,.49][(active+r.repairs[active])%3];
  r.margin=r.level<4?.17:.135;
  G.modeLabel=r.delay>.4?(r.hunt>0?'Alarme! Mini Carmim está atrás de você.':'Errou! Aguarde o marcador voltar.'):
    'Máquina '+(active+1)+' · '+r.repairs[active]+'/2 · Clique ou gatilho no verde';
}
export function pressMachine(G){
  const r=G.world?.echoes;
  if(!r||!r.won||r.active<0||G.uiOpen||r.delay>0)return false;
  const i=r.active;
  if(r.repairs[i]>=2)return false;
  r.delay=.38;
  if(Math.abs(r.cursor-r.goal)<=r.margin){
    r.repairs[i]++;r.sweep=0;r.syncIn=0;
    chime(2+r.repairs[i],.44);G.player.pulse(.3,65);
    const [x,z]=stations[i];G.fx.burst(x,1.5,z,0x70ffdd,16,2,1);
    remember(r);syncStory(r,0);
    if(ready(r))S.toast('Máquinas ligadas! Entre no arco verde.','#96ffd3');
  }else{
    play('thud',.55);G.player.pulse(.6,100);r.delay=1.1;
    if((!r.hunter||r.hunter.state==='dead')&&Math.random()<.55)hunt(G,r);
    else S.toast('Fora da faixa! Tente novamente.','#ffad91');
  }
  return true;
}
