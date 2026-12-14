import {makeGranny,furnish,plaything,pawCoins,contactShadow} from './grannyArt.js';
import * as T from 'three';
import {MAPS,MAP_ORDER,MAP_ICONS,PORTAL_COLORS} from './maps.js';
import {CatAvatar} from './cat.js';
import {net} from './net.js';
import {S} from './state.js';
import {emit} from './util.js';
import {play} from './assets.js';

const toys=[
  {name:'Novelo',x:-7,z:-5,color:0xff639b,points:12,range:5,sound:'msg'},
  {name:'Bolhas',x:7,z:-5,color:0x67ecff,points:8,range:8,sound:'splash'},
  {name:'Almofada',x:-7,z:5,color:0xffbc4c,points:20,range:3,sound:'thud'},
  {name:'Ratinho',x:7,z:5,color:0xa785ff,points:10,range:6,sound:'bite'}
];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clock=()=>net.online?net.now():Date.now();
const me=()=>net.id||'solo';
const goal=180;
const home={x:0,z:7};
const tint=c=>[(c>>16)/255,((c>>8)&255)/255,(c&255)/255];
function house(w,E){
  w.buildGround(64,(x,z,h,c)=>{
    const tile=z< -3&&x>3;
    const k=tile?((Math.floor(x)+Math.floor(z))&1?0xb4ece0:0xfff3cf):Math.floor(z*2)&1?0xd09476:0xe2aa81;
    c[0]=k>>16;c[1]=(k>>8)&255;c[2]=k&255;
  });
  const box=(x,y,z,a,b,d,c,solid=false)=>w.put('prim/box',x,z,{abs:y,s:[a,b,d],tint:tint(c),col:solid?'box':null});
  const prop=(name,x,z,s=2.6,ry=0,abs=0,col=true)=>w.put('fur/'+name,x,z,{s,ry,abs,col:col?'box':null});
  const trim=0x854866;
  for(const side of [-1,1]){
    box(0,0,10*side,24,5,.33,0xffdfab,true);
    box(12*side,0,0,.33,5,20,0xf6afac,true);
    box(0,0,9.79*side,24,.65,.16,trim);
    box(11.8*side,0,0,.16,.65,20,trim);
    for(const z of [-6,0,6])prop('lampRoundFloor',side*11.1,z,3);
    for(const x of [-8,8])prop('pottedPlant',x,side*9,3.2);
    E.lamp(5*side,3.6,0,0xffdc96);
  }
  box(0,5,0,24,.24,20,0xffefd1);
  for(const z of [-6,0,6])box(0,4.72,z,24,.28,.28,trim);
  prop('bedDouble',-9.8,-7.4,3.1);prop('bear',-9.8,-7.94,1.65,0,1.41,false);
  prop('bookcaseOpen',-10.9,-3.6,3,Math.PI/2);
  prop('kitchenFridge',10.5,-8.7,3);
  for(let i=0;i<4;i++)prop('kitchenCabinet',4.1+i*1.28,-8.9,2.9);
  prop('plantSmall1',4.1,-8.9,4,0,1.44,false);
  prop('loungeSofa',-10.25,4,3.5,Math.PI/2);
  prop('televisionModern',-6,8.7,3,Math.PI);
  prop('desk',10.6,4,3,-Math.PI/2);prop('computerScreen',10.6,4,2.2,-Math.PI/2,1.2,false);
  prop('bookcaseOpen',9.5,8.8,3,Math.PI);
  prop('rugRound',0,0,7,0,.015,false);
  for(const t of toys){
    w.put('prim/cyl',t.x,t.z,{abs:.02,s:[2.2,.08,2.2],tint:tint(t.color)});
    E.sign(t.name+' · '+t.range+' m',t.x,1.98,t.z);
  }
  E.sign('Pegue um brinquedo e toque para usar!',0,2.65,3);
  E.portal('village',3,8.6);
}

