import * as T from 'three';
import {MAPS,MAP_ORDER,MAP_ICONS,PORTAL_COLORS} from './maps.js';
import {CatAvatar} from './cat.js';
import {net} from './net.js';
import {S} from './state.js';
import {play} from './assets.js';

const layout=['.......','.##..#.','....##.','.#...#.','.##....','.#..##.','.......'];
const cells=[],racks=[0,6,24,42,48,14,3,27,31,34],stations=racks.slice(0,5),start=[3,21,27],reward=50;
layout.forEach((row,j)=>[...row].forEach((tile,i)=>{
  if(tile==='.') cells[j*7+i]={x:4*i-12,z:4*j-12,near:[]};
}));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
cells.forEach(a=>cells.forEach(b=>{if(distance(a,b)===4)a.near.push(b);}));

// Propagate a route from the player through open corridors only.
function route(r,p){
  let closest=Infinity,origin;
  cells.forEach(c=>{const d=distance(p,c);if(d<closest){closest=d;origin=c;}});
  if(origin===r.origin)return;
  r.origin=origin;
  const q=[origin];r.next=new Map([[origin,null]]);
  for(const c of q)for(const n of c.near)if(!r.next.has(n)){
    r.next.set(n,c);q.push(n);
  }
}
function build(w,E){
  w.buildGround(64,(x,z,h,c)=>{
    const stripe=Math.abs(x%4)<.09||Math.abs(z%4)<.09;
    const v=stripe?19:((Math.floor(x)+Math.floor(z))&1)?49:55;
    c[0]=v;c[1]=v+6;c[2]=v+23;
  });
  const box=(x,y,z,a,b,d,color,solid=false)=>w.put('prim/box',x,z,{
    abs:y,s:[a,b,d],tint:new T.Color(color).toArray(),col:solid?'box':null
  });
  box(0,5,0,29,.4,29,0x121127);
  for(const s of [-1,1]){
    box(14.2*s,0,0,.4,5,29,0x272135,true);
    box(0,0,14.2*s,29,5,.4,0x272135,true);
    box(13.97*s,.3,0,.06,.09,28,0xef4068);
    box(0,.3,13.97*s,28,.09,.06,0xef4068);
  }
  for(let i=-12;i<=12;i+=4){
    box(i,4.6,0,.32,.4,28,0x393249);
    box(i,4.55,0,.09,.05,28,0x7667b8);
  }
  layout.forEach((row,j)=>[...row].forEach((tile,i)=>{
    if(tile!== '#')return;
    const x=i*4-12,z=j*4-12;
    box(x,0,z,4,5,4,0x312e48,true);
    box(x,.23,z,4.04,.13,4.04,0x9561ac);
    box(x,3.4,z,4.05,.33,4.05,0x15162c);
    for(const side of [-1,1])for(let k=-1;k<=1;k++){
      box(x+k,3.48,z+2.04*side,.65,.11,.04,0xff4066);
      box(x+2.04*side,3.48,z+k,.04,.11,.65,0xff4066);
    }
  }));
  racks.forEach((id,i)=>{
    const {x,z}=cells[id];
    box(x,0,z,1.45,.16,1.45,0x171526);
    box(x,.16,z,1.1,1.26,1.1,0x434263);
    box(x,1.42,z,1.24,.18,1.24,0xf39945);
    for(const side of [-1,1]){
      box(x,.8,z+.56*side,.9,.49,.04,0x101525);
      box(x+.56*side,.8,z,.04,.49,.9,0x101525);
      for(let k=0;k<3;k++){
        box(x,.89+k*.09,z+.59*side,.65-k*.16,.045,.02,0x71fffa);
        box(x+.59*side,.89+k*.09,z,.02,.045,.65-k*.16,0x71fffa);
      }
    }
    E.lamp(x,3.7,z,0x9965ff);
    E.sign('RACK '+String(i+1).padStart(2,'0'),x,3.1,z);
  });
  E.portal('village',7,12);
  for(const side of [-1,1])box(1.85*side,0,12.4,.24,3.5,3,0x345170,true);
  box(0,3.5,12.4,4,.25,3,0x283443);
  box(0,.01,12.4,3.5,.04,3,0x308e90);
  E.sign('▼ ELEVADOR',0,4.1,10.8);
}
function hunt(G,r,dt){
  const p=G.player.pos;
  route(r,p);
  let nearest=Infinity;
  for(const [i,a] of r.hunters.entries()){
    const q=a.root.position;
    a.root.visible=i<2||r.done>=2||r.alarm>0;
    if(!a.root.visible)continue;
    const speed=1.88+i*.17+r.done*.19+Math.min(.65,(r.floor-1)*.05)+(r.alarm>0?1.85:0);
    if(distance(q,a.node)<.05)a.node=r.next.get(a.node)||a.node;
    const goal=a.node===r.origin&&Math.abs(q.x-a.node.x)<=2&&Math.abs(q.z-a.node.z)<=2?p:a.node;
    const dx=goal.x-q.x,dz=goal.z-q.z;
    const step=r.shield>0?0:Math.min(1,dt*speed/Math.max(.001,Math.hypot(dx,dz)));
    q.x+=dx*step;q.z+=dz*step;
    a.root.rotation.y=Math.atan2(-dx,-dz);
    a.speed=step?speed:0;a.update(dt,false);
    a.root.rotation.z=Math.sin(33*r.time+i)*.045;
    nearest=Math.min(nearest,distance(p,q));
    if(nearest<1.12&&r.shield<=0){
      r.life--;r.shield=4;r.alarm=0;r.active=-1;
      G.player.pulse(.75,160);play('bite',.65);
      G.fx.burst(q.x,1,q.z,0xff2255,18,2,.7);
      if(!r.life){S.toast('Sem vidas!');r.lost=true;r.sync=0;return;}
      G.player.teleport(0,.15,9,0);
      r.hunters.forEach((h,j)=>{h.node=cells[start[j]];h.root.position.set(h.node.x,0,h.node.z);});
      S.toast('Hacked! Restam '+r.life+' vidas');
      return;
    }
  }
  r.close=nearest<5;
}