function round(now){
  return {start:now+5000,until:now+125000,score:0,end:0,x:0,z:0,yaw:0,
    slow:0,pause:0,lure:0,tag:0,spent:{},bots:[0,1,2].map(i=>({x:i*2-2,z:5,next:now+11000+i*3200,tool:-1}))};
}
function leader(G){
  let id=me(),at=G.mapJt;
  if(net.status==='online')net.peers.forEach((m,k)=>{
    if(m.jt && (m.jt<at || (m.jt===at&&k<id))){id=k;at=m.jt;}
  });
  return id;
}
function move(obj,target,step){
  const dx=target.x-obj.x,dz=target.z-obj.z,d=Math.hypot(dx,dz);
  if(d<.001)return;
  obj.x+=dx*Math.min(1,step/d);obj.z+=dz*Math.min(1,step/d);
  obj.yaw=Math.atan2(-dx,-dz);
}
function people(G){
  const list=[[me(),G.player.pos]];
  G.remotes.forEach((v,id)=>{if(v.has&&net.peers.has(id))list.push([id,v]);});
  return list;
}
function action(G,id,index,now){
  const b=G.granny,r=b.r,t=toys[index],p=id===me()?G.player.pos:G.remotes.get(id);
  if(!p||!t||r.end||now<r.start||now>=r.until||now<(r.spent[id]||0)||dist(p,r)>t.range+.45)return;
  r.spent[id]=now+3200;
  r.score=Math.min(goal,r.score+t.points);
  if(index===0)r.slow=now+2600;
  if(index===1)r.pause=now+1100;
  if(index===3){r.lure=now+2800;r.bait={x:-p.x*.66,z:-p.z*.66};}
  r.effect={at:now,index,x:p.x,z:p.z};
}
function simulate(G,now,dt,list){
  const r=G.granny.r;
  if(r.end||now<r.start)return;
  if(r.score>=goal||now>=r.until){r.end=now;return;}
  const n=Math.max(0,4-list.length);
  for(let i=0;i<n;i++){
    const bot=r.bots[i],target=bot.tool<0?toys[i]:r;
    move(bot,target,dt*2.4);
    if(bot.tool<0&&dist(bot,target)<.65)bot.tool=i;
    if(bot.tool>=0&&dist(bot,r)<2&&now>=bot.next){
      bot.next=now+12000;bot.tool=-1;r.score=Math.min(goal-1,r.score+4);
      r.effect={at:now,index:i,x:bot.x,z:bot.z};
    }
  }
  let target=list[0];
  for(const pair of list)if(dist(pair[1],r)<dist(target[1],r))target=pair;
  const speed=(r.score>=120?3.4:2.35)*(now<r.slow?.32:1);
  if(now>=r.pause){
    move(r,now<r.lure?r.bait:target[1],dt*speed);
    r.x=Math.max(-8.5,Math.min(8.5,r.x));r.z=Math.max(-7.45,Math.min(7.45,r.z));
    if(now>=r.lure&&now>=r.tag&&dist(r,target[1])<1.15){
      r.tag=now+3000;r.pause=now+1350;r.caught=target[0];
      r.score=Math.max(0,r.score-6);
    }
  }
}
function valid(r){
  return r&&[r.start,r.until,r.end,r.x,r.z,r.score,r.yaw,r.pause,r.lure,r.tag,r.slow].every(Number.isFinite)
    &&r.score>=0&&r.score<=goal&&Math.abs(r.x)<12&&Math.abs(r.z)<10&&r.until-r.start===120000
    &&r.spent&&typeof r.spent==='object'&&Array.isArray(r.bots)&&r.bots.length===3
    &&r.bots.every(b=>b&&[b.x,b.z,b.next,b.tool].every(Number.isFinite))
    &&(!r.lure||r.bait&&Number.isFinite(r.bait.x)&&Number.isFinite(r.bait.z));
}
export function grannyNet(G,e){
  const b=G.granny;
  if(!b||G.pending||!net.peers.has(e.f))return;
  const host=leader(G);
  if(e.f===host&&e.r&&valid(e.r)&&Number.isFinite(e.at)&&e.at>b.received){
    b.received=e.at;b.r=e.r;
  }else if(host===me()&&e.round===b.r.start&&Number.isInteger(e.use)&&e.use>=0&&e.use<4){
    action(G,e.f,e.use,clock());
  }
}
function reset(G,b){
  b.round=b.r.start;b.paid=false;b.used=false;b.effect=0;b.lastTag=0;b.count=0;
  b.tool=0;b.cd=0;b.pad=-1;b.picked.clear();
  if(clock()<b.r.start)emit('banner','Some 180 pontos em 2 min! Use os brinquedos perto da Vovó.',4);
}
const coins=Array.from({length:24},(_,i)=>{
  const outer=i>=12,a=(i+(outer?.5:0))*Math.PI/6;
  return {x:Math.sin(a)*(outer?8:4),z:Math.cos(a)*(outer?6.9:3.4)};
});
function collect(G,b,now,active){
  const p=G.player.pos;
  coins.forEach((c,i)=>{
    if(active&&!b.picked.has(i)&&p.y<2&&dist(c,p)<.78){
      b.picked.add(i);b.count++;play('coin',.45);
      G.fx.burst(c.x,.67,c.z,0xffcf43,7,1,.6);
      if(!S.sandbox){
        const book=S.d.grannyCoins ||= {};
        if(!book[i]||now-book[i]>=120000){book[i]=now;S.addCoins(3);G.fx.text(c.x,1,c.z,'+3','#ffcc38');}
      }
    }
    b.tmp.position.set(c.x,.65+.09*Math.sin(G.time*3+i),c.z);
    b.tmp.rotation.set(Math.PI/2,G.time*2,0,'YXZ');
    b.tmp.scale.setScalar(b.picked.has(i)?0:1);b.tmp.updateMatrix();
    b.gold.setMatrixAt(i,b.tmp.matrix);
  });
  b.gold.instanceMatrix.needsUpdate=true;
}
MAPS.granny={
  name:'Gato V.S Vovó',size:32,sky:[0xffd3a6,0xffabce,0x533a77],fog:.4,surface:'wood',spawn:[0,7,0],
  build:house,
  after(G,add){
    furnish(add);
    const b=G.granny={r:round(clock()),received:0,sync:0,picked:new Set(),tmp:new T.Object3D(),
      grandma:makeGranny(add),props:toys.map((_,i)=>plaything(add,i)),
      shadow:contactShadow(add),gold:pawCoins(add,coins.length),
      cats:['#ff915a','#76cfde','#c997fa'].map((fur,i)=>{
        const av=new CatAvatar({fur,pattern:1},['Pipoca','Pingo','Amora'][i],{npc:true,sub:'Bot'});
        G.scene.add(av.root);return av;
      })};
    b.flyers=b.props.map(o=>{const copy=add(new T.Mesh(o.geometry.clone(),o.material.clone()));copy.visible=false;return copy;});
    b.gold.frustumCulled=false;reset(G,b);
  },
  leave(G){
    if(G.granny)for(const av of G.granny.cats)av.dispose();
    G.granny=null;
  },
  press(G){
    const b=G.granny;if(!b)return false;
    const r=b.r,now=clock(),t=toys[b.tool];
    if(r.end||now<r.start||now>=r.until||now<b.cd)return false;
    if(dist(r,G.player.pos)>t.range){S.toast('Aproxime-se da Vovó · '+t.range+' m');return false;}
    b.cd=now+3200;
    if(leader(G)===me())action(G,me(),b.tool,now);
    else net.send('granny',{round:r.start,use:b.tool});
    return true;
  },
  tick(dt,G){
    const b=G.granny,now=clock(),list=people(G),host=leader(G);
    if(host===me()){
      if(b.r.end&&now>=b.r.end+8500)b.r=round(now);
      simulate(G,now,dt,list);
      b.sync-=dt;
      if(b.sync<=0&&net.peers.size){b.sync=.14;net.send('granny',{r:b.r,at:now});}
    }
    const r=b.r,p=G.player.pos;
    if(b.round!==r.start)reset(G,b);
    if(p.y>4.6||Math.abs(p.x)>12||Math.abs(p.z)>10)G.player.teleport(0,.12,7,0);
    const active=now>=r.start&&!r.end&&now<r.until;
    if(r.spent[me()]>=r.start)b.used=true;
    const v=b.grandma;
    v.userData.pose(G.time,active && now>=r.pause && dist(v.position,r)>.025,now<r.pause);
    const alpha=1-Math.exp(-18*dt);
    v.position.x+=(r.x-v.position.x)*alpha;v.position.z+=(r.z-v.position.z)*alpha;
    b.shadow.position.set(v.position.x,.077,v.position.z);
    v.position.y=.025*Math.abs(Math.sin(G.time*7));v.rotation.y=r.yaw;
    v.rotation.z=now<r.pause?.16*Math.sin(G.time*12):.025*Math.sin(G.time*7);
    b.cats.forEach((av,i)=>{
      const bot=r.bots[i];av.root.visible=i<4-list.length;
      if(!av.root.visible)return;
      const q=av.root.position;
      av.speed=Math.min(3,dist(q,bot)*15);q.x+=(bot.x-q.x)*alpha;q.z+=(bot.z-q.z)*alpha;
      av.root.rotation.y=bot.yaw||0;av.update(dt,false);
    });
    b.props.forEach((o,i)=>{
      const t=toys[i];o.position.set(t.x,.98+.14*Math.sin(G.time*2+i),t.z);o.rotation.y=G.time*1.4;
    });
    const index=toys.findIndex(t=>dist(t,p)<1.18&&p.y<2);
    if(index!==b.pad&&index>=0){
      b.tool=index;play('pickup',.65);
      S.toast(toys[index].name+' · '+['Desacelera','Faz uma pausa','Vale 20 pontos','Atrai para longe'][index]);
    }
    b.pad=index;
    b.flyers.forEach((o,i)=>{
      const effect=r.effect,u=effect?(now-effect.at)/420:2;
      o.visible=u>=0&&u<1&&effect.index===i&&Number.isFinite(effect.x)&&Number.isFinite(effect.z);
      if(!o.visible)return;
      o.position.set(effect.x+(r.x-effect.x)*u,.85+.3*u+Math.sin(u*Math.PI)*.9,effect.z+(r.z-effect.z)*u);
      o.rotation.set(u*5,u*4,0);
    });
    if(r.effect&&r.effect.at>b.effect&&toys[r.effect.index]&&now>=r.effect.at+380){
      b.effect=r.effect.at;
      const t=toys[r.effect.index];
      G.fx.burst(r.x,1.35,r.z,t.color,17,2,.8);play(t.sound,.53);
    }
    if(r.tag>b.lastTag){
      b.lastTag=r.tag;
      if(r.caught===me()&&r.tag>now){
        G.player.teleport(home.x,.15,home.z,0);S.toast('Pegou! Volte à brincadeira · −6');play('msg',.7);
      }
    }
    collect(G,b,now,active);
    const t=toys[b.tool],wait=Math.ceil((b.cd-now)/1000);
    G.modeLabel=Math.ceil((r.until-now)/1000)+'s · '+r.score+'/'+goal+' · '+t.name+' '+(wait>0?wait+'s':t.range+'m')+' · 🪙 '+b.count;
    if(now<r.start)G.modeLabel='Começa em '+Math.ceil((r.start-now)/1000)+' · Toque perto da Vovó';
    if(r.end){
      const win=r.score>=goal;
      G.modeLabel=(win?'Gatos venceram!':'Vovó venceu!')+' · Nova rodada em '+Math.max(0,Math.ceil((r.end+8500-now)/1000));
      if(!b.paid){
        b.paid=true;play(win?'win':'msg',.7);
        if(win)G._confetti?.(34);
        if(!S.sandbox&&b.used&&now-(S.d.grannyPaid||0)>30000){
          S.d.grannyPaid=now;S.addCoins(win?65:12);S.addXp(win?80:20);S.touch();
          S.toast(win?'Equipe campeã · +65 moedas e 80 XP':'Boa tentativa · +12 moedas e 20 XP');
        }
      }
    }
  }
};
MAP_ICONS.granny='👵';PORTAL_COLORS.granny=0xff93ad;
MAP_ORDER.push('granny');