const me=()=>net.id||'solo';
const now=()=>net.online?net.now():Date.now();
const hits=5;
const look=new T.Vector3();
function liftDirection(G,p){
  if(!G.camera)return '';
  G.camera.getWorldDirection(look);
  const angle=Math.atan2(-p.x,p.z-12)-Math.atan2(look.x,look.z);
  return ['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(angle*4/Math.PI)+8)%8];
}
const group=()=>net.status==='online'?net.partyCode||'':'';
function members(){
  const ids=[me()];
  if(group())net.peers.forEach((meta,id)=>{if(meta.party===group())ids.push(id);});
  return ids.sort();
}
function lobby(G,r){
  Object.assign(r,{team:group(),ready:false,others:new Map(),received:0,sync:0,active:-1,
    state:{phase:'wait',floor:1,roster:[],progress:stations.map(()=>0),until:0,run:0},floor:0,
    life:3,escaped:false,lost:false,alarm:0,time:0,done:0,delay:0,shield:0,close:false});
  G.player.teleport(0,.15,9,0);
  r.hunters.forEach(a=>a.root.visible=false);
  r.lights.forEach(o=>o.visible=false);
}
function floorStart(G,r){
  const s=r.state;
  r.stations=stations.map((id,i)=>racks[i+5*(((s.floor-1)>>i)&1)]);
  r.lights.forEach(o=>o.visible=false);
  Object.assign(r,{floor:s.floor,warned:false,active:-1,shield:6,delay:0,alarm:0,close:false,done:0,
    escaped:false,lost:!s.roster.includes(me()),paid:new Set(),spent:new Map(),sync:0});
  G.player.teleport(0,.15,9,0);
  r.hunters.forEach((a,i)=>{a.node=cells[start[i]];a.root.position.set(a.node.x,0,a.node.z);});
  S.toast('Andar '+s.floor+' · 5 acertos por máquina · Erro perde 2');
}
function apply(G,r,id,i,ok){
  const s=r.state,p=id===me()?G.player.pos:G.remotes.get(id);
  if(s.phase!=='play'||r.floor!==s.floor||!s.roster.includes(id)||!Number.isInteger(i)||i<0||i>=stations.length||
    s.progress[i]>=hits||!p||distance(p,cells[r.stations[i]])>2.9||now()-(r.spent.get(id)||0)<230)return;
  r.spent.set(id,now());
  s.progress[i]=ok?s.progress[i]+1:Math.max(0,s.progress[i]-2);
  if(s.progress.every(n=>n===hits)){s.phase='lift';s.until=now()+20000;}
  r.sync=0;
}
export function terrorNet(G,e){
  const r=G.world?.terror;
  if(!r||!r.team||r.team!==group()||e.team!==r.team||net.peers.get(e.f)?.party!==r.team||e.f===me())return;
  const ids=members(),s=r.state;
  if(e.kind==='status'){
    r.others.set(e.f,{ready:e.ready===true,escaped:e.escaped===true,lost:e.lost===true,run:e.run,floor:e.floor});
    return;
  }
  if(e.kind==='hit'&&ids[0]===me()&&e.run===s.run&&e.floor===s.floor&&typeof e.ok==='boolean'){
    apply(G,r,e.f,e.i,e.ok);return;
  }
  const a=e.state;
  if(e.f!==ids[0]||!a||!Number.isFinite(e.at)||e.at<=r.received||
    !['wait','play','lift','end'].includes(a.phase)||!Array.isArray(a.progress)||a.progress.length!==stations.length||
    !a.progress.every(n=>Number.isInteger(n)&&n>=0&&n<=hits)||!Number.isSafeInteger(a.floor)||a.floor<1||
    !Number.isFinite(a.until)||!Number.isFinite(a.run)||!Array.isArray(a.roster))return;
  if(a.phase==='wait'&&s.phase!=='wait')lobby(G,r);
  r.received=e.at;r.state=a;
}
function coordinate(G,r,ids,t){
  const s=r.state;
  for(const id of r.others.keys())if(!ids.includes(id))r.others.delete(id);
  const info=id=>id===me()?r:r.others.get(id);
  if(s.phase==='wait'){
    if(ids.every(id=>info(id)?.ready)){
      if(!s.until)s.until=t+3500;
      if(t>=s.until)Object.assign(s,{phase:'play',run:t,roster:ids,until:0});
    }else s.until=0;
    return;
  }
  if(s.phase==='end'){if(t>=s.until)lobby(G,r);return;}
  if(r.floor!==s.floor)return;
  const current=id=>id===me()||info(id)?.floor===s.floor&&info(id)?.run===s.run;
  const live=s.roster.filter(id=>ids.includes(id)&&!(current(id)&&info(id)?.lost));
  const safe=live.filter(id=>current(id)&&info(id)?.escaped);
  if(!live.length||s.phase==='lift'&&(safe.length===live.length||t>=s.until+350)){
    if(!safe.length){s.phase='end';s.until=t+5000;}
    else Object.assign(s,{floor:s.floor+1,progress:stations.map(()=>0),phase:'play',roster:safe,until:0});
    r.sync=0;
  }
}
function press(G){
  const r=G.world.terror,s=r.state,i=r.active;
  if(G.uiOpen)return false;
  if(s.phase==='wait'){r.ready=!r.ready;r.sync=0;play('msg',.5);return true;}
  if(i<0||s.phase!=='play'||r.lost||r.floor!==s.floor)return false;
  if(r.delay>0||distance(cells[r.stations[i]],G.player.pos)>2.2||s.progress[i]>=hits)return true;
  const ok=Math.abs(r.cursor-r.goal)<=r.margin;
  if(members()[0]===me())apply(G,r,me(),i,ok);
  else net.send('terror',{kind:'hit',team:r.team,run:s.run,floor:s.floor,i,ok});
  r.delay=ok?.31:.95;
  if(!ok){r.alarm=6;play('thud',.8);G.player.pulse(.55,100);}
  else{play('pickup',.65);G.player.pulse(.25,50);}
  r.sweep=0;r.cursor=0;r.goal=.22+Math.random()*.56;
  return true;
}
function tick(dt,G){
  const r=G.world.terror,p=G.player.pos,t=now();
  if(r.team!==group())lobby(G,r);
  if(r.state.phase==='wait'&&p.z>10.95&&Math.abs(p.x)<1.8)G.player.teleport(0,.15,10,0);
  const ids=members(),host=ids[0]===me();
  r.time+=dt;
  if(host)coordinate(G,r,ids,t);
  const s=r.state;
  if(s.phase!=='wait'&&r.floor!==s.floor)floorStart(G,r);
  if(r.team&&ids.length>1&&(r.sync-=dt)<=0){
    r.sync=.25;
    net.send('terror',{kind:'status',team:r.team,ready:r.ready,run:s.run,floor:s.floor,lost:r.lost,escaped:r.escaped});
    if(host)net.send('terror',{team:r.team,state:s,at:t});
  }
  r.gate.visible=s.phase!=='lift';
  r.beacon.material.color.setHex(s.phase==='lift'?0x49ff99:0xff3558);
  if(s.phase==='wait'){
    const n=ids.filter(id=>id===me()?r.ready:r.others.get(id)?.ready).length;
    G.modeLabel=s.until?'Início em '+Math.ceil((s.until-t)/1000)+' · Clique cancela':
      (r.team?'Grupo '+r.team+' · '+n+'/'+ids.length:'Solo ou Social → Grupo')+' · '+(r.ready?'Pronto ✓':'Clique para ficar pronto');
    return;
  }
  if(s.phase==='end'){r.active=-1;G.modeLabel='Fim de jogo · Andar '+s.floor+' · Voltando à espera';return;}
  r.done=0;
  r.stations.forEach((id,i)=>{
    const o=r.lights[racks.indexOf(id)],done=s.progress[i]===hits;
    o.visible=true;o.rotation.y=r.time*2;o.position.y=2.18+.1*Math.sin(r.time*3+i);
    o.material.color.setHex(done?0x43ffa2:0xffb342);
    if(!done)return;
    r.done++;
    if(!r.lost&&!r.paid.has(i)){
      r.shield=Math.max(r.shield,1.4);r.paid.add(i);G.fx.burst(o.position.x,2,o.position.z,0x58ffcc,22,2,.8);
      if(!S.sandbox){S.addCoins(reward);S.toast('Máquina ligada! +'+reward+' moedas');}
    }
  });
  if(r.lost||r.escaped){
    r.active=-1;G.modeLabel=r.lost?'Eliminado · Aguardando o grupo':'Elevador · Aguardando o time';
    return;
  }
  for(const key of ['alarm','shield','delay'])r[key]=Math.max(0,r[key]-dt);
  if(Math.max(Math.abs(p.x),Math.abs(p.z))>14||p.y>5)G.player.teleport(0,.15,9,0);
  if(s.phase==='play'&&p.z>10.95&&Math.abs(p.x)<1.8)G.player.teleport(0,.15,10,0);
  const status='A'+s.floor+' · ♥ '+r.life+' · ';
  if(s.phase==='lift'){
    r.active=-1;
    const left=s.until-t;
    if(!r.warned){r.warned=true;play('msg',.8);S.toast('20 segundos! Volte ao elevador verde.');}
    G.modeLabel=status+'Elevador verde · '+Math.ceil(Math.max(0,left)/1000)+'s · '+liftDirection(G,p)+' '+Math.ceil(Math.hypot(p.x,p.z-12))+' m';
    if(left<=0){r.lost=true;r.sync=0;S.toast('O elevador partiu!');return;}
    if(Math.abs(p.x)<1.65&&p.z>11&&p.y<2){r.escaped=true;r.sync=0;play('win',.65);return;}
  }
  hunt(G,r,dt);
  if(r.lost||s.phase==='lift')return;
  const i=r.stations.findIndex((id,j)=>s.progress[j]<hits&&distance(cells[id],p)<2.2&&p.y<2.3);
  if(r.active!==i){r.active=i;r.sweep=0;r.goal=.22+Math.random()*.56;}
  const warning=r.alarm?'ALARME! ':r.close?'Hacked! ':'';
  if(i<0){G.modeLabel=status+r.done+'/5 · '+warning+'Losangos laranja';return;}
  const difficulty=Math.min(1,(s.floor-1)/15);
  r.sweep+=dt*(1.27+.06*r.done+.075*s.progress[i]+difficulty*.24);
  r.cursor=1-Math.abs(r.sweep%2-1);
  r.margin=.098-.005*r.done-.014*difficulty;
  G.modeLabel=status+warning+s.progress[i]+'/5 · '+(r.delay>.4?'Erro! −2':'Clique no verde');
}
MAPS.terror={
  name:'Farm de Terror',size:32,spawn:[0,9,0],sky:[0x201633,0x413562,0x141426],surface:'wood',fog:.55,
  build,press,tick,
  after(G,add){
    const lights=racks.map(id=>{
      const m=add(new T.Mesh(new T.OctahedronGeometry(.36),new T.MeshBasicMaterial({color:0xffb342})));
      m.position.set(cells[id].x,2.18,cells[id].z);return m;
    });
    const hunters=['crystal_rubi','natal_neve','jeny_month_1'].map((skin,i)=>{
      const a=new CatAvatar({skin},['Rubi','Nevasca','Festa'][i],{npc:true,sub:'HACKED',tagColor:'#ff4068'});
      const col=a.mesh.geometry.attributes.color;
      for(let k=0;k<col.count;k++){
        const y=a.mesh.geometry.attributes.position.getY(k);
        const glitch=Math.floor(y*36)%7===0;
        col.setXYZ(k,glitch?1:col.getX(k)*.45,glitch?.04:col.getY(k)*.13,glitch?.28:col.getZ(k)*.48);
      }
      a.root.scale.setScalar(1.32);G.scene.add(a.root);return a;
    });
    const gate=add(new T.Mesh(new T.BoxGeometry(3.5,3.5,.08),new T.MeshBasicMaterial({color:0x23213f})));
    gate.position.set(0,1.75,10.95);
    const beacon=add(new T.Mesh(new T.BoxGeometry(3.6,.23,.2),new T.MeshBasicMaterial({color:0xff3558})));
    beacon.position.set(0,3.52,10.85);
    lobby(G,G.world.terror={lights,hunters,gate,beacon});
    S.toast('3 vidas · 5 acertos por máquina · Hacked são imortais');
  },
  leave(G){G.world.terror?.hunters.forEach(a=>a.dispose());}
};
MAP_ICONS.terror='👾';PORTAL_COLORS.terror=0xff265e;MAP_ORDER.push('terror');
